// "Like this but…": games like one you pick, bent by a twist. Real Roblox results (same genre + twist searches),
// scored by plain keyword matches on the name and description, kept to games most people like (70%+), busiest first.

export const TWISTS = [
  { id: "scarier", label: "but scarier", search: ["horror", "scary"],
    plus: ["horror", "scary", "creepy", "haunted", "monster", "nightmare", "survive the night", "doors", "backrooms", "ghost", "dark", "escape", "killer"],
    minus: ["cute", "kawaii", "dress up", "cafe", "pet"] },
  { id: "friends", label: "but with friends", search: ["co-op", "team"],
    plus: ["co-op", "coop", "team", "squad", "friends", "duo", "party", "together", "multiplayer", "with your friends", "teamwork", "crew"],
    minus: ["solo", "single player"] },
  { id: "casual", label: "but shorter", search: ["obby", "minigames"],
    plus: ["obby", "simulator", "minigame", "mini games", "casual", "quick", "easy", "clicker", "idle", "tycoon", "relax", "fun"],
    minus: ["ranked", "competitive", "hardcore", "hard", "difficulty chart", "pvp"] },
  { id: "competitive", label: "but more competitive", search: ["pvp", "ranked"],
    plus: ["pvp", "battle", "ranked", "competitive", "arena", "duel", "tournament", "fight", "battlegrounds", "1v1", "leaderboard", "shooter", "esports"],
    minus: ["chill", "relax", "cute", "hangout"] },
  { id: "newer", label: "but newer", search: ["new"], plus: ["new", "release", "update", "beta", "early access"], minus: [], newer: true },
  { id: "chill", label: "but chill", search: ["chill", "hangout"],
    plus: ["chill", "relax", "cozy", "calm", "hangout", "vibe", "peaceful", "fishing", "cafe", "garden", "build", "lofi", "sandbox"],
    minus: ["horror", "pvp", "ranked", "battle", "zombie", "killer", "war"] },
];
export const twistById = Object.fromEntries(TWISTS.map((t) => [t.id, t]));

const has = (text, word) => {
  const w = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`, "i").test(text);
};

const YEAR = 365 * 864e5;

/** How well a game fits the twist: name matches weigh most, same genre as the base helps, opposite words hurt. */
export function twistScore(game, twist, base = null, now = Date.now(), friendsIn = 0) {
  const name = String(game?.name || "").toLowerCase();
  const desc = String(game?.description || "").toLowerCase().slice(0, 1500);
  let s = 0;
  for (const w of twist.plus) { if (has(name, w)) s += 3; else if (has(desc, w)) s += 1; }
  for (const w of twist.minus) { if (has(name, w)) s -= 3; else if (has(desc, w)) s -= 1; }
  if (base?.genre && game.genre === base.genre) s += 2;
  if (twist.id === "friends" && friendsIn) s += 3 + Math.min(friendsIn, 4);
  if (twist.newer) {
    const made = Date.parse(game.created || "");
    if (!Number.isFinite(made)) return -Infinity; // can't call it newer without a date
    const age = now - made;
    if (age > YEAR) return -Infinity;
    if (base?.created && made <= Date.parse(base.created)) return -Infinity;
    s += age < YEAR / 4 ? 4 : 2;
  }
  return s;
}

/** The results list: not the base game, 70%+ liked, fits the twist at all, best fit then most players. */
export function rankTwist(list, base, twist, { now = Date.now(), friendsIn = {}, limit = 10 } = {}) {
  const seen = new Set([String(base?.universeId)]);
  return (list || [])
    .filter((g) => g?.universeId && !seen.has(String(g.universeId)) && seen.add(String(g.universeId)))
    .filter((g) => g.rating != null && g.rating >= 70)
    .map((g) => ({ g, s: twistScore(g, twist, base, now, friendsIn[g.universeId] || 0) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => Math.min(b.s, 8) - Math.min(a.s, 8) || (b.g.playing || 0) - (a.g.playing || 0))
    .slice(0, limit)
    .map((x) => ({ ...x.g, fit: x.s }));
}

/** Searches to run for a twist on a base game: the twist words alone and joined to the genre's own word. */
export function twistQueries(base, twist) {
  const g = String(base?.genre || "").split(/[&]/)[0].trim().toLowerCase();
  const q = [...twist.search];
  if (g && !twist.newer) q.push(`${twist.search[0]} ${g}`);
  return [...new Set(q)].slice(0, 3);
}
