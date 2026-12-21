import { useMemo } from "react";
import { CalendarClock, LogIn, Megaphone } from "lucide-react";
import { useApp, useAsync } from "../../lib/store";
import { loadNews } from "../../lib/rewards";
import { dayKey } from "../../lib/stats";
import { cleanName, duration } from "../../lib/format";
import { Avatar, Img } from "../ui";
import { CardStack } from "./CardStack";

const DAY = 864e5;
const hours = (s) => (s >= 3600 ? (s / 3600).toFixed(s < 36000 ? 1 : 0) + "h" : Math.round(s / 60) + "m");

// What sits under the Home hero: friends online, your week and news, each as one large card.
export function HomeStage() {
  const { friends, playtime, gameEvents, favorites, recent, joinFriend, openProfile, openGame, setPage } = useApp();
  const online = (friends.data || []).filter((f) => f.presence?.type > 0).sort((a, b) => b.presence.type - a.presence.type);

  const week = useMemo(() => {
    const days = playtime.days || {};
    return Array.from({ length: 7 }, (_, k) => { const d = Date.now() - (6 - k) * DAY; return { label: new Date(d).toLocaleDateString(undefined, { weekday: "narrow" }), s: days[dayKey(d)] || 0 }; });
  }, [playtime.days]);
  const total = week.reduce((a, d) => a + d.s, 0), peak = Math.max(...week.map((d) => d.s), 1);
  const top = useMemo(() => Object.entries(playtime.games || {}).filter(([, g]) => g.lastPlayed && Date.now() - g.lastPlayed < 7 * DAY).sort((a, b) => b[1].seconds - a[1].seconds)[0], [playtime.games]);

  const news = useAsync(() => loadNews().catch(() => null), []);
  const known = useMemo(() => new Map([...favorites, ...recent].map((g) => [g.universeId, g])), [favorites, recent]);
  const cards = useMemo(() => {
    const b = news.data?.banner;
    const ev = Object.entries(gameEvents || {}).map(([u, e]) => ({ kind: "event", e, game: known.get(Number(u)) || known.get(u) })).filter((x) => x.game);
    return [...(b?.title && !(b.until && Date.parse(b.until) < Date.now()) ? [{ kind: "news", b }] : []), ...ev];
  }, [news.data, gameEvents, known]);

  return (
    <div className="mr-stage">
      <section className="mr-sc">
        <header><h2 className="mr-title">Friends online</h2>{online.length > 0 && <button className="mr-link" onClick={() => setPage("friends")}>All friends</button>}</header>
        {!online.length ? <p className="mr-sc-empty">{friends.status === "loading" ? "Checking who's online…" : "No friends online right now. When they come on, they show up here."}</p> : (
          <div className="mr-fr-grid">
            {online.slice(0, 6).map((f) => (
              <div key={f.id} className={"mr-fr-card" + (f.presence.type === 2 ? " ingame" : "")}>
                <button className="mr-fr-who" onClick={() => openProfile(f)}>
                  <Avatar src={f.avatar} size={52} alt={f.displayName} status={f.presence.type} />
                  <span><b>{f.displayName}</b><small>{f.presence.type === 2 ? cleanName(f.presence.lastLocation || "In a game") : f.presence.type === 3 ? "In Studio" : "Online"}</small></span>
                </button>
                {f.presence.type === 2 && <button className="mr-btn2" onClick={() => joinFriend(f)}><LogIn size={14} />Join</button>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mr-sc mr-week">
        <header><h2 className="mr-title">Your week</h2><button className="mr-link" onClick={() => setPage("wrapped")}>Your stats</button></header>
        <div className="mr-week-body">
          <div className="mr-week-num"><b>{hours(total)}</b><span>played in the last 7 days</span>
            {top && <button className="mr-week-top" onClick={() => openGame({ universeId: Number(top[0]), ...top[1] })}>Most played: <b>{cleanName(top[1].name || "a game")}</b> · {duration(top[1].seconds)}</button>}
          </div>
          <div className="mr-week-bars" aria-hidden>
            {week.map((d, k) => <span key={k}><i style={{ height: Math.max(4, (d.s / peak) * 100) + "%" }} className={d.s ? "on" : ""} /><small>{d.label}</small></span>)}
          </div>
        </div>
      </section>

      {cards.length > 0 && (
        <section className="mr-sc mr-sc-news">
          <header><h2 className="mr-title">News and events</h2></header>
          <CardStack label="News and events" items={cards} keyOf={(c) => (c.kind === "news" ? "n" + c.b.id : "e" + c.game.universeId)} render={(c) => c.kind === "news" ? (
            <div className="mr-nc"><span className="mr-nc-ic"><Megaphone size={22} /></span><h3 className="mr-title">{c.b.title}</h3>{c.b.text && <p>{c.b.text}</p>}<small>From Moony</small></div>
          ) : (
            <button className="mr-nc mr-nc-game" onClick={() => openGame(c.game)}>
              <Img src={c.game.icon} className="mr-nc-art" />
              <span className="mr-nc-ic"><CalendarClock size={22} /></span>
              <h3 className="mr-title">{c.e.title}</h3>
              <p>{cleanName(c.game.name)}{c.e.subtitle ? ` · ${c.e.subtitle}` : ""}</p>
              <small>{c.e.live ? "Live now" : `Starts ${new Date(c.e.start).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}`}</small>
            </button>
          )} />
        </section>
      )}
    </div>
  );
}
