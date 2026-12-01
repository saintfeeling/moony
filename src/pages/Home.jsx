import { useMemo } from "react";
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

const TAGLINES = ["Roblox, launched your way.", "Every game, one click away.", "Your Roblox, a little faster.", "Pick a game. We'll handle the rest."];
const greeting = (h) => (h < 5 ? "Late session?" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : h < 22 ? "Good evening" : "Late session?");

// The snowy clearing from the website, drawn once behind the landing.
function FrostScene() {
  return (
    <div className="fx-scene" aria-hidden>
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="fx-sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1c4579" /><stop offset="0.6" stopColor="#3a74ad" /><stop offset="1" stopColor="#9ccbeb" /></linearGradient>
          <linearGradient id="fx-ray" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity="0.2" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <radialGradient id="fx-sun" cx="0.5" cy="0.5" r="0.5"><stop stopColor="#fffbe8" stopOpacity="0.85" /><stop offset="0.4" stopColor="#fff3c9" stopOpacity="0.25" /><stop offset="1" stopColor="#fff3c9" stopOpacity="0" /></radialGradient>
          <linearGradient id="fx-mist" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e6f4ff" stopOpacity="0" /><stop offset="0.5" stopColor="#e6f4ff" stopOpacity="0.45" /><stop offset="1" stopColor="#e6f4ff" stopOpacity="0" /></linearGradient>
          <symbol id="fx-tier" viewBox="-110 -150 220 160" overflow="visible">
            <path d="M0 -140 C10 -120 60 -50 100 -12 C70 4 -70 4 -100 -12 C-60 -50 -10 -120 0 -140 Z" fill="currentColor" />
            <path d="M0 -140 C10 -120 60 -50 100 -12 C80 -4 50 -1 18 0 C26 -40 12 -100 0 -140 Z" fill="#fff" opacity="0.12" />
            <path d="M0 -140 C6 -128 30 -96 46 -76 C38 -70 30 -76 24 -70 C16 -62 8 -72 0 -66 C-8 -72 -16 -62 -24 -70 C-30 -76 -38 -70 -46 -76 C-30 -96 -6 -128 0 -140 Z" fill="#f4fbff" />
          </symbol>
          <symbol id="fx-pine" viewBox="-110 -330 220 350" overflow="visible">
            <rect x="-13" y="-30" width="26" height="50" rx="4" fill="#3c3552" />
            <use href="#fx-tier" x="-110" y="-150" width="220" height="160" />
            <use href="#fx-tier" x="-110" y="-150" width="220" height="160" transform="translate(0 -78) scale(0.82)" />
            <use href="#fx-tier" x="-110" y="-150" width="220" height="160" transform="translate(0 -148) scale(0.64)" />
            <use href="#fx-tier" x="-110" y="-150" width="220" height="160" transform="translate(0 -206) scale(0.46)" />
          </symbol>
        </defs>
        <rect width="1200" height="420" fill="url(#fx-sky)" />
        <circle className="fx-sun" cx="420" cy="0" r="260" fill="url(#fx-sun)" />
        <g className="fx-rays">
          <path d="M360 -20 L420 -20 L660 420 L540 420 Z" fill="url(#fx-ray)" />
          <path d="M460 -20 L500 -20 L820 420 L740 420 Z" fill="url(#fx-ray)" opacity="0.7" />
        </g>
        <g color="#8dbbe0" opacity="0.9"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(560 360) scale(0.3)" /><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(620 366) scale(0.24)" /><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(820 364) scale(0.28)" /><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(880 360) scale(0.34)" /></g>
        <rect y="290" width="1200" height="110" fill="url(#fx-mist)" />
        <g color="#4a84ba"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(470 392) scale(0.5)" /><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(980 392) scale(0.52)" /></g>
        <path d="M0 380 C200 364 420 376 600 372 C800 368 1000 360 1200 376 L1200 420 L0 420 Z" fill="#e4f2fc" />
        <path d="M0 404 C240 394 460 404 640 400 C840 396 1020 390 1200 402 L1200 420 L0 420 Z" fill="#cfe6f6" />
        <g className="fx-sway" color="#1d4d7e"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(110 470) scale(1.35)" /></g>
        <g className="fx-sway slow" color="#286097"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(250 456) scale(0.78)" /></g>
        <g className="fx-sway slow" color="#1d4d7e"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(1095 470) scale(1.4)" /></g>
        <g className="fx-sway" color="#286097"><use href="#fx-pine" x="-110" y="-330" width="220" height="350" transform="translate(960 458) scale(0.74)" /></g>
      </svg>
      <div className="fx-snow">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${(i * 29.7) % 100}%`, animationDuration: `${7 + (i % 5) * 1.6}s`, animationDelay: `-${(i * 1.3) % 9}s`, width: 2 + (i % 4), height: 2 + (i % 4), opacity: 0.45 + (i % 5) * 0.1 }} />)}</div>
    </div>
  );
}

function Hero({ game, isRecent }) {
  const { play, openGame, launchAs, friends, settings, playtime, setPage } = useApp();
  const online = launchAs ? friends.data.filter((f) => f.presence?.type > 0).length : null;
  const mineSecs = game ? playtime.games?.[game.universeId]?.seconds || 0 : 0;
  let week = 0;
  for (let i = 0; i < 7; i++) week += playtime.days?.[dayKey(new Date(Date.now() - i * 86400000))] || 0;
  return (
    <header className="fx-hero">
      <FrostScene />
      <div className="fx-hero-copy">
        <span className="fx-greet">{greeting(new Date().getHours())}{launchAs ? `, ${launchAs.displayName}` : ""}</span>
        <h1 className="fx-word" aria-label="Moony">
          <svg className="fx-word-m" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><defs><linearGradient id="fx-wm" x1="0" y1="0" x2="0" y2="10" gradientUnits="userSpaceOnUse"><stop offset="0.18" stopColor="#6cc4f5" /><stop offset="0.55" stopColor="#a8e4ff" /><stop offset="1" stopColor="#f2fbff" /></linearGradient></defs><path fill="url(#fx-wm)" d="M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z" /></svg>
          <span aria-hidden>oony</span>
          <svg className="fx-word-star" viewBox="0 0 40 36" aria-hidden><path d="M20 2 L24 14 L36 18 L24 22 L20 34 L16 22 L4 18 L16 14 Z" fill="#f2fbff" /></svg>
        </h1>
        <p className="fx-tag">{TAGLINES[Math.floor(Date.now() / 864e5) % TAGLINES.length]}{week > 0 && <> You've played <b>{duration(week)}</b> this week.</>}</p>
        <div className="tw-cta">
          <button className="btn primary lg" disabled={!game} onClick={() => play(game)}><Play size={16} fill="currentColor" /> Play</button>
          <button className="btn secondary lg" disabled={!game} onClick={() => openGame({ ...game, tab: "servers" })}><Server size={15} /> Pick a server</button>
        </div>
        <ul className="tw-stats">
          {online == null
            ? <li><button className="tw-link" onClick={() => setPage("accounts")}>Sign in to see friends</button></li>
            : <li><i className="tw-dot" /><b><Odo value={online} /></b> friends online</li>}
          <li><button className="tw-chip-btn" onClick={() => setPage("performance")}><Rocket size={13} />Boost <b>{settings.boost ? "on" : "off"}</b></button></li>
        </ul>
      </div>
      {game && (
        <div className="fx-continue">
          <button className="fx-continue-main" onClick={() => openGame(game)} aria-label={`Open ${cleanName(game.name)}`}>
          <span className="fx-continue-art"><Img src={game.icon} /></span>
          <span className="fx-continue-txt">
            <small>{isRecent ? "Continue" : "Most played now"}</small>
            <b>{cleanName(game.name)}</b>
            <em>{game.playing != null && <><i className="tw-dot" /><Odo value={compact(game.playing)} /> playing</>}{isRecent && (game.playedAt || mineSecs) ? <> · {game.playedAt ? ago(game.playedAt) : duration(mineSecs)}</> : null}</em>
          </span>
          </button>
          <button className="fx-continue-play" aria-label={`Play ${cleanName(game.name)}`} onClick={() => play(game)}><Play size={18} fill="currentColor" /></button>
        </div>
      )}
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
