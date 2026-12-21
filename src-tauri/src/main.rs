#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod launcher_guard;
mod leave_watch;
mod auth;
mod tray;
mod multi;
mod boost;
mod clean;
mod report;
mod discord;
mod display;
mod lite;
mod flags;
mod fps;
mod fsx;
mod http;
mod hud;
mod codes;
mod media;
mod protocol;
mod rbx;
mod net;
mod splash;
mod store;
mod updater;
mod vault;
mod webview2;

use serde_json::{json, Value};
use tauri::Manager;

#[tauri::command]
async fn ipc(app: tauri::AppHandle, channel: String, args: Vec<Value>) -> Result<Value, String> {
    let a = |i: usize| args.get(i).cloned().unwrap_or(Value::Null);
    match channel.as_str() {
        "log" => {
            use std::io::Write;
            let p = app.path().app_data_dir().map_err(|e| e.to_string())?.join("moony.log");
            if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(p) { let _ = writeln!(f, "{}", a(0).as_str().unwrap_or_default()); }
            Ok(json!(true))
        }
        "protocol:get" => Ok(json!(protocol::is_set())),
        "protocol:set" => Ok(protocol::set(&app, a(0).as_bool().unwrap_or(false))),
        "roblox:start-link" => {
            let o = a(0);
            let dir = std::path::PathBuf::from(o["dir"].as_str().unwrap_or_default());
            if !dir.starts_with(rbx::root()) { return Err("Unknown Roblox folder".into()); }
            let args: Vec<String> = o["args"].as_array().map(|v| v.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default();
            std::process::Command::new(dir.join("RobloxPlayerBeta.exe")).current_dir(&dir).args(args).spawn().map(|_| { launcher_guard::arm(); json!(true) }).map_err(|e| e.to_string())
        }
        "fs:download" => fsx::download(&app, &args).await,
        c if c.starts_with("fs:") => fsx::call(&app, &c[3..], &args),
        "media:info" => Ok(tokio::task::spawn_blocking(media::info).await.unwrap_or(Value::Null)),
        "media:level" => Ok(json!(media::level())),
        "media:control" => { let act = a(0).as_str().unwrap_or("").to_string(); Ok(json!(tokio::task::spawn_blocking(move || media::control(&act)).await.unwrap_or(false))) }
        "hud:enabled" => { hud::set_enabled(a(0).as_bool().unwrap_or(false)); Ok(hud::status()) }
        "hud:status" => Ok(hud::status()),
        "hud:push" => { hud::push(&app, a(0)); Ok(json!(true)) }
        "hud:edit" => { hud::set_edit(&app, a(0).as_bool().unwrap_or(false)); Ok(hud::status()) }
        "hud:save" => { hud::edited(&app, a(0)); Ok(json!(true)) }
        "codes:fetch" => Ok(codes::to_json(&codes::fetch(a(0).as_str().unwrap_or("")).await)),
        "codes:show" => codes::show(&app, a(0)),
        "codes:hide" => { codes::hide(&app); Ok(json!(true)) }
        "sys:usage" => Ok(hud::usage()),
        "fps:get" => Ok(fps::get()),
        "fps:elevate" => Ok(json!(fps::relaunch_elevated(&app))),
        "boost:on" => { let close: Vec<String> = a(0).as_array().map(|v| v.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default(); Ok(tokio::task::spawn_blocking(move || boost::on(&close)).await.unwrap_or(Value::Null)) }
        "boost:apps" => Ok(tokio::task::spawn_blocking(boost::apps).await.unwrap_or(Value::Null)),
        "net:probe" => { let (h, n) = (a(0).as_str().unwrap_or("").to_string(), a(1).as_u64().unwrap_or(10)); Ok(tokio::task::spawn_blocking(move || net::probe(&h, n)).await.unwrap_or(Value::Null)) }
        "boost:off" => Ok(tokio::task::spawn_blocking(boost::off).await.unwrap_or(Value::Null)),
        "display:modes" => Ok(display::modes()),
        "display:set" => Ok(json!(display::set(a(0).as_str().unwrap_or("")))),
        "display:reset" => { display::reset(); Ok(json!(true)) }
        "lite:set" => Ok(json!(lite::set(&app, a(0).as_bool().unwrap_or(false)))),
        "net:ping" => Ok(json!(hud::ping().await)),
        "update:get" => Ok(updater::get(&app)),
        "update:check" => Ok(updater::check(&app).await),
        "update:apply" => Ok(json!(updater::apply(&app))),
        "multi:set" => Ok(serde_json::json!(multi::set(a(0).as_bool().unwrap_or(false)))),
        "multi:get" => Ok(serde_json::json!(multi::get())),
        "startup:get" => Ok(tray::startup_get()),
        "startup:set" => Ok(tray::startup_set(a(0).as_bool().unwrap_or(false))),
        "win:visible" => { let w = app.get_webview_window("main"); Ok(json!(w.map(|w| w.is_visible().unwrap_or(true) && !w.is_minimized().unwrap_or(false)).unwrap_or(true))) }
        "win:hide" => { if let Some(w) = app.get_webview_window("main") { let _ = w.hide(); } sync_visible(&app); Ok(json!(true)) }
        "app:argv" => Ok(json!(std::env::args().collect::<Vec<_>>())),
        "feedback:send" => {
            let Some(hook) = option_env!("MOONY_FEEDBACK_WEBHOOK") else { return Err("Feedback isn't set up yet. Post it in the Moony Discord instead!".into()) };
            let p = a(0);
            let kind = p["kind"].as_str().filter(|k| ["idea", "bug", "love", "source"].contains(k)).unwrap_or("idea");
            let text: String = p["text"].as_str().unwrap_or_default().replace("@everyone", "@​everyone").replace("@here", "@​here").chars().take(1500).collect();
            if text.trim().is_empty() { return Err("Empty message".into()); }
            static LAST: std::sync::Mutex<Option<std::time::Instant>> = std::sync::Mutex::new(None);
            { let mut l = LAST.lock().unwrap(); if l.map(|t| t.elapsed().as_secs() < 20).unwrap_or(false) { return Err("Please wait a few seconds before sending again.".into()); } *l = Some(std::time::Instant::now()); }
            let label = match kind { "bug" => "🐛 Bug", "love" => "💜 Love", "source" => "📍 Found Moony via", _ => "💡 Idea" };
            let body = json!({ "username": "Moony Feedback", "allowed_mentions": { "parse": [] }, "embeds": [{ "title": label, "description": text, "color": 0x8b7dff, "footer": { "text": format!("Moony {}", app.package_info().version) } }] });
            let r = reqwest::Client::new().post(hook).json(&body).send().await.map_err(|e| e.to_string())?;
            if !r.status().is_success() { return Err("Couldn't send feedback. Try again later.".into()); }
            Ok(json!(true))
        }
        "clean:scan" => Ok(tokio::task::spawn_blocking(clean::scan).await.unwrap_or(Value::Null)),
        "clean:run" => Ok(tokio::task::spawn_blocking(clean::run).await.unwrap_or(Value::Null)),
        "report:send" => {
            let Some(hook) = option_env!("MOONY_FEEDBACK_WEBHOOK") else { return Err("Bug reports aren't set up yet. Post it in the Moony Discord instead!".into()) };
            let log = app.path().app_data_dir().map_err(|e| e.to_string())?.join("moony.log");
            report::send(hook, &app.package_info().version.to_string(), &log, &a(0)).await
        }
        "wrapped:share" => {
            use base64::{engine::general_purpose::STANDARD as B64, Engine};
            let Some(hook) = option_env!("MOONY_SHOWCASE_WEBHOOK") else { return Err("Sharing isn't set up yet. Save the image and post it in #showcase instead.".into()) };
            static LASTW: std::sync::Mutex<Option<std::time::Instant>> = std::sync::Mutex::new(None);
            { let mut l = LASTW.lock().unwrap(); if l.map(|t| t.elapsed().as_secs() < 120).unwrap_or(false) { return Err("You just shared one. Try again in a couple of minutes.".into()); } *l = Some(std::time::Instant::now()); }
            let p = a(0);
            let png = B64.decode(p["png"].as_str().unwrap_or_default()).map_err(|_| "Bad image".to_string())?;
            if png.len() > 8_000_000 { return Err("Image too big".into()); }
            let who: String = p["name"].as_str().unwrap_or("A Moony player").chars().filter(|c| !"@#*_~`|<>".contains(*c)).take(40).collect();
            let label: String = p["label"].as_str().unwrap_or_default().chars().take(40).collect();
            let payload = json!({ "username": "Moony Wrapped", "allowed_mentions": { "parse": [] }, "embeds": [{ "title": format!("{who}'s Wrapped"), "description": label, "color": 0xa6c8ff, "image": { "url": "attachment://wrapped.png" }, "footer": { "text": "Made in Moony · moonylauncher.xyz" } }] });
            let form = reqwest::multipart::Form::new().text("payload_json", payload.to_string())
                .part("files[0]", reqwest::multipart::Part::bytes(png).file_name("wrapped.png").mime_str("image/png").map_err(|e| e.to_string())?);
            let r = reqwest::Client::new().post(hook).multipart(form).send().await.map_err(|e| e.to_string())?;
            if !r.status().is_success() { return Err("Couldn't share it. Try again later.".into()); }
            Ok(json!(true))
        }
        "app:version" => Ok(json!(app.package_info().version.to_string())),
        "http" => http::request(&app, a(0)).await,
        "store:get" => store::get(&app, a(0).as_str().unwrap_or_default()),
        "store:set" => store::set(&app, a(0).as_str().unwrap_or_default(), a(1)),
        "open:url" => {
            let url = a(0).as_str().unwrap_or_default().to_string();
            if !url.starts_with("https://") && !url.starts_with("roblox:") && !url.starts_with("roblox-player:") {
                return Err("Only https and Roblox links can be opened".into());
            }
            open_detached("cmd", &["/C", "start", "", &url]).map(|_| json!(true))
        }
        // Is Roblox Studio on this PC (installed by Roblox or by Bloxstrap / Fishstrap / Voidstrap)?
        "studio:find" => Ok(json!(studio_exe().is_some() || studio_protocol())),
        // Opens the newest installed Roblox Studio; false when there is none to open.
        "studio:open" => {
            if let Some(exe) = studio_exe() { return open_detached(&exe.to_string_lossy(), &[]).map(|_| json!(true)); }
            if studio_protocol() { return open_detached("cmd", &["/C", "start", "", "roblox-studio:"]).map(|_| json!(true)); }
            Ok(json!(false))
        }
        "open:path" => {
            let p = a(0).as_str().unwrap_or_default().to_string();
            open_detached("explorer", &[&p]).map(|_| json!(true))
        }
        "roblox:ensure" => {
            let prefs = store::get(&app, "versions").unwrap_or(Value::Null);
            let r = rbx::ensure(&app, prefs["pinned"].as_str().map(String::from), prefs["channel"].as_str().map(String::from)).await;
            if r.is_ok() { flags::reapply(&app); }
            r
        }
        "roblox:start" => {
            let o = a(0);
            let dir = std::path::PathBuf::from(o["dir"].as_str().unwrap_or_default());
            if !dir.starts_with(rbx::root()) { return Err("Unknown Roblox folder".into()); }
            let r = rbx::launch_watched(&app, &dir, o["ticket"].as_str().unwrap_or_default(), o["launcherUrl"].as_str().unwrap_or_default(), o["tracker"].as_str().unwrap_or_default());
            if r.is_ok() { launcher_guard::arm(); }
            r.map(|_| json!(true))
        }
        "versions:info" => {
            let prefs = store::get(&app, "versions").unwrap_or(Value::Null);
            let ch = a(0).as_str().map(String::from).or(prefs["channel"].as_str().map(String::from));
            let (latest, error) = match rbx::latest(ch.as_deref()).await { Ok((g, v)) => (json!({ "guid": g, "version": v }), Value::Null), Err(e) => (Value::Null, json!(e)) };
            Ok(json!({ "latest": latest, "error": error, "pinned": prefs["pinned"], "channel": prefs["channel"].as_str().unwrap_or("production"), "installed": rbx::list(), "folder": rbx::root() }))
        }
        "versions:install" => {
            let guid = a(0).as_str().unwrap_or_default().trim().to_lowercase();
            let app2 = app.clone(); let g2 = guid.clone();
            let r = rbx::install(&guid, &guid, true, move |phase, done, total| { let _ = tauri::Emitter::emit(&app2, "versions:progress", json!({ "guid": g2, "phase": phase, "done": done, "total": total })); }).await;
            let _ = tauri::Emitter::emit(&app, "versions:progress", json!({ "guid": guid, "phase": if r.is_ok() { "done" } else { "error" } }));
            Ok(match r { Ok(_) => json!({ "ok": true, "list": rbx::list() }), Err(e) => json!({ "ok": false, "error": e }) })
        }
        "versions:remove" => {
            let g = a(0).as_str().unwrap_or_default().to_string();
            let mut p = store::get(&app, "versions").unwrap_or(json!({}));
            if p["pinned"] == json!(g) { p["pinned"] = Value::Null; let _ = store::set(&app, "versions", p); }
            Ok(json!({ "ok": rbx::remove(&g), "list": rbx::list() }))
        }
        "versions:pin" | "versions:channel" => {
            let mut p = store::get(&app, "versions").ok().filter(|v| v.is_object()).unwrap_or(json!({}));
            if channel == "versions:pin" {
                let g = a(0).as_str().map(|s| s.to_lowercase());
                if let Some(g) = &g { if !rbx::valid_guid(g) { return Ok(json!({ "ok": false, "error": "Not a version hash" })); } }
                p["pinned"] = json!(g);
            } else {
                let c = a(0).as_str().unwrap_or("production").trim().to_string();
                p["channel"] = json!(if c.eq_ignore_ascii_case("live") { "production".to_string() } else { c });
            }
            store::set(&app, "versions", p.clone())?;
            Ok(json!({ "ok": true, "prefs": p }))
        }
        "versions:history" => Ok(match rbx::history(60).await { Ok(v) => json!({ "ok": true, "list": v }), Err(e) => json!({ "ok": false, "error": e }) }),
        "versions:import" => {
            let p = std::path::PathBuf::from(a(0).as_str().unwrap_or_default());
            let r = tokio::task::spawn_blocking(move || rbx::import_zip(&p)).await.map_err(|e| e.to_string())?;
            Ok(match r { Ok(g) => json!({ "ok": true, "guid": g, "list": rbx::list() }), Err(e) => json!({ "ok": false, "error": e }) })
        }
        "versions:open" => {
            let g = a(0).as_str().unwrap_or_default().to_string();
            if !rbx::valid_guid(&g) { return Ok(json!(false)); }
            let dir = rbx::root().join(&g).to_string_lossy().to_string();
            open_detached("explorer", &[&dir]).map(|_| json!(true))
        }
        "fflags:get" => Ok(flags::status(&app)),
        "fflags:set" => flags::set(&app, a(0)),
        "fflags:presets" => Ok(flags::presets().await),
        "rlog:read" => Ok(read_log(a(0).as_str(), a(1).as_i64().unwrap_or(-1))),
        "proc:running" => { let n = a(0).as_str().unwrap_or("RobloxPlayerBeta.exe").to_string(); let on = process_running(&n); if on && n.eq_ignore_ascii_case("RobloxPlayerBeta.exe") { launcher_guard::arm(); } Ok(json!(on)) }
        "proc:kill-roblox" => { let _ = open_detached("taskkill", &["/IM", "RobloxPlayerBeta.exe", "/F"]); Ok(json!(true)) }
        "discord:configure" => {
            let p = a(0);
            let id = if p["enabled"] == json!(true) { p["clientId"].as_str().map(String::from) } else { None };
            Ok(json!(tokio::task::spawn_blocking(move || discord::configure(id)).await.unwrap_or("unavailable")))
        }
        "discord:status" => Ok(json!(discord::status())),
        "discord:set" => { let v = a(0); let _ = tokio::task::spawn_blocking(move || discord::set(&v)).await; Ok(json!(true)) }
        "splash:open" => splash::open(&app, a(0).as_str().unwrap_or("#ffffff"), a(1).as_str().unwrap_or("")).map(|_| json!(true)),
        "splash:set" => { splash::set(&app, &a(0)); Ok(json!(true)) }
        "splash:close" => { splash::close(&app, a(0).as_u64().unwrap_or(0)); Ok(json!(true)) }
        "splash:cancel" => { splash::cancel(&app); Ok(json!(true)) }
        "splash:cancelled" => Ok(json!(splash::CANCELLED.load(std::sync::atomic::Ordering::SeqCst))),
        "ui:radius" => { let r = a(0).as_u64().unwrap_or(16).min(40) as i32; RADIUS.store(r, std::sync::atomic::Ordering::SeqCst); if let Some(w) = app.get_webview_window("main") { round(&w); } Ok(json!(true)) }
        "auth:login" => auth::login(&app).await,
        "vault:import" => Ok(json!(vault::import_electron(&app))),
        "vault:accounts" => Ok(json!(vault::accounts(&app))),
        "vault:remove" => { vault::remove(&app, a(0).as_u64().unwrap_or(0)); Ok(json!(true)) }
        _ => Err(format!("{channel} isn't available in this build yet")),
    }
}

/// Tells the main window whether anyone can see it (shown and not minimised). A hidden WebView2 window
/// still runs its CSS animations and composites every frame (measured ~0.9 of a core in the tray), so the
/// page pauses decorative motion on this signal. Timers keep running, so the overlay and tracker still work.
pub(crate) fn sync_visible(app: &tauri::AppHandle) {
    let Some(w) = app.get_webview_window("main") else { return };
    let on = w.is_visible().unwrap_or(true) && !w.is_minimized().unwrap_or(false);
    static LAST: std::sync::atomic::AtomicU8 = std::sync::atomic::AtomicU8::new(2);
    if LAST.swap(on as u8, std::sync::atomic::Ordering::SeqCst) != on as u8 { let _ = tauri::Emitter::emit_to(app, "main", "win:visible", on); }
}

static RADIUS: std::sync::atomic::AtomicI32 = std::sync::atomic::AtomicI32::new(16);
#[cfg(windows)]
fn round(w: &tauri::WebviewWindow) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Gdi::{CreateRoundRectRgn, SetWindowRgn, HRGN};
    static BUILD: std::sync::OnceLock<u32> = std::sync::OnceLock::new();
    let build = *BUILD.get_or_init(|| { let mut c = std::process::Command::new("cmd"); c.args(["/c", "ver"]); { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); } let v = c.output().ok().map(|o| String::from_utf8_lossy(&o.stdout).to_string()).unwrap_or_default(); v.split('.').nth(2).and_then(|x| x.trim_end_matches(']').trim().parse().ok()).unwrap_or(0) });
    if build >= 22000 { return; }
    if let Ok(h) = w.hwnd() { unsafe { let _ = SetWindowRgn(HWND(h.0 as _), HRGN::default(), true); } }
    return;
    #[allow(unreachable_code)]
    let Ok(h) = w.hwnd() else { return };
    let hwnd = HWND(h.0 as _);
    let max = w.is_maximized().unwrap_or(false) || w.is_fullscreen().unwrap_or(false);
    let size = w.outer_size().unwrap_or_default();
    let r = (RADIUS.load(std::sync::atomic::Ordering::SeqCst) as f64 * w.scale_factor().unwrap_or(1.0)).round() as i32;
    unsafe {
        if max || r <= 0 { let _ = SetWindowRgn(hwnd, HRGN::default(), true); return; }
        let rgn = CreateRoundRectRgn(0, 0, size.width as i32 + 1, size.height as i32 + 1, r * 2, r * 2);
        let _ = SetWindowRgn(hwnd, rgn, true);
    }
}
#[cfg(not(windows))]
fn round(_w: &tauri::WebviewWindow) {}

fn read_log(prev: Option<&str>, offset: i64) -> Value {
    use std::io::{Read, Seek, SeekFrom};
    let dir = dirs::data_local_dir().unwrap_or_default().join("Roblox").join("logs");
    let Ok(rd) = std::fs::read_dir(&dir) else { return Value::Null };
    let latest = rd.flatten()
        .filter(|e| { let n = e.file_name().to_string_lossy().to_string(); n.ends_with(".log") && n.contains("_Player_") && !n.contains("CrashHandler") })
        .max_by_key(|e| e.metadata().and_then(|m| m.modified()).ok());
    let Some(f) = latest else { return Value::Null };
    let path = f.path().to_string_lossy().to_string();
    let size = f.metadata().map(|m| m.len()).unwrap_or(0) as i64;
    let mut from = if prev == Some(path.as_str()) { offset.max(0) } else if offset < 0 { size } else { 0 };
    if from > size { from = 0; }
    let mut text = String::new();
    if size > from {
        if let Ok(mut fh) = std::fs::File::open(&path) {
            let len = ((size - from) as usize).min(2 * 1024 * 1024);
            let mut buf = vec![0u8; len];
            if fh.seek(SeekFrom::Start(from as u64)).is_ok() && fh.read_exact(&mut buf).is_ok() { text = String::from_utf8_lossy(&buf).into_owned(); from += len as i64; }
        }
    }
    json!({ "file": path, "size": size, "offset": from, "text": text })
}

// A process snapshot instead of spawning tasklist.exe (the tracker asks every 2 s while a game runs).
fn process_running(name: &str) -> bool {
    launcher_guard::list().iter().any(|(_, n)| n.eq_ignore_ascii_case(name))
}

/// The newest RobloxStudioBeta.exe in Roblox's own folder or a bootstrapper's (Bloxstrap, Fishstrap, Voidstrap).
fn studio_exe() -> Option<std::path::PathBuf> {
    let local = std::path::PathBuf::from(std::env::var("LOCALAPPDATA").ok()?);
    ["Roblox", "Bloxstrap", "Fishstrap", "Voidstrap"].iter()
        .filter_map(|d| std::fs::read_dir(local.join(d).join("Versions")).ok())
        .flatten().flatten()
        .map(|e| e.path().join("RobloxStudioBeta.exe"))
        .filter(|p| p.is_file())
        .max_by_key(|p| p.metadata().and_then(|m| m.modified()).ok())
}

/// Something (Roblox or a bootstrapper) is registered to open roblox-studio: links.
fn studio_protocol() -> bool {
    use std::process::Command;
    #[cfg(windows)]
    use std::os::windows::process::CommandExt;
    let mut c = Command::new("reg");
    c.args(["query", r"HKCU\Software\Classes\roblox-studio\shell\open\command"]);
    #[cfg(windows)]
    c.creation_flags(0x0800_0000);
    c.output().map(|o| o.status.success()).unwrap_or(false)
}

fn open_detached(cmd: &str, args: &[&str]) -> Result<(), String> {
    use std::process::Command;
    #[cfg(windows)]
    use std::os::windows::process::CommandExt;
    let mut c = Command::new(cmd);
    c.args(args);
    #[cfg(windows)]
    c.creation_flags(0x0800_0000);
    c.spawn().map(|_| ()).map_err(|e| e.to_string())
}

// Closing the window used to destroy only "main" while the hidden HUD (or a splash) kept the
// process alive. The single-instance lock was still held, so clicking the shortcut launched a
// second process that saw "main" was gone, did nothing and exited. Users had to kill moony.exe.
static EXITING: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

fn close_to_tray(app: &tauri::AppHandle) -> bool {
    store::get(app, "prefs").map(|p| p["closeToTray"].as_bool().unwrap_or(false)).unwrap_or(false)
}

/// Quit for real, including any hidden HUD/splash windows, which on their own would keep the
/// process (and the single-instance lock) alive with no visible window.
pub(crate) fn quit(app: &tauri::AppHandle) {
    EXITING.store(true, std::sync::atomic::Ordering::SeqCst);
    app.exit(0);
}

/// The main window can be rebuilt if it was destroyed while the app kept running (e.g. by an
/// older build, or after a close-to-tray sequence). Recreating it makes the shortcut always open Moony.
pub(crate) fn show_main(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        sync_visible(app);
        return;
    }
    let config = app.config().app.windows.iter().find(|c| c.label == "main").cloned();
    if let Some(config) = config {
        if let Ok(builder) = tauri::WebviewWindowBuilder::from_config(app, &config) {
            if let Ok(w) = builder.build() {
                round(&w);
                let _ = w.show();
                let _ = w.set_focus();
            }
        }
    }
}

fn main() {
    // Older setups started Moony with their own WebView2 folder in the environment; Moony would then hold that
    // folder and every later setup crashed on open. Moony always uses its own folder.
    if std::env::var("WEBVIEW2_USER_DATA_FOLDER").is_ok_and(|v| v.contains("moony-setup-webview")) { std::env::remove_var("WEBVIEW2_USER_DATA_FOLDER"); }
    // Without the WebView2 runtime Tauri can only show a bare error, so install it first if it is missing.
    let wv = webview2::ensure(true);
    if !matches!(wv, webview2::State::Ready) {
        use windows::core::PCWSTR;
        use windows::Win32::UI::WindowsAndMessaging::{MessageBoxW, MB_ICONERROR, MB_OK};
        let w = |s: &str| s.encode_utf16().chain(Some(0)).collect::<Vec<u16>>();
        let (t, c) = (w(if matches!(wv, webview2::State::Broken) { webview2::REPAIR } else { webview2::MISSING }), w("Moony"));
        unsafe { MessageBoxW(None, PCWSTR(t.as_ptr()), PCWSTR(c.as_ptr()), MB_OK | MB_ICONERROR); }
        return;
    }
    // Restarted as administrator for the FPS counter: let the old process release the single-instance lock first.
    if std::env::args().any(|a| a == "--relaunch") { std::thread::sleep(std::time::Duration::from_millis(1500)); }
    fps::cleanup();
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            show_main(app);
            let _ = tauri::Emitter::emit(app, "app:argv", argv);
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            tauri::async_runtime::spawn(async { let _ = rbx::latest(None).await; }); // warm the Roblox version check
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            hud::start(app.handle().clone());
            leave_watch::init(app.handle());
            if let Err(e) = tray::start(app.handle()) { eprintln!("tray: {e}"); }
            // Started with Windows: stay in the tray until opened.
            if std::env::args().any(|a| a == "--hidden") { if let Some(w) = app.get_webview_window("main") { let _ = w.hide(); } sync_visible(app.handle()); }
            if let Some(w) = app.get_webview_window("main") { round(&w); }
            updater::start(app.handle().clone());
            #[cfg(debug_assertions)]
            if std::env::var("MOONY_DEVTOOLS").is_ok() { if let Some(w) = app.get_webview_window("main") { w.open_devtools(); } }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![ipc])
        .build(tauri::generate_context!())
        .expect("Moony failed to start")
        .run(|app, e| match e {
            tauri::RunEvent::WindowEvent { label, event, .. } if label == "main" => match event {
                tauri::WindowEvent::Resized(_) | tauri::WindowEvent::ScaleFactorChanged { .. } => {
                    if let Some(w) = app.get_webview_window("main") { round(&w); }
                    sync_visible(app);
                }
                tauri::WindowEvent::Focused(_) => sync_visible(app),
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    if close_to_tray(app) {
                        api.prevent_close();
                        if let Some(w) = app.get_webview_window("main") { let _ = w.hide(); }
                        sync_visible(app);
                    } else {
                        quit(app);
                    }
                }
                tauri::WindowEvent::Destroyed => {
                    if !EXITING.load(std::sync::atomic::Ordering::SeqCst) && !close_to_tray(app) { quit(app); }
                }
                _ => {}
            },
            tauri::RunEvent::Exit => { boost::off(); display::reset(); }
            _ => {}
        });
}
