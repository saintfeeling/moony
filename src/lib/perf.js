// Session numbers, boost before/after and plain lag reasons. Samples are [seconds, ping, cpu%, ram%] (ping -1 = no reply).
const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
const col = (samples, i) => samples.map((s) => s[i]).filter((v) => v != null && v >= 0);

export function sessionStats(samples = []) {
  const p = col(samples, 1), c = col(samples, 2), r = col(samples, 3);
  const lost = samples.filter((s) => s[1] === -1).length;
  return { ping: avg(p), pingMax: p.length ? Math.max(...p) : null, spikes: p.filter((v) => v > 250).length, cpu: avg(c), cpuHigh: c.filter((v) => v >= 95).length, ram: avg(r), lost, n: samples.length };
}

const place = (r) => (r ? r.city || r.region || r.country || null : null);

// Plain reasons for a laggy session, worst first. Empty when the session ran fine.
export function lagReasons(session) {
  const s = sessionStats(session?.samples);
  if (!s.n) return [];
  const out = [];
  const where = place(session.region);
  if (s.ping != null && s.ping > 150) out.push(`High ping${where ? ` to ${where}` : ""}: ${s.ping} ms on average. A closer server feels much better.`);
  else if (s.spikes >= 3) out.push(`Ping jumped over 250 ms ${s.spikes} times${where ? ` on the way to ${where}` : ""}. Downloads or streams on your network are the usual cause.`);
  if (s.lost / s.n > 0.1) out.push("Your connection dropped replies often. Wi-Fi is the usual cause, so try a cable.");
  if (s.cpuHigh / s.n > 0.2) out.push(`CPU at 100% for ${Math.round((s.cpuHigh / s.n) * 100)}% of the session. Close heavy apps or lower Roblox's graphics.`);
  else if (s.cpu != null && s.cpu > 85) out.push(`CPU was busy (${s.cpu}% on average). Cap your FPS or lower graphics quality.`);
  if (s.ram != null && s.ram > 90) out.push(`Memory almost full (${s.ram}%). Close browser tabs and other apps while you play.`);
  return out;
}

// The same game played with Boost against without it. Null until both exist.
export function boostCompare(sessions, sel) {
  if (!sel) return null;
  const pool = sessions.filter((x) => x !== sel && x.boost !== sel.boost);
  const same = pool.filter((x) => x.u && x.u === sel.u);
  const other = same.length ? same : pool;
  if (!other.length) return null;
  const merged = sessionStats(other.flatMap((x) => x.samples));
  const mine = sessionStats(sel.samples);
  const [on, off] = sel.boost ? [mine, merged] : [merged, mine];
  return { on, off, sameGame: !!same.length, count: other.length };
}
