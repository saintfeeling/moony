// Game codes from moonylauncher.xyz/codes.json: { updated, games: { "<universeId>": [{ code, reward, added, expired }] } }.
export const CODES_URL = "https://moonylauncher.xyz/codes.json";

// Active codes for one game, newest first. Anything malformed is skipped, never thrown.
export function activeCodes(data, universeId) {
  const list = data?.games?.[String(universeId)];
  if (!Array.isArray(list)) return [];
  return list
    .filter((c) => c && typeof c.code === "string" && c.code.trim() && !c.expired)
    .map((c) => ({ code: c.code.trim(), reward: typeof c.reward === "string" ? c.reward : "", added: c.added || "" }))
    .sort((a, b) => String(b.added).localeCompare(String(a.added)));
}

let cache = null;
// One fetch per app run; a missing file or bad JSON just means no codes.
export function loadCodes() {
  cache ??= fetch(CODES_URL, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return cache;
}

// Codes from the well-known code sites (Roblox Den, Beebom), fetched by the desktop host to avoid CORS.
// Only codes the sites list as active come back; in the browser there is no host, so it's always [].
const host = (channel, ...args) => (typeof window !== "undefined" && window.__TAURI_INTERNALS__ ? window.__TAURI_INTERNALS__.invoke("ipc", { channel, args }) : Promise.resolve([]));
const siteCache = new Map();
export function siteCodes(name) {
  if (!name) return Promise.resolve([]);
  if (!siteCache.has(name)) siteCache.set(name, host("codes:fetch", name).then((v) => (Array.isArray(v) ? v : [])).catch(() => []));
  return siteCache.get(name);
}

// codes.json wins over the sites; one entry per code (case-insensitive); anything malformed is skipped.
export function mergeCodes(own = [], sites = []) {
  const seen = new Set();
  const out = [];
  for (const c of [...own.map((x) => ({ ...x, source: x.source || "Moony" })), ...sites]) {
    if (!c || typeof c.code !== "string" || !c.code.trim()) continue;
    const k = c.code.trim().toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ code: c.code.trim(), reward: typeof c.reward === "string" ? c.reward : "", source: c.source || "" });
  }
  return out;
}

// Everything known for one game: codes.json plus the sites.
export async function gameCodes(universeId, name) {
  const [json, sites] = await Promise.all([loadCodes(), siteCodes(name)]);
  return mergeCodes(activeCodes(json, universeId), sites);
}

// In-game frame (desktop only): shows the codes in a small always-on-top window for 4 minutes.
export const showCodesInGame = (payload) => host("codes:show", payload).catch(() => null);
export const hideCodesInGame = () => host("codes:hide").catch(() => null);
