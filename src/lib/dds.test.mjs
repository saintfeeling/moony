import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { encodeDDS, decodeDXT1 } from "./dds.js";

// a smooth gradient survives a round trip with small error
const w = 64, h = 64, src = new Uint8Array(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; src[i] = x * 4; src[i + 1] = y * 4; src[i + 2] = 128; src[i + 3] = 255; }
const file = encodeDDS(src, w, h);
assert.equal(file.length, 128 + [64, 32, 16, 8, 4, 2, 1].reduce((n, s) => n + Math.max(1, s / 4) ** 2 * 8, 0), "mip chain size");
const back = decodeDXT1(file);
let err = 0; for (let i = 0; i < src.length; i += 4) err = Math.max(err, Math.abs(src[i] - back.rgba[i]), Math.abs(src[i + 1] - back.rgba[i + 1]));
assert.ok(err <= 16, "max channel error " + err);

// header matches what Roblox ships (DXT1, 1024x1024, 11 mips) when encoding at that size
const big = encodeDDS(new Uint8Array(1024 * 1024 * 4).fill(200), 1024, 1024), v = new DataView(big.buffer);
assert.equal(v.getUint32(12, true), 1024); assert.equal(v.getUint32(28, true), 11); assert.equal(v.getUint32(84, true), 0x31545844);

// Roblox's own sky decodes, if this PC has Roblox installed
const root = process.env.LOCALAPPDATA + "/Roblox/Versions";
try {
  const ver = readdirSync(root).find((d) => d.startsWith("version-"));
  const real = decodeDXT1(readFileSync(`${root}/${ver}/PlatformContent/pc/textures/sky/sky512_up.tex`));
  assert.equal(real.w, 1024);
} catch (e) { if (e.code !== "ENOENT") throw e; }
console.log("dds ok, max error", err, "size", big.length);
