import test from "node:test";
import assert from "node:assert/strict";
import { pickBest, setupOf, setupKey, applySetup, gainLine, summarize } from "./bestsetup.js";
import { PRESETS, applyPreset } from "./tweaks.js";

const perf = { preset: "performance", values: { fps: "240", quality: "1" } };
const bal = { preset: "balanced", values: { fps: "144", quality: "10" } };
const rec = (u, setup, cpu, ping, n = 20) => ({ u, setup, cpu, ping, n, end: 1 });

test("nothing until two different setups were measured for the game", () => {
  assert.equal(pickBest([], 1), null);
  assert.equal(pickBest([rec(1, perf, 40, 50), rec(1, perf, 42, 50)], 1), null);
  assert.equal(pickBest([rec(1, perf, 40, 50), rec(2, bal, 60, 50)], 1), null, "other games don't count");
});

test("picks the lower-CPU setup and reports the real drop against the current one", () => {
  const r = pickBest([rec(1, perf, 40, 60), rec(1, bal, 80, 60), rec(1, bal, 80, 60)], 1, bal);
  assert.equal(r.best.key, setupKey(perf));
  assert.equal(r.cpuDrop, 50);
  assert.equal(r.pingDrop, 0);
  assert.equal(gainLine(r), "Lower CPU by ~50% last time");
});

test("silent when you already use the best setup or the gain is tiny", () => {
  assert.equal(pickBest([rec(1, perf, 40, 60), rec(1, bal, 80, 60)], 1, perf), null);
  assert.equal(pickBest([rec(1, perf, 79, 60), rec(1, bal, 80, 61)], 1, bal), null);
});

test("ignores sessions too short to measure and sessions without a setup", () => {
  assert.equal(pickBest([rec(1, perf, 10, 20, 3), rec(1, bal, 80, 60), rec(1, null, 5, 5)], 1, bal), null);
});

test("won't trade a big ping loss for CPU", () => {
  assert.equal(pickBest([rec(1, perf, 40, 200), rec(1, bal, 50, 40)], 1, bal), null);
});

test("raw sessions with samples are summarized the same way", () => {
  const s = (setup, cpu) => ({ u: 7, setup, samples: Array.from({ length: 10 }, (_, i) => [i * 5, 50, cpu, 40]) });
  const r = pickBest([s(perf, 30), s(bal, 60)], 7);
  assert.equal(r.best.cpu, 30);
  assert.equal(summarize(s(perf, 30)).n, 10);
});

test("setupOf names presets and round-trips through applySetup", () => {
  const flags = applyPreset(PRESETS[0], {});
  const s = setupOf(flags);
  assert.equal(s.preset, PRESETS[0].id);
  assert.deepEqual(setupOf(applySetup(s, { Other: 1 })).values, s.values);
  assert.equal(setupOf({}).preset, "default");
  assert.equal(applySetup(s, { Other: 1 }).Other, 1, "flags Tune doesn't own are kept");
});
