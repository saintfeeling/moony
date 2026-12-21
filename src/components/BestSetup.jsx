import { useEffect, useState } from "react";
import { Gauge, X } from "lucide-react";
import { useApp } from "../lib/store";
import { fflagsApi } from "../lib/bridge";
import { applySetup, gainLine, pickBest, setupName, setupOf } from "../lib/bestsetup";
import { cleanName } from "../lib/format";
import { bump } from "../lib/counters";
import "./bestsetup.css";

// The play log the desktop host keeps (perf.get). In the browser dev build a saved copy can stand in for it.
async function perfLog() {
  if (window.orbit?.perf?.get) return window.orbit.perf.get();
  if (import.meta.env.DEV) { try { return JSON.parse(localStorage.getItem("moony:devPerf") || "null"); } catch { return null; } }
  return null;
}
const later = new Set(); // "Not now" lasts until Moony restarts

/** The best measured Tune setup for a game, or null when there isn't enough real data (or it's already in use). */
export function useBestSetup(u) {
  const [r, setR] = useState(null);
  useEffect(() => {
    if (!u) return;
    let live = true;
    Promise.all([perfLog().catch(() => null), fflagsApi?.get?.().catch(() => null)]).then(([log, st]) => {
      if (!live || !log) return;
      const records = [...(log.summaries || []), ...(log.summaries?.length ? [] : log.sessions || [])];
      setR(pickBest(records, u, st?.flags ? setupOf(st.flags) : null));
    });
    return () => { live = false; };
  }, [u]);
  return r;
}

export function BestSetupPrompt({ game, compact = false }) {
  const { settings, updateSettings, toast } = useApp();
  const u = game?.universeId;
  const r = useBestSetup(u);
  const [gone, setGone] = useState(false);
  const muted = (settings.bestSetupMute || []).map(String).includes(String(u));
  if (!r || gone || muted || later.has(String(u))) return null;
  const name = cleanName(game.name || "this game");
  const apply = async () => {
    setGone(true);
    if (!fflagsApi) return toast?.("Applying settings works in the desktop app.", "error");
    try {
      const st = await fflagsApi.get();
      await fflagsApi.set(applySetup(r.best.setup, st.flags || {}));
      bump("bestApplied");
      toast?.(`${setupName(r.best.setup)} applied for ${name}. Roblox uses it from its next start.`, "success");
    } catch (e) { toast?.(e?.message || "Couldn't save the settings.", "error"); }
  };
  return (
    <aside className={"bs" + (compact ? " compact" : "")} role="status" aria-live="polite">
      <span className="bs-ic" aria-hidden><Gauge size={compact ? 16 : 18} /></span>
      <div className="bs-tx">
        <b>Use your best settings for {name}?</b>
        <small>{gainLine(r)}. {setupName(r.best.setup)}, measured over {r.best.sessions} {r.best.sessions === 1 ? "session" : "sessions"}.</small>
      </div>
      <div className="bs-act">
        <button className="mr-btn bs-apply" onClick={apply}>Apply</button>
        <button className="mr-btn2" onClick={() => { later.add(String(u)); setGone(true); }}>Not now</button>
        <button className="bs-mute" onClick={() => { updateSettings({ bestSetupMute: [...(settings.bestSetupMute || []), u] }); setGone(true); }}>Don't ask for this game</button>
      </div>
      {compact && <button className="bs-x" aria-label="Close" onClick={() => setGone(true)}><X size={14} /></button>}
    </aside>
  );
}
