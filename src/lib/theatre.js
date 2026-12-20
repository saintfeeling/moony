export const TOP_TABS = ["home", "discover", "library", "servers", "avatar"];

export function splitNav(nav) {
  const tabs = TOP_TABS.map((id) => nav.find((n) => n.id === id)).filter(Boolean);
  return { tabs, more: nav.filter((n) => !TOP_TABS.includes(n.id)) };
}

// Friends carry the game they are in as universeId/placeId (flat, or under presence).
const uid = (f) => f.universeId ?? f.presence?.universeId;

export function pickHero({ friends = [], recent = [], popular = [] } = {}) {
  const by = new Map();
  for (const f of friends) {
    const id = uid(f);
    if (id != null) by.set(id, [...(by.get(id) || []), f]);
  }
  let best = null;
  for (const [id, list] of by) if (!best || list.length > best[1].length) best = [id, list];
  if (best) {
    const [id, list] = best;
    const known = [...recent, ...popular].find((g) => g.universeId === id);
    const f = list[0];
    const game = known || { universeId: id, placeId: f.placeId ?? f.presence?.placeId, name: f.presence?.lastLocation };
    return { game, kind: "friends", friends: list };
  }
  if (recent[0]) return { game: recent[0], kind: "recent", friends: [] };
  if (popular[0]) return { game: popular[0], kind: "popular", friends: [] };
  return null;
}
