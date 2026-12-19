// Codes and the news banner. Both come from news.json on the website, so a new code or banner needs no app release.
// The file holds only SHA-256 hashes of the codes: reading it does not give the codes away, they live in the Discord.
export const NEWS_FEED = "https://moonylauncher.xyz/news.json";

// Holiday themes a code unlocks. They show in Themes under "Rewards", locked until redeemed.
export const REWARD_PALETTES = [
  { id: "candycane", name: "Candy Cane", desc: "Peppermint red and mint", bg: "#1a0e13", side: "#150b0f", card: "#28161d", tx: "#fff1f3", mute: "#a88b93", ac: "#ff5a6e", ac2: "#7ff0c8" },
  { id: "gingerbread", name: "Gingerbread", desc: "Warm spice brown and icing", bg: "#1c130d", side: "#170f0a", card: "#2a1d14", tx: "#fff5ea", mute: "#a8957f", ac: "#e8a25a", ac2: "#ffe2b8" },
  { id: "evergreen", name: "Evergreen", desc: "Pine green with gold lights", bg: "#0a140f", side: "#08100c", card: "#13241b", tx: "#eefaf2", mute: "#82a090", ac: "#3fd27f", ac2: "#ffd36b" },
  { id: "cocoa", name: "Hot Cocoa", desc: "Chocolate and marshmallow pink", bg: "#17100d", side: "#120c0a", card: "#251a15", tx: "#fff3ee", mute: "#a69088", ac: "#d9966a", ac2: "#ff9ec7" },
  { id: "polar", name: "Polar Night", desc: "Deep night blue with violet light", bg: "#0b0f22", side: "#090c1c", card: "#141a35", tx: "#eef1ff", mute: "#8c93b8", ac: "#7aa8ff", ac2: "#c58bff" },
  { id: "silver", name: "Silver Bells", desc: "Cool silver on midnight", bg: "#101218", side: "#0c0e13", card: "#1a1d26", tx: "#f3f5fa", mute: "#8e94a6", ac: "#dfe6f2", ac2: "#9fb4d8" },
  { id: "moonygold", name: "Moony Gold", desc: "The Christmas Day secret: gold and pink", bg: "#120f1c", side: "#0e0c17", card: "#1e192d", tx: "#fff8ec", mute: "#a39cb4", ac: "#ffd36b", ac2: "#ff8fd1" },
].map((p) => ({ ...p, group: "Rewards", glow: true, sound: "sparkle", reward: true }));
export const rewardName = (id) => REWARD_PALETTES.find((p) => p.id === id)?.name || id;

// Local calendar day, "2026-12-19", so a code's day matches the user's own clock.
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const normalize = (code) => String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export async function hashCode(code) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("moony:" + normalize(code)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

let cache = null;
export async function loadNews(force = false) {
  if (cache && !force && Date.now() - cache.at < 10 * 60e3) return cache.data;
  const r = await fetch(NEWS_FEED + "?t=" + Math.floor(Date.now() / 6e5), { cache: "no-store" });
  if (!r.ok) throw new Error("news " + r.status);
  const data = await r.json();
  cache = { at: Date.now(), data };
  return data;
}

// Checks a code against news.json. Returns { ok, item } or { ok: false, reason } with a sentence for the user.
export async function redeem(code, unlocked = []) {
  if (normalize(code).length < 4) return { ok: false, reason: "Type the code from the Discord first." };
  let news;
  try { news = await loadNews(true); } catch { return { ok: false, reason: "Couldn't check codes right now. Check your internet and try again." }; }
  const h = await hashCode(code), day = today();
  const hit = (news.codes || []).find((c) => c.hash === h);
  if (!hit || !REWARD_PALETTES.some((p) => p.id === hit.item)) return { ok: false, reason: "That code doesn't exist. Check the spelling in the Discord." };
  if (unlocked.includes(hit.item)) return { ok: false, reason: `You already have ${rewardName(hit.item)}.` };
  if (hit.from && day < hit.from) return { ok: false, reason: "That code isn't live yet. Come back on its day." };
  if (hit.until && day > hit.until) return { ok: false, reason: "That code has expired. Watch the Discord for the next one." };
  return { ok: true, item: hit.item };
}

// The advent row: one entry per day, with what the user can see about it today.
export function adventDays(news, unlocked = []) {
  const day = today();
  return (news?.advent || []).map((a) => {
    const have = unlocked.includes(a.item);
    const state = have ? "have" : a.date === day ? "today" : a.date < day ? "missed" : a.date === nextDay(day) ? "next" : "locked";
    return { ...a, state, name: state === "locked" ? null : rewardName(a.item) };
  });
}
const nextDay = (d) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + 1); return today(x); };

// Self-check: normalising keeps codes forgiving about case, spaces and dashes.
console.assert(normalize(" moon-advent 19 ") === "MOONADVENT19", "rewards: normalize");
