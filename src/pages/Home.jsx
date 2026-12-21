import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Server, Info, RotateCw, TrendingUp, TrendingDown } from "lucide-react";
import { useApp, useAsync } from "../lib/store";
import { api, apiFresh, cachedCopy } from "../lib/bridge";
import { sfx } from "../lib/sounds";
import { cleanName, compact } from "../lib/format";
import { pickHero } from "../lib/theatre";
import { Avatar } from "../components/ui";
import { NewsBanner } from "../components/Community";
import { GameDock } from "../components/theatre/GameDock";
import { HomeStage } from "../components/theatre/HomeStage";

const popularOf = (sorts) => sorts.find((s) => s.id === "top-playing-now")?.games ?? [];
// The last hero is kept so the next start shows it instantly while fresh data loads.
const LAST = "moony.home.last";
const lastHero = () => { try { return JSON.parse(localStorage.getItem(LAST)); } catch { return null; } };
const greeting = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

// A number that glides to its new value instead of jumping.
function Count({ n }) {
  const [shown, setShown] = useState(n);
  const from = useRef(n);
  useEffect(() => {
    const a = from.current, t0 = performance.now();
    let raf;
    const step = (t) => { const k = Math.min(1, (t - t0) / 900), v = a + (n - a) * (1 - (1 - k) ** 3); setShown(v); from.current = v; if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return compact(Math.round(shown));
}

const names = (fs) => fs.length === 1 ? fs[0].displayName : fs.length === 2 ? `${fs[0].displayName} and ${fs[1].displayName}` : `${fs[0].displayName}, ${fs[1].displayName} and ${fs.length - 2} more`;

// Theatre Home: one game fills the window, your games sit in a dock along the bottom; friends, your week and news wait below.
export default function Home() {
  const { friends, recent, sorts, loadSorts, play, joinFriend, openGame, setHeroArt, launchAs, settings } = useApp();
  const still = !!settings.reduceMotion;
  const popular = popularOf(sorts.data);
  const fresh = useMemo(() => pickHero({ friends: friends.data, recent, popular }), [friends.data, recent, popular]);
  const [saved] = useState(lastHero);
  const hero = fresh || saved;
  useEffect(() => { if (fresh?.game) try { localStorage.setItem(LAST, JSON.stringify({ kind: fresh.kind === "friends" ? "recent" : fresh.kind, game: fresh.game })); } catch { /* storage full */ } }, [fresh]);
  const [picked, setPicked] = useState(null);
  // A game picked in the dock replaces the automatic hero until it is gone from the dock.
  const dock = useMemo(() => [...new Map((recent.length ? recent : popular).map((g) => [g.universeId, g])).values()].slice(0, 8), [recent, popular]);
  const chosen = picked && dock.find((g) => g.universeId === picked);
  const game = chosen || hero?.game;
  const kind = chosen ? (chosen.universeId === hero?.game?.universeId ? hero.kind : recent.length ? "recent" : "popular") : hero?.kind;
  const fs = kind === "friends" ? hero.friends : [];

  // A friend's game outside your lists often comes without a universe id: look it up from the place first.
  const media = useAsync(async () => {
    const id = game?.universeId || (game?.placeId ? await api("placeUniverse", game.placeId).catch(() => null) : null);
    return id ? api("gameMedia", id) : [];
  }, [game?.universeId, game?.placeId]);
  // The hero slowly drifts through the game's screenshots, crossfading every few seconds.
  const [failed, setFailed] = useState([]);
  // Until the call answers, use the saved screenshots so the hero is never blank on start.
  const known = useMemo(() => (media.data?.length ? media.data : (game?.universeId && cachedCopy("gameMedia", game.universeId)) || []), [media.data, game?.universeId]);
  const shots = useMemo(() => [...(known.length ? known : game?.banner ? [game.banner] : [])].filter((u) => !failed.includes(u)).slice(0, 6), [known, game?.banner, failed]);
  const [slide, setSlide] = useState(0);
  useEffect(() => { setSlide(0); }, [game?.universeId]);
  useEffect(() => {
    if (still || shots.length < 2) return;
    const t = setInterval(() => { if (!document.hidden) setSlide((i) => (i + 1) % shots.length); }, 7000);
    return () => clearInterval(t);
  }, [shots.length, still]);
  const art = shots[0] || null;
  useEffect(() => { setHeroArt(art); }, [art, setHeroArt]);

  // Players right now, refreshed every 30 seconds, with the direction it moved.
  const [live, setLive] = useState(null);
  useEffect(() => {
    setLive(null);
    const id = game?.universeId;
    if (!id) return;
    let on = true;
    const load = () => !document.hidden && apiFresh("gameDetails", id).then((d) => on && d?.playing != null && setLive((p) => ({ n: d.playing, dir: p ? Math.sign(d.playing - p.n) : 0 }))).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => { on = false; clearInterval(t); };
  }, [game?.universeId]);
  const go = (fn) => () => { sfx("start"); fn(); };
  useEffect(() => () => setHeroArt(null), [setHeroArt]); // no lingering art behind other pages

  const name = game ? cleanName(game.name || "") : "";
  const eyebrow = kind === "friends" ? `Your friends are here · ${fs.length} online` : kind === "recent" ? "Jump back in" : game?.playing && !live ? `Popular right now · ${compact(game.playing)} playing` : "Popular right now";

  return (
    <div className="page mr-home">
      <div className="mr-hero-bg" aria-hidden>
        {shots.map((u, i) => <img key={u} className={"mr-hero-art" + (i === slide % shots.length ? " on" : "")} src={u} alt="" draggable={false} onError={() => setFailed((f) => [...f, u])} />)}
      </div>
      <div className="mr-hero-fade" aria-hidden />
      <div className="mr-home-news"><NewsBanner /></div>
      <section className="mr-hero" aria-busy={!game} key={game?.universeId}>
        {game ? <>
          <div className="mr-hero-greet">{greeting()}{launchAs?.displayName ? `, ${launchAs.displayName}` : ""}</div>
          <div className="mr-lbl mr-hero-eyebrow">{eyebrow}</div>
          <h1 className="mr-title mr-hero-title">{name}</h1>
          {fs.length > 0 && (
            <div className="mr-hero-friends">
              <span className="mr-stack">{fs.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={30} alt={f.displayName} status={2} />)}</span>
              <span>{names(fs)} {fs.length === 1 ? "is" : "are"} playing</span>
            </div>
          )}
          {live && <div className="mr-hero-live" aria-label={`${live.n} playing now`}><i className="mr-live-dot" /><b><Count n={live.n} /></b> playing now{live.dir > 0 ? <TrendingUp size={14} className="up" /> : live.dir < 0 ? <TrendingDown size={14} className="down" /> : null}</div>}
          <div className="mr-hero-btns">
            {kind === "friends" ? <>
              <button className="mr-btn mr-hero-main" onClick={go(() => joinFriend(fs[0]))}><Play size={17} fill="currentColor" />Join friends</button>
              <button className="mr-btn2" onClick={go(() => play(game))}>Play solo</button>
            </> : <>
              <button className="mr-btn mr-hero-main" onClick={go(() => play(game))}><Play size={17} fill="currentColor" />Play</button>
              {kind === "recent"
                ? <button className="mr-btn2" onClick={() => openGame({ ...game, tab: "servers" })}><Server size={16} />Servers</button>
                : <button className="mr-btn2" onClick={() => openGame(game)}><Info size={16} />Details</button>}
            </>}
          </div>
        </> : sorts.status === "loading" ? <div className="mr-hero-wait" aria-label="Loading"><span className="skeleton w-greet" /><span className="skeleton w-eyebrow" /><span className="skeleton w-title" /><span className="skeleton w-live" /><div><span className="skeleton w-btn" /><span className="skeleton w-btn2" /></div></div> : <>
          <div className="mr-lbl mr-hero-eyebrow">Offline</div>
          <h1 className="mr-title mr-hero-title">Can't reach Roblox</h1>
          <p className="mr-hero-note">Check your internet, then press Retry. Games you've played will show up here.</p>
          <div className="mr-hero-btns"><button className="mr-btn mr-hero-main" onClick={loadSorts}><RotateCw size={16} />Retry</button></div>
        </>}
      </section>
      {!dock.length && sorts.status === "loading" && <div className="mr-dock" aria-hidden><div className="mr-lbl">Your games</div><div className="mr-dock-row">{Array.from({ length: 6 }, (_, i) => <span key={i} className="mr-tile skeleton" />)}</div></div>}
      {dock.length > 0 && <GameDock games={dock} selectedId={game?.universeId} onSelect={(g) => setPicked(g.universeId)} />}
      <HomeStage />
    </div>
  );
}
