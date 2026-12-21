import { useEffect, useMemo, useRef, useState } from "react";
import { LikeThisBut } from "../components/LikeThisBut";
import { Clock, Search, SearchX, TrendingUp, X } from "lucide-react";
import { LnPage, LnPanel, LnRow } from "../components/LnPage";
import { suggest } from "../lib/fuzzy";
import { cleanName, compact } from "../lib/format";
import { useApp, useAsync } from "../lib/store";
import { api } from "../lib/bridge";
import { GameCard, GameCardSkeleton } from "../components/GameCard";
import { Empty, ErrorState, Img, Skeleton } from "../components/ui";
import { Scroller } from "../components/Scroller";
import { NAV } from "../components/Shell";
import { DiscoverTheatre } from "../components/theatre/DiscoverTheatre";

const SORT_OPTIONS = [
  { value: "all", label: "All games" },
  { value: "top-playing-now", label: "Most playing" },
  { value: "top-trending", label: "Trending" },
  { value: "up-and-coming", label: "Up and coming" },
  { value: "top-revisited", label: "Top revisited" },
  { value: "fun-with-friends", label: "Fun with friends" },
];

const GENRES = ["Action", "Adventure", "Entertainment", "Obby & Platformer", "Party & Casual", "Puzzle", "RPG", "Roleplay & Avatar Sim", "Shooter", "Shopping", "Simulation", "Social", "Sports & Racing", "Strategy", "Survival", "Education"];
const PAGE = 60;
const SEARCHES = "moony:searches";
const loadSearches = () => { try { return JSON.parse(localStorage.getItem(SEARCHES)) || []; } catch { return []; } };
const SUGGEST = ["tycoon", "obby", "horror", "simulator", "anime", "racing"];

/** A feed like a "for you" page: games in the genres you play most (weighted by your playtime), minus ones you've played. */
export function ForYou({ allGames }) {
  const { playtime } = useApp();
  const played = useMemo(() => new Set(Object.keys(playtime.games || {}).map(Number)), [playtime.games]);
  const top = useMemo(() => Object.entries(playtime.games || {}).sort((a, b) => b[1].seconds - a[1].seconds).slice(0, 3), [playtime.games]);
  const key = top.map(([u]) => u).join(",");
  const feed = useAsync(async () => {
    if (!top.length) return null;
    const weight = {};
    const details = await Promise.all(top.map(([u]) => api("gameDetails", Number(u)).catch(() => null)));
    details.forEach((d, i) => { if (d?.genre && GENRES.includes(d.genre)) weight[d.genre] = (weight[d.genre] || 0) + top[i][1].seconds; });
    const lists = await Promise.all(Object.keys(weight).map((g) => api("genreGames", g).catch(() => [])));
    const total = Object.values(weight).reduce((a, b) => a + b, 0) || 1, seen = new Set();
    return { names: details.filter(Boolean).map((d) => d.name), games: lists.flat().filter((g) => !seen.has(g.universeId) && seen.add(g.universeId)).map((g) => ({ g, w: 0.4 + (weight[g.genre] || 0) / total })) };
  }, [key]);
  const score = (g) => (g.rating ?? 70) * Math.log10((g.playing || 0) + 10);
  const forYou = useMemo(() => (feed.data?.games || []).filter(({ g }) => !played.has(Number(g.universeId)) && (g.rating ?? 0) >= 72).sort((a, b) => score(b.g) * b.w - score(a.g) * a.w).slice(0, 18).map(({ g }) => g), [feed.data, played]);
  const gems = useMemo(() => allGames.filter((g) => !played.has(Number(g.universeId)) && (g.rating ?? 0) >= 88 && g.playing >= 150 && g.playing <= 8000).sort((a, b) => b.rating - a.rating).slice(0, 12), [allGames, played]);
  if (!forYou.length && !gems.length) return null;
  return (
    <div className="for-you">
      {forYou.length > 0 && <>
        <div className="results-head"><span>For you</span><small>Because you play {feed.data.names.map(cleanName).join(", ")}</small></div>
        <Scroller className="for-you-row">{forYou.map((g) => <div className="for-you-item" key={g.universeId}><GameCard game={g} /></div>)}</Scroller>
      </>}
      {gems.length > 0 && <>
        <div className="results-head"><span>Hidden gems</span><small>Loved by players, not crowded yet</small></div>
        <Scroller className="for-you-row">{gems.map((g) => <div className="for-you-item" key={g.universeId}><GameCard game={g} /></div>)}</Scroller>
      </>}
    </div>
  );
}

// Ctrl K also finds Moony's own pages.
const pageHits = (q) => { const t = q.trim().toLowerCase(); return t.length < 2 ? [] : NAV.filter((n) => (n.label + " " + (n.desc || "")).toLowerCase().includes(t)).slice(0, 4); };

function NoMatch({ q, names, onPick, trending }) {
  const { openGame } = useApp();
  const alt = suggest(q, names);
  return (
    <div className="dx-nomatch">
      <SearchX size={26} />
      <b>No games match “{q}”</b>
      {alt.length > 0 ? <p>Did you mean {alt.map((w, i) => <span key={w}>{i ? (i === alt.length - 1 ? " or " : ", ") : ""}<button className="link" onClick={() => onPick(w)}>{w}</button></span>)}?</p>
        : <p>Check the spelling, or search for a word from the game's name.</p>}
      {trending.length > 0 && <div className="dx-nomatch-t"><small>Popular instead</small>{trending.map((g) => <button key={g.universeId} onClick={() => openGame(g)}><Img src={g.icon} />{cleanName(g.name)}</button>)}</div>}
    </div>
  );
}

export default function Discover({ focusKey }) {
  const { sorts, loadSorts, openGame, setPage, recent, favorites, route } = useApp();
  const [focused, setFocused] = useState(false);
  const [history, setHistory] = useState(loadSearches);
  const [query, setQuery] = useState(route.param?.q || ""); // set by the Ctrl+K overlay
  const [debounced, setDebounced] = useState(route.param?.q || "");
  const [sortId, setSortId] = useState("all");
  const [genre, setGenre] = useState("All");
  const [shown, setShown] = useState(PAGE);
  const input = useRef(null);

  useEffect(() => { if (focusKey) input.current?.focus(); }, [focusKey]); // no focus on open: the trending list covered the page
  useEffect(() => { const t = setTimeout(() => setDebounced(query.trim()), 350); return () => clearTimeout(t); }, [query]);
  useEffect(() => setShown(PAGE), [debounced, sortId, genre]);

  const searching = !!debounced;
  const results = useAsync(() => (debounced ? api("searchMany", debounced, 3) : null), [debounced]);
  useEffect(() => {
    if (!debounced || !results.data?.length) return;
    setHistory((h) => { const n = [debounced, ...h.filter((x) => x.toLowerCase() !== debounced.toLowerCase())].slice(0, 6); try { localStorage.setItem(SEARCHES, JSON.stringify(n)); } catch { /* storage blocked */ } return n; });
  }, [debounced, results.data]);
  const trending = (sorts.data.find((s) => s.id === "top-trending")?.games || []).slice(0, 5);
  const genreList = useAsync(() => (!searching && genre !== "All" ? api("genreGames", genre) : null), [genre, searching]);

  const allGames = useMemo(() => {
    const seen = new Set();
    return sorts.data.flatMap((s) => s.games).filter((g) => !seen.has(g.universeId) && seen.add(g.universeId)).sort((a, b) => b.playing - a.playing);
  }, [sorts.data]);

  let list, loading, error, title;
  if (searching) {
    list = genre === "All" ? results.data ?? [] : (results.data ?? []).filter((g) => g.genre === genre);
    loading = results.status === "loading"; error = results.status === "error" && results.error;
    title = <span>Results for <b>“{debounced}”</b>{genre !== "All" && <> in {genre}</>}</span>;
  } else if (genre !== "All") {
    list = genreList.data ?? []; loading = genreList.status === "loading"; error = genreList.status === "error" && genreList.error;
    title = <span>{genre}</span>;
  } else {
    list = sortId === "all" ? allGames : sorts.data.find((s) => s.id === sortId)?.games ?? [];
    loading = sorts.status === "loading"; error = sorts.status === "error" && sorts.error;
    title = <span>{SORT_OPTIONS.find((o) => o.value === sortId)?.label}</span>;
  }

  const trendSide = (sorts.data.find((s) => s.id === "top-trending")?.games || []).slice(0, 8);
  return (
    <LnPage title="Discover" sub="Search every game on Roblox, or browse what people are playing." className="discover dx2"
      actions={<div className="dx-wrap" onFocus={() => setFocused(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}>
          <label className={"dx-field" + (query ? " has" : "")}>
            <Search size={20} />
            <input ref={input} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search games" aria-label="Search games" />
            {!query && <kbd className="dx2-hint">Enter</kbd>}
            {query ? <button className="clear" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button> : null}
          </label>
          {focused && query.trim() && pageHits(query).length > 0 && (
            <div className="dx-drop">
              <div className="dx-drop-sec"><small>Pages</small>{pageHits(query).map((n) => <button key={n.id} className="dx-drop-row" onClick={() => setPage(n.id)}><n.icon size={14} />{n.label}<span className="dx-drop-sub">{n.desc}</span></button>)}</div>
            </div>
          )}
          {focused && !query && (history.length > 0 || trending.length > 0 || recent.length > 0) && (
            <div className="dx-drop">
              {recent.length > 0 && <div className="dx-drop-sec"><small>Recently played</small>{recent.slice(0, 4).map((g) => <button key={g.universeId} className="dx-drop-row" onClick={() => openGame(g)}><Img src={g.icon} className="dx-drop-art" />{cleanName(g.name)}</button>)}</div>}
              {history.length > 0 && <div className="dx-drop-sec"><small>Recent searches</small>{history.map((h) => <button key={h} className="dx-drop-row" onClick={() => setQuery(h)}><Clock size={14} />{h}</button>)}
                <button className="dx-drop-clear" onClick={() => { setHistory([]); try { localStorage.removeItem(SEARCHES); } catch { /* storage blocked */ } }}>Clear</button></div>}
              {trending.length > 0 && <div className="dx-drop-sec"><small>Trending now</small>{trending.map((g) => <button key={g.universeId} className="dx-drop-row" onClick={() => openGame(g)}><Img src={g.icon} className="dx-drop-art" />{cleanName(g.name)}<TrendingUp size={13} className="dx-drop-t" /></button>)}</div>}
            </div>
          )}
          </div>}
      tabs={<><div className="dx2-sorts" role="tablist" aria-label="Sort">
          {SORT_OPTIONS.map((o) => <button key={o.value} role="tab" aria-selected={sortId === o.value} disabled={searching || genre !== "All"} className={sortId === o.value && !searching && genre === "All" ? "on" : ""} onClick={() => setSortId(o.value)}>{o.label}</button>)}
        </div>
        {genre !== "All" && <button className="btn sm" onClick={() => setGenre("All")}><X size={13} /> {genre}</button>}</>}
      side={<>
        <LnPanel title="Trending now">
          {trendSide.length ? trendSide.map((g, i) => <LnRow key={g.universeId} rank={i + 1} icon={<Img src={g.icon} />} title={cleanName(g.name)} detail={`${compact(g.playing)} playing`} onClick={() => openGame(g)} />)
            : Array.from({ length: 6 }, (_, i) => <Skeleton key={i} w="100%" h={44} r={10} />)}
        </LnPanel>
        <LnPanel title="Genres">
          <div className="ln-chips">{["All", ...GENRES].map((g) => <button key={g} className={genre === g ? "on" : ""} onClick={() => setGenre(g)}>{g === "All" ? "All genres" : g}</button>)}</div>
        </LnPanel>
        {!query && <LnPanel title="Try searching"><div className="ln-chips">{SUGGEST.map((t) => <button key={t} onClick={() => setQuery(t)}>{t}</button>)}</div></LnPanel>}
      </>}>
      {!searching && genre === "All" && sortId === "all" ? <><DiscoverTheatre /><ForYou allGames={allGames} /><LikeThisBut pickFrom={[...recent, ...favorites, ...allGames.slice(0, 4)]} /></> : <>
      <div className="results-head">
        {title}
        {!loading && !error && <small>{list.length} games</small>}
        {loading && genre !== "All" && !searching && <small>Gathering {genre} games from across Roblox…</small>}
      </div>

      {error ? <ErrorState message={error} onRetry={searching ? () => setDebounced((d) => d + " ") : loadSorts} />
        : loading ? <div className="wide-grid">{Array.from({ length: 9 }, (_, i) => <GameCardSkeleton key={i} />)}</div>
        : list.length === 0 ? (searching ? <NoMatch q={debounced} names={allGames.map((g) => g.name)} onPick={setQuery} trending={trending} /> : <Empty icon={SearchX} title="No games found" text={genre !== "All" ? `No ${genre} games matched. Try another category or search.` : "Try a different search."} />)
        : (
          <>
            <div className="wide-grid">{list.slice(0, shown).map((g) => <GameCard key={g.universeId} game={g} />)}</div>
            {shown < list.length && <button className="btn ghost load-more" onClick={() => setShown((n) => n + PAGE)}>Show more ({list.length - shown} left)</button>}
          </>
        )}
      </>}
    </LnPage>
  );
}
