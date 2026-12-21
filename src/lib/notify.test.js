import test from "node:test";
import assert from "node:assert";
import { activity, pushActivity, unread } from "./notify.js";

test("activity is newest first, capped, and counts unread", () => {
  for (let i = 0; i < 35; i++) pushActivity({ text: "n" + i }, 1000 + i);
  assert.equal(activity().length, 30);
  assert.equal(activity()[0].text, "n34");
  assert.equal(unread(activity(), 1030), 4);
  assert.equal(unread([{ at: 5 }], undefined), 1);
});
