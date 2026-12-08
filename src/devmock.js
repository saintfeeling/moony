// Development only: sample desktop APIs so the HUD, Tweaks and Visuals pages can be designed in a browser.
// Turn on with localStorage.setItem("moony:mock", "1") and reload. Never active in a built app (import.meta.env.DEV is false there).
import presets from "../src-tauri/src/fflag-presets.json";

if (import.meta.env.DEV && typeof window !== "undefined" && !window.orbit && localStorage.getItem("moony:mock")) {
  const ok = (status) => Promise.resolve({ ok: true, status });
  let flags = { FIntDebugForceMSAASamples: 4 };
  const kinds = {
    cursor: { label: "Cursor", group: "Cursors", ext: [".png"], available: true, presets: { classic: "Classic 2013 cursor" }, current: { name: "Classic white" } },
    crosshair: { label: "Shift-lock crosshair", group: "Cursors", ext: [".png"], available: true, presets: {}, current: null },
    ibeam: { label: "Text cursor", group: "Cursors", ext: [".png"], available: true, presets: {}, current: null },
    death: { label: "Death sound", group: "Sounds", ext: [".ogg", ".mp3"], available: true, presets: { classic: "Classic “oof”" }, current: { preset: "classic", name: "Classic “oof”" } },
    jump: { label: "Jump sound", group: "Sounds", ext: [".ogg", ".mp3"], available: true, presets: {}, current: null },
    footsteps: { label: "Footsteps", group: "Sounds", ext: [".ogg", ".mp3"], available: true, presets: {}, current: null },
    font: { label: "Font", group: "Text", ext: [".ttf", ".otf"], available: true, presets: {}, current: null },
    sky: { label: "Sky", group: "Visuals", ext: [".tex"], available: true, presets: {}, current: null },
  };
  const status = () => ({ installed: true, version: "version-2c6fd5e09aaf4cfa", upToDate: true, kinds });
  window.orbit = {
    mods: {
      status: () => Promise.resolve(status()), preview: () => Promise.resolve({}), onReapplied: () => () => {},
      preset: () => ok(status()), pick: () => Promise.resolve({ cancelled: true }), remove: () => ok(status()), online: () => ok(status()),
      skyOnline: () => ok(status()), skyImport: () => Promise.resolve({ cancelled: true }),
    },
    fflags: { get: () => Promise.resolve({ flags, installed: true, version: "version-2c6fd5e09aaf4cfa", upToDate: true }), set: (f) => { flags = f; return Promise.resolve({ flags, installed: true, upToDate: true }); }, presets: () => Promise.resolve({ ...presets, online: false }) },
    // A signed-in account with friends in every state, and some playtime, for the Home friends row and For you feed.
    auth: (() => {
      const f = (id, displayName, type, lastLocation, rootPlaceId) => ({ id, name: displayName.toLowerCase(), displayName, avatar: null, presence: { type, label: ["Offline", "Online", "In game"][type], lastLocation, rootPlaceId } });
      const friends = [f(11, "toastyy", 0), f(12, "nxva_09", 2, "Murder Mystery 2", 142823291), f(13, "lilmoonz", 1), f(14, "frostbyte", 2, "Brookhaven 🏡RP"), f(15, "Juno", 0), f(16, "pixelpip", 1)];
      return { restore: () => Promise.resolve([{ id: 1, name: "you", displayName: "You" }]), sessions: () => Promise.resolve([1]), friends: () => Promise.resolve(friends), robux: () => Promise.resolve(0), presence: () => Promise.resolve({}) };
    })(),
    playtime: { get: () => Promise.resolve({ games: { 66654135: { seconds: 40000 }, 1686885941: { seconds: 22000 }, 383310974: { seconds: 9000 } }, days: {}, history: [], sessions: [], now: null }), onUpdate: () => () => {}, onNow: () => () => {} },
    hud: { status: () => Promise.resolve({ showing: false, roblox: false, size: { width: 1920, height: 1080 } }), onStatus: () => () => {} },
    media: { get: () => Promise.resolve(null), onChange: () => () => {} },
    versions: (() => {
      const subs = new Set();
      const installed = [
        { guid: "version-2c6fd5e09aaf4cfa", version: "0.701.0.7010812", complete: true, at: Date.now() - 2 * 864e5 },
        { guid: "version-9b1d3f2a77c04e11", version: "0.699.0.6990634", complete: true, at: Date.now() - 16 * 864e5 },
        { guid: "version-44aa0e6c1b2d9f30", version: null, complete: false, at: 0 },
      ];
      const info = () => ({ channel: "production", pinned: null, latest: { guid: installed[0].guid, version: installed[0].version }, installed });
      return {
        info: () => Promise.resolve(info()), pin: () => Promise.resolve({ ok: true }), channel: (c) => Promise.resolve({ ok: true, prefs: { channel: c } }),
        remove: () => Promise.resolve({ ok: true }), open: () => Promise.resolve(),
        onProgress: (fn) => { subs.add(fn); return () => subs.delete(fn); },
        install: (guid) => new Promise((done) => { let d = 0; const total = 90e6; const tick = setInterval(() => { d = Math.min(total, d + 9e6); subs.forEach((fn) => fn({ guid, phase: "Downloading", done: d, total, speed: 18e6 })); if (d >= total) { clearInterval(tick); subs.forEach((fn) => fn({ guid, phase: "done" })); installed.unshift({ guid, version: "0.700.0.7000001", complete: true, at: Date.now() }); done({ ok: true }); } }, 300); }),
      };
    })(),
  };
}
