import { memo, useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { HudWidget, WIDGETS, WIDGET_GROUPS } from "../HudWidgets";
import { Toggle } from "../ui";
import "../tweaks/tweaks.css";
import "./hud-page.css";

// Static bars for the visualiser's small preview, so the list doesn't run a second audio poll.
const VizStill = () => <div className="hw hw-viz hp-viz-still">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ height: `${22 + Math.abs(Math.sin(i * 0.9)) * 70}%` }} />)}</div>;

const Mini = memo(function Mini({ id, state, opts, style }) {
  return (
    <span className="hp-mini" aria-hidden>
      <span className={"hud-root s-" + style + " hp-mini-root" + (["musicctl", "visualizer", "card", "stats", "gauges", "system", "bigclock"].includes(id) ? " big" : "")}>
        {id === "visualizer" ? <VizStill /> : <HudWidget id={id} state={state} opts={opts} demo />}
      </span>
    </span>
  );
});

// Every widget as a card: a small live preview in the current style, its name, what it shows, and a switch.
export default function WidgetPicker({ widgets, state, style, sel, onToggle, onSelect }) {
  // Asks the host once whether it can read FPS (it needs admin rights), only while the FPS widget is on.
  const [fpsState, setFpsState] = useState(null);
  const fpsOn = !!widgets.fps?.on;
  useEffect(() => { if (fpsOn) window.orbit?.fps?.get().then((r) => setFpsState(r?.state || null)).catch(() => {}); }, [fpsOn]);
  return (
    <div className="hp-list">
      {WIDGET_GROUPS.map((g) => (
        <div key={g} className="hp-group">
          <h4>{g}<span>{Object.entries(WIDGETS).filter(([id, w]) => w.group === g && widgets[id]?.on).length} on</span></h4>
          {Object.entries(WIDGETS).filter(([, w]) => w.group === g).map(([id, w]) => {
            const on = !!widgets[id]?.on;
            return (
              <div key={id} className={"hp-card" + (on ? " on" : "") + (sel === id ? " sel" : "")} onClick={() => on && onSelect(id)}>
                <Mini id={id} state={state} opts={{ ...widgets[id], scale: 1, opacity: 1 }} style={style} />
                <span className="hp-txt"><b>{w.label}{w.isNew && <em>New</em>}</b><small>{w.desc}</small></span>
                <span onClick={(e) => e.stopPropagation()}><Toggle checked={on} onChange={(v) => onToggle(id, v)} label={w.label} /></span>
              </div>
            );
          })}
          {g === "PC" && widgets.fps?.on && fpsState === "admin" && (
            <div className="hp-card na">
              <span className="hp-mini na"><ShieldAlert size={18} /></span>
              <span className="hp-txt"><b>FPS needs administrator</b><small>Windows only lets admin apps see another game&apos;s frames. Restart Moony as administrator to turn the FPS widget on.</small></span>
              <button className="btn secondary sm" onClick={() => window.orbit.fps.elevate()}>Restart as admin</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
