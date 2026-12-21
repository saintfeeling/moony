import test from "node:test";
import assert from "node:assert/strict";
import { ACHIEVEMENTS, evaluate, facts, longestStreak, showcase, unlock } from "./achievements.js";

const day = (d, h = 20, mins = 60) => ({ u: d % 3, start: new Date(2026, 10, d, h).getTime(), end: new Date(2026, 10, d, h).getTime() + mins * 60e3 });

test("ids are unique and every tier is used", () => {
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
  assert.ok(ACHIEVEMENTS.length >= 20 && ACHIEVEMENTS.length <= 30);
  for (const t of ["bronze", "silver", "gold", "moon"]) assert.ok(ACHIEVEMENTS.some((a) => a.tier === t));
});

test("nothing unlocks with no data", () => {
  const ev = evaluate(facts());
  assert.equal(ev.filter((a) => a.done).length, 0);
});

test("facts come from the logged sessions", () => {
  const f = facts({ playtime: { sessions: [day(1), day(2), day(3, 1, 200), day(9)], history: [{ region: { country: "DE" } }, { region: { country: "FR" } }, { region: { country: "DE" } }] }, counts: { codesCopied: 2 }, settings: { setupV1Done: true }, favorites: [1, 2, 3] });
  assert.equal(f.sessions, 4);
  assert.equal(f.streak, 3);
  assert.equal(f.nightSessions, 1);
  assert.equal(f.countries, 2);
  assert.ok(Math.abs(f.longestHours - 200 / 60) < 1e-9);
  const done = evaluate(f).filter((a) => a.done).map((a) => a.id);
  for (const id of ["liftoff", "warmup", "settled", "codehunter", "keeper", "marathon"]) assert.ok(done.includes(id), id);
  assert.ok(!done.includes("sampler"));
  assert.ok(!done.includes("globetrotter"));
});

test("progress is capped and partial", () => {
  const a = evaluate({ sessions: 10 }).find((x) => x.id === "regular");
  assert.equal(a.progress, 0.4);
  assert.equal(evaluate({ sessions: 900 }).find((x) => x.id === "regular").progress, 1);
});

test("unlock keeps earlier unlocks and reports only fresh ones", () => {
  const first = unlock({}, evaluate({ sessions: 1 }), 5);
  assert.deepEqual(first.fresh, ["liftoff"]);
  const again = unlock(first.saved, evaluate({ sessions: 0 }), 9);
  assert.deepEqual(again.fresh, []);
  assert.equal(again.saved.liftoff, 5, "a trimmed log never takes a badge away");
});

test("streak counts calendar days and showcase puts high tiers first", () => {
  assert.equal(longestStreak([day(1), day(1, 22), day(2), day(4), day(5), day(6), day(7)]), 4);
  assert.deepEqual(showcase(["liftoff", "moonwalker", "regular", "nope"], {}), ["moonwalker", "regular", "liftoff"]);
});
