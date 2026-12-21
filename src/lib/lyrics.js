// Song lyrics from LRCLIB (lrclib.net, free, no account). Only title, artist, album and length are sent.
// Pure helpers so Node tests can load them; the fetch function is passed in.

/** "[00:12.34][01:02.00] text" -> [{ t: ms, text }], sorted. Skips [ar:], [ti:], [offset:] etc but applies [offset:]. */
export function parseLrc(text) {
  const out = [];
  let offset = 0;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const off = raw.match(/^\[offset:\s*([+-]?\d+)\s*\]/i);
    if (off) { offset = Number(off[1]) || 0; continue; }
    const stamps = [];
    let rest = raw, m;
    while ((m = rest.match(/^\s*\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/))) {
      const frac = m[3] ? Number(m[3].padEnd(3, "0")) : 0;
      stamps.push((Number(m[1]) * 60 + Number(m[2])) * 1000 + frac);
      rest = rest.slice(m[0].length);
    }
    const words = rest.replace(/<\d+:\d+(?:\.\d+)?>/g, "").trim(); // strip enhanced-LRC word stamps
    for (const t of stamps) out.push({ t: Math.max(0, t - offset), text: words });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** Plain (unsynced) lyrics -> [{ t: null, text }], blank lines dropped. */
export function plainLines(text) {
  return String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((text) => ({ t: null, text }));
}

/** Index of the line being sung at `ms`, or -1 before the first line. Binary search. */
export function currentLine(lines, ms) {
  if (!lines?.length || lines[0].t == null) return -1;
  let lo = 0, hi = lines.length - 1, at = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].t <= ms) { at = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return at;
}

/** Playback position now, from the media session's last reported position. */
export function positionNow(media, now = Date.now()) {
  if (!media) return 0;
  const base = media.pos || 0;
  const drift = media.playing && media.at > 0 ? Math.max(0, now - media.at) : 0;
  const p = base + drift;
  return media.len > 0 ? Math.min(p, media.len) : p;
}

/** Titles from players carry noise LRCLIB doesn't know: "Song - Remastered 2011", "Song (feat. X)", "[Official Video]". */
export function cleanTitle(t) {
  return String(t || "")
    .replace(/\s*[([][^)\]]*(feat\.?|ft\.|with |official|video|audio|lyrics?|visuali[sz]er|remaster|live|explicit|clean|hd|hq|4k)[^)\]]*[)\]]/gi, "")
    .replace(/\s+-\s+.*(remaster|version|edit|mix|live|mono|stereo|single|radio).*$/i, "")
    .replace(/\s+/g, " ").trim();
}

/** "Artist A, Artist B" / "A & B" / "A feat. B" -> "Artist A". YouTube adds " - Topic" and "VEVO". */
export function mainArtist(a) {
  return String(a || "").split(/\s*(?:,|;|&| x | feat\.?| ft\.| featuring )\s*/i)[0].replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();
}

const UA = { "User-Agent": "Moony launcher (moonylauncher.xyz)" };
const pick = (j) => (j?.syncedLyrics ? { synced: true, lines: parseLrc(j.syncedLyrics) } : j?.plainLyrics ? { synced: false, lines: plainLines(j.plainLyrics) } : null);

/**
 * Look a song up: exact /api/get (with duration), then /api/search by title+artist, then a free-text search.
 * Synced results win over plain ones. Resolves to { synced, lines, source } or { synced: false, lines: [] } when nothing is found.
 * @param {(url: string, opts?: object) => Promise<Response>} fetchFn
 */
export async function fetchLyrics(fetchFn, media) {
  const title = cleanTitle(media?.title), artist = mainArtist(media?.artist);
  if (!title) return { synced: false, lines: [] };
  const base = "https://lrclib.net/api";
  const json = async (url) => { try { const r = await fetchFn(url, { headers: UA }); return r.ok ? await r.json() : null; } catch { return null; } };
  let plain = null;
  if (artist) {
    const q = new URLSearchParams({ track_name: title, artist_name: artist });
    if (media.album) q.set("album_name", media.album);
    if (media.len > 0) q.set("duration", String(Math.round(media.len / 1000)));
    const got = pick(await json(`${base}/get?${q}`));
    if (got?.synced) return { ...got, source: "get" };
    plain = got;
  }
  const near = (x) => !(media.len > 0 && x.duration) || Math.abs(x.duration - media.len / 1000) < 8;
  for (const q of [artist ? { track_name: title, artist_name: artist } : null, { q: `${artist} ${title}`.trim() }].filter(Boolean)) {
    const list = await json(`${base}/search?${new URLSearchParams(q)}`);
    if (!Array.isArray(list) || !list.length) continue;
    const s = list.find((x) => x.syncedLyrics && near(x)) || list.find((x) => x.syncedLyrics);
    if (s) return { ...pick(s), source: "search" };
    plain ||= pick(list.find((x) => x.plainLyrics));
  }
  return plain ? { ...plain, source: "plain" } : { synced: false, lines: [] };
}
