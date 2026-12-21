import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Megaphone, RefreshCw } from "lucide-react";
import { useApp, useAsync } from "../../lib/store";
import { api } from "../../lib/bridge";
import { loadNews } from "../../lib/rewards";
import { activity, onActivity, unread } from "../../lib/notify";
import { ago, cleanName } from "../../lib/format";
import { Avatar, Img } from "../ui";

const SEEN = "moony.notify.seen";
const RECENT_UPDATE = 3 * 864e5;

// Bell in the top bar: friend activity, updates to your games and Moony news in one list.
export function Notifications() {
  const { favorites, recent, openGame, joinFriend } = useApp();
  const [open, setOpen] = useState(false);
  const [friendsLog, setLog] = useState(activity);
  const [seenAt, setSeenAt] = useState(() => Number(localStorage.getItem(SEEN)) || 0);
  const ref = useRef(null);
  useEffect(() => onActivity(setLog), []);

  const ids = useMemo(() => [...new Set([...favorites, ...recent].map((g) => g.universeId))].slice(0, 8), [favorites, recent]);
  const updates = useAsync(async () => {
    const out = await Promise.all(ids.map((id) => api("gameDetails", id).catch(() => null)));
    return out.filter((g) => g?.updated && Date.now() - Date.parse(g.updated) < RECENT_UPDATE)
      .map((g) => ({ kind: "update", at: Date.parse(g.updated), game: g, text: `${cleanName(g.name)} updated` }));
  }, [ids.join(",")]);
  const news = useAsync(async () => {
    const b = (await loadNews().catch(() => null))?.banner;
    if (!b?.title || (b.until && Date.parse(b.until) < Date.now())) return [];
    return [{ kind: "news", at: Date.parse(b.from || b.date) || 0, text: b.title, sub: b.text }];
  }, []);
  const list = useMemo(() => [...friendsLog, ...(updates.data || []), ...(news.data || [])].sort((a, b) => b.at - a.at), [friendsLog, updates.data, news.data]);
  const count = unread(list, seenAt);

  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && setOpen(false);
    const out = (e) => !ref.current?.contains(e.target) && setOpen(false);
    window.addEventListener("keydown", esc); window.addEventListener("mousedown", out);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("mousedown", out); };
  }, [open]);
  const toggle = () => {
    setOpen((o) => !o);
    const now = Date.now(); setSeenAt(now); try { localStorage.setItem(SEEN, String(now)); } catch { /* storage blocked */ }
  };
  const pick = (n) => { setOpen(false); if (n.kind === "friend") joinFriend(n.friend); else if (n.kind === "update") openGame(n.game); };

  return (
    <div className="mr-nt-wrap" ref={ref}>
      <button className={"mr-ic" + (open ? " on" : "")} aria-label={count ? `Notifications, ${count} new` : "Notifications"} aria-expanded={open} onClick={toggle}>
        <Bell size={17} />{count > 0 && <i className="mr-nt-dot">{count > 9 ? "9+" : count}</i>}
      </button>
      {open && (
        <div className="mr-nt mr-panel" role="dialog" aria-label="Notifications">
          <h3 className="mr-title">Notifications</h3>
          {!list.length ? <p className="mr-nt-empty">Nothing new. Friends starting games, updates to your games and Moony news land here.</p> : (
            <ul>
              {list.slice(0, 20).map((n, i) => (
                <li key={n.kind + n.at + i}>
                  <button className={"mr-nt-row" + (n.at > seenAt ? " new" : "")} onClick={() => pick(n)} disabled={n.kind === "news"}>
                    {n.kind === "friend" ? <Avatar src={n.friend.avatar} size={36} alt="" status={2} />
                      : n.kind === "update" ? <span className="mr-nt-art"><Img src={n.game.icon} /><RefreshCw size={11} /></span>
                      : <span className="mr-nt-art mr-nt-moon"><Megaphone size={16} /></span>}
                    <span className="mr-nt-tx"><b>{n.text}</b><small>{n.kind === "news" ? n.sub || "From Moony" : `${n.kind === "friend" ? "Join" : "See what changed"} · ${ago(n.at)}`}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
