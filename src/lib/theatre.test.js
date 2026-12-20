import { test } from "node:test";
import assert from "node:assert/strict";
import { TOP_TABS, splitNav, pickHero } from "./theatre.js";

const NAV = "home discover library favorites friends party servers performance network hud tweaks themes avatar versions accounts settings".split(" ").map((id) => ({ id }));

test("splitNav: tabs in TOP_TABS order, rest in More", () => {
  const { tabs, more } = splitNav(NAV);
  assert.deepEqual(tabs.map((t) => t.id), TOP_TABS);
  const ids = more.map((m) => m.id);
  for (const id of ["settings", "themes", "friends"]) assert.ok(ids.includes(id));
  assert.equal(ids.filter((id) => TOP_TABS.includes(id)).length, 0);
  assert.equal(tabs.length + more.length, NAV.length);
  assert.deepEqual(ids.slice(0, 3), ["favorites", "friends", "party"]);
});

const fr = (placeId, type = 2, extra = {}) => ({ presence: { type, placeId, lastLocation: "G" + placeId, ...extra } });

test("pickHero: busiest friend game wins, matched to a known game by placeId", () => {
  const known = { universeId: 22, placeId: 200, name: "Two" };
  const h = pickHero({ friends: [fr(100), fr(200), fr(200)], recent: [{ universeId: 9, placeId: 9 }], popular: [known] });
  assert.equal(h.kind, "friends");
  assert.equal(h.game, known);
  assert.equal(h.friends.length, 2);
});

test("pickHero: matches rootPlaceId and builds a game when unknown", () => {
  const rec = { universeId: 5, placeId: 500 };
  assert.equal(pickHero({ friends: [{ presence: { type: 2, rootPlaceId: 500 } }], recent: [rec] }).game, rec);
  const h = pickHero({ friends: [fr(300, 2, { universeId: 3 })] });
  assert.deepEqual(h.game, { universeId: 3, placeId: 300, name: "G300" });
});

test("pickHero: friends not in game (type !== 2) are ignored", () => {
  const h = pickHero({ friends: [fr(100, 1), fr(100, 0)], recent: [{ universeId: 9 }], popular: [] });
  assert.equal(h.kind, "recent");
});

test("pickHero: falls back to recent, popular, then null", () => {
  assert.equal(pickHero({ friends: [{}], recent: [{ universeId: 9 }], popular: [{ universeId: 5 }] }).kind, "recent");
  const p = pickHero({ friends: [], recent: [], popular: [{ universeId: 5 }] });
  assert.equal(p.kind, "popular");
  assert.equal(p.game.universeId, 5);
  assert.equal(pickHero({ friends: [], recent: [], popular: [] }), null);
  assert.equal(pickHero({}), null);
});
