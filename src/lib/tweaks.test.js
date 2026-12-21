import { test } from "node:test";
import assert from "node:assert/strict";
import { PRESETS, TWEAKS, byId, readTweak, writeTweak, isChanged, applyPreset, presetOn, resetTweaks, parseImport, exportText } from "./tweaks.js";

test("choice tweak round-trips and keeps other flags", () => {
  const f = writeTweak(byId.fps, { FFlagOther: true }, "144");
  assert.deepEqual(f, { FFlagOther: true, DFIntTaskSchedulerTargetFps: 144 });
  assert.equal(readTweak(byId.fps, f), "144");
  assert.deepEqual(writeTweak(byId.fps, f, "default"), { FFlagOther: true });
});

test("renderer options replace each other", () => {
  const f = writeTweak(byId.renderer, writeTweak(byId.renderer, {}, "vulkan"), "opengl");
  assert.deepEqual(f, { FFlagDebugGraphicsPreferOpenGL: true });
});

test("hand-set values read as custom", () => {
  assert.equal(readTweak(byId.fps, { DFIntTaskSchedulerTargetFps: 75 }), "custom");
  assert.equal(readTweak(byId.grass, { FIntFRMMinGrassDistance: 0 }), "custom");
  assert.equal(isChanged(byId.grass, {}), false);
});

test("presets apply cleanly and are detected", () => {
  for (const p of PRESETS) {
    const f = applyPreset(p, { DFIntTaskSchedulerTargetFps: 75, FFlagKeepMe: 1 });
    assert.ok(presetOn(p, f), p.name);
    assert.equal(f.FFlagKeepMe, 1);
    for (const q of PRESETS) if (q !== p) assert.ok(!presetOn(q, f));
  }
  assert.deepEqual(resetTweaks(TWEAKS, applyPreset(PRESETS[0], {})), {});
});

test("import accepts exports and plain objects, drops bad entries", () => {
  assert.deepEqual(parseImport(exportText({ FIntA: 1 })), { FIntA: 1 });
  assert.deepEqual(parseImport('{"FFlagX": true, "bad key": 1, "FIntY": {}}'), { FFlagX: true });
  assert.throws(() => parseImport("[1]"));
});
