import { useEffect, useRef, useState } from "react";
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
  ping: { label: "Ping", desc: "Your connection's response time to Roblox", group: "PC" },
  pinggraph: { label: "Ping graph", desc: "Ping over the last minute as a small line", group: "PC", isNew: true },
  system: { label: "CPU and RAM", desc: "How busy your PC is, with bars", group: "PC" },
  gauges: { label: "CPU and RAM rings", desc: "The same numbers as two round gauges", group: "PC", isNew: true },
  stats: { label: "Stats strip", desc: "Ping, CPU, RAM and session time on one thin line", group: "PC", isNew: true },
  signal: { label: "Connection", desc: "Signal bars from your ping, like a phone", group: "PC", isNew: true },
  battery: { label: "Battery", desc: "Laptop battery level and charging", group: "PC" },
  music: { label: "Now playing", desc: "The song your PC is playing, compact", group: "Music", isNew: true },
  musicctl: { label: "Music controls", desc: "Player card with art, controls and synced lyrics. In game: Ctrl+Shift+Space, Ctrl+Shift+Left/Right", group: "Music", isNew: true },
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
  useEffect(() => {
    let raf, stopped = false, tauriLevel = null, smooth = 0;
    if (window.__TAURI_INTERNALS__) {
      const poll = async () => { if (stopped) return; try { tauriLevel = await window.__TAURI_INTERNALS__.invoke("ipc", { channel: "media:level", args: [] }); } catch { /* best effort */ } setTimeout(poll, 60); };
      poll(); setLive(true);
    }
    const draw = (tm) => {
      const c = canvas.current;
      if (c) {
        const g = c.getContext("2d");
        const W = (c.width = c.clientWidth * devicePixelRatio), H = (c.height = c.clientHeight * devicePixelRatio);
        g.clearRect(0, 0, W, H);
        const bw = W / bars;
        const col = getComputedStyle(c).getPropertyValue("--viz").trim() || "#3a66f5";
        for (let i = 0; i < bars; i++) {
          let v;
          if (tauriLevel != null) {
            if (i === 0) smooth += (Math.min(1, tauriLevel * 1.6) - smooth) * 0.35;
            const shape = 0.55 + 0.45 * Math.cos((i / bars) * Math.PI * 0.9);
            const wob = 0.65 + 0.35 * Math.sin(tm / 90 + i * 1.7) * Math.sin(tm / 230 + i * 0.6);
            v = Math.max(0.04, smooth * shape * wob);
          } else v = 0.12 + 0.1 * Math.sin(tm / 600 + i * 0.5);
          const h = Math.max(2 * devicePixelRatio, v * H);
          g.fillStyle = col;
          g.globalAlpha = 0.45 + v * 0.55;
          g.fillRect(i * bw + bw * 0.2, H - h, bw * 0.6, h);
        }
        g.globalAlpha = 1;
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }, [bars]);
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

const DEMO_SONG = { title: "Song name", artist: "Artist", playing: true, pos: 42000, len: 184000, at: 0, shuffle: false, repeat: 0 };
const DEMO_LYRICS = [{ t: 0, text: "The line before this one" }, { t: 40000, text: "Lyrics show up here, in time" }, { t: 60000, text: "And the next line waits below" }];
const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const P = { prev: "M6 5h2v14H6zM20 5v14L9 12z", next: "M16 5h2v14h-2zM4 5v14l11-7z", play: "M8 5v14l11-7z", pause: "M7 5h4v14H7zM13 5h4v14h-4z",
  shuffle: "M16 3h5v5h-2V6.4l-4.3 4.3-1.4-1.4L17.6 5H16zM3 5.4 4.4 4l15.6 15.6V18h2v5h-5v-2h1.6zM9.3 13.3l1.4 1.4L4.4 21 3 19.6z",
  repeat: "M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z" };

function MusicPlayer({ media, lyrics, showLyrics, demo }) {
  const m0 = media || (demo ? DEMO_SONG : null);
  // Button presses show at once; the real state catches up on the next poll.
  const [over, setOver] = useState(null);
  useEffect(() => { setOver(null); }, [m0?.playing, m0?.shuffle, m0?.repeat, m0?.title]);
  const m = m0 && over ? { ...m0, ...over } : m0;
  const bar = useRef(null), clock = useRef(null);
  // Smooth time bar: drawn every frame from the last known position instead of re-rendering.
  useEffect(() => {
    if (!m?.len) return;
    let raf;
    const step = () => {
      const p = Math.min(m.len, (m.pos || 0) + (m.playing && m.at ? Math.max(0, Date.now() - m.at) : 0));
      if (bar.current) bar.current.style.transform = `scaleX(${p / m.len})`;
      if (clock.current) clock.current.textContent = mmss(p);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [m?.pos, m?.at, m?.len, m?.playing]);
  const [, tick] = useState(0);
  useEffect(() => { if (!m?.playing || !showLyrics) return; const t = setInterval(() => tick((x) => x + 1), 200); return () => clearInterval(t); }, [m?.playing, showLyrics]);
  if (!m) return null;
  const ctl = (a) => {
    if (a === "toggle") setOver((o) => ({ ...o, playing: !m.playing }));
    if (a === "shuffle") setOver((o) => ({ ...o, shuffle: !m.shuffle }));
    if (a === "repeat") setOver((o) => ({ ...o, repeat: m.repeat === 0 ? 2 : m.repeat === 2 ? 1 : 0 }));
    window.__TAURI_INTERNALS__?.invoke("ipc", { channel: "media:control", args: [a] }).catch(() => null);
  };
  const pos = Math.min(m.len || Infinity, (m.pos || 0) + (m.playing && m.at ? Math.max(0, Date.now() - m.at) : 0));
  const lines = lyrics || (demo ? DEMO_LYRICS : null);
  let cur = -1;
  if (lines?.length) for (let i = 0; i < lines.length; i++) { if (lines[i].t <= pos + 300) cur = i; else break; }
  const B = ({ a, d, t, on, main }) => (
    <button className={"mp-btn" + (main ? " main" : "") + (on ? " on" : "")} title={t} aria-pressed={on} onClick={(e) => { e.stopPropagation(); ctl(a); }}>
      <svg viewBox="0 0 24 24" width={main ? 18 : 15} height={main ? 18 : 15} fill="currentColor"><path d={d} /></svg>
    </button>
  );
  return (
    <div className={"hw hw-player" + (m.playing ? " is-playing" : "")}>
      {m.art && <div className="mp-glow" style={{ backgroundImage: `url(${m.art})` }} />}
      <div className="mp-top">
        <div className="mp-art-wrap">
          {m.art ? <img key={m.art} className="mp-art" src={m.art} alt="" /> : <div className="mp-art blank"><span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span></div>}
        </div>
        <div className="mp-info" key={m.title}>
          <b>{m.title}</b>
          <small>{m.artist || m.app || ""}</small>
          {m.app && <span className="mp-app"><span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span>{m.app}</span>}
        </div>
      </div>
      {m.len > 0 && (
        <div className="mp-time"><span ref={clock}>{mmss(pos)}</span><i><em ref={bar} style={{ transform: `scaleX(${pos / m.len})` }} /></i><span>{mmss(m.len)}</span></div>
      )}
      <div className="mp-ctl">
        <B a="shuffle" d={P.shuffle} t="Shuffle" on={!!m.shuffle} />
        <B a="prev" d={P.prev} t="Previous (Ctrl+Shift+Left)" />
        <B a="toggle" d={m.playing ? P.pause : P.play} t="Play or pause (Ctrl+Shift+Space)" main />
        <B a="next" d={P.next} t="Next (Ctrl+Shift+Right)" />
        <B a="repeat" d={P.repeat} t={m.repeat === 1 ? "Repeat this song" : "Repeat"} on={m.repeat > 0} />
      </div>
      {showLyrics && lines?.length > 0 && (
        <div className="mp-lyrics" aria-live="off">
          <p className="dim">{lines[cur - 1]?.text || "\u00a0"}</p>
          <p className="now" key={cur}>{cur >= 0 ? lines[cur].text || "♪" : "♪"}</p>
          <p className="dim next">{lines[cur + 1]?.text || "\u00a0"}</p>
        </div>
      )}
    </div>
  );
}
