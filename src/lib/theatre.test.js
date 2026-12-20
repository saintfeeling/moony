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

test("pickHero: busiest friend game wins", () => {
  const h = pickHero({ friends: [{ universeId: 1 }, { universeId: 2 }, { universeId: 2 }], recent: [{ universeId: 9 }], popular: [] });
  assert.equal(h.kind, "friends");
  assert.equal(h.game.universeId, 2);
  assert.equal(h.friends.length, 2);
});

test("pickHero: falls back to recent, popular, then null", () => {
  assert.equal(pickHero({ friends: [{}], recent: [{ universeId: 9 }], popular: [{ universeId: 5 }] }).kind, "recent");
  const p = pickHero({ friends: [], recent: [], popular: [{ universeId: 5 }] });
  assert.equal(p.kind, "popular");
  assert.equal(p.game.universeId, 5);
  assert.equal(pickHero({ friends: [], recent: [], popular: [] }), null);
  assert.equal(pickHero({}), null);
});
