// Moony Wrapped: a recap built only from the play sessions Moony logged ({ u, start, end } in playtime.sessions).
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function range(kind, n = new Date()) {
  if (kind === "month") return { from: new Date(n.getFullYear(), n.getMonth(), 1), to: n, label: `${MONTHS[n.getMonth()]} ${n.getFullYear()}` };
  if (kind === "last") { const a = new Date(n.getFullYear(), n.getMonth() - 1, 1); return { from: a, to: new Date(n.getFullYear(), n.getMonth(), 1), label: `${MONTHS[a.getMonth()]} ${a.getFullYear()}` }; }
  return { from: new Date(n.getFullYear(), 0, 1), to: n, label: `${n.getFullYear()}` };
}

const localDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function compute(playtime, kind, cleanName = (s) => s, now = new Date()) {
  const { from, to, label } = range(kind, now);
  const a = from.getTime(), b = to.getTime();
  const per = {}, days = {}, hours = new Array(24).fill(0), weekdays = new Array(7).fill(0);
  let total = 0, longest = null, count = 0;
  for (const s of playtime?.sessions || []) {
    const st = Math.max(s.start, a), en = Math.min(s.end, b);
    if (en <= st) continue;
    const secs = (en - st) / 1000;
    total += secs; count++;
    per[s.u] = (per[s.u] || 0) + secs;
    const d = localDay(st);
    days[d] = (days[d] || 0) + secs;
    hours[new Date(st).getHours()] += secs;
    weekdays[new Date(st).getDay()] += secs;
    if (!longest || secs > longest.secs) longest = { secs, u: s.u };
  }
  const name = (u) => cleanName(playtime?.games?.[u]?.name || "A Roblox game");
  const top = Object.entries(per).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([u, secs]) => ({ u, secs, name: name(u), icon: playtime?.games?.[u]?.icon }));
  const best = Object.entries(days).sort((x, y) => y[1] - x[1])[0];
  const keys = Object.keys(days).sort();
  let streak = 0, run = 0, prev = null;
  for (const k of keys) {
    const t = new Date(`${k}T12:00:00`).getTime(); // noon: DST days are 23/25 h long
    run = prev != null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run); prev = t;
  }
  const peak = total ? hours.indexOf(Math.max(...hours)) : -1;
  const vibe = peak < 0 ? "" : peak >= 22 || peak < 5 ? "Night owl" : peak < 12 ? "Early bird" : peak < 18 ? "Afternoon grinder" : "Evening gamer";
  const wd = total ? weekdays.indexOf(Math.max(...weekdays)) : -1;
  return {
    label, total, count, top, games: Object.keys(per).length,
    longest: longest && { ...longest, name: name(longest.u) },
    bestDay: best && { day: best[0], secs: best[1] },
    streak, vibe, peak, hours, daysPlayed: keys.length,
    favDay: wd >= 0 ? DAYS[wd] : "", avg: count ? total / count : 0,
  };
}

export const hrs = (s) => (s >= 3600 ? `${(s / 3600).toFixed(s >= 36000 ? 0 : 1)}h` : `${Math.max(1, Math.round(s / 60))}m`);
export const clock = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
