use serde_json::{json, Value};
use std::sync::Mutex;

static PREV_PLAN: Mutex<Option<String>> = Mutex::new(None);
const HIGH_PERF: &str = "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c";

fn run(cmd: &str, args: &[&str]) -> String {
    use std::process::Command;
    #[cfg(windows)]
    use std::os::windows::process::CommandExt;
    let mut c = Command::new(cmd);
    c.args(args);
    #[cfg(windows)]
    c.creation_flags(0x0800_0000);
    c.output().map(|o| String::from_utf8_lossy(&o.stdout).into_owned()).unwrap_or_default()
}

fn active_plan() -> Option<String> {
    let out = run("powercfg", &["/getactivescheme"]);
    out.split_whitespace().find(|w| w.len() == 36 && w.matches('-').count() == 4).map(|s| s.to_string())
}

fn set_priority(class: &str) {
    run("powershell", &["-NoProfile", "-NonInteractive", "-Command", &format!("Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue | ForEach-Object {{ $_.PriorityClass = '{class}' }}")]);
}

// Apps the user picked to close while playing; their exe paths are kept so they reopen afterwards.
static CLOSED: Mutex<Vec<String>> = Mutex::new(Vec::new());
// Never closed, whatever is in the list.
const KEEP: &[&str] = &["robloxplayerbeta", "moony", "explorer", "dwm", "csrss", "winlogon", "svchost", "lsass", "services", "system", "taskmgr", "searchhost", "startmenuexperiencehost", "shellexperiencehost", "textinputhost", "msedgewebview2"];

fn safe_name(n: &str) -> Option<String> {
    let n = n.trim().trim_end_matches(".exe").to_string();
    (!n.is_empty() && n.len() <= 64 && n.chars().all(|c| c.is_ascii_alphanumeric() || " ._-".contains(c)) && !KEEP.contains(&n.to_lowercase().as_str())).then_some(n)
}

// Running apps that have a window, for the "close while playing" picker.
pub fn apps() -> Value {
    let out = run("powershell", &["-NoProfile", "-NonInteractive", "-Command",
        "Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.Path } | Sort-Object Name -Unique | ForEach-Object { $_.Name + '|' + $_.MainWindowTitle }"]);
    let list: Vec<Value> = out.lines().filter_map(|l| { let (n, t) = l.trim().split_once('|')?; let n = safe_name(n)?; Some(json!({ "name": n, "title": t })) }).collect();
    json!(list)
}

fn close_apps(names: &[String]) -> Vec<String> {
    let names: Vec<String> = names.iter().filter_map(|n| safe_name(n)).collect();
    if names.is_empty() { return vec![]; }
    let quoted = names.iter().map(|n| format!("'{n}'")).collect::<Vec<_>>().join(",");
    // Remember where each app lives, then ask it to close normally (no force, so nothing loses unsaved work).
    let paths = run("powershell", &["-NoProfile", "-NonInteractive", "-Command",
        &format!("Get-Process -Name {quoted} -ErrorAction SilentlyContinue | Where-Object Path | Sort-Object Path -Unique | ForEach-Object {{ $_.Path }}")]);
    let mut closed = CLOSED.lock().unwrap();
    for p in paths.lines().map(str::trim).filter(|p| !p.is_empty()) { if !closed.iter().any(|c| c == p) { closed.push(p.to_string()); } }
    for n in &names { run("taskkill", &["/IM", &format!("{n}.exe")]); }
    names
}

pub fn on(close: &[String]) -> Value {
    let closed = close_apps(close);
    set_priority("High");
    let mut prev = PREV_PLAN.lock().unwrap();
    let mut plan = false;
    if prev.is_none() {
        if let Some(cur) = active_plan() {
            if cur != HIGH_PERF {
                run("powercfg", &["/setactive", HIGH_PERF]);
                plan = active_plan().as_deref() == Some(HIGH_PERF);
                if plan { *prev = Some(cur); }
            }
        }
    }
    json!({ "priority": true, "powerPlan": plan || prev.is_some(), "closed": closed })
}

pub fn off() -> Value {
    if let Some(p) = PREV_PLAN.lock().unwrap().take() { run("powercfg", &["/setactive", &p]); }
    for p in std::mem::take(&mut *CLOSED.lock().unwrap()) {
        let mut c = std::process::Command::new(&p);
        if let Some(d) = std::path::Path::new(&p).parent() { c.current_dir(d); }
        let _ = c.spawn();
    }
    json!(true)
}
