import { test } from "node:test";
import assert from "node:assert/strict";
import { shareable } from "./sync.js";

test("shareable drops credentials and local-only keys", () => {
  const out = shareable({ theme: "x", fpsCap: 240, discordClientId: "1", feedbackWebhook: "h", robloxCookie: "c", bg: "data:", defaultAccount: 5, hud: { a: 1 } });
  assert.deepEqual(out, { theme: "x", fpsCap: 240, hud: { a: 1 } });
  assert.deepEqual(shareable(null), {});
});
