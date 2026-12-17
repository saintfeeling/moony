// Disk cache for Roblox data that changes slowly. Fresh entries are returned without a network call;
// when the network fails, the last copy is returned instead and the app is told it's offline.
export const TTL = { gameEvents: 10 * 60e3, sorts: 10 * 60e3, gameDetails: 20 * 60e3, gameMedia: 24 * 36e5, badges: 60 * 60e3, genreGames: 30 * 60e3 };
const PREFIX = "moony:api:";
const MAX_ENTRIES = 300;

export const keyOf = (method, args) => PREFIX + method + ":" + JSON.stringify(args);

export function read(store, key) {
  try { const v = JSON.parse(store.getItem(key)); return v && "at" in v ? v : null; } catch { return null; }
}

export function write(store, key, data, now = Date.now()) {
  const put = () => store.setItem(key, JSON.stringify({ at: now, data }));
  try { put(); } catch {
    // Storage full: drop the oldest half of the cache and try once more.
    const keys = [];
    for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k?.startsWith(PREFIX)) keys.push([k, read(store, k)?.at || 0]); }
    keys.sort((a, b) => a[1] - b[1]).slice(0, Math.ceil(keys.length / 2)).forEach(([k]) => store.removeItem(k));
    try { put(); } catch { /* still full: skip caching */ }
  }
}

export function prune(store, now = Date.now()) {
  const keys = [];
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k?.startsWith(PREFIX)) keys.push([k, read(store, k)?.at || 0]); }
  keys.filter(([, at]) => now - at > 7 * 864e5).forEach(([k]) => store.removeItem(k));
  const left = keys.filter(([, at]) => now - at <= 7 * 864e5).sort((a, b) => b[1] - a[1]);
  left.slice(MAX_ENTRIES).forEach(([k]) => store.removeItem(k));
}

export const isNetworkError = (e) => /network|fetch|timed? ?out|timeout|offline|ENOTFOUND|ECONN|EAI_AGAIN|abort|connect/i.test(String(e?.message || e));

// cached(store, method, args, call): fresh copy → no call; otherwise call, and fall back to any old copy on failure.
export async function cached(store, method, args, call, onNet, now = Date.now()) {
  const ttl = TTL[method];
  if (!ttl) return call();
  const key = keyOf(method, args);
  const hit = read(store, key);
  if (hit && now - hit.at < ttl) return hit.data;
  try {
    const data = await call();
    if (data != null) write(store, key, data, now);
    onNet?.(true);
    return data;
  } catch (e) {
    if (isNetworkError(e)) onNet?.(false);
    if (hit) return hit.data;
    throw e;
  }
}
