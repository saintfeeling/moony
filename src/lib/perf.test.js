import test from "node:test";
import assert from "node:assert";
import { boostCompare, lagReasons, sessionStats } from "./perf.js";

const run = (n, ping, cpu, ram = 50) => Array.from({ length: n }, (_, i) => [i * 5, ping, cpu, ram]);

test("stats count spikes, lost replies and maxed CPU", () => {
  const s = sessionStats([[0, 40, 99, 50], [5, 300, 50, 50], [10, -1, 96, 50]]);
  assert.deepEqual([s.ping, s.spikes, s.lost, s.cpuHigh], [170, 1, 1, 2]);
});

test("lag reasons name the server city and the CPU", () => {
  const r = lagReasons({ samples: run(10, 210, 100), region: { city: "Frankfurt" } });
  assert.match(r[0], /High ping to Frankfurt: 210 ms/);
  assert.match(r[1], /CPU at 100%/);
  assert.deepEqual(lagReasons({ samples: run(10, 40, 30) }), []);
});

test("boost compare prefers the same game", () => {
  const a = { u: 1, boost: true, samples: run(5, 40, 50) }, b = { u: 1, boost: false, samples: run(5, 60, 70) }, c = { u: 2, boost: false, samples: run(5, 200, 90) };
  const r = boostCompare([a, b, c], a);
  assert.deepEqual([r.on.ping, r.off.ping, r.sameGame], [40, 60, true]);
  assert.equal(boostCompare([a], a), null);
});
