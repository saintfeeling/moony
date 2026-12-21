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
