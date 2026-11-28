import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PRESETS, QUALITY, VISUAL_KEYS, mergeFlags, toFlags, validate } from "./visuals.js";

// every preset is a valid profile, and every flag it writes is one Moony already ships in its allowlisted presets
const shipped = new Set(JSON.parse(readFileSync(new URL("../../src-tauri/src/fflag-presets.json", import.meta.url))).presets.flatMap((p) => Object.keys(p.flags)));
for (const p of PRESETS) {
  assert.deepEqual(validate(p.profile), p.profile, p.id);
  for (const k of Object.keys(toFlags(p.profile))) assert.ok(shipped.has(k), `${p.id} uses ${k}, which isn't in Moony's allowlisted presets`);
}
for (const k of VISUAL_KEYS) assert.ok(shipped.has(k), k);
assert.equal(PRESETS.length, 7);

// merging keeps the user's other flags and replaces only Visuals' own
const mine = { DFIntTaskSchedulerTargetFps: 240, FIntDebugForceMSAASamples: 2 };
const merged = mergeFlags(mine, PRESETS.find((p) => p.id === "cinematic").profile);
assert.equal(merged.DFIntTaskSchedulerTargetFps, 240);
assert.equal(merged.FIntDebugForceMSAASamples, 8);
assert.deepEqual(mergeFlags(merged, null), { DFIntTaskSchedulerTargetFps: 240 }, "turning Visuals off removes only its flags");

// "game decides" writes nothing
assert.deepEqual(toFlags({ textures: "auto", aa: "auto", grass: "on", detail: "auto" }), {});
assert.equal(Object.keys(toFlags({ ...QUALITY.low })).length, 9); // 2 texture + 1 AA + 2 grass + 4 far-detail

// imported profiles are checked
assert.throws(() => validate("x"), /isn't a Moony Visuals profile/);
assert.throws(() => validate({ v: 2, name: "a" }), /different version/);
assert.throws(() => validate({ v: 1, name: "a", sky: "../evil", textures: 3, aa: 4, grass: "on", detail: "auto" }), /unknown sky/);
assert.throws(() => validate({ v: 1, name: "a", sky: null, textures: 9, aa: 4, grass: "on", detail: "auto" }), /Texture detail/);
assert.equal(validate({ v: 1, name: "  Mine  ", sky: "aurora", quality: "weird", textures: 2, aa: "auto", grass: "still", detail: "low" }).quality, "custom");
console.log("visuals ok");
