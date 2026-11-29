import assert from "node:assert/strict";
import { STARTERS, flagsFor, settingsPatch, snapshot } from "./profiles.js";

for (const s of STARTERS) assert.ok(s.visuals, `${s.id} has a look`);
const settings = { hud: { enabled: true, style: "readout", widgets: { fps: { on: true } }, crosshair: { on: false, color: "#fff" } }, boost: false, visuals: { applied: null, profiles: [{ name: "x" }] } };
const comp = settingsPatch(STARTERS[0], settings);
assert.equal(comp.hud.crosshair.on, true); assert.equal(comp.hud.crosshair.color, "#fff"); assert.deepEqual(comp.hud.widgets, settings.hud.widgets);
assert.equal(comp.boost, true); assert.equal(comp.visuals.profiles.length, 1);
const snap = snapshot("  Mine  ", settings, { DFIntTaskSchedulerTargetFps: 144 });
assert.equal(snap.name, "Mine");
const restored = settingsPatch(snap, { ...settings, hud: { enabled: false } });
assert.deepEqual(restored.hud, settings.hud);
assert.equal(flagsFor(snap, {}).DFIntTaskSchedulerTargetFps, 144);
assert.equal(flagsFor({ visuals: null }, { Keep: 1 }).Keep, 1);
console.log("profiles ok");
