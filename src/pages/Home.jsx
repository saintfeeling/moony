import { useMemo } from "react";
import { History, Play, Rocket, Server, Sparkles, TrendingUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, compact, duration } from "../lib/format";
import { dayKey } from "../lib/stats";
import { Carousel } from "../components/Carousel";
import { GameCard, GameCardSkeleton } from "../components/GameCard";
import { NowPlaying, PlaytimeSection } from "../components/Playtime";
import { ErrorState, Img, Odo, Skeleton } from "../components/ui";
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
        <Hero game={recent[0] || popular[0]} isRecent={!!recent[0]} />
        <DiscordFrame />
      </div>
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


const M_PATH = "M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z";

// Icons falling slowly behind a frame, mixed small and big. Positions are fixed per index so they don't jump on re-render.
function Rain({ kind, n = 14 }) {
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
      <Rain kind="discord" n={12} />
      <span className="re-discord-ic"><DiscordIcon size={30} /></span>
      <b>Join the Moony Discord</b>
      <small>Updates first, help from the team and other players.</small>
      <span className="btn primary">Join server</span>
    </a>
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
      <Rain kind="m" />
      <svg className="re-corner-m" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><path d={M_PATH} fill="currentColor" /></svg>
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
