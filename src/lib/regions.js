// Region lock: which part of the world a server's country is in.
const CONTINENT = {
  na: ["US", "CA", "MX"],
  eu: ["GB", "DE", "NL", "FR", "PL", "IE", "ES", "IT", "SE", "BE", "AT", "CH", "DK", "FI", "NO", "PT", "CZ", "RO"],
  asia: ["SG", "JP", "HK", "IN", "KR", "TW", "TH", "MY", "ID", "PH", "AE", "VN"],
  oce: ["AU", "NZ"],
  sa: ["BR", "CL", "AR", "CO", "PE"],
};
export const REGIONS = [{ value: "any", label: "Any region" }, { value: "na", label: "North America" }, { value: "eu", label: "Europe" }, { value: "asia", label: "Asia" }, { value: "oce", label: "Oceania" }, { value: "sa", label: "South America" }];
export const continentOf = (country) => Object.keys(CONTINENT).find((k) => CONTINENT[k].includes(country)) || null;

// Checks open servers, best ping first, a few at a time, until one is in the region. Returns its job id or null.
export async function findRegionServer(placeId, lock, { list, region, max = 15, batch = 3, timeout = 8000 }) {
  const open = (await list(placeId)).filter((s) => s.playing < s.max - 1).sort((a, b) => (a.ping ?? 9e9) - (b.ping ?? 9e9)).slice(0, max);
  const within = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), timeout))]);
  for (let i = 0; i < open.length; i += batch) {
    const found = await Promise.all(open.slice(i, i + batch).map((s) => within(region(s.id)).catch(() => null).then((r) => (r && continentOf(r.country) === lock ? s.id : null))));
    const hit = found.find(Boolean);
    if (hit) return hit;
  }
  return null;
}
