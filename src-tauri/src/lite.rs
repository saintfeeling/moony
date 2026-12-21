// Lightweight mode: while a game runs, Moony hides to the tray and asks WebView2 to drop as much
// memory as it can (MemoryUsageTargetLevel Low). When the game ends it comes back at normal level.
use tauri::Manager;

pub fn set(app: &tauri::AppHandle, on: bool) -> bool {
    let Some(w) = app.get_webview_window("main") else { return false };
    if on { let _ = w.hide(); }
    let _ = w.with_webview(move |wv| {
        #[cfg(windows)]
        unsafe {
            use webview2_com::Microsoft::Web::WebView2::Win32::{ICoreWebView2_19, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL};
            use windows_core::Interface;
            // Older WebView2 runtimes lack ICoreWebView2_19: then only the hide applies.
            if let Ok(core) = wv.controller().CoreWebView2() {
                if let Ok(c19) = core.cast::<ICoreWebView2_19>() {
                    let _ = c19.SetMemoryUsageTargetLevel(if on { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW } else { COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL });
                }
            }
        }
    });
    if !on { let _ = w.show(); let _ = w.unminimize(); }
    crate::sync_visible(app);
    true
}
