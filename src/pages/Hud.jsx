import { useEffect, useRef, useState } from "react";
import { Gamepad2, LayoutDashboard, Magnet, RotateCcw, Sparkles } from "lucide-react";
import { DEFAULT_SETTINGS, useApp } from "../lib/store";
import { HUD_STYLES, HudWidget, WIDGETS, WIDGET_GROUPS } from "../components/HudWidgets";
import { CROSSHAIRS, CROSSHAIR_DEFAULT, CROSSHAIR_PRESETS, Crosshair } from "../components/Crosshair";
import { Empty, Select, Slider, Toggle } from "../components/ui";
import "../hud.css";

const SNAP = 1.4;
const GUIDES = [3, 50, 97];
const place = (fn) => (ws) => Object.fromEntries(Object.entries(ws).map(([id, w], i, all) => { const on = all.filter(([, x]) => x.on).map(([k]) => k); const n = on.indexOf(id); return [id, n < 0 ? w : { ...w, ...fn(n, on.length) }]; }));
const LAYOUTS = {
  "Left stack": place((n) => ({ x: 5, y: 5 + n * 6 })),
  "Top bar": place((n, len) => ({ x: Math.round(50 - (len * 11) / 2 + n * 11 + 5), y: 3 })),
  "Bottom row": place((n) => ({ x: 6 + n * 12, y: 95 })),
};

export default function Hud() {
  const { settings, updateSettings, nowPlaying, friends, recent, favorites, toast } = useApp();
  const hud = { ...DEFAULT_SETTINGS.hud, ...settings.hud, widgets: { ...DEFAULT_SETTINGS.hud.widgets, ...(settings.hud?.widgets || {}) } };
  const [sel, setSel] = useState(null);
  const [status, setStatus] = useState(null);
  const [media, setMedia] = useState(null);
  const [drag, setDrag] = useState(null);
  const [snap, setSnap] = useState(true);
  const [tab, setTab] = useState("widgets");
  const [xhFor, setXhFor] = useState(() => (nowPlaying?.universeId && hud.crosshairs?.[nowPlaying.universeId] ? String(nowPlaying.universeId) : "all"));
  const [boxW, setBoxW] = useState(800);
  const box = useRef(null);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const o = window.orbit; if (!o) return;
    o.hud?.status().then(setStatus); o.media?.get().then(setMedia);
    const offs = [o.hud?.onStatus(setStatus), o.media?.onChange(setMedia)];
    return () => offs.forEach((f) => f?.());
  }, []);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width)); if (box.current) ro.observe(box.current); return () => ro.disconnect(); }, []);

  if (!window.orbit) return <div className="page"><div className="page-head"><h1>In-game overlay</h1><p>Widgets that sit on top of Roblox while you play.</p></div><Empty icon={LayoutDashboard} title="Desktop app only" text="The in-game HUD works in the desktop app." /></div>;

  const size = status?.size?.width > 0 ? status.size : { width: window.screen.width || 1920, height: window.screen.height || 1080 };
  const k = boxW / size.width;
  const art = recent[0]?.banner || favorites[0]?.banner || null;
  const save = (patch) => updateSettings({ hud: { ...hud, ...patch } });
  const setWidget = (id, patch) => save({ widgets: { ...hud.widgets, [id]: { x: 50, y: 50, on: false, ...DEFAULT_SETTINGS.hud.widgets[id], ...hud.widgets[id], ...patch } } });

  const startDrag = (id) => (e) => {
    e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId);
    setSel(id);
    const rect = box.current.getBoundingClientRect(), w0 = hud.widgets[id];
    const start = { px: e.clientX, py: e.clientY, x: w0.x, y: w0.y };
    let last = null, raf = 0;
    const others = Object.entries(hud.widgets).filter(([kk, w]) => kk !== id && w.on);
    const move = (ev) => {
      let x = Math.min(99, Math.max(1, start.x + ((ev.clientX - start.px) / rect.width) * 100));
      let y = Math.min(99, Math.max(1, start.y + ((ev.clientY - start.py) / rect.height) * 100));
      let gx = null, gy = null;
      if (snap && !ev.altKey) {
        for (const g of [...GUIDES, ...others.map(([, w]) => w.x)]) if (Math.abs(x - g) < SNAP) { x = g; gx = g; }
        for (const g of [...GUIDES, ...others.map(([, w]) => w.y)]) if (Math.abs(y - g) < SNAP) { y = g; gy = g; }
      }
      last = { id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, gx, gy };
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setDrag(last); });
    };
    const up = () => { cancelAnimationFrame(raf); if (last) setWidget(id, { x: last.x, y: last.y }); setDrag(null); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const nudge = (e) => {
    const d = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[e.key];
    if (e.key === "Delete" && sel) { setWidget(sel, { on: false }); setSel(null); return; }
    if (!d || !sel) return;
    e.preventDefault();
    const w = hud.widgets[sel], m = e.shiftKey ? 4 : 1;
    setWidget(sel, { x: Math.min(99, Math.max(1, Math.round((w.x + d[0] * m) * 10) / 10)), y: Math.min(99, Math.max(1, Math.round((w.y + d[1] * m) * 10) / 10)) });
  };

  const state = { now: nowPlaying || { name: null, startedAt: tick - 754000, region: null }, media, time: tick, prefs: { friendsOnline: friends.data.filter((f) => f.presence?.type > 0).length, widgets: hud.widgets }, system: { cpu: 23, ram: 61 } };
  const selW = sel && hud.widgets[sel];
  // Crosshair for all games, or its own one for a game; a game without its own uses the all-games one.
  const own = xhFor !== "all" ? hud.crosshairs?.[xhFor] : null;
  const xh = { ...CROSSHAIR_DEFAULT, ...hud.crosshair, ...own };
  const setXh = (p) => (xhFor === "all" ? save({ crosshair: { ...xh, ...p } }) : save({ crosshairs: { ...hud.crosshairs, [xhFor]: { ...xh, ...p } } }));
  const dropOwn = () => { const { [xhFor]: _, ...rest } = hud.crosshairs || {}; save({ crosshairs: rest }); };
  const xhGames = [...recent, ...favorites].filter((g, i, a) => g.universeId && a.findIndex((x) => x.universeId === g.universeId) === i).slice(0, 15);
  const xhOptions = [{ value: "all", label: "All games" }, ...xhGames.map((g) => ({ value: String(g.universeId), label: (hud.crosshairs?.[g.universeId] ? "● " : "") + g.name }))];
  const style = HUD_STYLES.some(([v]) => v === hud.style) ? hud.style : "chip";
  const live = !hud.enabled ? { cls: "off", text: "HUD is off" } : status?.editing ? { cls: "on", text: "Editing in game" } : status?.showing ? { cls: "on", text: "Showing in Roblox" } : status?.roblox ? { cls: "wait", text: "Roblox is in front" } : { cls: "wait", text: "Waiting for Roblox" };
  const onCount = Object.values(hud.widgets).filter((w) => w.on).length;
  const editInGame = async () => { const s = await window.orbit.hud.edit?.(true); if (!s?.editing) toast("Open Roblox first, then press Ctrl+Shift+H in game", "info"); };

  return (
    <div className="page hud-page hx2">
      <div className="page-head row">
        <div><h1>In-game overlay</h1><p>FPS, ping and other info shown on top of Roblox. Drag them here, or press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd> in game to move them right on screen.</p></div>
        <div className="hx2-power">
          <span className={"hx2-live " + live.cls}><i />{live.text}</span>
          <button className="btn secondary sm" onClick={editInGame}><Gamepad2 size={14} /> Edit in game</button>
          <label className="hx2-switch"><Toggle checked={hud.enabled} onChange={(v) => save({ enabled: v })} label="Show HUD in game" />{hud.enabled ? "On" : "Off"}</label>
        </div>
      </div>

      <div className="hx2-grid">
        <div className="hx2-stagewrap">
          <div className="hx2-stage" ref={box} tabIndex={0} onKeyDown={nudge} onPointerDown={(e) => e.target === e.currentTarget && setSel(null)} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
            {art ? <img className="hx2-bg" src={art} alt="" draggable={false} /> : <div className="hx2-bg scene" />}
            {drag?.gx != null && <i className="hud-guide v" style={{ left: `${drag.gx}%` }} />}
            {drag?.gy != null && <i className="hud-guide h" style={{ top: `${drag.gy}%` }} />}
            <div className="hx2-real" style={{ width: size.width, height: size.height, transform: `scale(${k})`, opacity: hud.enabled ? hud.opacity : hud.opacity * 0.5 }}>
              <div className={"hud-root s-" + style} style={{ position: "absolute", "--hud-scale": hud.scale, "--hud-acc": "#3a66f5" }}>
                {Object.entries(hud.widgets).filter(([, w]) => w.on && WIDGETS[w.id || ""] !== null).map(([id, w0]) => {
                  if (!WIDGETS[id]) return null;
                  const w = drag?.id === id ? { ...w0, x: drag.x, y: drag.y } : w0;
                  return (
                    <div key={id} className={"hud-widget-pos hx2-w" + (sel === id ? " sel" : "") + (drag?.id === id ? " dragging" : "")} style={{ left: `${w.x}%`, top: `${w.y}%`, "--w-scale": w.scale || 1, opacity: w.opacity ?? 1, pointerEvents: "auto" }} onPointerDown={startDrag(id)}>
                      <HudWidget id={id} state={state} opts={w} demo />
                    </div>
                  );
                })}
                {xh.on && <div className="hud-crosshair"><Crosshair c={xh} /></div>}
              </div>
            </div>
          </div>
          <div className="hx2-under">
            <button className={"hx2-chip" + (snap ? " on" : "")} onClick={() => setSnap(!snap)} aria-pressed={snap}><Magnet size={13} /> Snap</button>
            <span className="hx2-chip static">{drag ? `x ${drag.x}% · y ${drag.y}%` : selW?.on ? `${WIDGETS[sel].label} · x ${selW.x}% · y ${selW.y}%` : `${Math.round(size.width)}×${Math.round(size.height)} · ${onCount} widgets`}</span>
            <span className="grow" />
            {Object.keys(LAYOUTS).map((l) => <button key={l} className="hx2-chip" onClick={() => save({ widgets: LAYOUTS[l](hud.widgets) })}>{l}</button>)}
            <button className="hx2-chip" onClick={() => updateSettings({ hud: DEFAULT_SETTINGS.hud })}><RotateCcw size={12} /> Reset</button>
          </div>
          <p className="hx2-hint">Drag to move, it snaps to the centre, edges and other widgets. Arrow keys nudge, Shift for big steps, Alt to place freely, Delete hides the selected widget.</p>
        </div>

        <aside className="hx2-side">
          <div className="hx2-tabs" role="tablist">
            {[["widgets", "Widgets"], ["look", "Look"], ["crosshair", "Crosshair"]].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>

          {tab === "widgets" && (
            <>
              {selW?.on && (
                <div className="hx2-insp">
                  <header><b>{WIDGETS[sel].label}</b><button className="link" onClick={() => setSel(null)}>Done</button></header>
                  <div className="hx2-row"><span>Size</span><Slider value={Math.round((selW.scale || 1) * 100)} min={60} max={200} step={5} onChange={(v) => setWidget(sel, { scale: v / 100 })} format={(v) => v + "%"} /></div>
                  <div className="hx2-row"><span>Opacity</span><Slider value={Math.round((selW.opacity ?? 1) * 100)} min={20} max={100} step={5} onChange={(v) => setWidget(sel, { opacity: v / 100 })} format={(v) => v + "%"} /></div>
                  <div className="hx2-row"><span>Show labels</span><Toggle checked={selW.labels !== false} onChange={(v) => setWidget(sel, { labels: v })} label="Show labels" /></div>
                  {sel === "musicctl" && <div className="hx2-row"><span>Lyrics</span><Toggle checked={selW.lyrics !== false} onChange={(v) => setWidget("musicctl", { lyrics: v })} label="Show lyrics" /></div>}
                  {sel === "text" && <input className="input" maxLength={40} placeholder="Your text" value={selW.label || ""} onChange={(e) => setWidget("text", { label: e.target.value })} />}
                </div>
              )}
              <div className="hx2-list">
                {WIDGET_GROUPS.map((g) => (
                  <div key={g} className="hx2-group">
                    <h4>{g}</h4>
                    {Object.entries(WIDGETS).filter(([, w]) => w.group === g).map(([id, w]) => {
                      const on = !!hud.widgets[id]?.on;
                      return (
                        <div key={id} className={"hx2-item" + (sel === id ? " sel" : "")} onClick={() => on && setSel(id)}>
                          <Toggle checked={on} onChange={(v) => { setWidget(id, { on: v }); if (v) setSel(id); }} label={w.label} />
                          <span><b>{w.label}{w.isNew && <em>New</em>}</b><small>{w.desc}</small></span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "look" && (
            <div className="hx2-look">
              <div className="hx2-styles">
                {HUD_STYLES.map(([v, label, d]) => (
                  <button key={v} className={"hx2-style" + (style === v ? " on" : "")} onClick={() => save({ style: v })}>
                    <span className={"hud-root s-" + v} style={{ position: "relative", inset: "auto", "--hud-acc": "#3a66f5" }}><span className="hw"><small>Ping</small><b>38 ms</b></span></span>
                    <b>{label}</b><small>{d}</small>
                  </button>
                ))}
              </div>
              <div className="hx2-row"><span>Size</span><Slider value={Math.round(hud.scale * 100)} min={70} max={150} step={5} onChange={(v) => save({ scale: v / 100 })} format={(v) => v + "%"} /></div>
              <div className="hx2-row"><span>Opacity</span><Slider value={Math.round(hud.opacity * 100)} min={30} max={100} step={5} onChange={(v) => save({ opacity: v / 100 })} format={(v) => v + "%"} /></div>
            </div>
          )}

          {tab === "crosshair" && (
            <div className="hx2-xh">
              <div className="hx2-row"><span>Crosshair for<small>{xhFor === "all" ? "Used in every game without its own" : own ? "This game has its own crosshair" : "Change anything to give this game its own"}</small></span><Select value={xhFor} options={xhOptions} onChange={setXhFor} width={190} /></div>
              {own && <button className="hx2-reset" onClick={dropOwn}>Use the all-games crosshair here</button>}
              <div className="hx2-row"><span>Crosshair<small>Works even with the HUD off</small></span><Toggle checked={xh.on} onChange={(v) => setXh({ on: v })} label="Crosshair" /></div>
              <h4><Sparkles size={12} /> Presets</h4>
              <div className="hx2-presets">
                {CROSSHAIR_PRESETS.map((p) => (
                  <button key={p.name} onClick={() => setXh({ ...p.c, on: true })}><span><Crosshair c={{ ...CROSSHAIR_DEFAULT, ...p.c, opacity: 1 }} /></span><small>{p.name}</small></button>
                ))}
              </div>
              <h4>Shape</h4>
              <div className="hx2-shapes">{CROSSHAIRS.map((c) => <button key={c.id} className={xh.style === c.id ? "on" : ""} title={c.label} onClick={() => setXh({ style: c.id, on: true })}><Crosshair c={{ ...xh, style: c.id, size: 18, opacity: 1, rotate: 0 }} /></button>)}</div>
              <h4>Colour</h4>
              <div className="hx2-cols">{["#00ff88", "#ffffff", "#ff3b4e", "#3ff0ff", "#ffe14d", "#ff5ad8", "#8fd8ff", "#ff8a1f", "#b69cff", "#000000"].map((col) => <button key={col} className={xh.color === col ? "on" : ""} style={{ background: col }} onClick={() => setXh({ color: col })} aria-label={col} />)}<input type="color" value={xh.color} onChange={(e) => setXh({ color: e.target.value })} aria-label="Custom colour" /></div>
              <div className="hx2-row"><span>Size</span><Slider value={xh.size} min={6} max={60} step={1} onChange={(v) => setXh({ size: v })} format={(v) => v + "px"} /></div>
              <div className="hx2-row"><span>Thickness</span><Slider value={xh.thickness} min={1} max={6} step={0.5} onChange={(v) => setXh({ thickness: v })} format={(v) => v + "px"} /></div>
              <div className="hx2-row"><span>Gap</span><Slider value={xh.gap} min={0} max={20} step={1} onChange={(v) => setXh({ gap: v })} format={(v) => v + "px"} /></div>
              <div className="hx2-row"><span>Rotation</span><Slider value={xh.rotate || 0} min={0} max={90} step={5} onChange={(v) => setXh({ rotate: v })} format={(v) => v + "°"} /></div>
              <div className="hx2-row"><span>Opacity</span><Slider value={Math.round((xh.opacity ?? 1) * 100)} min={20} max={100} step={5} onChange={(v) => setXh({ opacity: v / 100 })} format={(v) => v + "%"} /></div>
              <div className="hx2-row"><span>Outline</span><span className="hx2-inline"><input type="color" value={xh.outlineColor || "#000000"} onChange={(e) => setXh({ outlineColor: e.target.value })} aria-label="Outline colour" /><Toggle checked={xh.outline} onChange={(v) => setXh({ outline: v })} label="Outline" /></span></div>
              <div className="hx2-row"><span>Centre dot</span><Toggle checked={xh.dot} onChange={(v) => setXh({ dot: v })} label="Centre dot" /></div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
