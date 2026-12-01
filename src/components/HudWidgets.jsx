import { useEffect, useRef, useState } from "react";

export const WIDGETS = {
  game: { label: "Current game", desc: "Game icon and name", group: "Game" },
  session: { label: "Session timer", desc: "How long you've been in this server", group: "Game" },
  region: { label: "Server region", desc: "Where your server is", group: "Game" },
  friends: { label: "Friends online", desc: "How many friends are online", group: "Game" },
  clock: { label: "Clock", desc: "Current time", group: "Time" },
  date: { label: "Date", desc: "Today's day and date", group: "Time" },
  breaks: { label: "Break reminder", desc: "A nudge to rest your eyes every hour", group: "Time" },
  ping: { label: "Ping", desc: "Your connection's response time to Roblox", group: "PC" },
  pinggraph: { label: "Ping graph", desc: "Ping over the last minute as a small line", group: "PC", isNew: true },
  system: { label: "CPU and RAM", desc: "How busy your PC is, with bars", group: "PC" },
  battery: { label: "Battery", desc: "Laptop battery level and charging", group: "PC" },
  music: { label: "Now playing", desc: "The song your PC is playing, compact", group: "Music", isNew: true },
  visualizer: { label: "Music visualiser", desc: "Bars that move to your music", group: "Music" },
  text: { label: "Custom text", desc: "Your own label, like your name or stream tag", group: "Extras" },
  watermark: { label: "Made with Moony", desc: "A small Moony tag for recordings and screenshots", group: "Extras" },
};
export const WIDGET_GROUPS = ["Game", "Time", "PC", "Music", "Extras"];
export const HUD_STYLES = [
  ["chip", "Chip", "Dark rounded tiles"],
  ["minimal", "Minimal", "Just text, no background"],
  ["bold", "Bold", "Big numbers with an accent line"],
  ["outline", "Outline", "Clear tiles with a thin ring"],
];

const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); return `${h ? h + ":" : ""}${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
const M = "M0 1H1V0H3V1H4V2H6V1H7V0H9V1H10V10H7V5H6V6H4V5H3V10H0Z";
// A tile with an optional small label above the value.
const Tile = ({ label, children, cls = "", showLabel = true }) => <div className={"hw " + cls}>{label && showLabel && <small>{label}</small>}{children}</div>;

export function HudWidget({ id, state, demo, opts = {} }) {
  const now = state?.now;
  const t = state?.time || Date.now();
  const L = opts.labels !== false;
  switch (id) {
    case "game":
      return <div className="hw hw-game">{now?.icon ? <img src={now.icon} alt="" /> : <span className="hw-dot" />}<div>{L && <small>Playing</small>}<b>{now?.name || (demo ? "Your game" : "Roblox")}</b></div></div>;
    case "session":
      return <Tile label="Session" showLabel={L}><b>{fmt(t - (now?.startedAt || t))}</b></Tile>;
    case "clock":
      return <Tile showLabel={L}><b>{new Date(t).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</b></Tile>;
    case "region": {
      const r = now?.region;
      return <Tile label="Server" showLabel={L}><b>{r ? (r.country === "US" ? `${r.region}, US` : `${r.city || r.region}, ${r.country}`) : demo ? "Singapore, SG" : "Unknown"}</b></Tile>;
    }
    case "friends":
      return <Tile label="Friends online" showLabel={L}><b>{state?.prefs?.friendsOnline ?? 0}</b></Tile>;
    case "system": {
      const cpu = state?.system?.cpu ?? (demo ? 23 : 0), ram = state?.system?.ram ?? (demo ? 61 : 0);
      return (
        <div className="hw hw-sys">
          {[["CPU", cpu], ["RAM", ram]].map(([k, v]) => <span key={k}><small>{k}</small><b>{v}%</b><i className="hw-meter"><i style={{ width: `${v}%` }} className={v > 85 ? "hot" : ""} /></i></span>)}
        </div>
      );
    }
    case "watermark":
      return <div className="hw hw-mark"><svg viewBox="0 0 10 10" width="13" height="13" shapeRendering="crispEdges"><path d={M} fill="#8fd8ff" /></svg><span>Made with <b>Moony</b></span></div>;
    case "date":
      return <Tile label={L ? new Date(t).toLocaleDateString(undefined, { weekday: "long" }) : null} showLabel={L}><b>{new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</b></Tile>;
    case "ping":
      return <PingWidget ms={demo ? 42 : state?.ping} L={L} />;
    case "pinggraph":
      return <PingGraph ms={demo ? null : state?.ping} demo={demo} L={L} />;
    case "battery":
      return <BatteryWidget demo={demo} />;
    case "breaks": {
      const mins = Math.floor((t - (now?.startedAt || t)) / 60000);
      const due = mins > 0 && mins % 60 >= 58;
      if (!due && !demo) return mins >= 60 ? <Tile label="Played" showLabel={L}><b>{Math.floor(mins / 60)}h {mins % 60}m</b></Tile> : null;
      return <div className="hw hw-break"><b>Time for a short break</b><small>Look away from the screen for 20 seconds</small></div>;
    }
    case "text":
      return <div className="hw hw-text"><b>{opts.label || state?.prefs?.widgets?.text?.label || (demo ? "Your text here" : "")}</b></div>;
    case "music": {
      const m = state?.media || (demo ? { title: "Song name", artist: "Artist", playing: true } : null);
      if (!m) return null;
      return <div className="hw hw-music"><span className={"viz-eq" + (m.playing ? " on" : "")}><i /><i /><i /></span><div><b>{m.title}</b>{L && <small>{m.artist || m.app || ""}</small>}</div></div>;
    }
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
        const col = getComputedStyle(c).getPropertyValue("--viz").trim() || "#8fd8ff";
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

const pingClass = (ms) => (ms == null || ms < 0 ? "" : ms < 80 ? "good" : ms < 160 ? "ok" : "bad");
function PingWidget({ ms, L }) {
  return <div className={"hw hw-ping " + pingClass(ms)}>{L && <small>Ping</small>}<b>{ms == null ? "…" : ms < 0 ? "Offline" : ms + " ms"}</b></div>;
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
