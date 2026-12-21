// Auto-best settings: per game, which Tune setup (tweak values, FPS cap included) ran with the lowest CPU and ping.
// Only measured sessions count; nothing is guessed. A setup needs real samples before it can win.
import { PRESETS, TWEAKS, byId, presetOn, readTweak, resetTweaks, writeTweak, label } from "./tweaks.js";
import { sessionStats } from "./perf.js";

const DEFAULT_OF = (t) => (t.kind === "toggle" ? false : "default");

/** What Tune had set when a session started: every tweak's value, plus the preset name if one matches exactly. */
export function setupOf(flags = {}) {
  const values = {};
  for (const t of TWEAKS) { const v = readTweak(t, flags); if (v !== DEFAULT_OF(t)) values[t.id] = v; }
  const preset = PRESETS.find((p) => presetOn(p, flags))?.id || (Object.keys(values).length ? "custom" : "default");
  return { preset, values };
}

export const setupKey = (s) => (s ? Object.keys(s.values || {}).sort().map((k) => `${k}=${s.values[k]}`).join(";") || "default" : null);

export function setupName(s) {
  if (!s) return "";
  const p = PRESETS.find((x) => x.id === s.preset);
  const fps = s.values?.fps ? label(byId.fps, s.values.fps) : "60";
  if (p) return `${p.name} preset`;
  if (!Object.keys(s.values || {}).length) return "Roblox defaults";
  const n = Object.keys(s.values).length;
  return `Your tweaks (${n}), FPS cap ${fps}`;
}

/** Flags with this setup written over them; tweaks Moony can't rebuild ("custom" values) are left alone. */
export function applySetup(s, flags = {}) {
  const keep = TWEAKS.filter((t) => s.values?.[t.id] === "custom");
  let out = resetTweaks(TWEAKS.filter((t) => !keep.includes(t)), flags);
  for (const [id, v] of Object.entries(s.values || {})) if (byId[id] && v !== "custom") out = writeTweak(byId[id], out, v);
  return out;
}

/** One small record per finished session, kept longer than the raw samples. */
export function summarize(session) {
  const st = sessionStats(session.samples || []);
  return { u: session.u, setup: session.setup || null, cpu: st.cpu, ping: st.ping, n: st.n, end: session.end || Date.now() };
}

const MIN_SAMPLES = 6; // 30 seconds of play at one sample per 5 s

/**
 * The best measured setup for one game, compared with the one you'd otherwise use.
 * records: summaries (or raw sessions). current: the setup Tune has now (null = compare with the worst measured).
 * Null unless at least two different setups were measured for this game and the best one is really better.
 */
export function pickBest(records, u, current = null) {
  const groups = new Map();
  for (const r0 of records || []) {
    const r = r0.samples ? summarize(r0) : r0;
    if (!r.setup || String(r.u) !== String(u) || (r.n || 0) < MIN_SAMPLES || r.cpu == null) continue;
    const k = setupKey(r.setup);
    const g = groups.get(k) || { key: k, setup: r.setup, cpuSum: 0, pingSum: 0, pingN: 0, n: 0, w: 0 };
    g.cpuSum += r.cpu * r.n; g.w += r.n; g.n += 1;
    if (r.ping != null) { g.pingSum += r.ping * r.n; g.pingN += r.n; }
    groups.set(k, g);
  }
  if (groups.size < 2) return null;
  const list = [...groups.values()].map((g) => ({ key: g.key, setup: g.setup, sessions: g.n, cpu: Math.round(g.cpuSum / g.w), ping: g.pingN ? Math.round(g.pingSum / g.pingN) : null }));
  const maxCpu = Math.max(1, ...list.map((g) => g.cpu));
  const pings = list.map((g) => g.ping).filter((v) => v != null);
  const maxPing = Math.max(1, ...pings);
  const score = (g) => g.cpu / maxCpu + (g.ping != null && pings.length === list.length ? g.ping / maxPing : 0);
  list.sort((a, b) => score(a) - score(b) || a.cpu - b.cpu);
  const best = list[0];
  const curKey = current ? setupKey(current) : null;
  if (curKey === best.key) return null;
  const vs = (curKey && list.find((g) => g.key === curKey)) || list[list.length - 1];
  const cpuDrop = vs.cpu ? Math.round(((vs.cpu - best.cpu) / vs.cpu) * 100) : 0;
  const pingDrop = best.ping != null && vs.ping != null ? vs.ping - best.ping : 0;
  // Worth offering only when it clearly helps and doesn't trade one number for a much worse other.
  if (cpuDrop < 3 && pingDrop < 5) return null;
  if (cpuDrop < -5 || pingDrop < -10) return null;
  return { u, best, vs, cpuDrop, pingDrop, measured: list.length };
}

/** The short line the prompt shows, from the real numbers. */
export function gainLine(r) {
  if (!r) return "";
  if (r.cpuDrop >= 3 && r.pingDrop >= 5) return `Lower CPU by ~${r.cpuDrop}% and ping by ~${r.pingDrop} ms last time`;
  if (r.cpuDrop >= 3) return `Lower CPU by ~${r.cpuDrop}% last time`;
  return `Ping ~${r.pingDrop} ms lower last time`;
}
