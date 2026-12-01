import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../lib/store";

const BARS = [
  { id: "fonts", label: "Getting ready" },
  { id: "games", label: "Loading games" },
];

export function Boot() {
  const { sorts, settings } = useApp();
  const [fonts, setFonts] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [phase, setPhase] = useState("load");
  const [minDone, setMinDone] = useState(false);
  const word = useRef(null), lock = useRef(null);
  useLayoutEffect(() => { const set = () => word.current && lock.current?.style.setProperty("--word-w", word.current.offsetWidth + 14 + "px"); set(); document.fonts?.ready.then(set); }, []);

  useEffect(() => {
    (document.fonts?.ready || Promise.resolve()).then(() => setFonts(true));
    const a = setTimeout(() => setMinDone(true), 350);
    const b = setTimeout(() => setTimedOut(true), 3500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const done = {
    fonts,
    games: sorts.status !== "loading",
  };
  const ready = (BARS.every((b) => done[b.id]) && minDone) || timedOut;
  const current = BARS.find((b) => !done[b.id]);
  const level = ready ? 1 : (BARS.filter((b) => done[b.id]).length + 0.4) / (BARS.length + 0.6);

  useEffect(() => {
    if (!ready || phase !== "load") return;
    if (settings.reduceMotion) { setPhase("gone"); return; }
    setPhase("land");
    const t1 = setTimeout(() => setPhase("out"), 1150);
    const t2 = setTimeout(() => setPhase("gone"), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [ready]);

  if (phase === "gone") return null;
  return (
    <div className={"boot " + phase} role="status" aria-live="polite" aria-label={ready ? "Moony is ready" : current?.label || "Loading"}>
      <div className="boot-lockup" ref={lock}>
        <svg className="boot-mark fx-m" viewBox="-0.3 -0.3 10.6 10.6" aria-hidden>
          <defs>
            <clipPath id="boot-clip"><path d="M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z" /></clipPath>
            <linearGradient id="boot-liq" x1="0" y1="0" x2="0" y2="10" gradientUnits="userSpaceOnUse"><stop stopColor="#f2fbff" /><stop offset="0.45" stopColor="#a8e4ff" /><stop offset="1" stopColor="#4f9fdc" /></linearGradient>
          </defs>
          <path d="M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z" fill="rgba(255,255,255,0.07)" stroke="rgba(168,228,255,0.45)" strokeWidth="0.16" shapeRendering="crispEdges" />
          <g clipPath="url(#boot-clip)">
            {/* The ice level rises as each part of Moony finishes loading. */}
            <g className="boot-liquid" style={{ transform: `translateY(${((1 - level) * 10.4 - 0.6).toFixed(2)}px)` }}>
              <path className="boot-wave back" d="M0 0.4 Q2.5 -0.15000000000000002 5 0.4 T10 0.4 T15 0.4 T20 0.4 V12 H0 Z" fill="#6cc4f5" opacity="0.55" />
              <path className="boot-wave" d="M0 0.7 Q2.5 0.1499999999999999 5 0.7 T10 0.7 T15 0.7 T20 0.7 V12 H0 Z" fill="url(#boot-liq)" />
            </g>
          </g>
        </svg>
        <span className="boot-word" ref={word}>Moony</span>
      </div>
      <p className="boot-status">{ready ? "Ready" : current?.label || "Loading"}</p>
    </div>
  );
}
