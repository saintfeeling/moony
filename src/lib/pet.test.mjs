import assert from "node:assert";
import { petStats } from "./pet.js";
const today = new Date("2026-12-12T12:00:00Z");
// 3-day streak ending yesterday (today not played yet), plus an old day.
const days = { "2026-12-09": 3600, "2026-12-10": 1200, "2026-12-11": 900, "2026-11-01": 600 };
const s = petStats({ days, games: {} }, today);
assert.strictEqual(s.streak, 3);
assert.strictEqual(s.mood, "happy");
assert.strictEqual(s.xp, 105 + 3 * 50); // 6300 s = 105 min, 3 active days
assert.strictEqual(s.level, 3); // sqrt(255/60) = 2.06 -> 3
assert.deepStrictEqual(s.unlocked, ["beanie", "cap"]);
assert.ok(s.progress >= 0 && s.progress < 1);
// Nothing played: level 1, asleep.
const z = petStats({ days: {}, games: {} }, today);
assert.strictEqual(z.level, 1); assert.strictEqual(z.mood, "sleep"); assert.strictEqual(z.next.id, "beanie");
// Old players with game totals but no day log still level up.
assert.strictEqual(petStats({ days: {}, games: { 1: { seconds: 6 * 3600 } } }, today).level, 3);
console.log("pet ok");
import { formFor } from "./pet.js";
assert.strictEqual(formFor(1).id, "baby"); assert.strictEqual(formFor(10).id, "snow"); assert.strictEqual(formFor(29).id, "frost"); assert.strictEqual(formFor(30).id, "aurora");
console.log("forms ok");
