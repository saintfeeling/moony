import assert from "node:assert";
import { seasonFor } from "./themes.js";
// Seasons by date, including New Year wrapping past Dec 31.
const at = (m, d) => seasonFor(new Date(2026, m - 1, d))?.id ?? null;
for (const [m, d, want] of [[12, 12, "christmas"], [12, 31, "newyear"], [1, 2, "newyear"], [1, 3, null], [2, 14, "valentine"], [10, 31, "halloween"], [10, 19, null], [12, 27, null]]) assert.strictEqual(at(m, d), want, `${m}/${d}`);
console.log("themes ok");
