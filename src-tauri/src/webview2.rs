// Make sure the Microsoft WebView2 runtime is really there before Tauri opens a window.
// A registry entry alone isn't enough: it can be left behind after the runtime was removed,
// so we also look for the runtime's own exe. If it's missing, run Microsoft's bootstrapper (embedded).
use std::path::PathBuf;
use std::process::Command;
use std::os::windows::process::CommandExt;

const WV2_ID: &str = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
const BOOTSTRAPPER: &[u8] = include_bytes!("../../installer/assets/MicrosoftEdgeWebview2Setup.exe");
const NO_WINDOW: u32 = 0x0800_0000;

fn reg_pv(key: &str) -> Option<String> {
    let o = Command::new("reg").args(["query", key, "/v", "pv"]).creation_flags(NO_WINDOW).output().ok()?;
    if !o.status.success() { return None; }
    String::from_utf8_lossy(&o.stdout).lines().find_map(|l| l.split_once("REG_SZ").map(|(_, v)| v.trim().to_string())).filter(|v| !v.is_empty() && v != "0.0.0.0")
}

/// True when a WebView2 runtime is registered and its files exist.
pub fn ok() -> bool {
    let pf86 = std::env::var("ProgramFiles(x86)").unwrap_or_else(|_| r"C:\Program Files (x86)".into());
    let pf = std::env::var("ProgramFiles").unwrap_or_else(|_| r"C:\Program Files".into());
    let local = std::env::var("LOCALAPPDATA").unwrap_or_default();
    let keys = [
        (format!(r"HKLM\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{WV2_ID}"), vec![pf86.clone(), pf.clone()]),
        (format!(r"HKLM\SOFTWARE\Microsoft\EdgeUpdate\Clients\{WV2_ID}"), vec![pf86.clone(), pf.clone()]),
        (format!(r"HKCU\Software\Microsoft\EdgeUpdate\Clients\{WV2_ID}"), vec![local.clone()]),
    ];
    keys.iter().any(|(k, roots)| reg_pv(k).map(|pv| roots.iter().any(|r| PathBuf::from(r).join(r"Microsoft\EdgeWebView\Application").join(&pv).join("msedgewebview2.exe").exists())).unwrap_or(false))
}

/// Install the runtime if it's missing. Returns whether it is usable afterwards.
pub fn ensure(silent: bool) -> bool {
    if ok() { return true; }
    let f = std::env::temp_dir().join("MoonyWebView2Setup.exe");
    if std::fs::write(&f, BOOTSTRAPPER).is_err() { return false; }
    let mut c = Command::new(&f);
    if silent { c.arg("/silent"); }
    let _ = c.arg("/install").status();
    let _ = std::fs::remove_file(&f);
    ok()
}
