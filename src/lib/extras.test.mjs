import assert from "node:assert";
import { hotCheck } from "./hot.js";
import { dist, suggest } from "./fuzzy.js";
const snap = {}, t0 = 1e12;
assert.deepStrictEqual(hotCheck(snap, { universeId: 1, playing: 4000 }, t0), { hot: false, changed: true });
assert.strictEqual(hotCheck(snap, { universeId: 1, playing: 9000 }, t0 + 36e5).hot, false, "too soon");
assert.strictEqual(hotCheck(snap, { universeId: 1, playing: 9000 }, t0 + 3 * 36e5).hot, true);
assert.strictEqual(hotCheck(snap, { universeId: 1, playing: 5000 }, t0 + 3 * 36e5).hot, false);
assert.strictEqual(hotCheck(snap, { universeId: 1, playing: 9000 }, t0 + 40 * 36e5).changed, true, "old baseline resets");
assert.strictEqual(dist("bloxx", "blox"), 1);
assert.deepStrictEqual(suggest("adpot", ["Adopt Me!", "Blox Fruits"]), ["adopt"]);
assert.deepStrictEqual(suggest("blox fruts", ["Blox Fruits"]), []); // multi-word typos aren't matched; fine
assert.deepStrictEqual(suggest("fruts", ["Blox Fruits"]), ["fruits"]);
console.log("extras ok");
