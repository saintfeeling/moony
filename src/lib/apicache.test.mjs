import assert from "node:assert";
import { cached, keyOf, read, prune } from "./apicache.js";

class Mem { constructor() { this.m = new Map(); } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i]; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const s = new Mem();
let calls = 0, net = null;
const ok = async () => { calls++; return [1, 2]; };
const down = async () => { calls++; throw new Error("Failed to fetch"); };
const t = 1e12;

assert.deepStrictEqual(await cached(s, "sorts", [], ok, (v) => (net = v), t), [1, 2]);
assert.strictEqual(calls, 1); assert.strictEqual(net, true);
await cached(s, "sorts", [], ok, null, t + 60e3);
assert.strictEqual(calls, 1, "fresh copy, no call");
assert.deepStrictEqual(await cached(s, "sorts", [], down, (v) => (net = v), t + 3600e3), [1, 2], "stale copy when offline");
assert.strictEqual(net, false);
await assert.rejects(cached(s, "gameDetails", [5], down, null, t), /Failed to fetch/, "no copy: error passes through");
calls = 0; await cached(s, "friends", [], ok, null, t); await cached(s, "friends", [], ok, null, t);
assert.strictEqual(calls, 2, "uncached methods always call");
assert.ok(read(s, keyOf("sorts", [])));
prune(s, t + 8 * 864e5);
assert.strictEqual(read(s, keyOf("sorts", [])), null, "week-old entries pruned");
console.log("apicache ok");
