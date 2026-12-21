import test from "node:test";
import assert from "node:assert/strict";
import { compute, hrs, clock } from "./wrapped.js";

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime();
const now = new Date(2026, 11, 21, 20, 0);

test("compute sums only sessions inside the range and finds tops, streak and peak hour", () => {
  const playtime = {
    games: { 1: { name: "Blox Fruits", icon: "a.png" }, 2: { name: "Doors" } },
    sessions: [
      { u: 1, start: at(10, 21), end: at(10, 23) },        // 2h
      { u: 2, start: at(11, 21), end: at(11, 21, 30) },    // 30m
      { u: 1, start: at(12, 22), end: at(12, 23) },        // 1h
      { u: 2, start: at(14, 9), end: at(14, 10) },         // 1h, breaks the streak
      { u: 1, start: new Date(2026, 10, 30, 10).getTime(), end: new Date(2026, 10, 30, 11).getTime() }, // last month
    ],
  };
  const d = compute(playtime, "month", (s) => s, now);
  assert.equal(d.label, "December 2026");
  assert.equal(d.total, 4.5 * 3600);
  assert.equal(d.count, 4);
  assert.equal(d.games, 2);
  assert.deepEqual(d.top.map((t) => [t.name, t.secs]), [["Blox Fruits", 10800], ["Doors", 5400]]);
  assert.equal(d.streak, 3);
  assert.equal(d.daysPlayed, 4);
  assert.equal(d.peak, 21);
  assert.equal(d.vibe, "Evening gamer");
  assert.equal(d.longest.name, "Blox Fruits");
  assert.equal(d.bestDay.day, "2026-12-10");
});

test("compute is empty and honest with no sessions", () => {
  const d = compute({ sessions: [] }, "year", (s) => s, now);
  assert.equal(d.total, 0);
  assert.equal(d.top.length, 0);
  assert.equal(d.vibe, "");
  assert.equal(d.longest, null);
});

test("formatters", () => {
  assert.equal(hrs(90), "2m");
  assert.equal(hrs(5400), "1.5h");
  assert.equal(hrs(40 * 3600), "40h");
  assert.equal(clock(0), "12 AM");
  assert.equal(clock(21), "9 PM");
});
