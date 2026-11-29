// Tray icon (so Moony can keep running with its window closed) and the "Start with Windows" entry.
use serde_json::{json, Value};
use std::process::Command;
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::Manager;

const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";

fn reg(args: &[&str]) -> Option<String> {
    let mut c = Command::new("reg");
    c.args(args);
    #[cfg(windows)]
    c.creation_flags(0x0800_0000);
    let o = c.output().ok()?;
    o.status.success().then(|| String::from_utf8_lossy(&o.stdout).to_string())
}
fn me() -> String { std::env::current_exe().map(|p| p.to_string_lossy().to_string()).unwrap_or_default() }

pub fn startup_get() -> Value {
    let on = reg(&["query", RUN_KEY, "/v", "Moony"]).map(|o| o.contains(&me())).unwrap_or(false);
    json!(on)
}

pub fn startup_set(on: bool) -> Value {
    if on { reg(&["add", RUN_KEY, "/v", "Moony", "/d", &format!("\"{}\" --hidden", me()), "/f"]); }
    else { reg(&["delete", RUN_KEY, "/v", "Moony", "/f"]); }
    startup_get()
}

pub fn show(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") { let _ = w.show(); let _ = w.unminimize(); let _ = w.set_focus(); }
}

pub fn start(app: &tauri::AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Moony", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;
    let mut b = TrayIconBuilder::with_id("moony").tooltip("Moony").menu(&menu).show_menu_on_left_click(false)
        .on_menu_event(|app, e| match e.id().as_ref() { "open" => show(app), "quit" => app.exit(0), _ => {} })
        .on_tray_icon_event(|t, e| if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e { show(t.app_handle()); });
    if let Some(icon) = app.default_window_icon() { b = b.icon(icon.clone()); }
    b.build(app)?;
    Ok(())
}
