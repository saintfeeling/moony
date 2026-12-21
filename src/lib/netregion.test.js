import test from "node:test";
import assert from "node:assert";
import { rankRegions } from "./netcheck.js";

test("regions rank fastest first and skip silent ones", () => {
  assert.deepEqual(rankRegions({ na: 120, eu: 31, asia: null, oce: 290 }).map((r) => r.value), ["eu", "na", "oce"]);
  assert.deepEqual(rankRegions({ na: null }), []);
});
