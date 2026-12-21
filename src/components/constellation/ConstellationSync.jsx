import { useEffect, useRef } from "react";
import { useApp } from "../../lib/store";
import { buildProfile, joinConstellation, leaveConstellation } from "../../lib/constellation";
import { loadUnlocked } from "../achievements/Watcher";

const GAP = 65e3; // the worker takes one write a minute per player

/** Keeps your Constellation entry in step: added when you opt in, refreshed when badges unlock, removed when you opt out. */
export function ConstellationSync() {
  const { settings, activeAccount, playtime } = useApp();
  const on = !!settings.constellation, top = !!settings.constellationTopGame, uid = activeAccount?.id;
  const last = useRef({ at: 0, sent: "", timer: 0 });
  const was = useRef({ on, uid });

  useEffect(() => {
    const prev = was.current;
    was.current = { on, uid };
    // Opting out (or switching accounts while in) takes the old entry down.
    if (prev.on && prev.uid && (!on || prev.uid !== uid)) { last.current.sent = ""; leaveConstellation(prev.uid).catch(() => {}); }
    if (!on || !uid) return;
    if (import.meta.env.DEV && localStorage.getItem("moony:mock")) return; // the browser mock account must never reach the live directory
    const l = last.current;
    const push = () => {
      const body = buildProfile({ unlocked: loadUnlocked(), playtime, showTopGame: top });
      const sig = JSON.stringify([uid, body]);
      if (sig === last.current.sent) return;
      const wait = last.current.at + GAP - Date.now();
      clearTimeout(last.current.timer);
      if (wait > 0) { last.current.timer = setTimeout(push, wait); return; }
      last.current.at = Date.now();
      joinConstellation(uid, body).then(() => { last.current.sent = sig; }, (e) => { if (e.status === 429) last.current.timer = setTimeout(push, GAP); });
    };
    push();
    window.addEventListener("moony:achievements", push);
    return () => { window.removeEventListener("moony:achievements", push); clearTimeout(l.timer); };
  }, [on, top, uid, playtime]);
  return null;
}
