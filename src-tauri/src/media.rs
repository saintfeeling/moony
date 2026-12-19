use serde_json::{json, Value};

fn pretty_app(id: &str) -> String {
    let base = id.split('!').next().unwrap_or(id);
    let base = base.trim_end_matches(".exe");
    let known = [("spotify", "Spotify"), ("chrome", "Chrome"), ("msedge", "Edge"), ("firefox", "Firefox"), ("zunemusic", "Media Player"), ("opera", "Opera"), ("brave", "Brave"), ("discord", "Discord"), ("vlc", "VLC"), ("applemusic", "Apple Music"), ("itunes", "iTunes"), ("tidal", "TIDAL"), ("deezer", "Deezer"), ("youtube", "YouTube")];
    let low = base.to_lowercase();
    for (k, v) in known { if low.contains(k) { return v.into(); } }
    let last = base.rsplit(|c: char| c == '.' || c == '/' || c == '\x5c').next().unwrap_or(base);
    let mut c = last.chars();
    c.next().map(|f| f.to_uppercase().collect::<String>() + c.as_str()).unwrap_or_default()
}

#[cfg(windows)]
pub fn info() -> Value {
    use windows::Media::Control::{GlobalSystemMediaTransportControlsSessionManager as Mgr, GlobalSystemMediaTransportControlsSessionPlaybackStatus as St};
    let r = (|| -> windows::core::Result<Value> {
        let m = Mgr::RequestAsync()?.get()?;
        let s = m.GetCurrentSession()?;
        let p = s.TryGetMediaPropertiesAsync()?.get()?;
        let pb = s.GetPlaybackInfo()?;
        let playing = pb.PlaybackStatus()? == St::Playing;
        let shuffle = pb.IsShuffleActive().and_then(|v| v.Value()).ok();
        let repeat = pb.AutoRepeatMode().and_then(|v| v.Value()).ok().map(|m| m.0); // 0 off, 1 track, 2 list
        // Position as of the app's last update; the overlay adds the time since then while playing.
        let tl = s.GetTimelineProperties()?;
        let pos = tl.Position().map(|t| t.Duration / 10_000).unwrap_or(0);
        let len = tl.EndTime().map(|t| t.Duration / 10_000).unwrap_or(0);
        let at = tl.LastUpdatedTime().map(|t| t.UniversalTime / 10_000 - 11_644_473_600_000).unwrap_or(0);
        let title = p.Title()?.to_string();
        if title.is_empty() { return Ok(Value::Null); }
        let artist = p.Artist()?.to_string();
        let art = art_for(&p, &format!("{title}\u{1}{artist}"));
        Ok(json!({ "title": title, "artist": artist, "app": pretty_app(&s.SourceAppUserModelId()?.to_string()), "playing": playing, "art": art, "pos": pos, "len": len, "at": at, "shuffle": shuffle, "repeat": repeat }))
    })();
    r.unwrap_or(Value::Null)
}
#[cfg(not(windows))]
pub fn info() -> Value { Value::Null }

/// Album art as a data URL, read once per song (the info poll runs every 2 s).
#[cfg(windows)]
fn art_for(p: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionMediaProperties, key: &str) -> Option<String> {
    use std::sync::Mutex;
    use windows::Storage::Streams::{DataReader, InputStreamOptions};
    static CACHE: Mutex<Option<(String, Option<String>)>> = Mutex::new(None);
    if let Some((k, v)) = CACHE.lock().ok()?.as_ref() { if k == key { return v.clone(); } }
    let read = || -> windows::core::Result<String> {
        let s = p.Thumbnail()?.OpenReadAsync()?.get()?;
        let n = s.Size()? as u32;
        if n == 0 || n > 4_000_000 { return Err(windows::core::Error::empty()); }
        let r = DataReader::CreateDataReader(&s)?;
        r.SetInputStreamOptions(InputStreamOptions::ReadAhead)?;
        r.LoadAsync(n)?.get()?;
        let mut buf = vec![0u8; n as usize];
        r.ReadBytes(&mut buf)?;
        let mime = s.ContentType().map(|c| c.to_string()).unwrap_or_default();
        use base64::Engine;
        Ok(format!("data:{};base64,{}", if mime.is_empty() { "image/png".into() } else { mime }, base64::engine::general_purpose::STANDARD.encode(buf)))
    };
    let v = read().ok();
    *CACHE.lock().ok()? = Some((key.to_string(), v.clone()));
    v
}

/// Play/pause, next or previous on whatever app Windows says is playing (Spotify, a browser tab with YouTube, ...).
#[cfg(windows)]
pub fn control(action: &str) -> bool {
    use windows::Media::Control::GlobalSystemMediaTransportControlsSessionManager as Mgr;
    (|| -> windows::core::Result<bool> {
        let s = Mgr::RequestAsync()?.get()?.GetCurrentSession()?;
        Ok(match action {
            "toggle" => s.TryTogglePlayPauseAsync()?.get()?,
            "next" => s.TrySkipNextAsync()?.get()?,
            "prev" => s.TrySkipPreviousAsync()?.get()?,
            "shuffle" => { let on = s.GetPlaybackInfo()?.IsShuffleActive().and_then(|v| v.Value()).unwrap_or(false); s.TryChangeShuffleActiveAsync(!on)?.get()? }
            "repeat" => {
                use windows::Media::MediaPlaybackAutoRepeatMode as R;
                let cur = s.GetPlaybackInfo()?.AutoRepeatMode().and_then(|v| v.Value()).unwrap_or(R::None);
                s.TryChangeAutoRepeatModeAsync(if cur == R::None { R::List } else if cur == R::List { R::Track } else { R::None })?.get()?
            }
            _ => false,
        })
    })().unwrap_or(false)
}
#[cfg(not(windows))]
pub fn control(_: &str) -> bool { false }

#[cfg(windows)]
pub fn level() -> f32 {
    use windows::Win32::Media::Audio::{eConsole, eRender, IMMDeviceEnumerator, MMDeviceEnumerator};
    use windows::Win32::Media::Audio::Endpoints::IAudioMeterInformation;
    use windows::Win32::System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_ALL, COINIT_MULTITHREADED};
    thread_local! { static METER: std::cell::RefCell<Option<IAudioMeterInformation>> = const { std::cell::RefCell::new(None) }; }
    METER.with(|m| unsafe {
        if m.borrow().is_none() {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
            let made = (|| -> windows::core::Result<IAudioMeterInformation> {
                let e: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
                let d = e.GetDefaultAudioEndpoint(eRender, eConsole)?;
                d.Activate(CLSCTX_ALL, None)
            })();
            *m.borrow_mut() = made.ok();
        }
        m.borrow().as_ref().and_then(|x| x.GetPeakValue().ok()).unwrap_or(0.0)
    })
}
#[cfg(not(windows))]
pub fn level() -> f32 { 0.0 }
