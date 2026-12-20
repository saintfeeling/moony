import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useApp, useAsync } from "../../lib/store";
import { api } from "../../lib/bridge";
import { cleanName } from "../../lib/format";
import { Img } from "../ui";

// Ctrl+K: type, results after 250ms (same searchMany call as Discover), Enter opens Discover with the query, Esc closes.
export function SearchOverlay({ open, onClose }) {
  const { go, openGame } = useApp();
  const [q, setQ] = useState(""), [d, setD] = useState("");
  const ref = useRef(null);
  useEffect(() => { const t = setTimeout(() => setD(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const close = useRef(onClose); close.current = onClose; // latest handler without re-running the effect
  useEffect(() => {
    if (!open) { setQ(""); setD(""); return; }
    ref.current?.querySelector("input")?.focus();
    const esc = (e) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  const res = useAsync(() => (open && d ? api("searchMany", d, 3) : null), [open, d]);
  if (!open) return null;
  const list = (res.data || []).slice(0, 7);
  const submit = (e) => { e.preventDefault(); if (q.trim()) { onClose(); go("discover", { q: q.trim() }); } };
  const arrows = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const els = [...ref.current.querySelectorAll("input,.mr-sr-row")], i = els.indexOf(document.activeElement);
    e.preventDefault(); els[Math.max(0, Math.min(els.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
  };
  return (
    <div className="mr-scrim mr-scrim-top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mr-search mr-panel" ref={ref} role="dialog" aria-label="Search" onKeyDown={arrows}>
        <form onSubmit={submit}>
          <Search size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search every game on Roblox" aria-label="Search games" autoComplete="off" spellCheck={false} />
          <kbd>Esc</kbd>
        </form>
        {d && <div className="mr-sr-list">
          {list.map((g) => (
            <button key={g.universeId || g.placeId} className="mr-sr-row" onClick={() => { onClose(); openGame(g); }}>
              <Img src={g.icon} className="mr-sr-ic" /><span><b>{cleanName(g.name)}</b><small>{g.creator || g.genre || "Roblox"}</small></span>
            </button>
          ))}
          {!list.length && <p className="mr-note">{res.status === "loading" ? "Searching..." : "No games found. Press Enter to search Discover."}</p>}
        </div>}
        {!d && <p className="mr-note">Type a game name. Enter opens the full results in Discover.</p>}
      </div>
    </div>
  );
}
