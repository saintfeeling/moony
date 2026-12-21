import { useMemo, useState } from "react";
import { Clock, Compass, Heart, LayoutGrid, Library as LibraryIcon, List, Play, Search, X } from "lucide-react";
import { useApp } from "../lib/store";
import { ago, cleanName, duration, totalSeconds } from "../lib/format";
import { Empty, Img, Select } from "../components/ui";
import { PopularShelf } from "../components/PopularShelf";
import { LnPage, LnPanel, LnRow } from "../components/LnPage";

export function ViewToggle() {
  const { settings, updateSettings } = useApp();
  const v = settings.libView || "grid";
  return (
    <div className="segmented view-toggle" role="group" aria-label="Layout">
      <button className={v === "grid" ? "on" : ""} aria-pressed={v === "grid"} aria-label="Grid" title="Grid" onClick={() => updateSettings({ libView: "grid" })}><LayoutGrid size={14} /></button>
      <button className={v === "list" ? "on" : ""} aria-pressed={v === "list"} aria-label="List" title="List" onClick={() => updateSettings({ libView: "list" })}><List size={14} /></button>
    </div>
  );
}

const SORTS = [
  { value: "time", label: "Most played" },
  { value: "recent", label: "Last played" },
  { value: "name", label: "Name (A–Z)" },
];
const FILTERS = [["all", "All games"], ["played", "Played"], ["favorites", "Favorites"]];

export default function Library() {
  const { playtime, favorites, recent, isFavorite, toggleFavorite, openGame, play, setPage, settings } = useApp();
  const asList = settings.libView === "list";
  const [sort, setSort] = useState("time");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");

  const games = useMemo(() => {
    const map = new Map();
    const add = (g, extra) => {
      if (!g?.universeId) return;
      const cur = map.get(g.universeId) || { universeId: g.universeId, seconds: 0, sessions: 0, lastPlayed: 0 };
      map.set(g.universeId, { ...cur, ...Object.fromEntries(Object.entries(g).filter(([, v]) => v != null && v !== "")), ...extra });
    };
    for (const g of favorites) add(g);
    for (const g of recent) add(g, { lastPlayed: Math.max(g.playedAt || 0, map.get(g.universeId)?.lastPlayed || 0) });
    for (const [id, g] of Object.entries(playtime.games || {})) add({ universeId: Number(id), ...g });
    return [...map.values()];
  }, [favorites, recent, playtime]);

  const list = useMemo(() => {
    let l = games;
    if (filter === "played") l = l.filter((g) => g.seconds > 0);
    if (filter === "favorites") l = l.filter((g) => isFavorite(g.universeId));
    if (q) l = l.filter((g) => (g.name || "").toLowerCase().includes(q.toLowerCase()));
    const by = { time: (a, b) => b.seconds - a.seconds || b.lastPlayed - a.lastPlayed, recent: (a, b) => b.lastPlayed - a.lastPlayed, name: (a, b) => cleanName(a.name || "").localeCompare(cleanName(b.name || "")) };
    return [...l].sort(by[sort]);
  }, [games, filter, q, sort, isFavorite]);

  const total = totalSeconds(games.map((g) => g.seconds));

  return (
    <LnPage title="Library" sub="Every game you've played, launched or saved." className="library"
      side={games.length > 0 && <>
        <LnPanel title="Your stats">
          <div className="ln-stat-grid">
            <div className="ln-stat"><b>{games.length}</b><small>games</small></div>
            <div className="ln-stat"><b>{duration(total) || "0m"}</b><small>played in total</small></div>
            <div className="ln-stat"><b>{games.filter((g) => g.seconds > 0).length}</b><small>played with Moony</small></div>
            <div className="ln-stat"><b>{favorites.length}</b><small>favorites</small></div>
          </div>
        </LnPanel>
        <LnPanel title="Most played">
          {[...games].filter((g) => g.seconds > 0).sort((a, b) => b.seconds - a.seconds).slice(0, 6).map((g, i) => (
            <LnRow key={g.universeId} rank={i + 1} icon={<Img src={g.icon} />} title={cleanName(g.name || "Game")} detail={duration(g.seconds)} onClick={() => openGame(g)}
              right={<button className="ln-join" onClick={(e) => { e.stopPropagation(); play(g); }}>Play</button>} />
          ))}
        </LnPanel>
      </>}>
      <div className="lib-bar">
        <label className="search-field">
          <Search size={15} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your library" />
          {q && <button className="clear" onClick={() => setQ("")} aria-label="Clear"><X size={14} /></button>}
        </label>
        <div className="segmented">{FILTERS.map(([v, l]) => <button key={v} className={filter === v ? "on" : ""} onClick={() => setFilter(v)}>{l}</button>)}</div>
        <Select value={sort} onChange={setSort} options={SORTS} width={170} />
        <ViewToggle />
      </div>

      {games.length === 0 ? (
        <><Empty icon={LibraryIcon} title="Your library is empty" text="Games you play, launch or favorite collect here." action={<button className="btn primary" onClick={() => setPage("discover")}><Compass size={15} /> Find games</button>} />
        <PopularShelf title="Start with these" /></>
      ) : list.length === 0 ? (
        <Empty icon={Search} title="Nothing matches" text="Try another filter or search." />
      ) : (
        <div className={"lib-grid" + (asList ? " list" : "")}>
          {list.map((g) => {
            const fav = isFavorite(g.universeId);
            return (
              <div key={g.universeId} className="lib-card" onClick={() => openGame(g)}>
                <div className="lib-art">
                  <Img src={g.icon} />
                  <button className={"tile-fav" + (fav ? " on" : "")} onClick={(e) => { e.stopPropagation(); toggleFavorite(g); }} aria-label="Favorite"><Heart size={13} fill={fav ? "currentColor" : "none"} /></button>
                  <button className="tile-play" onClick={(e) => { e.stopPropagation(); play(g); }} aria-label="Play"><Play size={14} fill="currentColor" /></button>
                </div>
                <b title={g.name}>{cleanName(g.name || "Game")}</b>
                <div className="lib-meta">
                  {/* Launched but no tracked time used to read "Not played · 12 hours ago". */}
                  {g.seconds ? <span><Clock size={11} /> {duration(g.seconds)}</span> : null}
                  {g.lastPlayed > 0 ? <span className="lib-when">{g.seconds ? ago(g.lastPlayed) : `Played ${ago(g.lastPlayed)}`}</span> : !g.seconds && <span className="lib-when">Not played yet</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </LnPage>
  );
}
