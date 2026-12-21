import { useEffect, useRef, useState } from "react";
import { bump } from "../lib/counters";
import { Check, Copy, X } from "lucide-react";
import { cleanName } from "../lib/format";
import "./codes-frame.css";

export const CODES_FRAME_MS = 4 * 60 * 1000;

// The in-game codes frame: slides in, stays 4 minutes with a countdown line, slides out. Close ends it early.
// `still` turns motion into plain fades (reduced motion). `onGone` runs after the exit animation.
export function CodesFrame({ game, codes, ms = CODES_FRAME_MS, still = false, onGone }) {
  const [phase, setPhase] = useState("in"); // in -> on -> out
  const [copied, setCopied] = useState(null);
  const timers = useRef([]);
  const later = (fn, t) => timers.current.push(setTimeout(fn, t));

  useEffect(() => {
    later(() => setPhase("on"), 30);
    later(() => setPhase("out"), ms);
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, [ms]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase !== "out") return;
    const t = setTimeout(() => onGone?.(), still ? 200 : 380);
    return () => clearTimeout(t);
  }, [phase, still, onGone]);

  const copy = (c) => navigator.clipboard?.writeText(c).then(() => { bump("codesCopied"); setCopied(c); later(() => setCopied((x) => (x === c ? null : x)), 1600); }, () => {});
  const name = cleanName(game || "this game");

  return (
    <section className={`cf cf-${phase}${still ? " cf-still" : ""}`} style={{ "--cf-ms": `${ms}ms` }} aria-label={`Codes for ${name}`} role="dialog">
      <header className="cf-head">
        <div>
          <h2 className="cf-title">{codes.length} {codes.length === 1 ? "code" : "codes"} for {name}</h2>
          <p className="cf-sub">Redeem them in the game's Codes menu.</p>
        </div>
        <button className="cf-x" onClick={() => setPhase("out")} aria-label="Close"><X size={15} /></button>
      </header>
      <ul className="cf-list">
        {codes.map((c, i) => (
          <li key={c.code} style={{ "--i": i }}>
            <span className="cf-code">
              <b>{c.code}</b>
              {c.reward && <small>{c.reward}</small>}
            </span>
            <button className={"cf-copy" + (copied === c.code ? " done" : "")} onClick={() => copy(c.code)} aria-label={`Copy ${c.code}`}>
              {copied === c.code ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
            </button>
          </li>
        ))}
      </ul>
      <i className="cf-timer" aria-hidden="true" />
    </section>
  );
}
