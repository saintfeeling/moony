import { useEffect, useMemo, useState } from "react";
import { History, Play, Server, TrendingUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, compact } from "../lib/format";
import { Carousel } from "../components/Carousel";
import { GameCard, GameCardSkeleton } from "../components/GameCard";
import { NowPlaying } from "../components/Playtime";
import { Avatar, ErrorState, Img, Odo, Skeleton } from "../components/ui";
import { Scroller } from "../components/Scroller";
import { ForYou } from "./Discover";
import { DiscordIcon } from "../components/DiscordIcon";
import { DISCORD_URL } from "../lib/links";

const pick = (sorts, id) => (sorts.find((s) => s.id === id)?.games ?? []).slice(0, 30);

export default function Home() {
  const { sorts, loadSorts, recent } = useApp();
  const loading = sorts.status === "loading";
  const popular = pick(sorts.data, "top-playing-now");
  const shelf = recent.length ? recent.slice(0, 12) : popular.slice(0, 12);

  return (
    <div className="page home nf-home">
      <div className="re-duo">
        <Hero />
        <DiscordFrame />
      </div>
      <NowPlaying />
      <FriendsStrip />
      {sorts.status === "error" && !recent.length ? <ErrorState message={sorts.error} onRetry={loadSorts} /> : (
        <section className="covers-sec">
          <header className="section-head"><h2>{recent.length ? <><History size={16} />Jump back in</> : <><Users size={16} />Popular right now</>}</h2></header>
          <div className="covers">
            {loading && !shelf.length ? Array.from({ length: 6 }, (_, i) => <GameCardSkeleton key={i} />)
              : shelf.map((g) => <GameCard key={g.universeId} game={g} />)}
          </div>
        </section>
      )}
      <ForYou allGames={[...new Map(sorts.data.flatMap((s) => s.games).map((g) => [g.universeId, g])).values()]} />
      <Ranked games={popular.slice(0, 10)} loading={loading} />
      <Carousel title="Trending" icon={TrendingUp} games={pick(sorts.data, "top-trending")} loading={loading} />
    </div>
  );
}


// Friends like Roblox home: in a game first, then online, then offline.
function FriendsStrip() {
  const { launchAs, friends, openProfile, setPage, joinFriend } = useApp();
  const list = useMemo(() => [...friends.data].sort((a, b) => (b.presence?.type ?? 0) - (a.presence?.type ?? 0) || a.displayName.localeCompare(b.displayName)), [friends.data]);
  if (!launchAs || !list.length) return null;
  const on = list.filter((f) => f.presence?.type > 0).length;
  return (
    <section className="home-friends">
      <header className="section-head"><h2><Users size={16} />Friends <small>{on} online</small></h2><button className="btn ghost sm" onClick={() => setPage("friends")}>See all</button></header>
      <Scroller className="hf-row">
        {list.map((f) => {
          const st = f.presence?.type ?? 0;
          return (
            <div role="button" tabIndex={0} className={"hf" + (st ? "" : " off")} key={f.id} onClick={() => openProfile(f)} onKeyDown={(e) => e.key === "Enter" && openProfile(f)} title={f.displayName}>
              <Avatar src={f.avatar} size={62} alt={f.name} status={st} />
              <b className="ellipsis">{f.displayName}</b>
              <small className={"ellipsis st" + st}>{st === 2 ? f.presence.lastLocation || "In game" : st ? "Online" : "Offline"}</small>
              {st === 2 && <button className="hf-join" onClick={(e) => { e.stopPropagation(); joinFriend(f); }}>Join</button>}
            </div>
          );
        })}
      </Scroller>
    </section>
  );
}

const M_PATH = "M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z";

// Icons falling slowly behind a frame, mixed small and big. Positions are fixed per index so they don't jump on re-render.
function Rain({ kind, n = 10 }) {
  const { settings } = useApp();
  if (settings.reduceMotion) return null;
  return (
    <div className="re-rain" aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const big = i % 4 === 0, s = big ? 34 + (i % 3) * 8 : 12 + (i % 5) * 3;
        const style = { left: ((i * 37.7) % 96) + "%", width: s, height: s, "--r": ((i * 23) % 50) - 25 + "deg", opacity: big ? 0.09 : 0.16, animationDuration: 9 + (i % 6) * 1.7 + "s", animationDelay: -((i * 1.9) % 12) + "s" };
        return kind === "m"
          ? <svg key={i} className="re-drop" style={style} viewBox="0 0 10 10" shapeRendering="crispEdges"><path d={M_PATH} fill="currentColor" /></svg>
          : <span key={i} className="re-drop" style={style}><DiscordIcon size={s} /></span>;
      })}
    </div>
  );
}

function DiscordFrame() {
  return (
    <a className="re-discord" href={DISCORD_URL} target="_blank" rel="noreferrer">
      <Rain kind="discord" n={7} />
      <span className="re-discord-ic"><DiscordIcon size={30} /></span>
      <b>Join the Moony Discord</b>
      <small>Updates first, help from the team and other players.</small>
      <span className="btn primary">Join server</span>
    </a>
  );
}

const WORDS = ["the best Roblox launcher", "free, forever", "open source", "ad-free", "faster to join", "made for players"];

// "Moony is" with the ending swapping from bottom to top every few seconds.
function Hero() {
  const { settings } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (settings.reduceMotion) return;
    const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, [settings.reduceMotion]);
  return (
    <header className="re-hero re-head">
      <Rain kind="m" />
      <svg className="re-corner-m" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><path d={M_PATH} fill="currentColor" /></svg>
      <h1 className="re-is" aria-label={"Moony is " + WORDS.join(", ")}>
        <span className="re-is-lead" aria-hidden>Moony is</span>
        <span className="re-is-slot" aria-hidden><span key={i} className="re-is-word">{WORDS[i]}</span></span>
      </h1>
      <p className="re-is-sub">A free launcher for Roblox on Windows. Pick your server, follow friends and boost your FPS.</p>
    </header>
  );
}

function Ranked({ games, loading }) {
  const { play, openGame } = useApp();
  const top = games[0]?.playing || 1;
  const rows = useMemo(() => games.map((g, i) => ({ g, i, share: Math.max(0.04, (g.playing || 0) / top) })), [games, top]);
  return (
    <section className="ranked">
      <header className="section-head"><h2><TrendingUp size={16} />Most played right now</h2></header>
      <ol className="rank-list">
        {loading ? Array.from({ length: 10 }, (_, i) => <li key={i} className="rank-row"><span className="rank-n">{i + 1}</span><Skeleton w={40} h={40} r={8} /><span className="grow"><Skeleton w="50%" h={12} /><Skeleton w="30%" h={8} style={{ marginTop: 8 }} /></span></li>)
          : rows.map(({ g, i, share }) => (
            <li key={g.universeId} className="rank-row" onClick={() => openGame(g)}>
              <span className="rank-n">{i + 1}</span>
              <Img src={g.icon} className="rank-art" />
              <span className="grow rank-txt">
                <b title={g.name}>{cleanName(g.name)}</b>
                <small>{g.creator || "Roblox"}</small>
              </span>
              <span className="rank-count"><i />{compact(g.playing)}<small>playing</small></span>
              <span className="rank-bar" aria-hidden><i style={{ width: `${share * 100}%` }} /></span>
              <button className="rank-play" aria-label={`Play ${g.name}`} onClick={(e) => { e.stopPropagation(); play(g); }}><Play size={13} fill="currentColor" /></button>
            </li>
          ))}
      </ol>
    </section>
  );
}
