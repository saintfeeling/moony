// Game codes from the well-known code sites (Roblox Den, Beebom). Fetched here, not in the page, to avoid CORS.
// Only codes a site lists as active are kept; nothing is ever made up. Results are cached 6 hours per game.
use once_cell::sync::Lazy;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

#[derive(Clone, Debug, PartialEq)]
pub struct Code { pub code: String, pub reward: String, pub source: &'static str }

/// "[UPD] Grow a Garden 🌶️" -> "grow-a-garden"
pub fn slug(name: &str) -> String {
    let mut out = String::new();
    let mut depth = 0i32;
    for c in name.chars() {
        match c {
            '[' | '(' => depth += 1,
            ']' | ')' => depth = (depth - 1).max(0),
            _ if depth > 0 => {}
            c if c.is_ascii_alphanumeric() => out.push(c.to_ascii_lowercase()),
            '\'' | '’' => {}
            _ => if !out.ends_with('-') && !out.is_empty() { out.push('-') },
        }
    }
    out.trim_matches('-').to_string()
}

fn strip_tags(s: &str) -> String {
    let mut out = String::new();
    let mut tag = false;
    for c in s.chars() { match c { '<' => tag = true, '>' => tag = false, _ if !tag => out.push(c), _ => {} } }
    let out = out.replace("&amp;", "&").replace("&#8217;", "'").replace("&#039;", "'").replace("&quot;", "\"").replace("&nbsp;", " ").replace("&#8211;", "-").replace("&#8212;", "-");
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn attr<'a>(s: &'a str, name: &str) -> Option<&'a str> {
    let key = format!("{name}=\"");
    let i = s.find(&key)? + key.len();
    Some(&s[i..i + s[i..].find('"')?])
}

fn valid(code: &str) -> bool { !code.is_empty() && code.len() <= 40 && !code.contains(' ') }

/// Roblox Den: each table row carries data-code-status; only "active" rows count ("check" is unverified).
pub fn parse_robloxden(html: &str) -> Vec<Code> {
    let mut out = Vec::new();
    for row in html.split("<tr").skip(1) {
        let row = row.split("</tr>").next().unwrap_or_default();
        if attr(row, "data-code-status") != Some("active") { continue; }
        let Some(code) = attr(row, "data-copy").map(strip_tags) else { continue };
        let tds: Vec<&str> = row.split("<td").skip(1).collect();
        let reward = tds.get(1).map(|t| strip_tags(&format!("<td{t}"))).unwrap_or_default();
        let reward = reward.trim_start_matches("This code credits your account with ").trim_end_matches('.').to_string();
        if valid(&code) { out.push(Code { code, reward, source: "Roblox Den" }); }
    }
    out
}

/// Beebom: the active list is everything after the first "... Codes" heading and before the "Expired" heading,
/// as a two-column table or a list of "<strong>CODE</strong>: reward".
pub fn parse_beebom(html: &str) -> Vec<Code> {
    let lower = html.to_ascii_lowercase();
    // (position after the heading, heading text) for every h2/h3
    let mut heads = Vec::new();
    let mut at = 0;
    while let Some(i) = lower[at..].find("<h") {
        let i = at + i;
        at = i + 2;
        let lvl = lower.as_bytes().get(i + 2).copied();
        if lvl != Some(b'2') && lvl != Some(b'3') { continue; }
        let Some(e) = lower[i..].find("</h").map(|e| i + e) else { break };
        heads.push((i, e, lvl == Some(b'2'), strip_tags(&lower[i..e])));
    }
    let Some(k) = heads.iter().position(|h| h.2 && h.3.contains("codes") && !h.3.contains("expired") && !h.3.contains("redeem")) else { return vec![] };
    let start = heads[k].1;
    let end = heads[k + 1..].iter().find(|h| h.2 || h.3.contains("expired")).map(|h| h.0).unwrap_or(lower.len());
    let sec = &html[start..end];
    let mut out = Vec::new();
    for row in sec.split("<tr").skip(1) {
        let row = row.split("</tr>").next().unwrap_or_default();
        if row.contains("<th") { continue; }
        let tds: Vec<String> = row.split("<td").skip(1).map(|t| strip_tags(&format!("<td{t}"))).collect();
        if tds.len() >= 2 && valid(&tds[0]) { out.push(Code { code: tds[0].clone(), reward: tds[1].clone(), source: "Beebom" }); }
    }
    for li in sec.split("<li").skip(1) {
        let li = li.split("</li>").next().unwrap_or_default();
        let Some(s) = li.find("<strong>") else { continue };
        let Some(e) = li[s..].find("</strong>") else { continue };
        let code = strip_tags(&li[s + 8..s + e]);
        let rest = li[s + e + 9..].split("<button").next().unwrap_or_default();
        let reward = strip_tags(rest).trim_start_matches([':', '-', ' ']).to_string();
        if valid(&code) { out.push(Code { code, reward, source: "Beebom" }); }
    }
    out
}

/// codes.json first, then sites in order; one entry per code (case-insensitive), first reward wins.
pub fn merge(lists: Vec<Vec<Code>>) -> Vec<Code> {
    let mut seen = std::collections::HashSet::new();
    let mut out = Vec::new();
    for c in lists.into_iter().flatten() { if seen.insert(c.code.to_ascii_lowercase()) { out.push(c); } }
    out
}

static CLIENT: Lazy<reqwest::Client> = Lazy::new(|| {
    reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36")
        .timeout(Duration::from_secs(10))
        .build()
        .expect("http client")
});
static CACHE: Lazy<Mutex<HashMap<String, (Instant, Vec<Code>)>>> = Lazy::new(|| Mutex::new(HashMap::new()));
const TTL: Duration = Duration::from_secs(6 * 3600);

async fn get(url: &str) -> Option<String> {
    let r = CLIENT.get(url).send().await.ok()?;
    if !r.status().is_success() { return None; }
    r.text().await.ok()
}

pub async fn fetch(name: &str) -> Vec<Code> {
    let s = slug(name);
    if s.is_empty() { return vec![]; }
    if let Some((t, v)) = CACHE.lock().unwrap().get(&s) { if t.elapsed() < TTL { return v.clone(); } }
    let den = async { get(&format!("https://robloxden.com/game-codes/{s}")).await.map(|h| parse_robloxden(&h)).unwrap_or_default() };
    let bee = async {
        for u in [format!("https://beebom.com/roblox-{s}-codes/"), format!("https://beebom.com/{s}-codes/")] {
            if let Some(h) = get(&u).await { let v = parse_beebom(&h); if !v.is_empty() { return v; } }
        }
        vec![]
    };
    let (a, b) = tokio::join!(den, bee);
    let v = merge(vec![a, b]);
    CACHE.lock().unwrap().insert(s, (Instant::now(), v.clone()));
    v
}

pub fn to_json(v: &[Code]) -> Value { json!(v.iter().map(|c| json!({ "code": c.code, "reward": c.reward, "source": c.source })).collect::<Vec<_>>()) }

// In-game frame: a small always-on-top window in the top-right corner of the screen. It never takes focus,
// so Roblox keeps the keyboard; its own buttons (Copy, close) are the only things in it.
const W: f64 = 340.0;
const H: f64 = 420.0;
pub fn show(app: &tauri::AppHandle, payload: Value) -> Result<Value, String> {
    let w = match app.get_webview_window("codes") {
        Some(w) => w,
        None => WebviewWindowBuilder::new(app, "codes", WebviewUrl::App("codes.html".into()))
            .title("Moony codes").decorations(false).transparent(true).shadow(false).resizable(false)
            .focused(false).skip_taskbar(true).always_on_top(true).visible(false).inner_size(W, H)
            .build().map_err(|e| e.to_string())?,
    };
    if let Ok(Some(m)) = w.primary_monitor() {
        let s = m.scale_factor();
        let (mw, mx, my) = (m.size().width as f64 / s, m.position().x as f64 / s, m.position().y as f64 / s);
        let _ = w.set_position(tauri::LogicalPosition::new(mx + mw - W - 16.0, my + 16.0));
    }
    let _ = w.show();
    // The page may still be loading the first time; send twice so it is not missed.
    let _ = app.emit_to("codes", "codes:show", payload.clone());
    let app2 = app.clone();
    tauri::async_runtime::spawn(async move { tokio::time::sleep(Duration::from_millis(900)).await; let _ = app2.emit_to("codes", "codes:show", payload); });
    Ok(json!(true))
}
pub fn hide(app: &tauri::AppHandle) { if let Some(w) = app.get_webview_window("codes") { let _ = w.hide(); } }

#[cfg(test)]
mod tests {
    use super::*;
    const DEN: &str = include_str!("../tests/codes/robloxden.html");
    const BEE_TABLE: &str = include_str!("../tests/codes/beebom-table.html");
    const BEE_LIST: &str = include_str!("../tests/codes/beebom-list.html");

    #[test]
    fn slugs() {
        assert_eq!(slug("[UPD] Grow a Garden 🌶️"), "grow-a-garden");
        assert_eq!(slug("Blox Fruits"), "blox-fruits");
        assert_eq!(slug("Steal a Brainrot (NEW)"), "steal-a-brainrot");
        assert_eq!(slug("Jailbreak's World"), "jailbreaks-world");
    }
    #[test]
    fn robloxden_keeps_only_active() {
        let v = parse_robloxden(DEN);
        assert_eq!(v.iter().map(|c| c.code.as_str()).collect::<Vec<_>>(), ["EASTEREXP", "Chandler"]);
        assert_eq!(v[0].reward, "2x Experience (20 Minutes)");
    }
    #[test]
    fn beebom_table_stops_at_expired() {
        let v = parse_beebom(BEE_TABLE);
        assert_eq!(v.iter().map(|c| c.code.as_str()).collect::<Vec<_>>(), ["EASTEREXP", "KITT_RESET"]);
        assert_eq!(v[1].reward, "Free Stat Refund");
    }
    #[test]
    fn beebom_list() {
        let v = parse_beebom(BEE_LIST);
        assert_eq!(v.len(), 2);
        assert_eq!(v[0], Code { code: "RDCAward".into(), reward: "Redeem for 1x RDC Award cosmetic".into(), source: "Beebom" });
    }
    #[test]
    fn nothing_parses_means_empty() {
        assert!(parse_beebom("<html><h2>Hello</h2></html>").is_empty());
        assert!(parse_robloxden("<table><tr><td>x</td></tr></table>").is_empty());
    }
    #[test]
    fn merge_dedupes_first_wins() {
        let a = vec![Code { code: "ABC".into(), reward: "mine".into(), source: "Moony" }];
        let b = vec![Code { code: "abc".into(), reward: "theirs".into(), source: "Beebom" }, Code { code: "XYZ".into(), reward: "".into(), source: "Beebom" }];
        let m = merge(vec![a, b]);
        assert_eq!(m.len(), 2);
        assert_eq!(m[0].reward, "mine");
    }

    // Live check against the real sites: cargo test live_sites -- --ignored --nocapture
    #[tokio::test]
    #[ignore]
    async fn live_sites() {
        for g in ["Blox Fruits", "Grow a Garden", "Steal a Brainrot"] {
            let s = slug(g);
            let den = get(&format!("https://robloxden.com/game-codes/{s}")).await.map(|h| parse_robloxden(&h).len());
            let bee = match get(&format!("https://beebom.com/roblox-{s}-codes/")).await { Some(h) => Some(parse_beebom(&h).len()), None => get(&format!("https://beebom.com/{s}-codes/")).await.map(|h| parse_beebom(&h).len()) };
            println!("{g}: Roblox Den {den:?}, Beebom {bee:?}, merged {}", fetch(g).await.len());
        }
    }
}
