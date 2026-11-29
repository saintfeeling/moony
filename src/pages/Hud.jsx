import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, Magnet, RotateCcw } from "lucide-react";
import { DEFAULT_SETTINGS, useApp } from "../lib/store";
import { HudWidget, WIDGETS } from "../components/HudWidgets";
import { CROSSHAIRS, CROSSHAIR_DEFAULT, Crosshair } from "../components/Crosshair";
import { Empty, Segmented, Slider, Toggle } from "../components/ui";
import "../hud.css";

const ZOOM = 2.2;
const SNAP = 1.6;
const GUIDES = [3, 50, 97];

// One-click arrangements for the widgets that are switched on.
const place = (fn) => (ws) => Object.fromEntries(Object.entries(ws).map(([id, w], i, all) => { const on = all.filter(([, x]) => x.on).map(([k]) => k); const n = on.indexOf(id); return [id, n < 0 ? w : { ...w, ...fn(n, on.length) }]; }));
const LAYOUTS = {
  "Corner stack": place((n) => ({ x: 1.5, y: 2 + n * 6 })),
  "Top bar": place((n, len) => ({ x: Math.round(50 - (len * 11) / 2 + n * 11), y: 1.5 })),
  "Bottom row": place((n) => ({ x: 1.5 + n * 12, y: 94 })),
};

export default function Hud() {
  const { settings, updateSettings, nowPlaying, friends, recent, favorites } = useApp();
  const hud = { ...DEFAULT_SETTINGS.hud, ...settings.hud, widgets: { ...DEFAULT_SETTINGS.hud.widgets, ...(settings.hud?.widgets || {}) } };
  const [sel, setSel] = useState("game");
  const [status, setStatus] = useState(null);
  const [media, setMedia] = useState(null);
  const [drag, setDrag] = useState(null);
  const [snap, setSnap] = useState(true);
  const [tab, setTab] = useState("widgets");
  const [boxW, setBoxW] = useState(800);
  const box = useRef(null);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const o = window.orbit;
    if (!o) return;
    o.hud?.status().then(setStatus);
    o.media?.get().then(setMedia);
    const offs = [o.hud?.onStatus(setStatus), o.media?.onChange(setMedia)];
    return () => offs.forEach((f) => f?.());
  }, []);
  const [focus, setFocus] = useState(null);
  const focusTimer = useRef(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  if (!window.orbit) return <div className="page"><div className="page-head"><h1>HUD</h1><p>Widgets that sit on top of Roblox while you play.</p></div><Empty icon={LayoutDashboard} title="Desktop app only" text="The in-game HUD works in the desktop app." /></div>;

  const screenSize = window.screen.width > 0 && window.screen.height > 0 ? { width: window.screen.width, height: window.screen.height } : { width: 1920, height: 1080 };
  const size = status?.size?.width > 0 ? status.size : screenSize;
  const k = boxW / size.width;
  const fallbackArt = recent[0]?.banner || favorites[0]?.banner || null;

  const save = (patch) => updateSettings({ hud: { ...hud, ...patch } });
  const setWidget = (id, patch) => save({ widgets: { ...hud.widgets, [id]: { x: 93, y: 96, on: false, ...DEFAULT_SETTINGS.hud.widgets[id], ...hud.widgets[id], ...patch } } });

  const startDrag = (id) => (e) => {
    e.preventDefault();
    setSel(id);
    clearTimeout(focusTimer.current);
    const rect = box.current.getBoundingClientRect();
    const w0 = hud.widgets[id];
    const start = { px: e.clientX, py: e.clientY, x: w0.x, y: w0.y };
    setFocus({ x: w0.x, y: w0.y });
    let last = null, raf = 0;
    const move = (ev) => {
      let x = start.x + ((ev.clientX - start.px) / (rect.width * ZOOM)) * 100;
      let y = start.y + ((ev.clientY - start.py) / (rect.height * ZOOM)) * 100;
      x = Math.min(99, Math.max(1, x)); y = Math.min(99, Math.max(1, y));
      let snapX = null, snapY = null;
      if (snap && !ev.altKey) {
        for (const g of GUIDES) { if (Math.abs(x - g) < SNAP) { x = g; snapX = g; } if (Math.abs(y - g) < SNAP) { y = g; snapY = g; } }
      }
      x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10;
      last = { id, x, y, snapX, snapY };
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setDrag(last); });
    };
    const up = () => {
      cancelAnimationFrame(raf);
      if (last) setWidget(id, { x: last.x, y: last.y });
      setDrag(null);
      focusTimer.current = setTimeout(() => setFocus(null), 450);
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const nudge = (e) => {
    const d = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[e.key];
    if (!d || !sel) return;
    e.preventDefault();
    const w = hud.widgets[sel];
    const m = e.shiftKey ? 4 : 1;
    setFocus({ x: w.x, y: w.y });
    clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => setFocus(null), 1200);
    setWidget(sel, { x: Math.min(99, Math.max(1, Math.round((w.x + d[0] * m) * 10) / 10)), y: Math.min(99, Math.max(1, Math.round((w.y + d[1] * m) * 10) / 10)) });
  };

  const state = {
    now: nowPlaying || { name: null, startedAt: tick - 754000, region: null },
    media, time: tick,
    prefs: { friendsOnline: friends.data.filter((f) => f.presence?.type > 0).length },
    system: { cpu: 23, ram: 61 },
  };
  const selW = hud.widgets[sel];
  const xh = { ...CROSSHAIR_DEFAULT, ...hud.crosshair };
  const setXh = (p) => save({ crosshair: { ...xh, ...p } });

  const live = !hud.enabled ? { cls: "off", text: "HUD is off" } : status?.showing ? { cls: "on", text: "Showing in Roblox" } : status?.roblox ? { cls: "wait", text: "Roblox is in front" } : { cls: "wait", text: "Waiting for Roblox" };
  const onCount = Object.values(hud.widgets).filter((w) => w.on).length;

  return (
    <div className="page hud-page hx">
      <div className="hx-head">
        <div className="page-head">
          <h1>HUD</h1>
          <p>An overlay on top of Roblox. Drag widgets into place and they move in game right away.</p>
        </div>
        <div className="hx-power">
          <span className={"hx-live " + live.cls}><i />{live.text}</span>
          <label className="hx-switch"><span>{hud.enabled ? "On" : "Off"}</span><Toggle checked={hud.enabled} onChange={(v) => save({ enabled: v })} label="Show HUD in game" /></label>
        </div>
      </div>

      <div className="hx-monitor">
        <div className="hud-stage" ref={box} tabIndex={0} onKeyDown={nudge} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
          <div className={"hud-zoom" + (focus ? " on" : "")} style={focus ? { transform: `scale(${ZOOM})`, transformOrigin: `${focus.x}% ${focus.y}%` } : undefined}>
          {fallbackArt ? <img className="hud-bg dim" src={fallbackArt} alt="" draggable={false} /> : <div className="hud-bg scene" />}
          {drag?.snapX != null && <i className="hud-guide v" style={{ left: `${drag.snapX}%` }} />}
          {drag?.snapY != null && <i className="hud-guide h" style={{ top: `${drag.snapY}%` }} />}
          <div className="hud-real" style={{ width: size.width, height: size.height, transform: `scale(${k})`, opacity: hud.enabled ? hud.opacity : hud.opacity * 0.5 }}>
            <div className={"hud-root t-" + (settings.theme || "moonlight") + " s-" + (hud.style || "readout")} style={{ position: "absolute", "--hud-scale": hud.scale, "--viz": "var(--accent)", "--hud-acc": "var(--accent)" }}>
              {Object.entries(hud.widgets).filter(([, w]) => w.on).map(([id, w0]) => { const w = drag?.id === id ? { ...w0, x: drag.x, y: drag.y } : w0; return (
                <div key={id} className={"hud-widget-pos" + (sel === id ? " sel" : "") + (drag?.id === id ? " dragging" : "")} style={{ left: `${w.x}%`, top: `${w.y}%`, pointerEvents: "auto" }} onPointerDown={startDrag(id)}>
                  <HudWidget id={id} state={state} demo />
                </div>
              ); })}
              {xh.on && <div className="hud-crosshair"><Crosshair c={xh} /></div>}
            </div>
          </div>
          </div>
          <div className="hx-tools">
            <button className={"hx-chip" + (snap ? " on" : "")} onClick={() => setSnap(!snap)} aria-pressed={snap}><Magnet size={13} /> Snap</button>
            <span className="hx-chip static">{drag ? `x ${drag.x}% · y ${drag.y}%` : selW?.on ? `${WIDGETS[sel].label} · x ${selW.x}% · y ${selW.y}%` : `${Math.round(size.width)}×${Math.round(size.height)}`}</span>
          </div>
        </div>
        <p className="hx-hint">Drag to move. Arrow keys nudge the selected widget, Shift for bigger steps, Alt to place freely.</p>
      </div>

      <div className="hx-tabs" role="tablist">
        {[["widgets", `Widgets · ${onCount} on`], ["look", "Look"], ["crosshair", xh.on ? "Crosshair · on" : "Crosshair"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
        <span className="grow" />
        {tab === "widgets" && <div className="hx-presets"><small>Layout</small>{Object.keys(LAYOUTS).map((k) => <button key={k} className="hx-chip" onClick={() => save({ widgets: LAYOUTS[k](hud.widgets) })}>{k}</button>)}</div>}
        <button className="btn ghost sm" onClick={() => updateSettings({ hud: DEFAULT_SETTINGS.hud })}><RotateCcw size={13} /> Reset layout</button>
      </div>

      {tab === "widgets" && (
        <div className="hx-widgets">
          {Object.entries(WIDGETS).map(([id, w]) => {
            const on = !!hud.widgets[id]?.on;
            return (
              <div key={id} className={"hx-tile" + (on ? " on" : "") + (sel === id ? " sel" : "")} onClick={() => setSel(id)}>
                <div className="hx-tile-top"><b>{w.label}</b><Toggle checked={on} onChange={(v) => setWidget(id, { on: v })} label={w.label} /></div>
                <small>{id === "visualizer" && media ? `${media.title}${media.app ? ` · ${media.app}` : ""}` : w.desc}</small>
                {id === "text" && on && <input className="input hud-text-in" maxLength={40} placeholder="Your text" value={hud.widgets.text?.label || ""} onClick={(e) => e.stopPropagation()} onChange={(e) => setWidget("text", { label: e.target.value })} />}
              </div>
            );
          })}
        </div>
      )}

      {tab === "look" && (
        <div className="hx-look">
          <div className="hx-styles">
            {[["readout", "Readout", "Clean numbers with a thin accent line"], ["bare", "Bare", "Just the text, nothing behind it"], ["plate", "Classic", "Each widget on a dark plate"]].map(([v, label, d]) => (
              <button key={v} className={"hx-style" + ((hud.style || "readout") === v ? " on" : "")} onClick={() => save({ style: v })}>
                <span className={"hx-style-demo s-" + v}><i>12:04</i><i>38 ms</i></span>
                <b>{label}</b><small>{d}</small>
              </button>
            ))}
          </div>
          <div className="settings-group">
            <div className="setting"><div><b>Size</b><small>How big the widgets are in game</small></div><Slider value={Math.round(hud.scale * 100)} min={70} max={150} step={5} onChange={(v) => save({ scale: v / 100 })} format={(v) => v + "%"} /></div>
            <div className="setting"><div><b>Opacity</b><small>Lower it so the HUD fades into the game</small></div><Slider value={Math.round(hud.opacity * 100)} min={30} max={100} step={5} onChange={(v) => save({ opacity: v / 100 })} format={(v) => v + "%"} /></div>
          </div>
        </div>
      )}

      {tab === "crosshair" && (
        <div className="hx-cross">
          <div className="hx-cross-view"><div className="hx-cross-bg" />{xh.on ? <Crosshair c={{ ...xh, opacity: 1 }} /> : <span>Crosshair is off</span>}</div>
          <div className="settings-group xh-editor">
            <div className="setting"><div><b>Crosshair</b><small>Drawn at the centre of Roblox. Works even with the HUD off.</small></div><Toggle checked={xh.on} onChange={(v) => setXh({ on: v })} label="Crosshair" /></div>
            <div className="xh-styles">{CROSSHAIRS.map((c) => <button key={c.id} className={"xh-style" + (xh.style === c.id ? " sel" : "")} title={c.label} onClick={() => setXh({ style: c.id, on: true })}><Crosshair c={{ ...xh, style: c.id, size: 20, opacity: 1 }} /></button>)}</div>
            <div className="setting"><div><b>Colour</b></div><div className="row-gap">{["#00ff88", "#ffffff", "#ff3b4e", "#3ff0ff", "#ffe14d", "#ff5ad8"].map((col) => <button key={col} className={"xh-col" + (xh.color === col ? " sel" : "")} style={{ background: col }} onClick={() => setXh({ color: col })} aria-label={col} />)}<input type="color" value={xh.color} onChange={(e) => setXh({ color: e.target.value })} /></div></div>
            <div className="setting"><div><b>Size</b></div><Slider value={xh.size} min={6} max={60} step={1} onChange={(v) => setXh({ size: v })} format={(v) => v + "px"} /></div>
            <div className="setting"><div><b>Thickness</b></div><Slider value={xh.thickness} min={1} max={6} step={0.5} onChange={(v) => setXh({ thickness: v })} format={(v) => v + "px"} /></div>
            <div className="setting"><div><b>Gap</b></div><Slider value={xh.gap} min={0} max={20} step={1} onChange={(v) => setXh({ gap: v })} format={(v) => v + "px"} /></div>
            <div className="setting"><div><b>Outline</b></div><Toggle checked={xh.outline} onChange={(v) => setXh({ outline: v })} label="Outline" /></div>
            <div className="setting"><div><b>Centre dot</b></div><Toggle checked={xh.dot} onChange={(v) => setXh({ dot: v })} label="Centre dot" /></div>
          </div>
        </div>
      )}
    </div>
  );
}
