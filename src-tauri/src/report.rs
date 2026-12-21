// Bug report with logs: the message plus the end of the latest Roblox log and Moony's own log, sent as files.
use serde_json::{json, Value};
use std::path::Path;

const TAIL: u64 = 400 * 1024;

fn tail(p: &Path) -> Option<Vec<u8>> {
    use std::io::{Read, Seek, SeekFrom};
    let mut f = std::fs::File::open(p).ok()?;
    let len = f.metadata().ok()?.len();
    f.seek(SeekFrom::Start(len.saturating_sub(TAIL))).ok()?;
    let mut buf = Vec::new();
    f.read_to_end(&mut buf).ok()?;
    Some(buf)
}

fn roblox_log() -> Option<std::path::PathBuf> {
    let dir = dirs::data_local_dir()?.join("Roblox").join("logs");
    std::fs::read_dir(dir).ok()?.flatten()
        .filter(|e| { let n = e.file_name().to_string_lossy().to_string(); n.ends_with(".log") && n.contains("_Player_") })
        .max_by_key(|e| e.metadata().and_then(|m| m.modified()).ok())
        .map(|e| e.path())
}

pub async fn send(hook: &str, version: &str, moony_log: &Path, p: &Value) -> Result<Value, String> {
    let text: String = p["text"].as_str().unwrap_or_default().replace("@everyone", "@\u{200b}everyone").replace("@here", "@\u{200b}here").chars().take(1500).collect();
    if text.trim().is_empty() { return Err("Write what happened first.".into()); }
    static LAST: std::sync::Mutex<Option<std::time::Instant>> = std::sync::Mutex::new(None);
    { let mut l = LAST.lock().unwrap(); if l.map(|t| t.elapsed().as_secs() < 60).unwrap_or(false) { return Err("You just sent a report. Wait a minute before sending another.".into()); } *l = Some(std::time::Instant::now()); }
    let files: Vec<(&str, Vec<u8>)> = [("roblox.log", roblox_log().and_then(|f| tail(&f))), ("moony.log", tail(moony_log))]
        .into_iter().filter_map(|(n, b)| b.filter(|b| !b.is_empty()).map(|b| (n, b))).collect();
    let names: Vec<&str> = files.iter().map(|(n, _)| *n).collect();
    let payload = json!({ "username": "Moony Feedback", "allowed_mentions": { "parse": [] }, "embeds": [{ "title": "🐛 Bug with logs", "description": text, "color": 0x8b7dff, "footer": { "text": format!("Moony {version} · {}", if names.is_empty() { "no logs found".to_string() } else { names.join(", ") }) } }] });
    let mut form = reqwest::multipart::Form::new().text("payload_json", payload.to_string());
    for (i, (n, b)) in files.into_iter().enumerate() {
        form = form.part(format!("files[{i}]"), reqwest::multipart::Part::bytes(b).file_name(n).mime_str("text/plain").map_err(|e| e.to_string())?);
    }
    let r = reqwest::Client::new().post(hook).multipart(form).send().await.map_err(|e| e.to_string())?;
    if !r.status().is_success() { return Err("Couldn't send the report. Try again later.".into()); }
    Ok(json!({ "files": names }))
}

#[cfg(test)]
mod tests {
    #[test]
    fn tail_keeps_the_end() {
        let p = std::env::temp_dir().join("moony-tail-test.log");
        std::fs::write(&p, vec![b'a'; (super::TAIL + 10) as usize]).unwrap();
        assert_eq!(super::tail(&p).unwrap().len() as u64, super::TAIL);
        let _ = std::fs::remove_file(&p);
    }
}
