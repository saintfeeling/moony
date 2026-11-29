import assert from "node:assert";
import { pickColor } from "./tint.js";
const px = (n, c) => Array.from({ length: n }, () => [...c, 255]).flat();
// mostly grey with a red patch: red wins; all grey: null
assert.deepStrictEqual(pickColor(new Uint8ClampedArray([...px(400, [120, 120, 120]), ...px(200, [200, 30, 30])]))[0] > 150, true);
assert.strictEqual(pickColor(new Uint8ClampedArray(px(400, [90, 90, 90]))), null);
const dark = pickColor(new Uint8ClampedArray(px(200, [80, 10, 10])));
assert.ok(Math.max(...dark) >= 189, "dark colour lifted");
console.log("tint ok");
