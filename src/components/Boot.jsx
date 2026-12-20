import { useEffect, useState } from "react";
import { useApp } from "../lib/store";
import { Logo } from "./Logo";

const STEPS = [
  { id: "ui", label: "Starting up" },
  { id: "fonts", label: "Loading interface" },
  { id: "games", label: "Fetching games" },
  { id: "art", label: "Loading artwork" },
];
// Splash: the moon on its graphite tile, the wordmark, and a thin silver progress line.
export function Boot() {
  const { sorts, settings, recent } = useApp();
  const [art, setArt] = useState(false);
  const [fonts, setFonts] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [phase, setPhase] = useState("load");

  useEffect(() => {
    (document.fonts?.ready || Promise.resolve()).then(() => setFonts(true));
    const a = setTimeout(() => setMinDone(true), 600);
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
    const t1 = setTimeout(() => setPhase("out"), 620);
    const t2 = setTimeout(() => setPhase("gone"), 1080);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [ready]);

  if (phase === "gone") return null;
  const current = STEPS.find((s) => !done[s.id]);
  const pct = ready ? 100 : (count / STEPS.length) * 100;
  return (
    <div className={"boot2 v5boot " + phase + (ready ? " ready" : "")} role="status" aria-live="polite" aria-label={ready ? "Moony is ready" : current?.label || "Loading"}>
      <div className="v5boot-stage" aria-hidden>
        <div className="v5boot-tile"><Logo size={84} /></div>
      </div>
      <div className="v5boot-word" data-t="moony" aria-hidden>moony</div>
      <div className="v5boot-bar" aria-hidden><i style={{ transform: `scaleX(${pct / 100})` }} /></div>
      <p className="boot2-label">{ready ? "Ready" : current?.label}<span className="boot2-ver">{window.orbit?.version ? " · v" + window.orbit.version : ""}</span></p>
    </div>
  );
}
