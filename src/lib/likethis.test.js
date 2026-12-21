import test from "node:test";
import assert from "node:assert/strict";
import { rankTwist, twistById, twistQueries, twistScore } from "./likethis.js";

const base = { universeId: 1, name: "Brookhaven", genre: "Roleplay & Avatar Sim", created: "2024-01-01" };
const now = Date.parse("2026-12-21");

test("scarier rewards horror words in the name over the description and punishes cute ones", () => {
  const t = twistById.scarier;
  assert.ok(twistScore({ name: "DOORS horror" }, t) > twistScore({ name: "Hotel", description: "a horror hotel" }, t));
  assert.ok(twistScore({ name: "Cute pet cafe" }, t) < 0);
  assert.equal(twistScore({ name: "Shadowdark" }, t), 0, "only whole words match");
});

test("same genre as the base and friends playing it add to the fit", () => {
  const t = twistById.friends;
  const g = { name: "Team Tycoon", genre: base.genre };
  assert.equal(twistScore(g, t, base), 5);
  assert.equal(twistScore(g, t, base, now, 2), 10);
});

test("newer needs a real creation date in the last year and after the base", () => {
  const t = twistById.newer;
  assert.equal(twistScore({ name: "X" }, t, base, now), -Infinity);
  assert.equal(twistScore({ name: "X", created: "2023-05-01" }, t, base, now), -Infinity);
  assert.equal(twistScore({ name: "X", created: "2026-11-01" }, t, base, now), 4);
  assert.equal(twistScore({ name: "X", created: "2026-03-01" }, t, base, now), 2);
});

test("rankTwist drops the base, duplicates, low ratings and non-fits, then sorts by fit and players", () => {
  const list = [
    { universeId: 1, name: "Horror base", rating: 90, playing: 9e5 },
    { universeId: 2, name: "Horror Hotel", rating: 92, playing: 100 },
    { universeId: 2, name: "Horror Hotel", rating: 92, playing: 100 },
    { universeId: 3, name: "Scary Maze horror", rating: 88, playing: 50 },
    { universeId: 4, name: "Horror Bad", rating: 40, playing: 1e6 },
    { universeId: 5, name: "Racing", rating: 99, playing: 1e6 },
    { universeId: 6, name: "Night horror", rating: null, playing: 1e6 },
  ];
  const r = rankTwist(list, base, twistById.scarier);
  assert.deepEqual(r.map((g) => g.universeId), [3, 2]);
});

test("queries mix the twist with the base genre", () => {
  assert.deepEqual(twistQueries(base, twistById.chill), ["chill", "hangout", "chill roleplay"]);
  assert.deepEqual(twistQueries(base, twistById.newer), ["new"]);
});
