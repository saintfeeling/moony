export const TOP_TABS = ["home", "discover", "library", "servers", "avatar"];

export function splitNav(nav) {
  const tabs = TOP_TABS.map((id) => nav.find((n) => n.id === id)).filter(Boolean);
  return { tabs, more: nav.filter((n) => !TOP_TABS.includes(n.id)) };
}

// In-game friends (presence.type 2) are grouped by the place they are in; universeId is only a fallback.
const placeOf = (f) => f.presence?.placeId ?? f.presence?.rootPlaceId;
const keyOf = (f) => (f.presence?.type === 2 ? placeOf(f) ?? f.presence.universeId : undefined);
const sameGame = (g, f) => {
  const pid = placeOf(f), p = f.presence;
  return (pid != null && (Number(g.placeId) === Number(pid) || Number(g.rootPlaceId) === Number(pid))) ||
    (p.rootPlaceId != null && Number(g.placeId) === Number(p.rootPlaceId)) ||
    (p.universeId != null && g.universeId === p.universeId);
};

export function pickHero({ friends = [], recent = [], popular = [] } = {}) {
  const by = new Map();
  for (const f of friends) {
    const k = keyOf(f);
    if (k != null) by.set(String(k), [...(by.get(String(k)) || []), f]);
  }
  let best = null;
  for (const list of by.values()) if (!best || list.length > best.length) best = list;
  if (best) {
    const f = best[0];
    const known = [...recent, ...popular].find((g) => sameGame(g, f));
    const game = known || { universeId: f.presence.universeId, placeId: placeOf(f), name: f.presence.lastLocation };
    return { game, kind: "friends", friends: best };
  }
  if (recent[0]) return { game: recent[0], kind: "recent", friends: [] };
  if (popular[0]) return { game: popular[0], kind: "popular", friends: [] };
  return null;
}
