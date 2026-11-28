// Finds which edges of Roblox's default sky faces meet, so generated skies use the same orientation (no seams).
import { readFileSync, readdirSync } from "node:fs";
import { decodeDXT1 } from "../../src/lib/dds.js";

const root = process.env.LOCALAPPDATA + "/Roblox/Versions";
const ver = readdirSync(root).find((d) => d.startsWith("version-"));
const F = ["bk", "dn", "ft", "lf", "rt", "up"];
const faces = Object.fromEntries(F.map((f) => [f, decodeDXT1(readFileSync(`${root}/${ver}/PlatformContent/pc/textures/sky/sky512_${f}.tex`))]));
const N = 1024;
const edge = (img, side) => {
  const out = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = { top: [i, 0], bottom: [i, N - 1], left: [0, i], right: [N - 1, i] }[side];
    const d = (y * N + x) * 4; out.push(img.rgba[d] + img.rgba[d + 1] + img.rgba[d + 2]);
  }
  return out;
};
const S = ["top", "bottom", "left", "right"];
const res = [];
for (const a of F) for (const sa of S) {
  let best = null;
  for (const b of F) { if (b === a) continue; for (const sb of S) for (const rev of [false, true]) {
    const ea = edge(faces[a], sa), eb = edge(faces[b], sb); if (rev) eb.reverse();
    const d = ea.reduce((n, v, i) => n + Math.abs(v - eb[i]), 0) / N;
    if (!best || d < best.d) best = { b, sb, rev, d };
  } }
  res.push(`${a}.${sa} -> ${best.b}.${best.sb}${best.rev ? " (reversed)" : ""}  diff ${best.d.toFixed(1)}`);
}
console.log(res.join("\n"));
