// Real Roblox FPS, the way PresentMon measures it: a real-time ETW session on the
// Microsoft-Windows-DXGI provider, counting Present calls made by RobloxPlayerBeta.exe.
// Windows only lets administrators (or the "Performance Log Users" group) start a trace
// session, so without that the state is "admin" and the app offers to restart elevated.
// The session runs only while something asks for FPS (the overlay widget), and stops
// 10 s after the last request, so it costs nothing when the widget is off.
use serde_json::{json, Value};
use std::collections::VecDeque;
use std::sync::atomic::{AtomicBool, AtomicI64, AtomicU32, Ordering};
use std::sync::Mutex;

/// Present timestamps (100 ns units) of the watched process, newest last, at most ~10 s.
static FRAMES: Mutex<VecDeque<i64>> = Mutex::new(VecDeque::new());
static TARGET: AtomicU32 = AtomicU32::new(0);
static RUNNING: AtomicBool = AtomicBool::new(false);
static LAST_ASK: AtomicI64 = AtomicI64::new(0);
/// 0 idle, 1 running, 2 needs admin, 3 failed.
static STATE: AtomicU32 = AtomicU32::new(0);
const WINDOW: i64 = 100_000_000; // 10 s of history in 100 ns units

/// Average FPS and 1% low from present timestamps (100 ns units, ascending).
/// The average is frames / time over all intervals; the 1% low is the FPS of the
/// mean frame time of the slowest 1% of frames (at least one frame). None with fewer than 2 frames.
pub fn frame_stats(ts: &[i64]) -> Option<(f64, f64)> {
    if ts.len() < 2 { return None; }
    let span = (ts[ts.len() - 1] - ts[0]) as f64;
    if span <= 0.0 { return None; }
    let mut dt: Vec<i64> = ts.windows(2).map(|w| w[1] - w[0]).filter(|d| *d > 0).collect();
    if dt.is_empty() { return None; }
    let avg = (ts.len() - 1) as f64 * 1e7 / span;
    dt.sort_unstable_by(|a, b| b.cmp(a));
    let k = ((dt.len() as f64) * 0.01).ceil().max(1.0) as usize;
    let worst = dt[..k].iter().sum::<i64>() as f64 / k as f64;
    Some((avg, 1e7 / worst))
}

fn now_ms() -> i64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0) }

fn roblox_pid() -> u32 {
    crate::launcher_guard::list().into_iter().find(|(_, n)| n.eq_ignore_ascii_case("RobloxPlayerBeta.exe")).map(|(p, _)| p).unwrap_or(0)
}

/// Current reading for the overlay. Starts the trace on first use.
pub fn get() -> Value {
    LAST_ASK.store(now_ms(), Ordering::SeqCst);
    if !RUNNING.load(Ordering::SeqCst) && STATE.load(Ordering::SeqCst) != 2 { start(); }
    match STATE.load(Ordering::SeqCst) {
        2 => return json!({ "state": "admin" }),
        3 => return json!({ "state": "error" }),
        _ => {}
    }
    if TARGET.load(Ordering::SeqCst) == 0 { return json!({ "state": "noroblox" }); }
    let f = FRAMES.lock().unwrap();
    let Some(&last) = f.back() else { return json!({ "state": "waiting" }) };
    let all: Vec<i64> = f.iter().copied().collect();
    drop(f);
    // Average over the last second, 1% low over the whole 10 s window.
    let recent: Vec<i64> = all.iter().copied().filter(|t| last - t <= 10_000_000).collect();
    let now_ft = (now_ms() + 11_644_473_600_000) * 10_000;
    if now_ft - last > 20_000_000 { return json!({ "state": "paused" }); } // no frames for 2 s: minimised or loading
    match (frame_stats(&recent), frame_stats(&all)) {
        (Some((avg, _)), Some((_, low))) => json!({ "state": "ok", "fps": avg.round(), "low": low.round() }),
        _ => json!({ "state": "waiting" }),
    }
}

/// Restart Moony as administrator so it can read FPS. Returns false if the user said no.
#[cfg(windows)]
pub fn relaunch_elevated(app: &tauri::AppHandle) -> bool {
    use windows::core::{w, PCWSTR};
    use windows::Win32::UI::Shell::ShellExecuteW;
    use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
    let Ok(exe) = std::env::current_exe() else { return false };
    let exe: Vec<u16> = exe.as_os_str().to_string_lossy().encode_utf16().chain(Some(0)).collect();
    let r = unsafe { ShellExecuteW(None, w!("runas"), PCWSTR(exe.as_ptr()), w!("--relaunch"), PCWSTR::null(), SW_SHOWNORMAL) };
    if r.0 as isize <= 32 { return false; }
    crate::quit(app);
    true
}
#[cfg(not(windows))]
pub fn relaunch_elevated(_: &tauri::AppHandle) -> bool { false }

#[cfg(windows)]
mod etw {
    use super::*;
    use windows::core::{GUID, PCWSTR};
    use windows::Win32::Foundation::{ERROR_ACCESS_DENIED, ERROR_ALREADY_EXISTS, ERROR_SUCCESS};
    use windows::Win32::System::Diagnostics::Etw::*;

    const DXGI: GUID = GUID::from_u128(0xCA11C036_0102_4A2D_A6AD_F03CFED5D3C9);
    const PRESENT_START: u16 = 42;
    const NAME: &str = "MoonyFps";

    fn wide(s: &str) -> Vec<u16> { s.encode_utf16().chain(Some(0)).collect() }

    #[repr(C)]
    struct Props { p: EVENT_TRACE_PROPERTIES, name: [u16; 64] }
    fn props() -> Box<Props> {
        let mut b: Box<Props> = Box::new(unsafe { std::mem::zeroed() });
        b.p.Wnode.BufferSize = std::mem::size_of::<Props>() as u32;
        b.p.Wnode.Flags = WNODE_FLAG_TRACED_GUID;
        b.p.Wnode.ClientContext = 1; // QPC clock
        b.p.LogFileMode = EVENT_TRACE_REAL_TIME_MODE;
        b.p.FlushTimer = 1;
        b.p.LoggerNameOffset = std::mem::size_of::<EVENT_TRACE_PROPERTIES>() as u32;
        b
    }

    unsafe extern "system" fn on_event(r: *mut EVENT_RECORD) {
        let h = &(*r).EventHeader;
        if h.EventDescriptor.Id != PRESENT_START || h.ProcessId != TARGET.load(Ordering::Relaxed) || h.ProcessId == 0 { return; }
        let t = h.TimeStamp;
        let mut f = FRAMES.lock().unwrap();
        f.push_back(t);
        while f.front().is_some_and(|&a| t - a > WINDOW) { f.pop_front(); }
    }

    pub fn stop_by_name() {
        let n = wide(NAME);
        let mut p = props();
        unsafe { let _ = ControlTraceW(CONTROLTRACE_HANDLE::default(), PCWSTR(n.as_ptr()), &mut p.p, EVENT_TRACE_CONTROL_STOP); }
    }

    /// Starts the session; Err(true) when Windows says only admins may.
    pub fn open() -> Result<(), bool> {
        let n = wide(NAME);
        let mut h = CONTROLTRACE_HANDLE::default();
        let mut p = props();
        let mut e = unsafe { StartTraceW(&mut h, PCWSTR(n.as_ptr()), &mut p.p) };
        if e == ERROR_ALREADY_EXISTS { stop_by_name(); p = props(); e = unsafe { StartTraceW(&mut h, PCWSTR(n.as_ptr()), &mut p.p) }; }
        if e == ERROR_ACCESS_DENIED { return Err(true); }
        if e != ERROR_SUCCESS { return Err(false); }
        let e = unsafe { EnableTraceEx2(h, &DXGI, EVENT_CONTROL_CODE_ENABLE_PROVIDER.0, 4, 0, 0, 0, None) };
        if e != ERROR_SUCCESS { stop_by_name(); return Err(e == ERROR_ACCESS_DENIED); }
        std::thread::spawn(move || {
            let mut name = wide(NAME);
            let mut lf: EVENT_TRACE_LOGFILEW = unsafe { std::mem::zeroed() };
            lf.LoggerName = windows::core::PWSTR(name.as_mut_ptr());
            lf.Anonymous1.ProcessTraceMode = PROCESS_TRACE_MODE_REAL_TIME | PROCESS_TRACE_MODE_EVENT_RECORD;
            lf.Anonymous2.EventRecordCallback = Some(on_event);
            let t = unsafe { OpenTraceW(&mut lf) };
            if t.Value == u64::MAX { stop_by_name(); STATE.store(3, Ordering::SeqCst); RUNNING.store(false, Ordering::SeqCst); return; }
            unsafe { let _ = ProcessTrace(&[t], None, None); let _ = CloseTrace(t); } // returns once the session is stopped
        });
        Ok(())
    }
}

#[cfg(windows)]
fn start() {
    if RUNNING.swap(true, Ordering::SeqCst) { return; }
    match etw::open() {
        Err(admin) => { STATE.store(if admin { 2 } else { 3 }, Ordering::SeqCst); RUNNING.store(false, Ordering::SeqCst); return; }
        Ok(()) => STATE.store(1, Ordering::SeqCst),
    }
    // Watchdog: follow the Roblox PID, stop when nobody has asked for 10 s.
    std::thread::spawn(|| {
        loop {
            let pid = roblox_pid();
            if TARGET.swap(pid, Ordering::SeqCst) != pid { FRAMES.lock().unwrap().clear(); }
            if now_ms() - LAST_ASK.load(Ordering::SeqCst) > 10_000 { break; }
            std::thread::sleep(std::time::Duration::from_secs(2));
        }
        etw::stop_by_name();
        FRAMES.lock().unwrap().clear();
        TARGET.store(0, Ordering::SeqCst);
        STATE.store(0, Ordering::SeqCst);
        RUNNING.store(false, Ordering::SeqCst);
    });
}
#[cfg(not(windows))]
fn start() { STATE.store(3, Ordering::SeqCst); }

/// Stop a session left over from a crash, so the next start is clean.
pub fn cleanup() {
    #[cfg(windows)]
    etw::stop_by_name();
}

#[cfg(test)]
mod tests {
    use super::frame_stats;
    #[test]
    fn steady_60() {
        let ts: Vec<i64> = (0..=60).map(|i| i * 166_667).collect();
        let (avg, low) = frame_stats(&ts).unwrap();
        assert!((avg - 60.0).abs() < 0.1, "{avg}");
        assert!((low - 60.0).abs() < 0.1, "{low}");
    }
    #[test]
    fn one_hitch_drags_the_low() {
        // 199 frames at 10 ms, then one 100 ms frame: avg drops a little, 1% low shows the hitch.
        let mut ts = vec![0i64];
        for _ in 0..199 { ts.push(ts.last().unwrap() + 100_000); }
        ts.push(ts.last().unwrap() + 1_000_000);
        let (avg, low) = frame_stats(&ts).unwrap();
        assert!((avg - 200.0 / 2.09).abs() < 0.5, "{avg}");
        assert!((low - 1e7 / 550_000.0).abs() < 0.1, "{low}");
        assert!(frame_stats(&ts[..1]).is_none());
        assert!(frame_stats(&[]).is_none());
    }
    /// Live check against a running Roblox: cargo test live_roblox -- --ignored --nocapture (needs admin).
    #[test]
    #[ignore]
    fn live_roblox() {
        for _ in 0..6 { println!("{}", super::get()); std::thread::sleep(std::time::Duration::from_millis(1500)); }
    }
}
