// Stretched resolution: switch the main monitor to a lower mode while Roblox runs, then put it back.
// CDS_FULLSCREEN makes the change temporary, so Windows never saves it and a crash can't leave it stuck after a reboot.
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};

static CHANGED: AtomicBool = AtomicBool::new(false);

#[cfg(windows)]
mod win {
    use windows::core::PCWSTR;
    use windows::Win32::Graphics::Gdi::*;

    pub fn mode(i: u32) -> Option<DEVMODEW> {
        let mut dm = DEVMODEW { dmSize: std::mem::size_of::<DEVMODEW>() as u16, ..Default::default() };
        unsafe { EnumDisplaySettingsW(PCWSTR::null(), ENUM_DISPLAY_SETTINGS_MODE(i), &mut dm).as_bool() }.then_some(dm)
    }
    pub fn current() -> Option<DEVMODEW> { mode(ENUM_CURRENT_SETTINGS.0) }
    pub fn set(w: u32, h: u32) -> bool {
        let Some(mut dm) = current() else { return false };
        dm.dmPelsWidth = w; dm.dmPelsHeight = h;
        dm.dmFields = DM_PELSWIDTH | DM_PELSHEIGHT;
        unsafe { ChangeDisplaySettingsW(Some(&dm), CDS_FULLSCREEN) == DISP_CHANGE_SUCCESSFUL }
    }
    pub fn reset() { unsafe { ChangeDisplaySettingsW(None, CDS_TYPE(0)); } }
}

/// Every resolution the main monitor supports, biggest first, plus the one in use now.
pub fn modes() -> Value {
    #[cfg(windows)]
    {
        let mut list: Vec<(u32, u32)> = (0..).map_while(win::mode).filter(|m| m.dmBitsPerPel >= 32).map(|m| (m.dmPelsWidth, m.dmPelsHeight)).collect();
        list.sort_by(|a, b| (b.0 * b.1).cmp(&(a.0 * a.1)).then(b.0.cmp(&a.0)));
        list.dedup();
        let cur = win::current().map(|m| format!("{}x{}", m.dmPelsWidth, m.dmPelsHeight));
        json!({ "modes": list.iter().map(|(w, h)| format!("{w}x{h}")).collect::<Vec<_>>(), "current": cur, "changed": CHANGED.load(Ordering::SeqCst) })
    }
    #[cfg(not(windows))]
    json!({ "modes": [], "current": null, "changed": false })
}

/// "1280x1024" -> switch to it. Returns whether Windows accepted the mode.
pub fn set(res: &str) -> bool {
    let Some((w, h)) = res.split_once('x').and_then(|(w, h)| Some((w.parse::<u32>().ok()?, h.parse::<u32>().ok()?))) else { return false };
    #[cfg(windows)]
    if win::set(w, h) { CHANGED.store(true, Ordering::SeqCst); return true; }
    let _ = (w, h);
    false
}

pub fn reset() {
    if CHANGED.swap(false, Ordering::SeqCst) {
        #[cfg(windows)]
        win::reset();
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn lists_modes() { let v = super::modes(); assert!(v["current"].is_string()); assert!(!v["modes"].as_array().unwrap().is_empty()); println!("{v}"); }
    #[test]
    fn bad_input_is_refused() { assert!(!super::set("abc")); assert!(!super::set("1280x")); assert!(!super::set("")); }
}
