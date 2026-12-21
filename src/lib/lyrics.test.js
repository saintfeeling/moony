import test from "node:test";
import assert from "node:assert/strict";
import { parseLrc, plainLines, currentLine, positionNow, cleanTitle, mainArtist, fetchLyrics } from "./lyrics.js";

test("parseLrc handles fractions, repeated stamps, metadata, offset and word stamps", () => {
  const l = parseLrc("[ar: Someone]\n[offset:+500]\n[00:01.5] Hello\r\n[01:02.00][00:30.25]Chorus\n[00:10:12]<00:10.20>Word <00:11.00>stamps\n[00:40.00]");
  assert.deepEqual(l, [
    { t: 1000, text: "Hello" },
    { t: 9620, text: "Word stamps" },
    { t: 29750, text: "Chorus" },
    { t: 39500, text: "" },
    { t: 61500, text: "Chorus" },
  ]);
});

test("plainLines drops blanks and has no time", () => {
  assert.deepEqual(plainLines("a\n\n b \n"), [{ t: null, text: "a" }, { t: null, text: "b" }]);
});

test("currentLine picks the last line that has started", () => {
  const l = [{ t: 1000, text: "a" }, { t: 5000, text: "b" }, { t: 9000, text: "c" }];
  assert.equal(currentLine(l, 0), -1);
  assert.equal(currentLine(l, 1000), 0);
  assert.equal(currentLine(l, 4999), 0);
  assert.equal(currentLine(l, 5000), 1);
  assert.equal(currentLine(l, 99999), 2);
  assert.equal(currentLine([], 5), -1);
  assert.equal(currentLine(plainLines("x"), 5), -1);
});

test("positionNow adds time since the last update only while playing, capped at length", () => {
  assert.equal(positionNow({ pos: 1000, at: 10_000, playing: true, len: 200_000 }, 12_500), 3500);
  assert.equal(positionNow({ pos: 1000, at: 10_000, playing: false, len: 200_000 }, 12_500), 1000);
  assert.equal(positionNow({ pos: 199_000, at: 0, playing: true, len: 200_000 }, 1e12), 199_000);
  assert.equal(positionNow({ pos: 199_000, at: 1, playing: true, len: 200_000 }, 1e6), 200_000);
});

test("cleanTitle and mainArtist strip player noise", () => {
  assert.equal(cleanTitle("Bohemian Rhapsody - Remastered 2011"), "Bohemian Rhapsody");
  assert.equal(cleanTitle("Blinding Lights (Official Video)"), "Blinding Lights");
  assert.equal(cleanTitle("Stay (feat. Justin Bieber)"), "Stay");
  assert.equal(cleanTitle("Mr. Brightside"), "Mr. Brightside");
  assert.equal(mainArtist("The Kid LAROI, Justin Bieber"), "The Kid LAROI");
  assert.equal(mainArtist("Queen - Topic"), "Queen");
  assert.equal(mainArtist("Simon & Garfunkel"), "Simon");
});

const res = (body, ok = true) => Promise.resolve({ ok, json: () => Promise.resolve(body) });

test("fetchLyrics prefers an exact synced match", async () => {
  const urls = [];
  const r = await fetchLyrics((u) => { urls.push(u); return res({ syncedLyrics: "[00:01.00]hi" }); }, { title: "Song - Remastered", artist: "A, B", len: 180_400 });
  assert.equal(r.synced, true);
  assert.deepEqual(r.lines, [{ t: 1000, text: "hi" }]);
  assert.match(urls[0], /\/api\/get\?track_name=Song&artist_name=A&duration=180$/);
});

test("fetchLyrics falls back to search, then to plain lyrics, then to nothing", async () => {
  const synced = await fetchLyrics((u) => (u.includes("/get?") ? res(null, false) : res([{ plainLyrics: "x" }, { syncedLyrics: "[00:02.00]yo", duration: 100 }])), { title: "S", artist: "A", len: 100_000 });
  assert.deepEqual(synced, { synced: true, lines: [{ t: 2000, text: "yo" }], source: "search" });
  const plain = await fetchLyrics((u) => (u.includes("/get?") ? res({ plainLyrics: "one\ntwo" }) : res([])), { title: "S", artist: "A" });
  assert.deepEqual(plain, { synced: false, lines: [{ t: null, text: "one" }, { t: null, text: "two" }], source: "plain" });
  const none = await fetchLyrics(() => Promise.reject(new Error("offline")), { title: "S", artist: "A" });
  assert.deepEqual(none, { synced: false, lines: [] });
});
