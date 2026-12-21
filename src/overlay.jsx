import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./hud.css";
import { HUD_STYLES, HudWidget } from "./components/HudWidgets";
import { Crosshair } from "./components/Crosshair";
import { listen } from "@tauri-apps/api/event";
import { Logo } from "./components/Logo";
import { anchorVars } from "./components/hud/layouts";

const ipc = (channel, ...args) => window.__TAURI_INTERNALS__?.invoke("ipc", { channel, args }).catch(() => null);
if (window.__TAURI_INTERNALS__ && !window.moonyOverlay) window.moonyOverlay = {
  onState: (cb) => { listen("overlay:state", (e) => cb(e.payload)); },
  onEdit: (cb) => { listen("overlay:edit", (e) => cb(!!e.payload)); },
};
const SNAP = 1.2, GUIDES = [3, 50, 97];

function Hud() {
  const [state, setState] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null); // HUD settings being changed in game
  const [drag, setDrag] = useState(null);
  const [sel, setSel] = useState(null);
  const [saved, setSaved] = useState(null); // what Save just stored, shown until the app pushes it back
  const stateRef = useRef(null), savedRef = useRef(null);
  useEffect(() => { window.moonyOverlay?.onState((s) => {
    stateRef.current = s;
    const sv = savedRef.current;
    if (sv && (Date.now() - sv.at > 5000 || JSON.stringify(s?.prefs?.widgets) === JSON.stringify(sv.hud.widgets))) { savedRef.current = null; setSaved(null); }
    setState(s);
  }); window.moonyOverlay?.onEdit((on) => { setEditing(on); setDraft(on ? structuredClone(stateRef.current?.prefs || {}) : null); setSel(null); }); }, []);

  // Save or cancel: hand input back to Roblox first, keep the new layout on screen (no jump back to the old
  // one while the app stores it), and store it after.
  const finish = (save) => {
    ipc("hud:edit", false);
    setEditing(false); setSel(null); setDrag(null);
    if (save && draft) {
      const hud = { ...draft }; for (const k of ["friendsOnline", "theme", "accent"]) delete hud[k]; // those three are added by the app, not saved settings
      savedRef.current = { hud, at: Date.now() }; setSaved(draft);
      setTimeout(() => ipc("hud:save", hud), 0);
    }
    setDraft(null);
  };
  useEffect(() => {
    if (!editing) return;
    const k = (e) => { if (e.key === "Escape") finish(false); if (e.key === "Enter") finish(true); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!state?.prefs) return null;
  const p = editing && draft ? draft : saved ? { ...state.prefs, ...saved } : state.prefs;
  const { widgets = {}, opacity = 0.92, scale = 1, crosshair } = p;
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setW = (id, patch) => setDraft((d) => ({ ...d, widgets: { ...d.widgets, [id]: { ...d.widgets[id], ...patch } } }));

  const startDrag = (id) => (e) => {
    if (!editing) return;
    e.preventDefault(); setSel(id);
    const W = window.innerWidth, H = window.innerHeight, w0 = widgets[id];
    const start = { px: e.clientX, py: e.clientY, x: w0.x, y: w0.y };
    let last = null;
    const move = (ev) => {
      let x = Math.min(99, Math.max(1, start.x + ((ev.clientX - start.px) / W) * 100));
      let y = Math.min(99, Math.max(1, start.y + ((ev.clientY - start.py) / H) * 100));
      let gx = null, gy = null;
      if (!ev.altKey) {
        // snap to screen guides and to other widgets' centres
        const xs = [...GUIDES, ...Object.entries(widgets).filter(([k, w]) => k !== id && w.on).map(([, w]) => w.x)];
        const ys = [...GUIDES, ...Object.entries(widgets).filter(([k, w]) => k !== id && w.on).map(([, w]) => w.y)];
        for (const g of xs) if (Math.abs(x - g) < SNAP) { x = g; gx = g; }
        for (const g of ys) if (Math.abs(y - g) < SNAP) { y = g; gy = g; }
      }
      last = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
      setDrag({ id, ...last, gx, gy });
    };
    const up = () => { if (last) setW(id, last); setDrag(null); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };

  const xhair = crosshair?.on && <div className="hud-crosshair"><Crosshair c={crosshair} /></div>;
  if (!p.enabled && !editing) return xhair ? <div className="hud-root">{xhair}</div> : null;
  const selW = sel && widgets[sel];
  return (
    <div className={"hud-root s-" + (p.style || "chip") + (editing ? " editing" : "")} style={{ opacity: editing ? 1 : opacity, "--hud-scale": scale, "--hud-acc": p.accent || "#3a66f5" }} onPointerDown={(e) => editing && e.target === e.currentTarget && setSel(null)}>
      {drag?.gx != null && <i className="hud-guide v" style={{ left: `${drag.gx}%` }} />}
      {drag?.gy != null && <i className="hud-guide h" style={{ top: `${drag.gy}%` }} />}
      {Object.entries(widgets).filter(([, w]) => w.on).map(([id, w0]) => {
        const w = drag?.id === id ? { ...w0, x: drag.x, y: drag.y } : w0;
        return (
          <div key={id} className={"hud-place" + (sel === id ? " sel" : "") + (drag?.id === id ? " dragging" : "")} style={{ left: `${w.x}%`, top: `${w.y}%`, ...anchorVars(w), "--w-scale": w.scale || 1, opacity: w.opacity ?? 1 }} onPointerDown={startDrag(id)}>
            <HudWidget id={id} state={state} opts={w} demo={editing} />
          </div>
        );
      })}
      {xhair}
      {editing && (
        <>
          <div className="hx-ingame" onPointerDown={(e) => e.stopPropagation()}>
            <b><Logo size={14} />Edit HUD</b>
            <span className="sep" />
            {HUD_STYLES.map(([v, l]) => <button key={v} className={(p.style || "chip") === v ? "on" : ""} onClick={() => set({ style: v })}>{l}</button>)}
            <span className="sep" />
            <label>Size <input type="range" min="70" max="150" step="5" value={Math.round((selW ? selW.scale || 1 : scale) * 100)} onChange={(e) => (selW ? setW(sel, { scale: +e.target.value / 100 }) : set({ scale: +e.target.value / 100 }))} /></label>
            <label>Opacity <input type="range" min="20" max="100" step="5" value={Math.round((selW ? selW.opacity ?? 1 : opacity) * 100)} onChange={(e) => (selW ? setW(sel, { opacity: +e.target.value / 100 }) : set({ opacity: +e.target.value / 100 }))} /></label>
            {selW && <button onClick={() => setW(sel, { on: false })}>Hide widget</button>}
            <button className={crosshair?.on ? "on" : ""} onClick={() => set({ crosshair: { ...(crosshair || {}), on: !crosshair?.on } })}>Crosshair</button>
            <span className="sep" />
            <button onClick={() => finish(false)}>Cancel</button>
            <button className="done" onClick={() => finish(true)}>Done</button>
          </div>
          <div className="hx-ingame-tip">{sel ? "Size and opacity change the selected widget. Click empty space to change them all." : "Drag widgets to move them. Hold Alt to place freely. Enter saves, Esc cancels."}</div>
        </>
      )}
    </div>
  );
}

createRoot(document.getElementById("hud")).render(<StrictMode><Hud /></StrictMode>);
