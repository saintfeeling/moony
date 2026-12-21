use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

static ENABLED: AtomicBool = AtomicBool::new(false);
static STATE: Mutex<(bool, bool)> = Mutex::new((false, false));

pub fn set_enabled(on: bool) { ENABLED.store(on, Ordering::SeqCst); }
pub fn status() -> Value { let s = STATE.lock().unwrap(); json!({ "roblox": s.0, "showing": s.1, "enabled": ENABLED.load(Ordering::SeqCst), "editing": EDIT.load(Ordering::SeqCst) }) }

#[cfg(windows)]
fn foreground() -> Option<(String, i32, i32, i32, i32, bool)> {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowRect, GetWindowTextW, IsIconic};
    unsafe {
        let h = GetForegroundWindow();
        if h.0.is_null() { return None; }
        let mut buf = [0u16; 256];
        let n = GetWindowTextW(h, &mut buf);
        let mut r = RECT::default();
        GetWindowRect(h, &mut r).ok()?;
        Some((String::from_utf16_lossy(&buf[..n.max(0) as usize]), r.left, r.top, r.right - r.left, r.bottom - r.top, IsIconic(h).as_bool()))
    }
}
#[cfg(not(windows))]
fn foreground() -> Option<(String, i32, i32, i32, i32, bool)> { None }

fn window(app: &tauri::AppHandle) -> Option<tauri::WebviewWindow> {
    if let Some(w) = app.get_webview_window("hud") { return Some(w); }
    let w = WebviewWindowBuilder::new(app, "hud", WebviewUrl::App("overlay.html".into()))
        .title("Moony HUD")
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .focused(false)
        .skip_taskbar(true)
        .always_on_top(true)
        .visible(false)
        .build()
        .ok()?;
    let _ = w.set_ignore_cursor_events(true);
    Some(w)
}

// Edit mode: Ctrl+Shift+H in Roblox makes the overlay clickable so widgets can be dragged and tuned in game.
static EDIT: AtomicBool = AtomicBool::new(false);

#[cfg(windows)]
fn hotkey_down() -> bool {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_CONTROL, VK_SHIFT};
    unsafe { GetAsyncKeyState(VK_CONTROL.0 as i32) < 0 && GetAsyncKeyState(VK_SHIFT.0 as i32) < 0 && GetAsyncKeyState(b'H' as i32) < 0 }
}
#[cfg(not(windows))]
fn hotkey_down() -> bool { false }

// Music hotkeys in game: Ctrl+Shift+Space play/pause, Ctrl+Shift+Left/Right previous/next.
#[cfg(windows)]
fn music_key() -> Option<&'static str> {
    use windows::Win32::UI::Input::KeyboardAndMouse::{GetAsyncKeyState, VK_CONTROL, VK_LEFT, VK_RIGHT, VK_SHIFT, VK_SPACE};
    unsafe {
        if GetAsyncKeyState(VK_CONTROL.0 as i32) >= 0 || GetAsyncKeyState(VK_SHIFT.0 as i32) >= 0 { return None; }
        if GetAsyncKeyState(VK_SPACE.0 as i32) < 0 { Some("toggle") }
        else if GetAsyncKeyState(VK_RIGHT.0 as i32) < 0 { Some("next") }
        else if GetAsyncKeyState(VK_LEFT.0 as i32) < 0 { Some("prev") }
        else { None }
    }
}
#[cfg(not(windows))]
fn music_key() -> Option<&'static str> { None }

/// When edit mode last ended (ms since start), so the watcher keeps the overlay up while focus goes back to Roblox.
static EDIT_END: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
fn since_start() -> u64 { static T0: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new(); T0.get_or_init(std::time::Instant::now).elapsed().as_millis() as u64 }

/// Give keyboard and mouse back to the Roblox window in one step (we own the foreground, so Windows allows it).
#[cfg(windows)]
fn focus_roblox() {
    use windows::core::{w, PCWSTR};
    use windows::Win32::UI::WindowsAndMessaging::{FindWindowW, SetForegroundWindow};
    unsafe { if let Ok(h) = FindWindowW(PCWSTR::null(), w!("Roblox")) { if !h.0.is_null() { let _ = SetForegroundWindow(h); } } }
}
#[cfg(not(windows))]
fn focus_roblox() {}

pub fn set_edit(app: &tauri::AppHandle, on: bool) {
    let Some(w) = app.get_webview_window("hud") else { return };
    if on && !w.is_visible().unwrap_or(false) { return; }
    if !on && !EDIT.load(Ordering::SeqCst) { return; }
    EDIT.store(on, Ordering::SeqCst);
    if !on { EDIT_END.store(since_start().max(1), Ordering::SeqCst); }
    // Leaving edit mode: click-through and Roblox in front together, before anything repaints.
    // The window is never hidden, moved or rebuilt here; the overlay keeps the saved layout on screen.
    let _ = w.set_ignore_cursor_events(!on);
    if on { let _ = w.set_focus(); } else { focus_roblox(); }
    let _ = app.emit_to("hud", "overlay:edit", on);
    let _ = app.emit("hud:status", status());
}

/// The overlay saved new HUD settings while editing in game; hand them to the main window to store.
pub fn edited(app: &tauri::AppHandle, hud: Value) { let _ = app.emit_to("main", "hud:edited", hud); }

pub fn start(app: tauri::AppHandle) {
    std::thread::spawn(move || {
        let mut held = false;
        let mut music_held: Option<&str> = None;
        let mut n = 0u32;
        let mut rect = (0, 0, 0, 0);
        loop {
            std::thread::sleep(std::time::Duration::from_millis(50));
            let down = hotkey_down();
            if down && !held { set_edit(&app, !EDIT.load(Ordering::SeqCst)); }
            held = down;
            // Only while Roblox is in front and the HUD is on, so the keys don't fire in other apps.
            let mk = if STATE.lock().unwrap().1 { music_key() } else { None };
            if let Some(a) = mk { if music_held != Some(a) { std::thread::spawn(move || crate::media::control(a)); } }
            music_held = mk;
            n += 1;
            if n % 10 != 0 { continue; }
            let fg = foreground();
            let editing = EDIT.load(Ordering::SeqCst);
            // While editing, the overlay itself is in front, so it counts as Roblox being open.
            // Also for 3 s after editing ends, while Windows hands focus back to Roblox; hiding then showing here was the flicker after Save.
            let end = EDIT_END.load(Ordering::SeqCst);
            let grace = editing || (end > 0 && since_start() - end < 3000);
            let roblox = fg.as_ref().map(|(t, _, _, w, _, min)| (t == "Roblox" || (grace && t == "Moony HUD")) && !min && *w > 200).unwrap_or(false);
            let want = roblox && ENABLED.load(Ordering::SeqCst);
            let changed = { let mut s = STATE.lock().unwrap(); let c = s.0 != roblox || s.1 != want; *s = (roblox, want); c };
            if want {
                if let (Some(w), Some((title, x, y, ww, hh, _))) = (window(&app), fg) {
                    if title == "Roblox" && rect != (x, y, ww, hh) { // only when Roblox moved, so the overlay isn't re-laid out twice a second
                        rect = (x, y, ww, hh);
                        let _ = w.set_position(tauri::PhysicalPosition::new(x, y));
                        let _ = w.set_size(tauri::PhysicalSize::new(ww as u32, hh as u32));
                    }
                    if !w.is_visible().unwrap_or(false) { let _ = w.show(); let _ = w.set_ignore_cursor_events(!editing); }
                }
            } else {
                if editing { EDIT.store(false, Ordering::SeqCst); }
                if let Some(w) = app.get_webview_window("hud") { if w.is_visible().unwrap_or(false) { let _ = w.set_ignore_cursor_events(true); let _ = w.hide(); rect = (0, 0, 0, 0); } }
            }
            if changed { let _ = app.emit("hud:status", status()); }
        }
    });
}

#[cfg(windows)]
pub fn usage() -> Value {
    use windows::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
    use windows::Win32::System::Threading::GetSystemTimes;
    use windows::Win32::Foundation::FILETIME;
    static LAST: Mutex<Option<(u64, u64)>> = Mutex::new(None);
    unsafe {
        let mut m = MEMORYSTATUSEX { dwLength: std::mem::size_of::<MEMORYSTATUSEX>() as u32, ..Default::default() };
        let ram = if GlobalMemoryStatusEx(&mut m).is_ok() { m.dwMemoryLoad } else { 0 };
        let (mut i, mut k, mut u) = (FILETIME::default(), FILETIME::default(), FILETIME::default());
        let ft = |f: FILETIME| ((f.dwHighDateTime as u64) << 32) | f.dwLowDateTime as u64;
        let mut cpu = 0u64;
        if GetSystemTimes(Some(&mut i), Some(&mut k), Some(&mut u)).is_ok() {
            let (idle, total) = (ft(i), ft(k) + ft(u));
            let mut l = LAST.lock().unwrap();
            if let Some((pi, pt)) = *l { let (di, dt) = (idle - pi, total - pt); if dt > 0 { cpu = 100 - (di * 100 / dt); } }
            *l = Some((idle, total));
        }
        json!({ "cpu": cpu, "ram": ram })
    }
}
#[cfg(not(windows))]
pub fn usage() -> Value { json!({ "cpu": 0, "ram": 0 }) }

pub async fn ping() -> i64 {
    let t = std::time::Instant::now();
    match tokio::time::timeout(std::time::Duration::from_secs(3), tokio::net::TcpStream::connect("www.roblox.com:443")).await {
        Ok(Ok(_)) => t.elapsed().as_millis().max(1) as i64,
        _ => -1,
    }
}

pub fn push(app: &tauri::AppHandle, state: Value) {
    if app.get_webview_window("hud").map(|w| w.is_visible().unwrap_or(false)).unwrap_or(false) {
        let _ = app.emit_to("hud", "overlay:state", state);
    }
}
