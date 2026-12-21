// One-click clean-up: Roblox's logs and caches. Roblox rebuilds all of these on its own.
use serde_json::{json, Value};
use std::path::{Path, PathBuf};

fn targets() -> Vec<(&'static str, PathBuf)> {
    let local = dirs::data_local_dir().unwrap_or_default().join("Roblox");
    vec![
        ("Logs", local.join("logs")),
        ("Download cache", std::env::temp_dir().join("Roblox")),
        ("Asset cache", local.join("rbx-storage")),
    ]
}

fn size(p: &Path) -> u64 {
    let Ok(rd) = std::fs::read_dir(p) else { return 0 };
    rd.flatten().map(|e| match e.file_type() { Ok(t) if t.is_dir() => size(&e.path()), _ => e.metadata().map(|m| m.len()).unwrap_or(0) }).sum()
}

// Deletes what it can; files Roblox has open stay and are counted as skipped.
fn wipe(p: &Path, freed: &mut u64, skipped: &mut u64) {
    let Ok(rd) = std::fs::read_dir(p) else { return };
    for e in rd.flatten() {
        let path = e.path();
        if e.file_type().map(|t| t.is_dir()).unwrap_or(false) { wipe(&path, freed, skipped); let _ = std::fs::remove_dir(&path); continue; }
        let n = e.metadata().map(|m| m.len()).unwrap_or(0);
        if std::fs::remove_file(&path).is_ok() { *freed += n } else { *skipped += 1 }
    }
}

pub fn scan() -> Value {
    json!(targets().into_iter().map(|(name, p)| json!({ "name": name, "bytes": size(&p) })).collect::<Vec<_>>())
}

pub fn run() -> Value {
    let (mut freed, mut skipped) = (0u64, 0u64);
    for (_, p) in targets() { wipe(&p, &mut freed, &mut skipped); }
    json!({ "freed": freed, "skipped": skipped })
}

#[cfg(test)]
mod tests {
    #[test]
    fn wipes_and_counts() {
        let d = std::env::temp_dir().join("moony-clean-test");
        std::fs::create_dir_all(d.join("sub")).unwrap();
        std::fs::write(d.join("a.log"), b"12345").unwrap();
        std::fs::write(d.join("sub").join("b"), b"123").unwrap();
        assert_eq!(super::size(&d), 8);
        let (mut f, mut s) = (0, 0);
        super::wipe(&d, &mut f, &mut s);
        assert_eq!((f, s, super::size(&d)), (8, 0, 0));
        let _ = std::fs::remove_dir_all(&d);
    }
}
