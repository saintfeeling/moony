import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { roblox, rustFetch } from "./roblox-web";
import { fetchLyrics } from "../lib/lyrics";
import { createTracker } from "./tracker";
import { createMods } from "./mods";
import { setupOf, summarize } from "../lib/bestsetup";
import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification";

const rust = (channel, ...args) => invoke("ipc", { channel, args });
const appWin = window.__TAURI_INTERNALS__ ? getCurrentWindow() : null;

async function notify(title, body) {
  try {
    let ok = await isPermissionGranted();
    if (!ok) ok = (await requestPermission()) === "granted";
    if (ok) sendNotification({ title: String(title).slice(0, 120), body: String(body).slice(0, 240) });
  } catch { /* best effort: ignore */ }
}

const playerDir = async () => { const st = await rust("versions:info").catch(() => null); const v = st?.installed?.find((x) => x.complete); return v ? String(v.dir) : null; };
const mods = createMods(rust, playerDir);

let watchList = [];
async function checkUpdates() {
  if (!watchList.length) return;
  const seen = (await rust("store:get", "game-updates").catch(() => null)) || {};
  for (const id of watchList.slice(0, 50)) {
    try {
      const g = await roblox.gameDetails(id);
      const prev = seen[id];
      seen[id] = g.updated;
      if (prev && g.updated && new Date(g.updated) > new Date(prev)) notify(`${g.name} just updated`, "Open Moony to see what's new.");
    } catch { /* best effort: ignore */ }
  }
  rust("store:set", "game-updates", seen).catch(() => {});
}
setInterval(checkUpdates, 15 * 60e3);

async function setFps(fps) {
  const n = Number(fps);
  if (!Number.isInteger(n) || n < 0 || n > 1000) return { ok: false, error: "Invalid FPS value" };
  const st = await rust("fflags:get");
  if (!st.installed) return { ok: false, error: "Roblox Player isn't installed" };
  const flags = { ...st.flags };
  if (n === 0) delete flags.DFIntTaskSchedulerTargetFps; else flags.DFIntTaskSchedulerTargetFps = n;
  const r = await rust("fflags:set", flags);
  return { ok: true, version: r.version };
}

const local = new Map();
const emit = (ch, data) => (local.get(ch) || []).forEach((fn) => fn(data));
const on = (ch) => (cb) => {
  const set = local.get(ch) || new Set();
  set.add(cb); local.set(ch, set);
  let un = null, gone = false;
  listen(ch, (e) => cb(e.payload)).then((u) => (gone ? u() : (un = u)));
  return () => { set.delete(cb); gone = true; un?.(); };
};
const off = () => () => {};
const unavailable = (what) => () => Promise.reject(new Error(`${what} is coming to the new Moony soon`));

const token = (id) => `moony:acct:${Number(id)}`;
async function withSession(id, fn) {
  const accounts = await rust("vault:accounts");
  if (!accounts.some((a) => a.id === Number(id))) throw new Error("This account isn't signed in");
  try { return await fn(token(id)); }
  catch (err) {
    if (err?.code === "EXPIRED") { await rust("vault:remove", Number(id)); emit("auth:expired", Number(id)); }
    throw err;
  }
}

const PUBLIC = new Set(["usersBrief", "gameEvents", "serverFaces", "sorts", "search", "gameDetails", "lookupUser", "searchUsers", "presence", "servers", "userProfile", "gameMedia", "gameMediaMany", "badges", "catalog", "placeUniverse", "searchMany", "genreGames", "news", "avatarImage"]);

const mb = (n) => (n / 1e6).toFixed(n > 1e8 ? 0 : 1);
let splashTimer = null, splashOff = null;
const splash = (s) => rust("splash:set", s).catch(() => {});
async function launch({ placeId, accountId, followUserId, jobId, linkCode, accessCode, name, icon }) {
  const title = (followUserId ? `Joining ${name || "your friend"}` : name || "Roblox").slice(0, 80);
  const opened = rust("splash:open", prefs.accent || "#ffffff", splashOpts()).catch(() => {});
  opened.then(() => splash({ title, image: /^https:\/\/[a-z0-9.-]*rbxcdn\.com\//i.test(icon || "") ? icon : null, foot: "Moony" }));
  clearTimeout(splashTimer); splashTimer = setTimeout(() => rust("splash:close", 0), 45000);
  splashOff?.(); splashOff = on("launch:progress")((p) => splash(p.total ? { step: `${p.phase} ${mb(p.done)} / ${mb(p.total)} MB`, progress: 8 + (p.done / p.total) * 45, foot: "Updating Roblox" } : { step: p.phase, progress: null }));
  const r = await launchInner({ placeId, accountId, followUserId, jobId, linkCode, accessCode });
  splashOff?.(); splashOff = null;
  if (!r.ok) { if (!r.cancelled) { splash({ step: r.error, error: true, progress: 100 }); rust("splash:close", 3500); } }
  else splash({ step: r.as ? "Loading the game…" : "Opening Roblox…", progress: 85, foot: "Moony bootstrapper" });
  if (r.ok && !r.as) rust("splash:close", 3000);
  return r;
}
async function launchInner({ placeId, accountId, followUserId, jobId, linkCode, accessCode }) {
  const isId = (v) => /^\d+$/.test(String(v));
  if (placeId && !isId(placeId)) return { ok: false, error: "Invalid place" };
  if (followUserId && !isId(followUserId)) return { ok: false, error: "Invalid user" };
  if (jobId && !/^[0-9a-f-]{36}$/i.test(String(jobId))) return { ok: false, error: "Invalid server" };
  if (linkCode && !/^[A-Za-z0-9_-]{4,64}$/.test(String(linkCode))) return { ok: false, error: "Invalid private server link" };
  if (accessCode && !/^[0-9a-f-]{36}$/i.test(String(accessCode))) return { ok: false, error: "Invalid private server" };
  const signedIn = accountId && (await rust("vault:accounts")).some((a) => a.id === Number(accountId));
  if (!signedIn) {
    if (!placeId) return { ok: false, error: "Sign in to join friends" };
    if (accessCode) return { ok: false, error: "Sign in to join this private server" };
    await rust("open:url", `roblox://placeId=${placeId}${jobId ? `&gameInstanceId=${jobId}` : ""}${linkCode ? `&linkCode=${linkCode}` : ""}`);
    return { ok: true, as: null };
  }
  try {
    splash({ step: "Checking for Roblox updates…", progress: 8 });
    const [rbx, ticket] = await Promise.all([rust("roblox:ensure"), withSession(accountId, (c) => roblox.authTicket(c))]);
    splash({ channel: rbx.channel || "production", version: rbx.version || "", step: "Starting Roblox…", progress: 60, foot: "Moony" });
    if (await mods.reapplyIfNeeded().catch(() => false)) emit("mods:reapplied", await mods.status());
    if (await rust("splash:cancelled")) return { ok: false, cancelled: true };
    const tracker = String(Date.now() * 1000 + Math.floor(Math.random() * 1000));
    const request = followUserId ? `request=RequestFollowUser&userId=${followUserId}`
      : accessCode ? `request=RequestPrivateGame&placeId=${placeId}&accessCode=${accessCode}`
      : linkCode ? `request=RequestPrivateGame&placeId=${placeId}&linkCode=${linkCode}`
      : jobId ? `request=RequestGameJob&placeId=${placeId}&gameId=${jobId}&isPlayTogetherGame=false`
      : `request=RequestGame&placeId=${placeId}&isPlayTogetherGame=false`;
    const launcherUrl = `https://assetgame.roblox.com/game/PlaceLauncher.ashx?${request}&browserTrackerId=${tracker}`;
    await rust("roblox:start", { dir: rbx.dir, ticket, launcherUrl, tracker });
    return { ok: true, as: accountId, fast: true };
  } catch (err) {
    return { ok: false, error: String(err?.message || err).replace(/^.*Error: /, ""), expired: err?.code === "EXPIRED" };
  }
}

let discordPrefs = {};
function updateDiscord() {
  if (!discordPrefs.enabled || !nowPlaying) return rust("discord:set", null).catch(() => {});
  const named = discordPrefs.showGame !== false && nowPlaying.name;
  rust("discord:set", { details: named ? `Playing ${nowPlaying.name}`.slice(0, 128) : "Playing Roblox", state: "via Moony", startTimestamp: nowPlaying.startedAt, largeImageKey: named ? nowPlaying.icon : "", largeImageText: named ? nowPlaying.name.slice(0, 128) : "", joinUrl: named && discordPrefs.joinButton !== false && nowPlaying.placeId && nowPlaying.jobId ? `https://www.roblox.com/games/start?placeId=${nowPlaying.placeId}&gameInstanceId=${nowPlaying.jobId}` : "" }).catch(() => {});
}
const splashOpts = () => { const l = prefs.loading || {}; return new URLSearchParams({ style: l.style || "classic", tag: (l.tagline || "").slice(0, 60), art: l.gameArt === false ? "0" : "1", fx: l.fx || "none" }).toString().split("+").join("%20"); };

let prefs = {};
let nowPlaying = null;
const tracker = createTracker(rust, emit);
tracker.on("start", async (s) => {
  clearTimeout(splashTimer);
  splash({ step: "You're in!", progress: 100 });
  rust("splash:close", 500).catch(() => {});
  nowPlaying = { universeId: s.universeId, placeId: s.placeId, jobId: s.jobId, name: null, icon: null, startedAt: s.startedAt };
  if (s.universeId) {
    // The lookup can finish after you left; a stale answer used to bring back "playing" for good.
    try { const g = await roblox.gameDetails(s.universeId); if (tracker.current?.jobId !== s.jobId) return; nowPlaying = { ...nowPlaying, name: g.name, icon: g.icon }; tracker.setMeta(s.universeId, { name: g.name, icon: g.icon, placeId: g.placeId }); } catch { /* best effort: ignore */ }
  }
  if (tracker.current?.jobId === s.jobId) emit("game:now", nowPlaying);
  updateDiscord();
});
// While a game runs and Moony isn't the window in front, the main window goes quiet: CSS animations pause,
// videos pause, and canvas loops (snow, 3D avatar) check the class and skip their frames. Roblox gets the GPU.
let paused = [], winVisible = true;
function bgCheck() {
  const on = !winVisible || (!!nowPlaying && !document.hasFocus());
  const root = document.documentElement;
  if (on === root.classList.contains("moony-bg")) return;
  root.classList.toggle("moony-bg", on);
  if (on) { paused = [...document.querySelectorAll("video")].filter((v) => !v.paused); paused.forEach((v) => v.pause()); }
  else { paused.forEach((v) => v.play?.().catch(() => {})); paused = []; }
}
window.addEventListener("focus", bgCheck); window.addEventListener("blur", bgCheck);
// Hidden in the tray or minimised: Rust says so (the page itself isn't told), and the same quiet mode applies.
if (window.__TAURI_INTERNALS__) {
  rust("win:visible").then((v) => { winVisible = v !== false; bgCheck(); }).catch(() => {});
  listen("win:visible", (e) => { winVisible = e.payload !== false; bgCheck(); });
}
tracker.on("start", () => setTimeout(bgCheck, 0));
tracker.on("end", () => setTimeout(bgCheck, 0));
let perf = null, perfLog = null, perfTimer = null, liteOn = false;
async function perfLoad() { if (!perfLog) perfLog = (await rust("store:get", "perf").catch(() => null)) || { sessions: [] }; return perfLog; }
// Read the history in the background soon after start, so the Performance page opens instantly.
setTimeout(() => perfLoad().catch(() => {}), 4000);
tracker.on("start", (s) => {
  if (perf && perf.jobId === s.jobId) { perf.u = s.universeId || perf.u; return; }
  perf = { jobId: s.jobId, u: s.universeId, start: Date.now(), boost: !!prefs.boost, samples: [] };
  { const p0 = perf; rust("fflags:get").then((st) => { p0.setup = setupOf(st?.flags || {}); }).catch(() => {}); } // which Tune setup this session ran with
  if (prefs.boost) setTimeout(() => rust("boost:on", prefs.boostClose || []).catch(() => {}), 4000);
  if (prefs.stretchRes) rust("display:set", prefs.stretchRes).catch(() => {});
  if (prefs.lite && !liteOn) { liteOn = true; rust("lite:set", true).catch(() => {}); }
  clearInterval(perfTimer);
  perfTimer = setInterval(async () => {
    const p = perf; // the game can end while we wait below, which sets perf to null
    if (!p) return;
    const [ping, use] = await Promise.all([rust("net:ping").catch(() => -1), rust("sys:usage").catch(() => null)]);
    p.samples.push([Math.round((Date.now() - p.start) / 1000), ping, use?.cpu ?? null, use?.ram ?? null]);
    if (p.samples.length > 1440) p.samples.shift();
    if (perf === p) emit("perf:live", p);
  }, 5000);
});
tracker.on("end", async () => {
  clearInterval(perfTimer);
  rust("boost:off").catch(() => {});
  rust("display:reset").catch(() => {});
  if (liteOn) { liteOn = false; rust("lite:set", false).catch(() => {}); }
  const p = perf; perf = null;
  if (!p || p.samples.length < 3) return;
  const log = await perfLoad();
  log.sessions.unshift({ ...p, end: Date.now(), name: tracker.summary().games[p.u]?.name || null });
  log.sessions.length = Math.min(log.sessions.length, 20);
  (log.summaries ||= []).unshift(summarize(log.sessions[0])); log.summaries.length = Math.min(log.summaries.length, 400); // small per-session numbers kept longer for Auto-best
  rust("store:set", "perf", log).catch(() => {});
  emit("perf:update", log);
});
tracker.on("server", async (s) => {
  const region = await roblox.ipRegion(s.ip).catch(() => null);
  if (nowPlaying && nowPlaying.jobId === s.jobId) { nowPlaying = { ...nowPlaying, region, ip: s.ip }; emit("game:now", nowPlaying); }
  if (region?.country) tracker.tagServer(s.jobId, { region: { city: region.city || "", region: region.region || "", country: region.country } });
});
tracker.on("end", ({ reason, session }) => {
  // Leaving a game (Roblox closes, Moony comes to the front) is handled in Rust: src-tauri/src/leave_watch.rs.
  const last = nowPlaying;
  nowPlaying = null;
  emit("game:now", null);
  updateDiscord();
  if (reason === "disconnected" && session?.jobId && session.placeId) notify("Disconnected from Roblox", `Open Moony to rejoin the same ${last?.name || "game"} server.`);
  if (reason === "disconnected" && session?.jobId && session.placeId) emit("game:disconnected", { placeId: session.placeId, jobId: session.jobId, universeId: session.universeId, name: last?.name || "your game", icon: last?.icon || null });
});

async function handleLink(uri) {
  if (!/^roblox(-player)?:/i.test(String(uri))) return;
  if (/^roblox-player:/i.test(uri)) {
    const parts = Object.fromEntries(uri.replace(/^roblox-player:/i, "").split("+").map((kv) => { const i = kv.indexOf(":"); return [kv.slice(0, i), kv.slice(i + 1)]; }));
    await rust("splash:open", prefs.accent || "#ffffff", splashOpts()).catch(() => {});
    splash({ title: parts.launchmode === "app" ? "Roblox" : "Joining game", step: "Checking for Roblox updates…", progress: 8, foot: "Moony bootstrapper" });
    splashOff?.(); splashOff = on("launch:progress")((p) => splash(p.total ? { step: `${p.phase} ${mb(p.done)} / ${mb(p.total)} MB`, progress: 8 + (p.done / p.total) * 50 } : { step: p.phase, progress: null }));
    try {
      const rbx = await rust("roblox:ensure");
      splash({ channel: rbx.channel || "production", version: rbx.version || "", step: "Starting Roblox…", progress: 70 });
      if (await rust("splash:cancelled")) return;
      const args = ["--app"];
      if (parts.gameinfo) args.push("-t", parts.gameinfo);
      if (parts.placelauncherurl) args.push("-j", decodeURIComponent(parts.placelauncherurl));
      if (parts.browsertrackerid) args.push("-b", parts.browsertrackerid);
      args.push(`--launchtime=${parts.launchtime || Date.now()}`, "--rloc", parts.robloxLocale || "en_us", "--gloc", parts.gameLocale || "en_us");
      await rust("roblox:start-link", { dir: rbx.dir, args });
      splash({ step: parts.placelauncherurl ? "Loading the game…" : "Opening Roblox…", progress: 85 });
      if (!parts.placelauncherurl) rust("splash:close", 2500);
      else { clearTimeout(splashTimer); splashTimer = setTimeout(() => rust("splash:close", 0), 45000); }
    } catch (e) { splash({ step: String(e?.message || e), error: true, progress: 100 }); rust("splash:close", 4000); }
    finally { splashOff?.(); splashOff = null; }
  } else {
    const q = new URLSearchParams(uri.replace(/^roblox:\/*/i, "").replace(/^\?/, ""));
    const placeId = q.get("placeId") || q.get("placeid");
    if (placeId) launch({ placeId, accountId: prefs.activeAccountId, jobId: q.get("gameInstanceId") || undefined, linkCode: q.get("linkCode") || undefined, name: "Roblox" });
  }
}

// Music: read the media session only when something shows it (a music widget on the visible overlay,
// or the overlay page open in Moony). The overlay moves the time bar and lyrics itself between reads.
let media = null, hudShowing = false;
const MUSIC = ["music", "musicctl", "visualizer"];
const musicWanted = () => (hudShowing && MUSIC.some((id) => prefs.hud?.widgets?.[id]?.on)) || (local.get("media:change")?.size > 0 && !document.hidden);
async function mediaTick() {
  if (musicWanted()) {
    const m = await rust("media:info").catch(() => null);
    if (JSON.stringify(m) !== JSON.stringify(media)) { media = m; emit("media:change", m); hudTick(); } // song changes reach the overlay right away
    const want = !!(prefs.hud?.widgets?.musicctl?.on && prefs.hud.widgets.musicctl.lyrics !== false);
    const key = m && want ? `${m.artist}\u0001${m.title}` : "";
    if (key !== lyricsKey) { lyricsKey = key; lyrics = lyricsCache.get(key) ?? null; if (key && !lyricsCache.has(key)) loadLyrics(m, key); else if (key) hudTick(); }
  }
  setTimeout(mediaTick, musicWanted() ? 1500 : 4000);
}
// Synced lyrics from LRCLIB (free, no account), fetched through the Rust host (lrclib.net is on its allow list).
// null = still looking, [] = nothing found. Lines with t: null are plain (unsynced) lyrics. Kept per song, so a
// song played again (or the same song after a pause) never fetches twice.
let lyrics = null, lyricsKey = "";
const lyricsCache = new Map();
async function loadLyrics(m, key) {
  const r = await fetchLyrics(rustFetch, m).catch(() => null);
  if (r) { lyricsCache.set(key, r.lines); if (lyricsCache.size > 40) lyricsCache.delete(lyricsCache.keys().next().value); }
  if (key !== lyricsKey) return;
  lyrics = r?.lines || [];
  hudTick(); // show them now instead of on the next second
}
let hudPing = null, hudPingAt = 0, hudSys = null, hudSysAt = 0, hudFps = null, lastPush = "";
// Runs once a second only while the overlay is on screen (Rust tells us through hud:status), and pushes
// to the overlay only when something it shows changed, so the overlay doesn't re-render for nothing.
async function hudTick() {
  if (!hudShowing) return;
  const hp = prefs.hud || {};
  const anyOn = (...ids) => ids.some((id) => hp.widgets?.[id]?.on); // several widgets share the same reading
  if (anyOn("ping", "signal", "pinggraph", "stats") && Date.now() - hudPingAt > 5000) { hudPingAt = Date.now(); rust("net:ping").then((ms) => { hudPing = ms; }).catch(() => {}); }
  if (anyOn("system", "gauges", "stats") && Date.now() - hudSysAt > 1900) { hudSysAt = Date.now(); hudSys = await rust("sys:usage").catch(() => hudSys); }
  hudFps = anyOn("fps") ? await rust("fps:get").catch(() => null) : null;
  const time = anyOn("clock", "bigclock", "session", "card", "stats", "breaks", "date") ? Date.now() : Math.floor(Date.now() / 60000) * 60000;
  const state = { prefs: hp, now: nowPlaying, media, lyrics, system: hudSys, ping: hudPing, fps: hudFps, time };
  const key = JSON.stringify(state);
  if (key === lastPush) return;
  lastPush = key;
  rust("hud:push", state).catch(() => {});
}

if (window.__TAURI_INTERNALS__ && !window.orbit) {
  window.open = (url) => { if (/^https:\/\//.test(String(url))) rust("open:url", String(url)).catch(() => {}); return null; };
  document.addEventListener("click", (e) => { const a = e.target.closest?.("a[href^='https://']"); if (a) { e.preventDefault(); rust("open:url", a.href).catch(() => {}); } }, true);
  tracker.start();
  setInterval(hudTick, 1000);
  rust("hud:status").then((st) => { hudShowing = !!st?.showing; }).catch(() => {});
  listen("hud:status", (e) => { const was = hudShowing; hudShowing = !!e.payload?.showing; if (hudShowing && !was) { lastPush = ""; hudTick(); } });
  mediaTick();
  rust("app:argv").then((argv) => argv.slice(1).forEach(handleLink)).catch(() => {});
  listen("app:argv", (e) => (e.payload || []).slice(1).forEach(handleLink));
  window.orbit = {
    isDesktop: true,
    runtime: "tauri",
    update: { get: () => rust("update:get"), check: () => rust("update:check"), apply: () => rust("update:apply"), onState: on("update:state") },
    display: { modes: () => rust("display:modes") },
    multi: { get: () => rust("multi:get"), set: (on) => rust("multi:set", on) },
    startup: { get: () => rust("startup:get"), set: (on) => rust("startup:set", on) },
    win: {
      minimize: () => appWin.minimize(),
      toggleMaximize: () => appWin.toggleMaximize(),
      close: () => appWin.close(),
      hide: () => rust("win:hide"),
      isMaximized: () => appWin.isMaximized(),
      onMaximized: (cb) => { let un; appWin.onResized(async () => cb(await appWin.isMaximized())).then((u) => (un = u)); return () => un?.(); },
      resizeStart: (edge) => appWin.startResizeDragging({ n: "North", s: "South", e: "East", w: "West", ne: "NorthEast", nw: "NorthWest", se: "SouthEast", sw: "SouthWest" }[edge] || "SouthEast"),
      resizeMove: () => {},
      resizeEnd: () => {},
      startDrag: () => appWin.startDragging(),
    },
    api: (method, ...args) => {
      if (!PUBLIC.has(method)) return Promise.reject(new Error("Unknown request"));
      return roblox[method](...args);
    },
    launch: (opts) => launch(typeof opts === "object" ? opts : { placeId: opts }),
    install: () => Promise.resolve(null),
    setFps: (fps) => setFps(fps),
    splashPreview: async (loading) => { const keep = prefs.loading; prefs.loading = loading; await rust("splash:open", prefs.accent || "#ffffff", splashOpts()).catch(() => {}); prefs.loading = keep; rust("splash:set", { title: "Preview", step: "Joining server…", progress: 62, foot: "This is how your loading screen looks", channel: "LIVE", version: "" }).catch(() => {}); rust("splash:close", 5000).catch(() => {}); },
    savePicture: (name, b64) => rust("fs:savePicture", name, b64),
    perf: { get: () => perfLoad(), live: () => Promise.resolve(perf), onLive: on("perf:live"), onUpdate: on("perf:update"), boostNow: () => rust("boost:on", prefs.boostClose || []), apps: () => rust("boost:apps"), clear: () => { perfLog = { sessions: [] }; return rust("store:set", "perf", perfLog); } },
    net: { probe: (host, count) => rust("net:probe", host, count) },
    playtime: { get: () => Promise.resolve(tracker.summary()), onUpdate: on("playtime:update"), onNow: on("game:now") },
    avatar: {
      model3d: (acc, uid) => withSession(acc, (c) => roblox.avatar3d(c, uid)),
      state: (acc) => withSession(acc, (c) => roblox.avatarState(c)),
      inventory: (acc, kind, cursor) => withSession(acc, (c) => roblox.inventory(c, acc, kind, cursor)),
      outfits: (acc) => withSession(acc, (c) => roblox.outfits(c, acc)),
      wear: async (acc, assets) => { await withSession(acc, (c) => roblox.setWearing(c, assets)); await withSession(acc, (c) => roblox.redraw(c)); return true; },
      setType: async (acc, type) => { await withSession(acc, (c) => roblox.setAvatarType(c, type)); await withSession(acc, (c) => roblox.redraw(c)); return true; },
      wearOutfit: async (acc, id) => { await withSession(acc, (c) => roblox.wearOutfit(c, id)); await withSession(acc, (c) => roblox.redraw(c)); return true; },
    },
    openRobloxPage: (_acc, url) => rust("open:url", url),
    openStudio: () => rust("studio:open"),
    findStudio: () => rust("studio:find"),
    setPrefs: (p) => { prefs = p || {}; rust("hud:enabled", !!(prefs.hud?.enabled || prefs.hud?.crosshair?.on)).catch(() => {}); return rust("store:set", "prefs", p).catch(() => {}); },
    setZoom: () => Promise.resolve(true),
    setRadius: (r) => rust("ui:radius", Number(r) || 0),
    protocol: { get: () => rust("protocol:get"), set: (v) => rust("protocol:set", !!v) },
    media: { get: () => rust("media:info"), onChange: on("media:change"), control: (a) => rust("media:control", a) },
    fps: { get: () => rust("fps:get"), elevate: () => rust("fps:elevate") },
    hud: { status: () => rust("hud:status"), onStatus: on("hud:status"), edit: (b) => rust("hud:edit", !!b), onEdited: on("hud:edited") },
    market: {
      details: (acc, item) => withSession(acc, (c) => roblox.itemDetails(c, acc, item)),
      buy: (acc, item, price) => withSession(acc, (c) => roblox.buyItem(c, acc, item, Number(price))),
    },
    chat: {
      conversations: (acc, cursor) => withSession(acc, (c) => roblox.chatConversations(c, cursor)),
      messages: (acc, id, cursor) => withSession(acc, (c) => roblox.chatMessages(c, id, cursor)),
      send: (acc, id, text) => withSession(acc, (c) => roblox.chatSend(c, id, text)),
      markRead: (acc, id) => withSession(acc, (c) => roblox.chatRead(c, id)),
      start: (acc, uid) => withSession(acc, (c) => roblox.chatStart(c, uid)),
    },
    gameView: { frame: () => Promise.resolve(null), shots: () => Promise.resolve([]), openFolder: () => Promise.resolve(true), save: unavailable("Saving snapshots") },
    linkAccount: { take: () => Promise.resolve(false), onRequest: off },
    feedback: { send: (p) => rust("feedback:send", p) },
    shareWrapped: (p) => rust("wrapped:share", p),
    versions: {
      info: (ch) => rust("versions:info", ch ?? null),
      install: (g) => rust("versions:install", g),
      pin: (g) => rust("versions:pin", g ?? null),
      channel: (c) => rust("versions:channel", c),
      remove: (g) => rust("versions:remove", g),
      open: (g) => rust("versions:open", g),
      history: () => rust("versions:history"),
      import: async () => {
        const { open } = await import("@tauri-apps/plugin-dialog");
        const file = await open({ multiple: false, filters: [{ name: "Roblox build (.zip)", extensions: ["zip"] }] });
        return file ? rust("versions:import", file) : { cancelled: true };
      },
      onProgress: on("versions:progress"),
    },
    fflags: {
      get: () => rust("fflags:get"), set: (f) => rust("fflags:set", f), presets: () => rust("fflags:presets"),
      fromUrl: async (url) => {
        let u = String(url).trim();
        if (!/^https:\/\//.test(u)) throw new Error("Use an https:// link");
        u = u.replace(/^https:\/\/pastebin\.com\/(?!raw\/)([A-Za-z0-9]+)$/, "https://pastebin.com/raw/$1")
             .replace(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/, "https://raw.githubusercontent.com/$1/$2/$3");
        const r = await rustFetch(u);
        if (!r.ok) throw new Error(`That link returned ${r.status}`);
        return r.text();
      },
    },
    game: { onDisconnected: on("game:disconnected"), onRejoin: on("game:rejoin"), onOpen: on("game:open"), watchUpdates: (ids, enabled) => { watchList = enabled ? (ids || []).filter((x) => /^\d+$/.test(String(x))).map(Number) : []; checkUpdates(); return Promise.resolve(true); } },
    mods: {
      status: () => mods.status(),
      pick: (k) => mods.pick(k).catch((e) => ({ ok: false, error: e.message })),
      remove: (k) => mods.remove(k).catch((e) => ({ ok: false, error: e.message })),
      preset: (k, p) => mods.preset(k, p).catch((e) => ({ ok: false, error: e.message })),
      preview: (k) => mods.preview(k),
      online: (k, item) => mods.online(k, item).catch((e) => ({ ok: false, error: e.message })),
      skyOnline: (item) => mods.skyOnline(item).catch((e) => ({ ok: false, error: e.message })),
      skyImport: () => mods.skyImport().catch((e) => ({ ok: false, error: e.message })),
      apply: () => mods.apply().then((st) => ({ ok: true, status: st })).catch((e) => ({ ok: false, error: e.message })),
      onReapplied: on("mods:reapplied"),
    },
    notify: { friend: (n) => notify(n?.title || "Moony", n?.body || "").then(() => true), onClick: on("notify:click") },
    discord: { configure: (p) => { discordPrefs = p || {}; updateDiscord(); return rust("discord:configure", p); }, status: () => rust("discord:status") },
    auth: {
      login: async () => {
        const r = await rust("auth:login");
        if (!r?.ok) return r;
        try { return { ok: true, user: await roblox.me(token(r.id)) }; } catch (e) { return { ok: false, error: e.message }; }
      },
      logout: async (id) => { await withSession(id, (c) => roblox.logout(c)).catch(() => {}); await rust("vault:remove", Number(id)); return { ok: true }; },
      sessions: () => rust("vault:accounts").then((a) => a.map((x) => x.id)),
      restore: async () => {
        if (!localStorage.getItem("moony-imported")) { await rust("vault:import").catch(() => 0); localStorage.setItem("moony-imported", "1"); }
        const out = [];
        for (const a of await rust("vault:accounts")) {
          try { out.push(await roblox.me(token(a.id))); }
          catch (err) { if (err?.code === "EXPIRED") await rust("vault:remove", a.id); }
        }
        return out;
      },
      onExpired: on("auth:expired"),
      friends: (id) => withSession(id, (c) => roblox.friends(c, id)),
      presence: (id, userIds) => withSession(id, (c) => roblox.friendPresence(c, userIds)),
      servers: (id, placeId, opts) => withSession(id, (c) => roblox.servers(placeId, opts, c)),
      robux: (id) => withSession(id, (c) => roblox.robux(c, id)),
      region: (id, placeId, jobId) => withSession(id, (c) => roblox.serverRegion(c, placeId, jobId)),
      privateServers: (id) => withSession(id, (c) => roblox.privateServers(c)),
      resolveLink: (id, code) => withSession(id, (c) => roblox.resolveShareLink(c, code)),
    },
  };
}
