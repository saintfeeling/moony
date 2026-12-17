import assert from "node:assert/strict";
import { summarize, verdict } from "./netcheck.js";

assert.deepEqual(summarize([10, 20, -1, 30]), { avg: 20, jitter: 10, loss: 25 });
assert.deepEqual(summarize([-1, -1]), { avg: null, jitter: null, loss: 100 });
const good = { avg: 4, jitter: 1, loss: 0 }, net = { avg: 40, jitter: 3, loss: 0 };
assert.equal(verdict({ router: good, roblox: net }).tone, "good");
assert.match(verdict({ router: { avg: 60, jitter: 30, loss: 10 }, roblox: net }).title, /Wi-Fi/);
assert.match(verdict({ router: good, roblox: { avg: 200, jitter: 5, loss: 0 } }).title, /internet/);
assert.match(verdict({ router: good, roblox: net, server: { avg: 180, jitter: 4, loss: 0 } }).title, /far away/);
assert.match(verdict({ router: { avg: null, loss: 100 }, roblox: { avg: null, loss: 100 } }).title, /offline/);
console.log("netcheck ok");
