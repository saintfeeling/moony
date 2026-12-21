// Return to Moony when you leave a game. Current Roblox does not exit on Leave: it drops you on its own
// home screen. This tails the newest Player log (only the new bytes, twice a second) and, once a real
// leave is logged and no teleport or new join follows within a short grace period, closes
// RobloxPlayerBeta.exe (WM_CLOSE first, then terminate) and brings Moony to the front.
// Armed by launcher_guard::arm, i.e. only for games Moony launched or detected. Never touches Studio.
use std::io::{Read, Seek, SeekFrom};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::OnceLock;
use std::time::{Duration, Instant, SystemTime};

static APP: OnceLock<tauri::AppHandle> = OnceLock::new();
static ARMED: AtomicBool = AtomicBool::new(false);
const CLIENT: &str = "robloxplayerbeta.exe";
const TICK: Duration = Duration::from_millis(500);
const GRACE: Duration = Duration::from_millis(1500);
const NO_CLIENT: Duration = Duration::from_secs(15);

#[derive(Debug, PartialEq, Eq, Clone, Copy)]
pub enum Event { Join, Teleport, Leave }

/// Classifies one Roblox Player log line. Leave lines come from real logs: on Leave the client writes
/// `[FLog::SingleSurfaceApp] returnToLuaApp: (stage:UGCGame).`, `leaveUGCGameInternal` and later
/// `setStage: (stage:LuaApp)`. `Client:Disconnect` alone is not a leave: teleports write it too.
pub fn classify(line: &str) -> Option<Event> {
    let l = line.to_ascii_lowercase();
    if l.contains("teleport") { return Some(Event::Teleport); }
    if l.contains("! joining game") || l.contains("setstage: (stage:ugcgame)") { return Some(Event::Join); }
    if l.contains("leaveugcgameinternal") || l.contains("returntoluaapp:") || l.contains("setstage: (stage:luaapp)") { return Some(Event::Leave); }
    None
}

pub fn init(app: &tauri::AppHandle) { let _ = APP.set(app.clone()); }

fn enabled(app: &tauri::AppHandle) -> bool {
    let p = crate::store::get(app, "prefs").unwrap_or_default();
    p.get("autoCloseRoblox").and_then(|v| v.as_bool()) != Some(false) && !crate::multi::get()
}

fn newest_log() -> Option<(PathBuf, SystemTime)> {
    let dir = dirs::data_local_dir()?.join("Roblox").join("logs");
    std::fs::read_dir(dir).ok()?.flatten()
        .filter(|e| { let n = e.file_name().to_string_lossy().to_string(); n.ends_with(".log") && n.contains("_Player_") && !n.contains("CrashHandler") })
        .filter_map(|e| Some((e.path(), e.metadata().ok()?.modified().ok()?)))
        .max_by_key(|(_, t)| *t)
}

/// Start watching (no-op if already running).
pub fn arm() {
    let Some(app) = APP.get().cloned() else { return };
    if ARMED.swap(true, Ordering::SeqCst) { return; }
    std::thread::spawn(move || {
        let started = SystemTime::now() - Duration::from_secs(120);
        let mut file: Option<PathBuf> = None;
        let mut pos = 0u64;
        let mut partial = String::new();
        let mut pending: Option<Instant> = None;
        let mut last_client = Instant::now();
        loop {
            std::thread::sleep(TICK);
            if crate::launcher_guard::list().iter().any(|(_, n)| n.eq_ignore_ascii_case(CLIENT)) { last_client = Instant::now(); }
            else if last_client.elapsed() > NO_CLIENT { break; }
            // Follow the newest log (a new Roblox process starts a new file). Start a new file at its end
            // only if it predates arming, so a fresh game's lines are read from the top.
            if let Some((p, t)) = newest_log() {
                if file.as_ref() != Some(&p) {
                    pos = if t < started { std::fs::metadata(&p).map(|m| m.len()).unwrap_or(0) } else { 0 };
                    if file.is_some() { pos = 0; }
                    file = Some(p); partial.clear();
                }
            }
            if let Some(p) = &file {
                if let Ok(mut f) = std::fs::File::open(p) {
                    let len = f.metadata().map(|m| m.len()).unwrap_or(0);
                    if len < pos { pos = 0; }
                    if len > pos && f.seek(SeekFrom::Start(pos)).is_ok() {
                        let mut buf = Vec::new();
                        if f.take(4 << 20).read_to_end(&mut buf).is_ok() {
                            pos += buf.len() as u64;
                            partial.push_str(&String::from_utf8_lossy(&buf));
                            let complete = partial.rfind('\n').map(|i| i + 1).unwrap_or(0);
                            for line in partial[..complete].lines() {
                                match classify(line) {
                                    Some(Event::Leave) => { if pending.is_none() { pending = Some(Instant::now()); } }
                                    Some(Event::Join | Event::Teleport) => pending = None,
                                    None => {}
                                }
                            }
                            partial.drain(..complete);
                        }
                    }
                }
            }
            if pending.is_some_and(|t| t.elapsed() >= GRACE) {
                pending = None;
                if enabled(&app) { close_client(); bring_back(&app); }
            }
        }
        ARMED.store(false, Ordering::SeqCst);
    });
}

fn bring_back(app: &tauri::AppHandle) {
    use tauri::Manager;
    crate::show_main(app);
    // Windows refuses focus to background apps; a brief topmost flip gets Moony in front reliably.
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.set_always_on_top(true);
        let _ = w.set_always_on_top(false);
        let _ = w.set_focus();
    }
}

fn client_pids() -> Vec<u32> {
    crate::launcher_guard::list().into_iter().filter(|(_, n)| n.eq_ignore_ascii_case(CLIENT)).map(|(p, _)| p).collect()
}

fn close_client() {
    let pids = client_pids();
    if pids.is_empty() { return; }
    post_close(&pids);
    let until = Instant::now() + Duration::from_secs(2);
    while Instant::now() < until {
        std::thread::sleep(Duration::from_millis(100));
        if client_pids().iter().all(|p| !pids.contains(p)) { return; }
    }
    for p in client_pids() { if pids.contains(&p) { crate::launcher_guard::kill(p); } }
}

#[cfg(windows)]
fn post_close(pids: &[u32]) {
    use windows::Win32::Foundation::{BOOL, HWND, LPARAM, WPARAM};
    use windows::Win32::UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, IsWindowVisible, PostMessageW, WM_CLOSE};
    unsafe extern "system" fn each(h: HWND, l: LPARAM) -> BOOL {
        let pids = &*(l.0 as *const Vec<u32>);
        let mut pid = 0u32;
        GetWindowThreadProcessId(h, Some(&mut pid));
        if pids.contains(&pid) && IsWindowVisible(h).as_bool() { let _ = PostMessageW(h, WM_CLOSE, WPARAM(0), LPARAM(0)); }
        BOOL(1)
    }
    let v: Vec<u32> = pids.to_vec();
    unsafe { let _ = EnumWindows(Some(each), LPARAM(&v as *const _ as isize)); }
}
#[cfg(not(windows))]
fn post_close(_pids: &[u32]) {}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn real_leave_lines() {
        assert_eq!(classify("2026-12-21T13:04:02.160Z,1055.160156,4744,6 [FLog::SingleSurfaceApp] returnToLuaApp: (stage:UGCGame)."), Some(Event::Leave));
        assert_eq!(classify("2026-12-21T13:04:02.160Z,1055.160156,4744,6 [FLog::SingleSurfaceApp] leaveUGCGameInternal"), Some(Event::Leave));
        assert_eq!(classify("2026-12-21T13:04:02.557Z,1055.557251,4744,6 [FLog::SingleSurfaceApp] setStage: (stage:LuaApp)"), Some(Event::Leave));
    }
    #[test]
    fn joins() {
        assert_eq!(classify("2026-12-21T12:46:28.966Z,1.966680,1890,6 [FLog::Output] ! Joining game 'beb0eccd' place 134649509355224 at 10.206.19.222"), Some(Event::Join));
        assert_eq!(classify("2026-12-21T12:46:30.965Z,3.965598,4744,6 [FLog::SingleSurfaceApp] setStage: (stage:UGCGame)"), Some(Event::Join));
    }
    #[test]
    fn teleports_and_noise() {
        assert_eq!(classify("[FLog::GameJoinUtil] GameJoinUtil::initiateTeleportToPlace: placeId: 123"), Some(Event::Teleport));
        assert_eq!(classify("[FLog::SingleSurfaceApp] handleTeleport"), Some(Event::Teleport));
        assert_eq!(classify("2026-12-21T13:04:02.386Z,1055.386230,328c,6,Info [DFLog::NetworkClient] Client:Disconnect"), None);
        assert_eq!(classify("[FLog::Network] Time to disconnect replication data: 0.544400"), None);
        assert_eq!(classify("[FLog::SingleSurfaceApp] setStage: (stage:InitializedLuaApp)"), None);
        assert_eq!(classify("[FLog::SingleSurfaceApp] setStage: (stage:Native)"), None);
    }
}
