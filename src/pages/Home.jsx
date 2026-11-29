import { useEffect, useMemo, useState } from "react";
import { History, Play, Rocket, Server, Sparkles, TrendingUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, compact, duration, ago } from "../lib/format";
import { dayKey } from "../lib/stats";
import { Carousel } from "../components/Carousel";
import { GameCard, GameCardSkeleton } from "../components/GameCard";
import { NowPlaying, PlaytimeSection } from "../components/Playtime";
import { ErrorState, Img, Odo, Skeleton } from "../components/ui";

const pick = (sorts, id) => (sorts.find((s) => s.id === id)?.games ?? []).slice(0, 30);

export default function Home() {
  const { sorts, loadSorts, recent } = useApp();
  const loading = sorts.status === "loading";
  const popular = pick(sorts.data, "top-playing-now");
  const shelf = recent.length ? recent.slice(0, 12) : popular.slice(0, 12);

  return (
    <div className="page home nf-home">
      <Hero game={recent[0] || popular[0]} isRecent={!!recent[0]} art={(recent.length >= 3 ? recent : [...recent, ...popular]).map((g) => g.icon).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 6)} />
      <NowPlaying />
      {sorts.status === "error" && !recent.length ? <ErrorState message={sorts.error} onRetry={loadSorts} /> : (
        <section className="covers-sec">
          <header className="section-head"><h2>{recent.length ? <><History size={16} />Jump back in</> : <><Users size={16} />Popular right now</>}</h2></header>
          <div className="covers">
            {loading && !shelf.length ? Array.from({ length: 6 }, (_, i) => <GameCardSkeleton key={i} />)
              : shelf.map((g) => <GameCard key={g.universeId} game={g} />)}
          </div>
        </section>
      )}
      <PlaytimeSection />
      <Ranked games={popular.slice(0, 10)} loading={loading} />
      <Carousel title="Trending" icon={TrendingUp} games={pick(sorts.data, "top-trending")} loading={loading} />
      <Carousel title="Recommended for you" icon={Sparkles} games={pick(sorts.data, "top-revisited")} loading={loading} />
      <Carousel title="Up and coming" icon={Rocket} games={pick(sorts.data, "up-and-coming")} loading={loading} />
    </div>
  );
}

// Art from your recent games slowly crossfades behind the hero.
function HeroArt({ art }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (art.length < 2) return; const t = setInterval(() => !document.hidden && setI((n) => (n + 1) % art.length), 7000); return () => clearInterval(t); }, [art.length]);
  if (!art.length) return null;
  return <div className="tw-hero-art" aria-hidden>{art.map((src, k) => <img key={src} src={src} alt="" className={k === i % art.length ? "on" : ""} />)}</div>;
}

const TAGLINES = [<>Roblox, <b>launched your way.</b></>, <>Every game, <b>one click away.</b></>, <>Your Roblox, <b>a little faster.</b></>, <>Pick a game. <b>We'll handle the rest.</b></>];
const greeting = (h) => (h < 5 ? "Late session?" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : h < 22 ? "Good evening" : "Late session?");

function Hero({ game, isRecent, art = [] }) {
  const { play, openGame, launchAs, friends, settings, playtime, setPage } = useApp();
  const online = launchAs ? friends.data.filter((f) => f.presence?.type > 0).length : null;
  const mineSecs = game ? playtime.games?.[game.universeId]?.seconds || 0 : 0;
  let week = 0;
  for (let i = 0; i < 7; i++) week += playtime.days?.[dayKey(new Date(Date.now() - i * 86400000))] || 0;
  return (
    <header className="tw-hero">
      <HeroArt art={art} />
      <span className="tw-greet">{greeting(new Date().getHours())}{launchAs ? `, ${launchAs.displayName}` : ""}</span>
      <h1>{TAGLINES[Math.floor(Date.now() / 864e5) % TAGLINES.length]}</h1>
      <p>
        {game ? <>{isRecent ? "Pick up " : "Try "}<b>{cleanName(game.name)}</b>{isRecent ? " where you left off" : ", the most played game right now"}</> : "Loading games…"}
        {week > 0 && <>, after <b>{duration(week)}</b> of play this week</>}.
      </p>
      <div className="tw-cta">
        <button className="btn primary lg" disabled={!game} onClick={() => play(game)}><Play size={16} fill="currentColor" /> Play</button>
        <button className="btn secondary lg" disabled={!game} onClick={() => openGame(game)}><Server size={15} /> Pick a server</button>
      </div>
      <ul className="tw-stats">
        {online == null
          ? <li><button className="tw-link" onClick={() => setPage("accounts")}>Sign in to see friends</button></li>
          : <li><i className="tw-dot" /><b><Odo value={online} /></b> friends online</li>}
        {game?.playing != null && <li><b><Odo value={compact(game.playing)} /></b> playing {isRecent ? "it" : "now"}</li>}
        {isRecent && game && (game.playedAt || mineSecs) ? <li>{game.playedAt ? <>Played <b>{ago(game.playedAt)}</b></> : null}{game.playedAt && mineSecs ? " · " : ""}{mineSecs ? <><b>{duration(mineSecs)}</b> total</> : null}</li> : null}
        <li><button className="tw-chip-btn" onClick={() => setPage("performance")}><Rocket size={13} />Boost <b>{settings.boost ? "on" : "off"}</b></button></li>
      </ul>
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
                <span className="rank-bar"><i style={{ width: `${share * 100}%` }} /></span>
              </span>
              <span className="rank-count">{compact(g.playing)}</span>
              <button className="rank-play" aria-label={`Play ${g.name}`} onClick={(e) => { e.stopPropagation(); play(g); }}><Play size={13} fill="currentColor" /></button>
            </li>
          ))}
      </ol>
    </section>
  );
}
