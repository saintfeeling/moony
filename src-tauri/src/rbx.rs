use futures_util::StreamExt;
use serde_json::{json, Value};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use tauri::Emitter;

const CDN: &str = "https://setup.rbxcdn.com";
const DIRS: &[(&str, &str)] = &[
    ("RobloxApp.zip", ""), ("redist.zip", ""), ("shaders.zip", "shaders/"), ("ssl.zip", "ssl/"), ("WebView2.zip", ""),
    ("WebView2RuntimeInstaller.zip", "WebView2RuntimeInstaller/"),
    ("content-avatar.zip", "content/avatar/"), ("content-configs.zip", "content/configs/"), ("content-fonts.zip", "content/fonts/"),
    ("content-sky.zip", "content/sky/"), ("content-sounds.zip", "content/sounds/"), ("content-textures2.zip", "content/textures/"),
    ("content-models.zip", "content/models/"), ("content-platform-fonts.zip", "PlatformContent/pc/fonts/"),
    ("content-platform-dictionaries.zip", "PlatformContent/pc/shared_compression_dictionaries/"),
    ("content-terrain.zip", "PlatformContent/pc/terrain/"), ("content-textures3.zip", "PlatformContent/pc/textures/"),
    ("extracontent-luapackages.zip", "ExtraContent/LuaPackages/"), ("extracontent-translations.zip", "ExtraContent/translations/"),
    ("extracontent-models.zip", "ExtraContent/models/"), ("extracontent-textures.zip", "ExtraContent/textures/"),
    ("extracontent-places.zip", "ExtraContent/places/"),
];
const APP_SETTINGS: &str = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\r\n<Settings>\r\n\t<ContentFolder>content</ContentFolder>\r\n\t<BaseUrl>http://www.roblox.com</BaseUrl>\r\n</Settings>\r\n";

pub fn root() -> PathBuf {
    let local = dirs::data_local_dir().unwrap_or_default();
    let new = local.join("xyz.moonylauncher.moony").join("Roblox");
    static MOVED: std::sync::Once = std::sync::Once::new();
    MOVED.call_once(|| {
        let old = local.join("Moony").join("Roblox");
        if !new.exists() && old.exists() {
            if let Some(p) = new.parent() { let _ = std::fs::create_dir_all(p); }
            let _ = std::fs::rename(&old, &new);
        }
    });
    new
}
pub fn valid_guid(g: &str) -> bool { g.len() == 24 && g.starts_with("version-") && g[8..].chars().all(|c| c.is_ascii_hexdigit()) }

// Roblox ships client updates about weekly; remembering the answer for a few minutes saves a network
// round trip on every launch. Warmed when Moony starts.
static LATEST: std::sync::Mutex<Option<(std::time::Instant, String, String, String)>> = std::sync::Mutex::new(None);

pub async fn latest(channel: Option<&str>) -> Result<(String, String), String> {
    let key = channel.filter(|c| *c != "production").unwrap_or_default().to_string();
    if let Some((at, k, g, v)) = LATEST.lock().unwrap().clone() {
        if k == key && at.elapsed().as_secs() < 300 { return Ok((g, v)); }
    }
    let r = latest_fresh(channel).await?;
    *LATEST.lock().unwrap() = Some((std::time::Instant::now(), key, r.0.clone(), r.1.clone()));
    Ok(r)
}

async fn latest_fresh(channel: Option<&str>) -> Result<(String, String), String> {
    let ch = match channel { Some(c) if !c.is_empty() && c != "production" && c.chars().all(|x| x.is_ascii_alphanumeric() || x == '_' || x == '-') => format!("/channel/{c}"), _ => String::new() };
    // No timeout here used to hold a launch for a minute or more on a flaky connection.
    let c = reqwest::Client::builder().timeout(std::time::Duration::from_secs(8)).build().map_err(|e| e.to_string())?;
    let v: Value = c.get(format!("https://clientsettings.roblox.com/v2/client-version/WindowsPlayer{ch}")).send().await.map_err(|e| e.to_string())?
        .json().await.map_err(|e| e.to_string())?;
    Ok((v["clientVersionUpload"].as_str().unwrap_or_default().to_lowercase(), v["version"].as_str().unwrap_or_default().to_string()))
}

pub fn installed(guid: &str) -> Option<PathBuf> {
    let d = root().join(guid);
    (d.join("RobloxPlayerBeta.exe").exists() && d.join(".moony-complete").exists()).then_some(d)
}

pub fn list() -> Vec<Value> {
    let Ok(rd) = std::fs::read_dir(root()) else { return vec![] };
    let mut out: Vec<(f64, Value)> = rd.flatten().filter_map(|e| {
        let guid = e.file_name().to_string_lossy().to_string();
        if !valid_guid(&guid) { return None; }
        let done = e.path().join(".moony-complete");
        let version = std::fs::read_to_string(&done).ok().map(|s| s.trim().to_string());
        let at = std::fs::metadata(&done).and_then(|m| m.modified()).ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_millis() as f64).unwrap_or(0.0);
        Some((at, json!({ "guid": guid, "version": version, "complete": version.is_some(), "keep": e.path().join(".moony-keep").exists(), "at": at, "dir": e.path() })))
    }).collect();
    out.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    out.into_iter().map(|x| x.1).collect()
}

pub fn remove(guid: &str) -> bool { valid_guid(guid) && std::fs::remove_dir_all(root().join(guid)).is_ok() }

struct Pkg { name: String, md5: String, packed: u64 }

async fn manifest(guid: &str) -> Result<Vec<Pkg>, String> {
    let t = reqwest::get(format!("{CDN}/{guid}-rbxPkgManifest.txt")).await.map_err(|e| e.to_string())?.text().await.map_err(|e| e.to_string())?;
    let lines: Vec<&str> = t.lines().collect();
    let mut out = vec![];
    let mut i = 1;
    while i + 3 < lines.len() {
        let name = lines[i].trim();
        if DIRS.iter().any(|(n, _)| *n == name) {
            out.push(Pkg { name: name.into(), md5: lines[i + 1].trim().to_lowercase(), packed: lines[i + 2].trim().parse().unwrap_or(0) });
        }
        i += 4;
    }
    if !out.iter().any(|p| p.name == "RobloxApp.zip") { return Err("Roblox's package list looks incomplete".into()); }
    Ok(out)
}

fn extract(buf: &[u8], dest: &Path, sub: &str) -> Result<(), String> {
    let mut z = zip::ZipArchive::new(std::io::Cursor::new(buf)).map_err(|e| e.to_string())?;
    let base = dest.canonicalize().map_err(|e| e.to_string())?;
    for i in 0..z.len() {
        let mut f = z.by_index(i).map_err(|e| e.to_string())?;
        let name = f.name().replace('\\', "/");
        if name.ends_with('/') || name.is_empty() || name.contains("..") { continue; }
        let target = dest.join(format!("{sub}{name}"));
        if !target.starts_with(dest) && !target.starts_with(&base) { continue; }
        if let Some(p) = target.parent() { std::fs::create_dir_all(p).map_err(|e| e.to_string())?; }
        let mut data = Vec::with_capacity(f.size() as usize);
        f.read_to_end(&mut data).map_err(|e| e.to_string())?;
        std::fs::write(&target, data).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Recent Windows player builds from Roblox's public deploy history (newest first).
pub async fn history(limit: usize) -> Result<Vec<Value>, String> {
    let text = reqwest::get(format!("{CDN}/DeployHistory.txt")).await.map_err(|e| e.to_string())?.text().await.map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for line in text.lines().rev() {
        // "New WindowsPlayer version-0123456789abcdef at 11/26/2026 5:01:02 PM, file version: 0, 701, 0, 7010812...."
        let Some(rest) = line.trim().strip_prefix("New WindowsPlayer ") else { continue };
        let guid = rest.split_whitespace().next().unwrap_or_default().to_lowercase();
        if !valid_guid(&guid) { continue; }
        let at = rest.split(" at ").nth(1).and_then(|s| s.split(',').next()).unwrap_or_default().trim().to_string();
        let ver = rest.split("file version: ").nth(1).map(|v| v.split(',').map(|x| x.trim().trim_end_matches('.')).collect::<Vec<_>>().join(".")).unwrap_or_default();
        if out.iter().any(|v: &Value| v["guid"] == json!(guid)) { continue; }
        out.push(json!({ "guid": guid, "at": at, "version": ver }));
        if out.len() >= limit { break; }
    }
    Ok(out)
}

/// Install a Roblox build from a zip downloaded elsewhere (for example from Roblox Deployment Downloader).
/// The zip's file name must contain the version hash; the files may sit at the top or inside one folder.
pub fn import_zip(path: &Path) -> Result<String, String> {
    let name = path.file_name().map(|n| n.to_string_lossy().to_lowercase()).unwrap_or_default();
    let guid = name.find("version-").map(|i| name[i..].chars().take(24).collect::<String>()).filter(|g| valid_guid(g))
        .ok_or("The file name needs the version hash in it, like WindowsPlayer-version-1a2b3c4d5e6f7a8b.zip")?;
    let buf = std::fs::read(path).map_err(|e| format!("Couldn't read the zip: {e}"))?;
    let mut z = zip::ZipArchive::new(std::io::Cursor::new(&buf)).map_err(|_| "That isn't a zip file".to_string())?;
    let names: Vec<String> = (0..z.len()).filter_map(|i| z.by_index(i).ok().map(|f| f.name().replace('\\', "/"))).collect();
    let exe = names.iter().find(|n| n.eq_ignore_ascii_case("RobloxPlayerBeta.exe") || n.to_lowercase().ends_with("/robloxplayerbeta.exe"))
        .ok_or("This zip doesn't contain RobloxPlayerBeta.exe, so it isn't a Roblox player build")?;
    let prefix = exe[..exe.len() - "RobloxPlayerBeta.exe".len()].to_string();
    let dest = root().join(&guid);
    let _ = std::fs::remove_dir_all(&dest);
    std::fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
    for i in 0..z.len() {
        let mut f = z.by_index(i).map_err(|e| e.to_string())?;
        let n = f.name().replace('\\', "/");
        if n.ends_with('/') || n.contains("..") || !n.starts_with(&prefix) { continue; }
        let rel = &n[prefix.len()..];
        if rel.is_empty() { continue; }
        let target = dest.join(rel);
        if let Some(p) = target.parent() { std::fs::create_dir_all(p).map_err(|e| e.to_string())?; }
        let mut data = Vec::with_capacity(f.size() as usize);
        f.read_to_end(&mut data).map_err(|e| e.to_string())?;
        std::fs::write(&target, data).map_err(|e| e.to_string())?;
    }
    if !dest.join("RobloxPlayerBeta.exe").exists() { let _ = std::fs::remove_dir_all(&dest); return Err("The zip didn't unpack into a working Roblox folder".into()); }
    std::fs::write(dest.join("AppSettings.xml"), APP_SETTINGS).map_err(|e| e.to_string())?;
    let _ = std::fs::write(dest.join(".moony-keep"), "1");
    std::fs::write(dest.join(".moony-complete"), &guid).map_err(|e| e.to_string())?;
    Ok(guid)
}

pub async fn install<F: Fn(&str, u64, u64) + Send + Sync + 'static>(guid: &str, label: &str, keep: bool, progress: F) -> Result<PathBuf, String> {
    if !valid_guid(guid) { return Err("That isn't a Roblox version hash (version-xxxxxxxxxxxxxxxx)".into()); }
    if let Some(d) = installed(guid) { return Ok(d); }
    progress("Checking Roblox's files…", 0, 0);
    let pkgs = manifest(guid).await?;
    let total: u64 = pkgs.iter().map(|p| p.packed).sum();
    let dest = root().join(guid);
    let _ = std::fs::remove_dir_all(&dest);
    std::fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
    let done = Arc::new(AtomicU64::new(0));
    let progress = Arc::new(progress);
    let client = reqwest::Client::new();
    let results = futures_util::stream::iter(pkgs.into_iter().map(|p| {
        let (client, done, progress, dest, guid) = (client.clone(), done.clone(), progress.clone(), dest.clone(), guid.to_string());
        async move {
            let sub = DIRS.iter().find(|(n, _)| *n == p.name).map(|(_, s)| *s).unwrap_or("");
            let mut last_err = String::new();
            for attempt in 0..3u64 {
                let r = async {
                    let res = client.get(format!("{CDN}/{guid}-{}", p.name)).send().await.map_err(|e| e.to_string())?;
                    if !res.status().is_success() { return Err(format!("HTTP {}", res.status())); }
                    let mut buf = Vec::with_capacity(p.packed as usize);
                    let mut s = res.bytes_stream();
                    while let Some(chunk) = s.next().await {
                        let c = chunk.map_err(|e| e.to_string())?;
                        let d = done.fetch_add(c.len() as u64, Ordering::Relaxed) + c.len() as u64;
                        progress("Downloading Roblox…", d, total);
                        buf.extend_from_slice(&c);
                    }
                    if format!("{:x}", md5::compute(&buf)) != p.md5 { return Err("checksum mismatch".to_string()); }
                    let (dest, sub) = (dest.clone(), sub.to_string());
                    tokio::task::spawn_blocking(move || extract(&buf, &dest, &sub)).await.map_err(|e| e.to_string())?
                }.await;
                match r { Ok(()) => return Ok(()), Err(e) => { last_err = e; tokio::time::sleep(std::time::Duration::from_millis(1500 * (attempt + 1))).await; } }
            }
            Err(format!("Couldn't download {}: {last_err}", p.name))
        }
    })).buffer_unordered(6).collect::<Vec<_>>().await;
    if let Some(Err(e)) = results.into_iter().find(|r| r.is_err()) { return Err(e); }
    progress("Finishing install…", total, total);
    std::fs::write(dest.join("AppSettings.xml"), APP_SETTINGS).map_err(|e| e.to_string())?;
    if keep { let _ = std::fs::write(dest.join(".moony-keep"), "1"); }
    std::fs::write(dest.join(".moony-complete"), label).map_err(|e| e.to_string())?;
    Ok(dest)
}

pub async fn ensure(app: &tauri::AppHandle, pinned: Option<String>, channel: Option<String>) -> Result<Value, String> {
    let emit = { let app = app.clone(); move |phase: &str, done: u64, total: u64| { let _ = app.emit("launch:progress", json!({ "phase": phase, "done": done, "total": total })); } };
    if let Some(p) = pinned.filter(|p| valid_guid(p)) {
        let dir = install(&p, &p, true, emit).await?;
        return Ok(json!({ "dir": dir, "version": p, "guid": p, "pinned": true, "channel": channel.unwrap_or("production".into()) }));
    }
    // With a working install on disk, don't make the player wait more than 2.5 s for the version check:
    // launch what's there and let the next launch pick up the update.
    let have = list().into_iter().any(|v| v["complete"].as_bool() == Some(true));
    let check = if have { tokio::time::timeout(std::time::Duration::from_millis(2500), latest(channel.as_deref())).await.unwrap_or_else(|_| Err("version check timed out".into())) } else { latest(channel.as_deref()).await };
    let (guid, version) = match check {
        Ok(v) => v,
        Err(e) => {
            let any = list().into_iter().find(|v| v["complete"].as_bool() == Some(true));
            return any.map(|v| json!({ "dir": v["dir"], "version": v["version"], "offline": true })).ok_or(e);
        }
    };
    let fresh = installed(&guid).is_none();
    let dir = install(&guid, &version, false, emit).await?;
    if fresh { for v in list() { if v["guid"] != json!(guid) && v["keep"] != json!(true) { remove(v["guid"].as_str().unwrap_or_default()); } } }
    Ok(json!({ "dir": dir, "version": version, "guid": guid, "updated": fresh, "channel": channel.unwrap_or("production".into()) }))
}

fn log(app: &tauri::AppHandle, line: &str) {
    use std::io::Write;
    use tauri::Manager;
    let Ok(p) = app.path().app_data_dir() else { return };
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(p.join("moony.log")) { let _ = writeln!(f, "[launch] {line}"); }
}

fn client_pids() -> Vec<u32> { crate::launcher_guard::list().into_iter().filter(|(_, n)| n.eq_ignore_ascii_case("RobloxPlayerBeta.exe")).map(|(p, _)| p).collect() }

/// Starts the client and watches it: if it quits within a few seconds without a game window
/// (a previous Roblox still closing, the singleton handing off to nothing), start it once more.
pub fn launch_watched(app: &tauri::AppHandle, dir: &Path, ticket: &str, launcher_url: &str, tracker: &str) -> Result<(), String> {
    let t0 = std::time::Instant::now();
    let before = client_pids();
    let mut child = spawn(dir, ticket, launcher_url, tracker)?;
    log(app, &format!("spawned pid {} in {} ms (clients already running: {})", child.id(), t0.elapsed().as_millis(), before.len()));
    let (app, dir, ticket, url, tr) = (app.clone(), dir.to_path_buf(), ticket.to_string(), launcher_url.to_string(), tracker.to_string());
    std::thread::spawn(move || {
        for _ in 0..40 {
            std::thread::sleep(std::time::Duration::from_millis(250));
            if let Ok(Some(code)) = child.try_wait() {
                if client_pids().iter().any(|p| !before.contains(p)) { break; } // handed off to a new client: fine
                log(&app, &format!("client exited early ({code}) after {} ms, retrying", t0.elapsed().as_millis()));
                std::thread::sleep(std::time::Duration::from_millis(1200));
                match spawn(&dir, &ticket, &url, &tr) { Ok(c) => log(&app, &format!("retry pid {}", c.id())), Err(e) => log(&app, &format!("retry failed: {e}")) }
                return;
            }
        }
        log(&app, &format!("client up, watched {} ms", t0.elapsed().as_millis()));
    });
    Ok(())
}

fn spawn(dir: &Path, ticket: &str, launcher_url: &str, tracker: &str) -> Result<std::process::Child, String> {
    let exe = dir.join("RobloxPlayerBeta.exe");
    if !exe.exists() { return Err("Roblox Player not found".into()); }
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis();
    std::process::Command::new(exe).current_dir(dir)
        .args(["--app", "-t", ticket, "-j", launcher_url, "-b", tracker, &format!("--launchtime={now}"), "--rloc", "en_us", "--gloc", "en_us"])
        .spawn().map_err(|e| e.to_string())
}

#[allow(dead_code)]
pub fn launch(dir: &Path, ticket: &str, launcher_url: &str, tracker: &str) -> Result<(), String> {
    let exe = dir.join("RobloxPlayerBeta.exe");
    if !exe.exists() { return Err("Roblox Player not found".into()); }
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis();
    std::process::Command::new(exe).current_dir(dir)
        .args(["--app", "-t", ticket, "-j", launcher_url, "-b", tracker, &format!("--launchtime={now}"), "--rloc", "en_us", "--gloc", "en_us"])
        .spawn().map(|_| ()).map_err(|e| e.to_string())
}
