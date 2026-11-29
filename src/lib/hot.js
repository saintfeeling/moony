// "Hot" = a game's player count is up 50%+ on what Moony saw for it 2–36 hours ago.
export function hotCheck(snap, g, now = Date.now()) {
  const id = g?.universeId, n = g?.playing;
  if (!id || !(n > 0)) return { hot: false, changed: false };
  const s = snap[id];
  if (!s || now - s.at > 36 * 36e5) { snap[id] = { n, at: now }; return { hot: false, changed: true }; }
  return { hot: now - s.at > 2 * 36e5 && n >= 2000 && n / s.n >= 1.5, changed: false };
}

const KEY = "moony:playSnap";
let snap = null, timer;
export function isHot(g) {
  if (!snap) { try { snap = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { snap = {}; } }
  const r = hotCheck(snap, g);
  if (r.changed) { clearTimeout(timer); timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(snap)); } catch { /* storage full or blocked */ } }, 1500); }
  return r.hot;
}
