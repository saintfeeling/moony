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
    net: { probe: (host, n) => new Promise((ok) => setTimeout(() => ok({ ok: true, host: host === "router" ? "192.168.1.1" : host, samples: Array.from({ length: n }, () => Math.round((host === "router" ? 3 : 38) + Math.random() * (host === "router" ? 4 : 14))) }), 1200)) },
    display: { modes: () => Promise.resolve({ modes: ["1920x1080", "1680x1050", "1440x1080", "1280x1024", "1280x960", "1024x768"], current: "1920x1080", changed: false }) },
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
      return { restore: () => Promise.resolve([{ id: 1, name: "you", displayName: "You" }]), sessions: () => Promise.resolve([1]), friends: () => Promise.resolve(friends), robux: () => Promise.resolve(0), presence: () => Promise.resolve({}),
        // Server map: a stable sample city per server.
        region: (_id, _place, job) => new Promise((ok) => setTimeout(() => ok([{ country: "DE", region: "Hesse", city: "Frankfurt" }, { country: "US", region: "Virginia", city: "Ashburn" }, { country: "US", region: "California", city: "Los Angeles" }, { country: "SG", region: "", city: "Singapore" }, { country: "GB", region: "England", city: "London" }, { country: "US", region: "Texas", city: "Dallas" }, { country: "AU", region: "", city: "Sydney" }][[...String(job)].reduce((n, c) => n + c.charCodeAt(0), 0) % 7]), 250)) };
    })(),
    playtime: { get: () => Promise.resolve({ games: { 66654135: { seconds: 40000 + Number(localStorage.getItem("moony:mock-hours") || 0) * 3600 }, 1686885941: { seconds: 22000 }, 383310974: { seconds: 9000 } }, days: Object.fromEntries([0, 1, 2, 3, 6].map((n) => [new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), 2400 + n * 300])), history: [], sessions: [], now: null }), onUpdate: () => () => {}, onNow: () => () => {} },
    hud: { status: () => Promise.resolve({ showing: false, roblox: false, size: { width: 1920, height: 1080 } }), onStatus: () => () => {} },
    fps: { get: () => Promise.resolve({ state: localStorage.getItem("moony:mock-fps") || "ok" }), elevate: () => Promise.resolve(false) },
    // Blocky stand-in avatar so the 3D viewer works in the dev mock.
    avatar: {
      model3d: () => {
        const parts = [["Head", [-0.6, 4.5, -0.6], [0.6, 5.7, 0.6], "1 0.85 0.4"], ["Torso", [-1, 2, -0.5], [1, 4.5, 0.5], "0.15 0.45 0.9"], ["LArm", [-2, 2, -0.5], [-1, 4.5, 0.5], "1 0.85 0.4"], ["RArm", [1, 2, -0.5], [2, 4.5, 0.5], "1 0.85 0.4"], ["LLeg", [-1, 0, -0.5], [0, 2, 0.5], "0.2 0.6 0.25"], ["RLeg", [0, 0, -0.5], [1, 2, 0.5], "0.2 0.6 0.25"]];
        let obj = "", mtl = "", v = 0;
        for (const [n, [x0, y0, z0], [x1, y1, z1], kd] of parts) {
          mtl += `newmtl Player${n}\nKd ${kd}\n`;
          obj += `o ${n}\nusemtl Player${n}\n` + [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map((p) => `v ${p.join(" ")}\n`).join("");
          obj += [[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [4, 3, 7, 8], [1, 4, 8, 5], [2, 6, 7, 3]].map((f) => `f ${f.map((i) => i + v).join(" ")}\n`).join("");
          v += 8;
        }
        // A pure red hat textured like Roblox's files (map_Kd and map_d on the same picture).
        const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d"); g.fillStyle = "#ff0000"; g.fillRect(0, 0, 4, 4);
        mtl += "newmtl Hat\nKd 1 1 1\nmap_Kd hat.png\nmap_d hat.png\n";
        obj += "o Hat\nusemtl Hat\n" + [[-0.75, 5.7, -0.75], [0.75, 5.7, -0.75], [0.75, 6.3, -0.75], [-0.75, 6.3, -0.75], [-0.75, 5.7, 0.75], [0.75, 5.7, 0.75], [0.75, 6.3, 0.75], [-0.75, 6.3, 0.75]].map((p) => `v ${p.join(" ")}\n`).join("") + "vt 0.5 0.5\n";
        obj += [[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [4, 3, 7, 8], [1, 4, 8, 5], [2, 6, 7, 3]].map((f) => `f ${f.map((i) => `${i + v}/1`).join(" ")}\n`).join("");
        return Promise.resolve({ obj, mtl, textures: { "hat.png": c.toDataURL() }, aabb: { min: { x: -2, y: 0, z: -0.6 }, max: { x: 2, y: 6.3, z: 0.75 } } });
      },
      state: () => Promise.resolve({ type: "R6", assets: [] }),
      inventory: () => Promise.resolve({ items: [], next: null }),
      outfits: () => Promise.resolve({ items: [], next: null }),
    },
    media: { get: () => Promise.resolve({ title: "Midnight Drive", artist: "Lofi Moon", app: "Spotify", playing: true, art: null }), onChange: () => () => {}, control: () => Promise.resolve(true) },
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
    // Boost FPS page: two sessions of one game, one boosted, plus Roblox's caches.
    perf: (() => {
      const run = (n, ping, cpu, jitter) => Array.from({ length: n }, (_, i) => [i * 5, Math.round(ping + Math.sin(i / 3) * jitter + (i % 17 === 0 ? 220 : 0)), Math.min(100, Math.round(cpu + Math.cos(i / 4) * 12)), 61]);
      const log = { sessions: [
        { jobId: "a", u: 66654135, name: "Adopt Me!", start: Date.now() - 864e5, end: Date.now() - 864e5 + 2400e3, boost: true, region: { country: "DE", city: "Frankfurt" }, samples: run(80, 64, 58, 10) },
        { jobId: "b", u: 66654135, name: "Adopt Me!", start: Date.now() - 1728e5, end: Date.now() - 1728e5 + 1800e3, boost: false, region: { country: "US", region: "Virginia", city: "Ashburn" }, samples: run(60, 172, 93, 30) },
      ] };
      return { get: () => Promise.resolve(log), live: () => Promise.resolve(null), onLive: () => () => {}, onUpdate: () => () => {}, apps: () => Promise.resolve([]), clear: () => Promise.resolve() };
    })(),
    clean: (() => {
      let parts = [{ name: "Logs", bytes: 182e6 }, { name: "Download cache", bytes: 640e6 }, { name: "Asset cache", bytes: 1.31e9 }];
      return { scan: () => Promise.resolve(parts), run: () => new Promise((ok) => setTimeout(() => { const freed = parts.reduce((t, p) => t + p.bytes, 0); parts = parts.map((p) => ({ ...p, bytes: 0 })); ok({ freed, skipped: 2 }); }, 900)) };
    })(),
    feedback: { send: () => Promise.resolve(true), report: () => Promise.resolve({ files: ["roblox.log", "moony.log"] }) },
  };
}
