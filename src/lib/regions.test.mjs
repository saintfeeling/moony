import assert from "node:assert";
import { continentOf, findRegionServer } from "./regions.js";
assert.strictEqual(continentOf("DE"), "eu");
assert.strictEqual(continentOf("ZZ"), null);
// Best ping first, skips full servers, returns the first EU one.
const servers = [{ id: "a", ping: 20, playing: 5, max: 10 }, { id: "b", ping: 50, playing: 5, max: 10 }, { id: "c", ping: 10, playing: 10, max: 10 }, { id: "d", ping: 90, playing: 1, max: 10 }];
const where = { a: "US", b: "SG", c: "DE", d: "FR" };
const seen = [];
const got = await findRegionServer(1, "eu", { list: async () => servers, region: async (id) => { seen.push(id); return { country: where[id] }; }, batch: 2 });
assert.strictEqual(got, "d");
assert.ok(!seen.includes("c"), "full server was checked");
assert.strictEqual(await findRegionServer(1, "oce", { list: async () => servers, region: async (id) => ({ country: where[id] }) }), null);
console.log("regions ok");
