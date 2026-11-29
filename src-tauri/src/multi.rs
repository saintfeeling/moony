// Multi-launch: Roblox lets only one player run by checking a named mutex at start.
// While Moony holds that mutex first, every new Roblox window starts normally, so two accounts can play at once.
// This only owns a Windows object; it never touches the Roblox process.
use std::sync::Mutex;

static HELD: Mutex<Option<isize>> = Mutex::new(None);

#[cfg(windows)]
pub fn set(on: bool) -> bool {
    use windows::core::w;
    use windows::Win32::Foundation::{CloseHandle, HANDLE};
    use windows::Win32::System::Threading::CreateMutexW;
    let mut held = HELD.lock().unwrap();
    match (on, *held) {
        (true, None) => {
            if let Ok(h) = unsafe { CreateMutexW(None, true, w!("ROBLOX_singletonMutex")) } { *held = Some(h.0 as isize); }
        }
        (false, Some(h)) => { unsafe { let _ = CloseHandle(HANDLE(h as _)); } *held = None; }
        _ => {}
    }
    held.is_some()
}

#[cfg(not(windows))]
pub fn set(_on: bool) -> bool { false }

pub fn get() -> bool { HELD.lock().unwrap().is_some() }
