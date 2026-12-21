import { useEffect, useRef } from "react";
import { PartyPopper, Play, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { Avatar } from "../ui";

const byName = (a, b) => (a.displayName || a.name || "").localeCompare(b.displayName || b.name || "", undefined, { sensitivity: "base" });

// Slide-over from the right: online friends (with Join), then offline, then Start a party. Esc or the scrim closes it.
export function FriendsPanel({ open, onClose }) {
  const { friends, joinFriend, openProfile, setPage } = useApp();
  const ref = useRef(null);
  const close = useRef(onClose); close.current = onClose; // latest handler without re-running the effect
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector("button")?.focus();
    const esc = (e) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  if (!open) return null;
  const all = friends?.data || [];
  const on = all.filter((f) => f.presence?.type > 0).sort(byName), off = all.filter((f) => !(f.presence?.type > 0)).sort(byName);
  const row = (f) => {
    const inGame = f.presence?.type === 2;
    return (
      <div className="mr-fr" key={f.id}>
        <button className="mr-fr-main" onClick={() => { onClose(); openProfile(f); }}>
          <Avatar src={f.avatar} size={34} alt={f.name} status={f.presence?.type ?? 0} />
          <span><b>{f.displayName || f.name}</b><small>{inGame ? f.presence.lastLocation || "In a game" : f.presence?.type > 0 ? "Online" : "Offline"}</small></span>
        </button>
        {inGame && <button className="mr-btn mr-fr-join" aria-label={`Join ${f.displayName || f.name}`} onClick={() => { onClose(); joinFriend(f); }}><Play size={12} fill="currentColor" />Join</button>}
      </div>
    );
  };
  return (
    <div className="mr-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="mr-slide mr-panel" ref={ref} role="dialog" aria-label="Friends">
        <div className="mr-slide-head"><span className="mr-title">Friends</span><button className="mr-ic" aria-label="Close friends" onClick={onClose}><X size={17} /></button></div>
        <div className="mr-slide-body">
          {friends?.status === "loading" && !all.length && Array.from({ length: 7 }, (_, i) => <div className="mr-fr" key={i} aria-hidden><span className="mr-fr-main"><span className="skeleton" style={{ width: 34, height: 34, borderRadius: 17 }} /><span><span className="skeleton" style={{ width: 120 - i * 7, height: 11 }} /><span className="skeleton" style={{ width: 70, height: 9, marginTop: 6 }} /></span></span></div>)}
          {friends?.status !== "loading" && !all.length && <p className="mr-note">Sign in to see your friends here.</p>}
          {on.length > 0 && <><span className="mr-lbl">Online · {on.length}</span>{on.map(row)}</>}
          {off.length > 0 && <><span className="mr-lbl">Offline · {off.length}</span>{off.map(row)}</>}
        </div>
        <button className="mr-btn2 mr-slide-party" onClick={() => { onClose(); setPage("party"); }}><PartyPopper size={15} />Start a party</button>
      </aside>
    </div>
  );
}
