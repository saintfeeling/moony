import test from "node:test";
import assert from "node:assert";
import { friendly } from "./errors.js";

test("raw errors become next-step sentences", () => {
  assert.match(friendly("Failed to fetch"), /internet/);
  assert.match(friendly("Roblox API 429 for /v1/games"), /Wait/);
  assert.match(friendly("Roblox API 503 for /x"), /in a minute/);
  assert.match(friendly("Cookie expired"), /Sign in/);
  assert.equal(friendly("This item is off sale"), "This item is off sale");
  assert.match(friendly("Cannot read properties of undefined"), /Try again/);
  assert.match(friendly(""), /Try again/);
});
