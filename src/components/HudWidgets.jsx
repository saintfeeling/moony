import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { currentLine, positionNow } from "../lib/lyrics";
import { Logo } from "./Logo";

export const WIDGETS = {
  game: { label: "Current game", desc: "Game icon and name", group: "Game" },
  session: { label: "Session timer", desc: "How long you've been in this server", group: "Game" },
  region: { label: "Server region", desc: "Where your server is", group: "Game" },
  friends: { label: "Friends online", desc: "How many friends are online", group: "Game" },
  card: { label: "Game card", desc: "Game, session time and server in one panel", group: "Game", isNew: true },
  clock: { label: "Clock", desc: "Current time", group: "Time" },
  bigclock: { label: "Big clock", desc: "Large time with the date and a seconds bar", group: "Time", isNew: true },
  date: { label: "Date", desc: "Today's day and date", group: "Time" },
  breaks: { label: "Break reminder", desc: "A nudge to rest your eyes every hour", group: "Time" },
  fps: { label: "FPS", desc: "Roblox's real frame rate and 1% low", group: "PC", isNew: true },
  ping: { label: "Ping", desc: "Your connection's response time to Roblox", group: "PC" },
  pinggraph: { label: "Ping graph", desc: "Ping over the last minute as a small line", group: "PC", isNew: true },
  system: { label: "CPU and RAM", desc: "How busy your PC is, with bars", group: "PC" },
  gauges: { label: "CPU and RAM rings", desc: "The same numbers as two round gauges", group: "PC", isNew: true },
  stats: { label: "Stats strip", desc: "Ping, CPU, RAM and session time on one thin line", group: "PC", isNew: true },
  signal: { label: "Connection", desc: "Signal bars from your ping, like a phone", group: "PC", isNew: true },
  battery: { label: "Battery", desc: "Laptop battery level and charging", group: "PC" },
  music: { label: "Now playing", desc: "The song your PC is playing, compact", group: "Music", isNew: true },
  musicctl: { label: "Music and lyrics", desc: "What's playing, with the lyrics scrolling in time", group: "Music", isNew: true },
  visualizer: { label: "Music visualiser", desc: "Bars that move to your music", group: "Music" },
  text: { label: "Custom text", desc: "Your own label, like your name or stream tag", group: "Extras" },
  watermark: { label: "Made with Moony", desc: "A small Moony tag for recordings and screenshots", group: "Extras" },
};
export const WIDGET_GROUPS = ["Game", "Time", "PC", "Music", "Extras"];
export const HUD_STYLES = [
  ["chip", "Card", "Dark panels with an icon"],
  ["pill", "Pill", "Compact capsules, one line each"],
  ["esports", "Esports", "Angled panels with an accent edge"],
  ["minimal", "Minimal", "Just text, no background"],
  ["bold", "Bold", "Big numbers with an accent line"],
  ["outline", "Outline", "Clear tiles with a thin ring"],
];

const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); return `${h ? h + ":" : ""}${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
// Small line icons, one per widget, drawn at 14px.
const ICON = {
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", timer: "M10 2h4M12 9v4l2 2M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z",
  globe: "M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z",
  users: "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8",
  cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4", wifi: "M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01",
  pulse: "M3 12h4l3-8 4 16 3-8h4",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z", tag: "M3 12V4h8l9 9-8 8-9-9ZM7.5 8h.01",
};
const Ic = ({ n }) => <span className="hw-ic"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[n]} /></svg></span>;
// A tile: icon, then a small label above the value.
const Tile = ({ label, icon, children, cls = "", showLabel = true }) => (
  <div className={"hw " + cls}>{icon && <Ic n={icon} />}<span className="hw-tx">{label && showLabel && <small>{label}</small>}{children}</span></div>
);
const region = (r, demo) => (r ? (r.country === "US" ? `${r.region}, US` : `${r.city || r.region}, ${r.country}`) : demo ? "Singapore, SG" : "Unknown");

export function HudWidget({ id, state, demo, opts = {} }) {
  const now = state?.now;
  const t = state?.time || Date.now();
  const L = opts.labels !== false;
  switch (id) {
    case "game":
      return <div className="hw hw-game">{now?.icon ? <img src={now.icon} alt="" /> : <span className="hw-dot" />}<div>{L && <small>Playing</small>}<b>{now?.name || (demo ? "Your game" : "Roblox")}</b></div></div>;
    case "session":
      return <Tile label="Session" icon="timer" showLabel={L}><b>{fmt(t - (now?.startedAt || t))}</b></Tile>;
    case "clock":
      return <Tile icon="clock" showLabel={L}><b>{new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</b></Tile>;
    case "bigclock": {
      const d = new Date(t);
      return (
        <div className="hw hw-big">
          <b>{d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, "")}<sup>{d.toLocaleTimeString(undefined, { hour: "numeric" }).match(/[AP]M/i)?.[0] || ""}</sup></b>
          {L && <small>{d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</small>}
          <i className="hw-sec"><i style={{ width: `${(d.getSeconds() / 59) * 100}%` }} /></i>
        </div>
      );
    }
    case "region":
      return <Tile label="Server" icon="globe" showLabel={L}><b>{region(now?.region, demo)}</b></Tile>;
    case "friends":
      return <Tile label="Friends online" icon="users" showLabel={L}><b>{state?.prefs?.friendsOnline ?? 0}</b></Tile>;
    case "card":
      return (
        <div className="hw hw-card">
          {now?.icon ? <img src={now.icon} alt="" /> : <span className="hw-card-ph" />}
          <div>
            <b>{now?.name || (demo ? "Your game" : "Roblox")}</b>
            <span><Ic n="timer" />{fmt(t - (now?.startedAt || t))}<Ic n="globe" />{region(now?.region, demo)}</span>
          </div>
        </div>
      );
    case "gauges": {
      const cpu = state?.system?.cpu ?? (demo ? 23 : 0), ram = state?.system?.ram ?? (demo ? 61 : 0);
      return <div className="hw hw-gauges">{[["CPU", cpu], ["RAM", ram]].map(([k, v]) => <Ring key={k} label={k} v={v} />)}</div>;
    }
    case "signal": {
      const ms = demo ? 42 : state?.ping, lvl = ms == null || ms < 0 ? 0 : ms < 60 ? 4 : ms < 110 ? 3 : ms < 180 ? 2 : 1;
      return <Tile label={L ? "Connection" : null} icon="wifi" cls={"hw-signal l" + lvl}><span className="hw-bars">{[1, 2, 3, 4].map((n) => <i key={n} className={n <= lvl ? "on" : ""} />)}</span><b>{ms == null ? "…" : ms < 0 ? "Offline" : ms + " ms"}</b></Tile>;
    }
    case "stats": {
      const cpu = state?.system?.cpu ?? (demo ? 23 : null), ram = state?.system?.ram ?? (demo ? 61 : null), ms = demo ? 42 : state?.ping;
      const cells = [["Ping", ms == null ? "…" : ms < 0 ? "Off" : ms + " ms", pingClass(ms)], ["CPU", cpu == null ? "…" : cpu + "%", cpu > 85 ? "bad" : ""], ["RAM", ram == null ? "…" : ram + "%", ram > 85 ? "bad" : ""], ["Time", fmt(t - (now?.startedAt || t)), ""]];
      return <div className="hw hw-stats">{cells.map(([k, v, c]) => <span key={k} className={c}>{L && <small>{k}</small>}<b>{v}</b></span>)}</div>;
    }
    case "system": {
      const cpu = state?.system?.cpu ?? (demo ? 23 : 0), ram = state?.system?.ram ?? (demo ? 61 : 0);
      return (
        <div className="hw hw-sys">
          {[["CPU", cpu], ["RAM", ram]].map(([k, v]) => <span key={k}><small>{k}</small><b>{v}%</b><i className="hw-meter"><i style={{ width: `${v}%` }} className={v > 85 ? "hot" : ""} /></i></span>)}
        </div>
      );
    }
    case "watermark":
      return <div className="hw hw-mark"><Logo size={15} /><span>Made with <b>Moony</b></span></div>;
    case "date":
      return <Tile label={L ? new Date(t).toLocaleDateString(undefined, { weekday: "long" }) : null} icon="cal" showLabel={L}><b>{new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b></Tile>;
    case "fps": {
      const f = demo && !state?.fps ? { state: "ok", fps: 144, low: 97 } : state?.fps;
      const ok = f?.state === "ok";
      const note = !f ? "…" : f.state === "admin" ? "Needs admin" : f.state === "paused" ? "Paused" : f.state === "error" ? "Unavailable" : ok ? null : "…";
      const cls = ok ? (f.fps >= 55 ? "good" : f.fps >= 30 ? "ok" : "bad") : "";
      return (
        <div className={"hw hw-fps " + cls}>
          <span className="hw-tx">{L && <small>FPS</small>}{ok ? <b>{f.fps}</b> : <b className="dim">{note}</b>}</span>
          {ok && <span className="hw-fps-low"><small>1% low</small><em>{f.low}</em></span>}
        </div>
      );
    }
    case "ping":
      return <PingWidget ms={demo ? 42 : state?.ping} L={L} />;
    case "pinggraph":
      return <PingGraph ms={demo ? null : state?.ping} demo={demo} L={L} />;
    case "battery":
      return <BatteryWidget demo={demo} />;
    case "breaks": {
      const mins = Math.floor((t - (now?.startedAt || t)) / 60000);
      const due = mins > 0 && mins % 60 >= 58;
      if (!due && !demo) return mins >= 60 ? <Tile label="Played" icon="eye" showLabel={L}><b>{Math.floor(mins / 60)}h {mins % 60}m</b></Tile> : null;
      return <div className="hw hw-break"><b>Time for a short break</b><small>Look away from the screen for 20 seconds</small></div>;
    }
    case "text":
      return <div className="hw hw-text"><Ic n="tag" /><b>{opts.label || state?.prefs?.widgets?.text?.label || (demo ? "Your text here" : "")}</b></div>;
    case "music": {
      const m = state?.media || (demo ? { title: "Song name", artist: "Artist", playing: true } : null);
      if (!m) return null;
      return <div className="hw hw-music"><span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span><div><b>{m.title}</b>{L && <small>{m.artist || m.app || ""}</small>}</div></div>;
    }
    case "musicctl":
      return <MusicPlayer media={state?.media} lyrics={state?.lyrics} showLyrics={opts.lyrics !== false} demo={demo} />;
    case "visualizer":
      return <Visualizer media={state?.media} demo={demo} />;
    default:
      return null;
  }
}

export function Visualizer({ bars = 36, media, demo }) {
  const canvas = useRef(null);
  const [live, setLive] = useState(false);
  const playing = !!media?.playing;
  // Draws at most 30 times a second and only while music plays; when it stops, one still frame and no loop.
  // The level is read from Rust at the same pace, never faster than the frames that use it.
  useEffect(() => {
    let raf, timer, stopped = false, tauriLevel = null, smooth = 0, last = 0, col = null;
    const tauri = !!window.__TAURI_INTERNALS__;
    if (tauri) setLive(true);
    const animate = tauri ? playing : true; // the HUD page preview keeps its gentle idle wave
    const poll = async () => { if (stopped) return; try { tauriLevel = await window.__TAURI_INTERNALS__.invoke("ipc", { channel: "media:level", args: [] }); } catch { /* best effort */ } timer = setTimeout(poll, 50); };
    if (tauri && playing) poll();
    const draw = (tm) => {
      const c = canvas.current;
      if (c && tm - last >= 32) {
        last = tm;
        const g = c.getContext("2d");
        const W = Math.round(c.clientWidth * devicePixelRatio), H = Math.round(c.clientHeight * devicePixelRatio);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; col = null; } // resizing a canvas reallocates it: only when it changed
        col ||= getComputedStyle(c).getPropertyValue("--viz").trim() || "#3a66f5";
        g.clearRect(0, 0, W, H);
        const bw = W / bars;
        g.fillStyle = col;
        for (let i = 0; i < bars; i++) {
          let v;
          if (tauri && tauriLevel != null && playing) {
            if (i === 0) smooth += (Math.min(1, tauriLevel * 1.6) - smooth) * 0.35;
            const shape = 0.55 + 0.45 * Math.cos((i / bars) * Math.PI * 0.9);
            const wob = 0.65 + 0.35 * Math.sin(tm / 90 + i * 1.7) * Math.sin(tm / 230 + i * 0.6);
            v = Math.max(0.04, smooth * shape * wob);
          } else v = 0.12 + 0.1 * Math.sin(tm / 600 + i * 0.5);
          const h = Math.max(2 * devicePixelRatio, v * H);
          g.globalAlpha = 0.45 + v * 0.55;
          g.fillRect(i * bw + bw * 0.2, H - h, bw * 0.6, h);
        }
        g.globalAlpha = 1;
      }
      if (animate) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [bars, playing]);
  const m = media || (demo ? { title: "Nothing playing", artist: "Play some music to see it here", app: "", playing: false } : null);
  return (
    <div className={"hw hw-viz" + (live ? " live" : "") + (m ? " with-track" : "")}>
      {m && (
        <div className="viz-track">
          <span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span>
          <div className="viz-text"><b>{m.title}</b><small>{[m.artist, m.app && `on ${m.app}`].filter(Boolean).join(" · ")}</small></div>
        </div>
      )}
      <canvas ref={canvas} />
    </div>
  );
}

// A round gauge for a percentage.
function Ring({ label, v }) {
  const c = 2 * Math.PI * 15;
  return (
    <span className={"hw-ring" + (v > 85 ? " hot" : "")}>
      <svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" className="trk" /><circle cx="18" cy="18" r="15" className="val" strokeDasharray={`${(v / 100) * c} ${c}`} /></svg>
      <b>{v}<small>%</small></b><small>{label}</small>
    </span>
  );
}

const pingClass = (ms) => (ms == null || ms < 0 ? "" : ms < 80 ? "good" : ms < 160 ? "ok" : "bad");
function PingWidget({ ms, L }) {
  return <Tile label="Ping" icon="pulse" showLabel={L} cls={"hw-ping " + pingClass(ms)}><b>{ms == null ? "…" : ms < 0 ? "Offline" : ms + " ms"}</b></Tile>;
}

// Keeps the last 30 readings (one every few seconds) and draws them as a line.
function PingGraph({ ms, demo, L }) {
  const [hist, setHist] = useState(() => (demo ? Array.from({ length: 30 }, (_, i) => 38 + Math.round(10 * Math.sin(i / 3) + (i % 7 === 0 ? 30 : 0))) : []));
  useEffect(() => { if (!demo && ms != null && ms >= 0) setHist((h) => [...h.slice(-29), ms]); }, [ms, demo]);
  const last = hist[hist.length - 1];
  const max = Math.max(100, ...hist), w = 96, h = 26;
  const pts = hist.map((v, i) => `${(i / 29) * w},${h - (v / max) * h}`).join(" ");
  return (
    <div className={"hw hw-pg " + pingClass(last)}>
      <div>{L && <small>Ping</small>}<b>{last == null ? "…" : last + " ms"}</b></div>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
    </div>
  );
}

function BatteryWidget({ demo }) {
  const [b, setB] = useState(demo ? { level: 0.82, charging: false } : null);
  useEffect(() => {
    let bat; const upd = () => bat && setB({ level: bat.level, charging: bat.charging });
    navigator.getBattery?.().then((x) => { bat = x; upd(); x.addEventListener("levelchange", upd); x.addEventListener("chargingchange", upd); }).catch(() => {});
    return () => { bat?.removeEventListener("levelchange", upd); bat?.removeEventListener("chargingchange", upd); };
  }, []);
  if (!b) return demo ? null : <div className="hw"><small>Battery</small><b>—</b></div>;
  const pct = Math.round(b.level * 100);
  return (
    <div className={"hw hw-bat" + (pct <= 20 && !b.charging ? " low" : "")}>
      <span className="bat-ico"><i style={{ width: pct + "%" }} /></span>
      <b>{pct}%</b>{b.charging && <small>charging</small>}
    </div>
  );
}

const DEMO_SONG = { title: "Song name", artist: "Artist", playing: true, pos: 42000, len: 184000, at: 0 };
const DEMO_LYRICS = [{ t: 20000, text: "The line before this one" }, { t: 30000, text: "Then another, a little closer" }, { t: 40000, text: "Lyrics show up here, in time" }, { t: 60000, text: "And the next line waits below" }, { t: 70000, text: "Scrolling up as the song goes on" }];

// Song, artist and the lyrics. No buttons: it's there to read, not to steer (hotkeys still work in game).
function MusicPlayer({ media, lyrics, showLyrics, demo }) {
  // The overlay gets a fresh copy of the song every push; keep the same object while nothing about playback changed.
  const keep = useRef(null);
  const src = media || (demo ? DEMO_SONG : null);
  const sameSong = (a, b) => a && b && a.title === b.title && a.artist === b.artist && a.pos === b.pos && a.at === b.at && a.playing === b.playing && a.len === b.len && a.art === b.art;
  if (!sameSong(keep.current, src)) keep.current = src;
  const m = keep.current;
  const lines = lyrics || (demo ? DEMO_LYRICS : null);
  const synced = !!lines?.length && lines[0].t != null;
  const [cur, setCur] = useState(-1);
  const bar = useRef(null), track = useRef(null), view = useRef(null);
  // No frame loop: the time bar is one CSS transition to the end of the song, the current line changes on a
  // timer set for the next line's start, and plain lyrics drift once a second. Re-armed when the song state changes.
  useEffect(() => {
    if (!m) return;
    let timer, raf;
    const b = bar.current;
    if (b && m.len) {
      const p = positionNow(m);
      b.style.transition = "none";
      b.style.transform = `scaleX(${p / m.len})`;
      if (m.playing) raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { b.style.transition = `transform ${Math.max(0, m.len - p)}ms linear`; b.style.transform = "scaleX(1)"; }); });
    }
    if (synced) {
      const tick = () => {
        const p = positionNow(m), i = currentLine(lines, p + 250);
        setCur((c) => (c === i ? c : i));
        const next = lines[i + 1];
        if (m.playing && next) timer = setTimeout(tick, Math.max(40, next.t - 250 - p + 5));
      };
      tick();
    } else if (lines?.length && m.len) { // plain lyrics: drift down with the song
      const drift = () => {
        const t = track.current, v = view.current;
        if (t && v) { const room = t.scrollHeight - v.clientHeight; if (room > 0) t.style.transform = `translateY(${-Math.round(room * Math.min(1, positionNow(m) / m.len))}px)`; }
        if (m.playing) timer = setTimeout(drift, 1000);
      };
      drift();
    }
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [m, lines, synced]);
  // Keep the current line in the middle of the lyrics window; the transform transition does the smooth scroll.
  useLayoutEffect(() => {
    const t = track.current, v = view.current;
    if (!t || !v || !synced) return;
    const el = t.children[Math.max(0, cur)];
    const y = el ? el.offsetTop + el.offsetHeight / 2 - v.clientHeight / 2 : 0;
    t.style.transform = `translateY(${-Math.max(0, y)}px)`;
  }, [cur, lines, synced]);
  if (!m) return null;
  return (
    <div className={"hw hw-player" + (m.playing ? " is-playing" : "")}>
      <div className="mp-top">
        <div className="mp-art-wrap">
          {m.art ? <img key={m.art} className="mp-art" src={m.art} alt="" /> : <div className="mp-art blank"><span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span></div>}
        </div>
        <div className="mp-info" key={m.title}>
          <b>{m.title}</b>
          <small>{m.artist || m.app || ""}</small>
        </div>
        {m.art && <span className={"viz-eq mp-eq" + (m.playing ? " on" : "")} aria-hidden="true"><i /><i /><i /></span>}
      </div>
      {m.len > 0 && <div className="mp-time"><i><em ref={bar} /></i></div>}
      {showLyrics && (
        lines == null ? <div className="mp-note">Looking for lyrics…</div>
        : !lines.length ? <div className="mp-note">No lyrics found for this song</div>
        : (
          <div className={"mp-lyrics" + (synced ? "" : " plain")} ref={view} aria-live="off">
            <div className="mp-track" ref={track}>
              {lines.map((l, i) => (
                <p key={i} className={!synced ? "" : i === cur ? "now" : i < cur ? "past" : ""}>{l.text || "♪"}</p>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}
