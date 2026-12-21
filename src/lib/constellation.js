// Constellation: the opt-in directory of Moony players on the moony-bot worker.
// What's sent: achievement ids, member-since date and (only if you tick it) your top game. Never names, avatars,
// playtime, servers, friends or settings; the directory shows names and avatars by asking Roblox for them by id.
import { ACHIEVEMENT_IDS } from "./achievements.js";
import { workerFetch } from "./workerFetch.js";

export const CST_URL = "https://moony-bot.exodus-apez.workers.dev/constellation";
const KEY = "moony:constellationKey";

function secret() {
  let k = localStorage.getItem(KEY);
  if (!k) { k = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", ""); localStorage.setItem(KEY, k); }
  return k;
}

/** The exact profile that leaves this PC. Pure, so it can be tested. */
export function buildProfile({ unlocked = {}, playtime = {}, showTopGame = false }) {
  const achievements = ACHIEVEMENT_IDS.filter((id) => unlocked[id]);
  const starts = (playtime.sessions || []).map((s) => s.start).filter(Number.isFinite);
  const first = starts.length ? Math.min(...starts) : Date.now();
  let topGame = null;
  if (showTopGame) {
    const [u, g] = Object.entries(playtime.games || {}).sort((a, b) => (b[1]?.seconds || 0) - (a[1]?.seconds || 0))[0] || [];
    if (u && g?.name && g.seconds > 0) topGame = { universeId: Number(u), placeId: g.placeId || null, name: String(g.name).slice(0, 80) };
  }
  return { achievements, showTopGame: !!topGame, topGame, since: new Date(first).toISOString().slice(0, 10) };
}

const MESSAGES = { 403: "Another PC already put this Roblox account in Constellation.", 429: "Saved a moment ago. It updates again in a minute.", 413: "That profile is too big." };
async function call(path, init = {}) {
  const r = await workerFetch(CST_URL + path, { ...init, headers: { "content-type": "application/json", ...(init.method && init.method !== "GET" ? { "x-constellation-secret": secret() } : {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(MESSAGES[r.status] || (r.status === 404 ? "Not in Constellation" : "Constellation didn't answer. Try again later.")); e.status = r.status; throw e; }
  return j;
}

export const joinConstellation = (userId, profile) => call(`/${Number(userId)}`, { method: "PUT", body: JSON.stringify(profile) });
export const leaveConstellation = (userId) => call(`/${Number(userId)}`, { method: "DELETE" });
export const listConstellation = (cursor = "", sort = "most") => call(`?sort=${sort}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
export const getPlayer = (userId) => call(`/${Number(userId)}`);
