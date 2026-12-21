import { test } from "node:test";
import assert from "node:assert/strict";
import { activeCodes } from "./codes.js";

test("activeCodes keeps live codes, newest first, and survives junk", () => {
  const data = { games: { 1: [
    { code: "OLD", reward: "a", added: "2026-01-01", expired: false },
    { code: "DEAD", expired: true },
    { code: " NEW ", reward: "b", added: "2026-06-01" },
    null, { code: 5 }, { code: "" },
  ] } };
  assert.deepEqual(activeCodes(data, 1).map((c) => c.code), ["NEW", "OLD"]);
  assert.deepEqual(activeCodes(data, 2), []);
  assert.deepEqual(activeCodes(null, 1), []);
  assert.deepEqual(activeCodes({ games: { 1: "x" } }, 1), []);
});
