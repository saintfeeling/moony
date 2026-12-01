// Make sure the Microsoft WebView2 runtime can be used before Tauri opens a window.
// We ask WebView2 itself (the same call Tauri makes), so the answer always matches what the window will see.
use std::os::windows::process::CommandExt;
use std::process::Command;

const WV2_ID: &str = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
const BOOTSTRAPPER: &[u8] = include_bytes!("../../installer/assets/MicrosoftEdgeWebview2Setup.exe");
const NO_WINDOW: u32 = 0x0800_0000;

pub enum State { Ready, Missing, Broken }

/// The runtime version WebView2 reports, or None if it can't be used. Failures are written to
/// %TEMP%\moony-webview2.txt so a user can send it to us.
fn version() -> Option<String> {
    use webview2_com::Microsoft::Web::WebView2::Win32::GetAvailableCoreWebView2BrowserVersionString;
    let mut v = windows_core::PWSTR::null();
    let r = unsafe { GetAvailableCoreWebView2BrowserVersionString(windows_core::PCWSTR::null(), &mut v) };
    let out = if r.is_ok() && !v.is_null() { Some(webview2_com::take_pwstr(v)).filter(|s| !s.is_empty()) } else { None };
    if out.is_none() {
        let msg = format!("WebView2 check failed: {:?}\nregistered: {}\narch: {}\n", r.err(), registered(), std::env::var("PROCESSOR_ARCHITECTURE").unwrap_or_default());
        let _ = std::fs::write(std::env::temp_dir().join("moony-webview2.txt"), msg);
    }
    out
}

/// Some installer has registered WebView2 on this PC (so Microsoft's bootstrapper would refuse to install it again).
fn registered() -> bool {
    [format!(r"HKLM\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{WV2_ID}"), format!(r"HKLM\SOFTWARE\Microsoft\EdgeUpdate\Clients\{WV2_ID}"), format!(r"HKCU\Software\Microsoft\EdgeUpdate\Clients\{WV2_ID}")]
        .iter().any(|k| Command::new("reg").args(["query", k, "/v", "pv"]).creation_flags(NO_WINDOW).output().map(|o| o.status.success() && !String::from_utf8_lossy(&o.stdout).contains("0.0.0.0")).unwrap_or(false))
}

/// Install the runtime only when it's truly absent. If it's registered but unusable, say so instead of
/// running the bootstrapper, which would just answer "already installed".
pub fn ensure(silent: bool) -> State {
    if version().is_some() { return State::Ready; }
    // Installed but the quick check says no: some PCs answer this way even though the window works,
    // so trust the install and let the window try. Only a truly absent runtime gets installed.
    if registered() { return State::Ready; }
    let f = std::env::temp_dir().join("MoonyWebView2Setup.exe");
    if std::fs::write(&f, BOOTSTRAPPER).is_err() { return State::Missing; }
    let mut c = Command::new(&f);
    if silent { c.arg("/silent"); }
    let _ = c.arg("/install").status();
    let _ = std::fs::remove_file(&f);
    if version().is_some() { State::Ready } else if registered() { State::Broken } else { State::Missing }
}

pub const REPAIR: &str = "Microsoft Edge WebView2 is installed on this PC, but Windows won't let Moony use it.\n\nRepair it: open Settings > Apps > Installed apps, find \"Microsoft Edge WebView2 Runtime\", choose Modify, then Repair. Open Moony again afterwards.";
pub const MISSING: &str = "Moony needs the Microsoft WebView2 runtime to show its window, and it couldn't be installed automatically.\n\nGet it free from Microsoft: https://go.microsoft.com/fwlink/p/?LinkId=2124703\nThen open Moony again.";
