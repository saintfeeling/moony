import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../lib/store";
import { counts } from "../../lib/counters";
import { ACHIEVEMENTS, TIER_NAME, byAchId, evaluate, facts, showcase, unlock } from "../../lib/achievements";
import { Badge3D } from "./Badge3D";
import "./achievements.css";

const KEY = "moony:achievements";
export const loadUnlocked = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };

// The perf log lives in the desktop host; outside it there's none (or a dev copy for the browser build).
async function perfLog() {
  if (window.orbit?.perf?.get) return window.orbit.perf.get().catch(() => null);
  if (import.meta.env.DEV) { try { return JSON.parse(localStorage.getItem("moony:devPerf") || "null"); } catch { return null; } }
  return null;
}

/** Live achievement state: every badge with progress, plus the saved unlock times. */
export function useAchievements() {
  const { playtime, settings, favorites } = useApp();
  const [perf, setPerf] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    perfLog().then(setPerf);
    const off = window.orbit?.perf?.onUpdate?.(setPerf);
    const bumpTick = () => setTick((t) => t + 1);
    window.addEventListener("moony:counts", bumpTick);
    window.addEventListener("moony:achievements", bumpTick);
    return () => { off?.(); window.removeEventListener("moony:counts", bumpTick); window.removeEventListener("moony:achievements", bumpTick); };
  }, []);
  return useMemo(() => {
    const list = evaluate(facts({ playtime, perf, counts: counts(), settings, favorites }));
    return { list, saved: loadUnlocked() };
  }, [playtime, perf, settings, favorites, tick]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Runs on app start and whenever the play data changes (each session end updates playtime): saves unlocks and shows the moment. */
export function AchievementWatcher() {
  const { list } = useAchievements();
  const { settings } = useApp();
  const [queue, setQueue] = useState([]);
  useEffect(() => {
    const prev = loadUnlocked();
    const { saved, fresh } = unlock(prev, list);
    if (!fresh.length) return;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent("moony:achievements", { detail: saved }));
    // One toast per batch: the best new badge, with a count of the rest. A first run with lots of history doesn't flood.
    const top = showcase(fresh, saved)[0];
    setQueue((q) => [...q, { id: top, more: fresh.length - 1, at: Date.now() }]);
  }, [list]);
  const done = useCallback(() => setQueue((q) => q.slice(1)), []);
  if (!queue.length || !settings.setupV1Done) return null; // wait until first-run setup is closed
  return <UnlockToast key={queue[0].at} item={queue[0]} onDone={done} />;
}

export function UnlockToast({ item, onDone, hold = 5200 }) {
  const { setPage } = useApp();
  const a = byAchId[item.id];
  const [out, setOut] = useState(false);
  const timers = useRef([]);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("moony:sfx", { detail: "start" }));
    timers.current = [setTimeout(() => setOut(true), hold), setTimeout(onDone, hold + 360)];
    return () => timers.current.forEach(clearTimeout);
  }, [hold, onDone]);
  if (!a) return null;
  return (
    <div className={"ach-toast" + (out ? " out" : "")} role="status" aria-live="polite">
      <Badge3D a={a} size={64} spin />
      <div className="ach-toast-tx">
        <small>{TIER_NAME[a.tier]} achievement unlocked</small>
        <b>{a.name}</b>
        <span>{a.text}{item.more > 0 ? ` · and ${item.more} more` : ""}</span>
      </div>
      <button aria-label="See your achievements" onClick={() => { setPage("achievements"); onDone(); }} />
    </div>
  );
}

export const TOTAL = ACHIEVEMENTS.length;
