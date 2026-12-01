import { useMemo } from "react";
import { History, Play, Rocket, Server, Sparkles, TrendingUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, compact, duration } from "../lib/format";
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
      <Hero game={recent[0] || popular[0]} isRecent={!!recent[0]} />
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


// Flat dashboard header: the game you'll most likely play next and one-click actions.
function Hero({ game, isRecent }) {
  const { play, openGame, settings, playtime, setPage } = useApp();
  const mineSecs = game ? playtime.games?.[game.universeId]?.seconds || 0 : 0;
  let week = 0;
  for (let i = 0; i < 7; i++) week += playtime.days?.[dayKey(new Date(Date.now() - i * 86400000))] || 0;
  return (
    <header className="re-hero">
      <div className="re-hero-art">{game ? <Img src={game.icon} /> : <Skeleton w="100%" h="100%" />}</div>
      <div className="re-hero-main">
        <small>{isRecent ? "Continue playing" : "Most played right now"}</small>
        <h1>{game ? cleanName(game.name) : "Loading…"}</h1>
        <div className="re-hero-meta">
          {game?.playing != null && <span><b>{compact(game.playing)}</b> playing</span>}
          {isRecent && mineSecs > 0 && <span><b>{duration(mineSecs)}</b> played</span>}
          {week > 0 && <span><b>{duration(week)}</b> this week</span>}
        </div>
        <div className="re-hero-cta">
          <button className="btn primary lg" disabled={!game} onClick={() => play(game)}><Play size={15} fill="currentColor" /> Play</button>
          <button className="btn secondary lg" disabled={!game} onClick={() => openGame({ ...game, tab: "servers" })}><Server size={15} /> Pick a server</button>
        </div>
      </div>
      <button className={"re-boost" + (settings.boost ? " on" : "")} onClick={() => setPage("performance")}>
        <Rocket size={16} /><span><b>Boost</b><small>{settings.boost ? "Active" : "Off"}</small></span>
      </button>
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
