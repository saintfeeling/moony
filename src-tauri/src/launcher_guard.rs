// Closes Roblox's own launcher/installer window (RobloxPlayerLauncher.exe, RobloxPlayerInstaller.exe)
// as soon as the game client is up, and again the moment it pops back after the user leaves a game.
// Polls every 250 ms while armed; stops 20 s after the client is gone (or 90 s if it never starts).
// Only the two launcher names below are ever touched: never RobloxPlayerBeta.exe or Studio.
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};

static ARMED: AtomicBool = AtomicBool::new(false);
const CLIENT: &str = "robloxplayerbeta.exe";
const TICK: Duration = Duration::from_millis(250);
const NEVER_STARTED: Duration = Duration::from_secs(90);
const AFTER_EXIT: Duration = Duration::from_secs(20);

/// True for Roblox's own launcher/installer processes, false for everything else (game client, Studio).
pub fn is_launcher(name: &str) -> bool {
    matches!(name.to_ascii_lowercase().as_str(), "robloxplayerlauncher.exe" | "robloxplayerinstaller.exe")
}

/// Start watching (no-op if a watcher is already running).
pub fn arm() {
    crate::leave_watch::arm();
    if ARMED.swap(true, Ordering::SeqCst) { return; }
    std::thread::spawn(|| {
        let mut deadline = Instant::now() + NEVER_STARTED;
        let mut seen_client = false;
        while Instant::now() < deadline {
            let procs = list();
            if procs.iter().any(|(_, n)| n.eq_ignore_ascii_case(CLIENT)) {
                seen_client = true;
                deadline = Instant::now() + AFTER_EXIT;
            }
            if seen_client {
                for (pid, n) in &procs { if is_launcher(n) { kill(*pid); } }
            }
            std::thread::sleep(TICK);
        }
        ARMED.store(false, Ordering::SeqCst);
    });
}

#[cfg(windows)]
pub(crate) fn list() -> Vec<(u32, String)> {
    use windows::Win32::Foundation::CloseHandle;
    use windows::Win32::System::Diagnostics::ToolHelp::{CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS};
    let mut out = Vec::new();
    unsafe {
        let Ok(snap) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else { return out };
        let mut e = PROCESSENTRY32W { dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32, ..Default::default() };
        if Process32FirstW(snap, &mut e).is_ok() {
            loop {
                let len = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
                out.push((e.th32ProcessID, String::from_utf16_lossy(&e.szExeFile[..len])));
                if Process32NextW(snap, &mut e).is_err() { break; }
            }
        }
        let _ = CloseHandle(snap);
    }
    out
}
#[cfg(not(windows))]
pub(crate) fn list() -> Vec<(u32, String)> { Vec::new() }

#[cfg(windows)]
pub(crate) fn kill(pid: u32) {
    use windows::Win32::Foundation::CloseHandle;
    use windows::Win32::System::Threading::{OpenProcess, TerminateProcess, PROCESS_TERMINATE};
    unsafe {
        if let Ok(h) = OpenProcess(PROCESS_TERMINATE, false, pid) {
            let _ = TerminateProcess(h, 0);
            let _ = CloseHandle(h);
        }
    }
}
#[cfg(not(windows))]
pub(crate) fn kill(_pid: u32) {}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_launchers_match() {
        assert!(is_launcher("RobloxPlayerLauncher.exe"));
        assert!(is_launcher("robloxplayerinstaller.exe"));
        for n in ["RobloxPlayerBeta.exe", "RobloxStudioBeta.exe", "RobloxStudioLauncherBeta.exe", "moony.exe"] { assert!(!is_launcher(n)); }
    }
}
