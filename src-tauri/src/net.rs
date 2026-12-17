use serde_json::{json, Value};

fn run(cmd: &str, args: &[&str]) -> String {
    let mut c = std::process::Command::new(cmd);
    c.args(args);
    #[cfg(windows)]
    { use std::os::windows::process::CommandExt; c.creation_flags(0x0800_0000); }
    c.output().map(|o| String::from_utf8_lossy(&o.stdout).into_owned()).unwrap_or_default()
}

// The router: the next hop of the default route.
pub fn gateway() -> Option<String> {
    let out = run("powershell", &["-NoProfile", "-NonInteractive", "-Command",
        "(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1).NextHop"]);
    let ip = out.trim().to_string();
    ip.parse::<std::net::Ipv4Addr>().ok().filter(|a| !a.is_unspecified()).map(|_| ip)
}

// One ICMP echo with Windows' ping.exe; -1 when there is no reply. ping prints "time=12ms" or "time<1ms" in
// most languages, so the number before "ms" is read rather than the words around it.
fn icmp(host: &str) -> i64 {
    let out = run("ping", &["-n", "1", "-w", "1000", host]);
    out.lines().find(|l| l.contains("TTL=") || l.contains("ttl=")).and_then(|l| {
        let i = l.find("ms")?;
        let num: String = l[..i].chars().rev().take_while(|c| c.is_ascii_digit()).collect::<Vec<_>>().into_iter().rev().collect();
        num.parse::<i64>().ok().map(|n| n.max(1))
    }).unwrap_or(-1)
}

fn valid_host(h: &str) -> bool {
    h.parse::<std::net::IpAddr>().is_ok() || (h.len() <= 253 && !h.starts_with('-') && h.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-'))
}

// count pings to a host ("router" means the default gateway), at most 30.
pub fn probe(host: &str, count: u64) -> Value {
    let host = if host == "router" { match gateway() { Some(g) => g, None => return json!({ "ok": false, "error": "No router found" }) } } else { host.to_string() };
    if !valid_host(&host) { return json!({ "ok": false, "error": "Bad host" }); }
    let samples: Vec<i64> = (0..count.clamp(1, 30)).map(|i| { if i > 0 { std::thread::sleep(std::time::Duration::from_millis(150)); } icmp(&host) }).collect();
    json!({ "ok": true, "host": host, "samples": samples })
}

#[cfg(test)]
mod tests {
    #[test]
    fn hosts() {
        assert!(super::valid_host("128.116.1.2") && super::valid_host("www.roblox.com"));
        assert!(!super::valid_host("-n 9 x") && !super::valid_host("a;b"));
    }
}
