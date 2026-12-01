import { useEffect, useState } from "react";
import { useApp } from "../lib/store";

const STEPS = [
  { id: "ui", label: "Starting up" },
  { id: "fonts", label: "Loading interface" },
  { id: "games", label: "Fetching games" },
];
const M = "M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z";

// A short checklist splash: each step gets a checkmark as it finishes, then the panel fades out.
export function Boot() {
  const { sorts, settings } = useApp();
  const [fonts, setFonts] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [phase, setPhase] = useState("load");

  useEffect(() => {
    (document.fonts?.ready || Promise.resolve()).then(() => setFonts(true));
    const a = setTimeout(() => setMinDone(true), 600);
    const b = setTimeout(() => setTimedOut(true), 4000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const done = { ui: true, fonts, games: sorts.status !== "loading" || timedOut };
  const ready = (STEPS.every((s) => done[s.id]) && minDone) || timedOut;
  const count = STEPS.filter((s) => done[s.id]).length;

  useEffect(() => {
    if (!ready || phase !== "load") return;
    if (settings.reduceMotion) { setPhase("gone"); return; }
    const t1 = setTimeout(() => setPhase("out"), 350);
    const t2 = setTimeout(() => setPhase("gone"), 750);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [ready]);

  if (phase === "gone") return null;
  const current = STEPS.find((s) => !done[s.id]);
  return (
    <div className={"boot " + phase} role="status" aria-live="polite" aria-label={ready ? "Moony is ready" : current?.label || "Loading"}>
      <div className="boot-card">
        <div className="boot-head">
          <svg className="boot-m" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><path d={M} fill="currentColor" /></svg>
          <b>Moony</b>
          <span className="boot-ver">{window.orbit?.version ? "v" + window.orbit.version : ""}</span>
        </div>
        <ul className="boot-steps">
          {STEPS.map((s) => {
            const st = done[s.id] ? "done" : s === current ? "run" : "wait";
            return (
              <li key={s.id} className={st}>
                <span className="boot-check">{st === "done" && <svg viewBox="0 0 12 12"><path d="M2.5 6.4l2.3 2.3 4.7-5" /></svg>}</span>
                {s.label}
              </li>
            );
          })}
        </ul>
        <div className="boot-bar"><i style={{ width: (ready ? 100 : (count / STEPS.length) * 100) + "%" }} /></div>
      </div>
    </div>
  );
}
