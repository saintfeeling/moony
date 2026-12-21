// Moony achievements. Every one is earned from data Moony logged on this PC: play sessions, the perf log,
// recent servers and the small counters in counters.js. Nothing is granted for free and nothing is estimated.

export const TIERS = ["bronze", "silver", "gold", "moon"];
export const TIER_NAME = { bronze: "Bronze", silver: "Silver", gold: "Gold", moon: "Moon" };

// metric: a key of facts(); goal: the number it must reach. glyph: the shape pressed into the badge.
export const ACHIEVEMENTS = [
  { id: "liftoff", name: "Liftoff", text: "Play your first game through Moony", tier: "bronze", metric: "sessions", goal: 1, glyph: "rocket" },
  { id: "warmup", name: "Warm-up", text: "Play for 1 hour in total", tier: "bronze", metric: "hours", goal: 1, glyph: "clock" },
  { id: "sampler", name: "Sampler", text: "Play 5 different games", tier: "bronze", metric: "games", goal: 5, glyph: "grid" },
  { id: "settled", name: "Settled in", text: "Finish Moony's setup", tier: "bronze", metric: "setupDone", goal: 1, glyph: "check" },
  { id: "codehunter", name: "Code hunter", text: "Copy a game code", tier: "bronze", metric: "codesCopied", goal: 1, glyph: "key" },
  { id: "squad", name: "Squad up", text: "Join a friend's game from Moony", tier: "bronze", metric: "friendsJoined", goal: 1, glyph: "people" },
  { id: "keeper", name: "Keeper", text: "Save 3 favourite games", tier: "bronze", metric: "favorites", goal: 3, glyph: "heart" },
  { id: "boosted", name: "Boosted", text: "Play a session with Boost on", tier: "bronze", metric: "boostSessions", goal: 1, glyph: "bolt" },

  { id: "regular", name: "Regular", text: "Play 25 sessions", tier: "silver", metric: "sessions", goal: 25, glyph: "rocket" },
  { id: "tenhours", name: "Ten hours in", text: "Play for 10 hours in total", tier: "silver", metric: "hours", goal: 10, glyph: "clock" },
  { id: "weekstreak", name: "Week streak", text: "Play 7 days in a row", tier: "silver", metric: "streak", goal: 7, glyph: "flame" },
  { id: "collector", name: "Collector", text: "Play 15 different games", tier: "silver", metric: "games", goal: 15, glyph: "grid" },
  { id: "globetrotter", name: "Globetrotter", text: "Join servers in 3 countries", tier: "silver", metric: "countries", goal: 3, glyph: "globe" },
  { id: "nightowl", name: "Night owl", text: "Start 5 sessions after midnight", tier: "silver", metric: "nightSessions", goal: 5, glyph: "moon" },
  { id: "marathon", name: "Marathon", text: "Play one session for 3 hours", tier: "silver", metric: "longestHours", goal: 3, glyph: "flag" },
  { id: "stash", name: "Code stash", text: "Copy 10 game codes", tier: "silver", metric: "codesCopied", goal: 10, glyph: "key" },
  { id: "tuned", name: "Tuned", text: "Apply your best settings for a game", tier: "silver", metric: "bestApplied", goal: 1, glyph: "gauge" },
  { id: "recap", name: "Looking back", text: "Open your Moony Wrapped", tier: "silver", metric: "wrappedOpened", goal: 1, glyph: "star" },

  { id: "centurion", name: "Centurion", text: "Play 100 sessions", tier: "gold", metric: "sessions", goal: 100, glyph: "rocket" },
  { id: "fifty", name: "Fifty hours", text: "Play for 50 hours in total", tier: "gold", metric: "hours", goal: 50, glyph: "clock" },
  { id: "monthstreak", name: "Month streak", text: "Play 30 days in a row", tier: "gold", metric: "streak", goal: 30, glyph: "flame" },
  { id: "devoted", name: "Devoted", text: "Play one game for 25 hours", tier: "gold", metric: "topGameHours", goal: 25, glyph: "heart" },
  { id: "wanderer", name: "Wanderer", text: "Play 40 different games", tier: "gold", metric: "games", goal: 40, glyph: "grid" },
  { id: "partyanimal", name: "Party animal", text: "Join friends 10 times", tier: "gold", metric: "friendsJoined", goal: 10, glyph: "people" },

  { id: "moonwalker", name: "Moonwalker", text: "Play for 250 hours in total", tier: "moon", metric: "hours", goal: 250, glyph: "moon" },
  { id: "fullorbit", name: "Full orbit", text: "Play 500 sessions", tier: "moon", metric: "sessions", goal: 500, glyph: "orbit" },
  { id: "starmap", name: "Star map", text: "Play 100 different games", tier: "moon", metric: "games", goal: 100, glyph: "star" },
];
export const ACHIEVEMENT_IDS = ACHIEVEMENTS.map((a) => a.id);
export const byAchId = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

const localDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Longest run of calendar days in a row with at least one session. */
export function longestStreak(sessions = []) {
  const keys = [...new Set(sessions.map((s) => localDay(s.start)))].sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    const t = new Date(`${k}T12:00:00`).getTime();
    run = prev != null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  }
  return best;
}

/** The numbers achievements are measured against, from logged data only. */
export function facts({ playtime = {}, perf = null, counts = {}, settings = {}, favorites = [] } = {}) {
  const ss = (playtime.sessions || []).filter((s) => s && s.end > s.start);
  const per = {};
  let total = 0, longest = 0, night = 0;
  for (const s of ss) {
    const secs = (s.end - s.start) / 1000;
    total += secs; longest = Math.max(longest, secs);
    per[s.u] = (per[s.u] || 0) + secs;
    const h = new Date(s.start).getHours();
    if (h >= 0 && h < 5) night += 1;
  }
  const games = new Set([...Object.keys(per), ...Object.keys(playtime.games || {}).filter((u) => (playtime.games[u]?.seconds || 0) > 0)]);
  const topGame = Math.max(0, ...Object.keys(playtime.games || {}).map((u) => playtime.games[u]?.seconds || 0), ...Object.values(per));
  const countries = new Set((playtime.history || []).map((h) => h.region?.country).filter(Boolean));
  return {
    sessions: ss.length,
    hours: total / 3600,
    games: games.size,
    streak: longestStreak(ss),
    longestHours: longest / 3600,
    nightSessions: night,
    topGameHours: topGame / 3600,
    countries: countries.size,
    boostSessions: (perf?.sessions || []).filter((s) => s.boost).length + (counts.boostSessions || 0),
    favorites: favorites.length,
    setupDone: settings.setupV1Done ? 1 : 0,
    codesCopied: counts.codesCopied || 0,
    friendsJoined: counts.friendsJoined || 0,
    bestApplied: counts.bestApplied || 0,
    wrappedOpened: counts.wrappedOpened || 0,
  };
}

/** Every achievement with its progress (0..1) and whether it's done. */
export function evaluate(f) {
  return ACHIEVEMENTS.map((a) => {
    const have = Math.max(0, Number(f?.[a.metric]) || 0);
    return { ...a, have, progress: Math.min(1, have / a.goal), done: have >= a.goal };
  });
}

/**
 * Merge what's done now into the saved unlock times. Unlocks are kept even if the data later shrinks
 * (the play log is trimmed), so a badge never disappears. Returns the new map and the ids unlocked just now.
 */
export function unlock(saved = {}, evaluated, now = Date.now()) {
  const next = { ...saved }, fresh = [];
  for (const a of evaluated) if (a.done && !next[a.id]) { next[a.id] = now; fresh.push(a.id); }
  return { saved: next, fresh };
}

const RANK = { bronze: 0, silver: 1, gold: 2, moon: 3 };
/** Highest tier first, then most recent: used to pick which badges to show off. */
export const showcase = (ids = [], saved = {}) => [...ids].filter((id) => byAchId[id]).sort((a, b) => RANK[byAchId[b].tier] - RANK[byAchId[a].tier] || (saved[b] || 0) - (saved[a] || 0));
