import { useEffect, useState } from "react";
import { useApp } from "../lib/store";

const STEPS = [
  { id: "ui", label: "Starting up" },
  { id: "fonts", label: "Loading interface" },
  { id: "games", label: "Fetching games" },
  { id: "art", label: "Loading artwork" },
];
const M = "M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z";

// A short checklist splash: each step gets a checkmark as it finishes, then the panel fades out.
export function Boot() {
  const { sorts, settings, recent } = useApp();
  const [art, setArt] = useState(false);
  const [fonts, setFonts] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [phase, setPhase] = useState("load");

  useEffect(() => {
    (document.fonts?.ready || Promise.resolve()).then(() => setFonts(true));
    const a = setTimeout(() => setMinDone(true), 1600);
    const b = setTimeout(() => setTimedOut(true), 7000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  // Warm the cache with the artwork Home shows first, so tiles appear filled in instead of popping in.
  useEffect(() => {
    if (sorts.status === "loading" || art) return;
    const urls = [...new Set([...recent.slice(0, 8), ...(sorts.data?.[0]?.games || []).slice(0, 14)].map((g) => g?.icon).filter(Boolean))];
    let left = urls.length;
    if (!left) { setArt(true); return; }
    const one = () => { if (--left <= 0) setArt(true); };
    urls.forEach((u) => { const i = new Image(); i.onload = i.onerror = one; i.src = u; });
    const t = setTimeout(() => setArt(true), 3000);
    return () => clearTimeout(t);
  }, [sorts.status]);

  const done = { ui: true, fonts, games: sorts.status !== "loading" || timedOut, art: art || timedOut };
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
      <svg className="boot-big" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><path d={M} fill="currentColor" /></svg>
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
