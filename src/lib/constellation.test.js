import test from "node:test";
import assert from "node:assert/strict";
import { buildProfile } from "./constellation.js";

const playtime = {
  games: { 10: { name: "Doors", seconds: 50, placeId: 5 }, 20: { name: "Blox Fruits", seconds: 900, placeId: 7 } },
  sessions: [{ u: 10, start: Date.UTC(2026, 2, 4, 12), end: Date.UTC(2026, 2, 4, 13) }, { u: 20, start: Date.UTC(2026, 5, 1), end: Date.UTC(2026, 5, 2) }],
  history: [{ jobId: "x", region: { country: "DE" } }],
};

test("only known achievement ids, member-since from the first session, nothing else", () => {
  const p = buildProfile({ unlocked: { liftoff: 1, bogus: 2, moonwalker: 3 }, playtime });
  assert.deepEqual(Object.keys(p).sort(), ["achievements", "showTopGame", "since", "topGame"]);
  assert.deepEqual(p.achievements, ["liftoff", "moonwalker"]);
  assert.equal(p.since, "2026-03-04");
  assert.equal(p.topGame, null);
  assert.equal(p.showTopGame, false);
});

test("top game is shared only when ticked, and only its id, place and name", () => {
  const p = buildProfile({ unlocked: {}, playtime, showTopGame: true });
  assert.deepEqual(p.topGame, { universeId: 20, placeId: 7, name: "Blox Fruits" });
  assert.equal(p.showTopGame, true);
  assert.equal(buildProfile({ playtime: {}, showTopGame: true }).topGame, null);
});
