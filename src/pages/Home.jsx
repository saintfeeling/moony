import { useEffect, useMemo, useState } from "react";
import { Compass, Gauge, Play, Server, TrendingUp, Users } from "lucide-react";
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
import { Avatar3D } from "../components/Avatar3D";
import { Momo } from "../components/Momo";

const pick = (sorts, id) => (sorts.find((s) => s.id === id)?.games ?? []).slice(0, 30);

export default function Home() {
  const { sorts, loadSorts, recent } = useApp();
  const loading = sorts.status === "loading";
  const popular = pick(sorts.data, "top-playing-now");

  return (
    <div className="page home nf-home">
      <PlayBar />
      <div className="re-duo">
        <Hero />
        <DiscordFrame />
      </div>
      <NowPlaying />
      <FriendsStrip />
      {sorts.status === "error" && !recent.length && <ErrorState message={sorts.error} onRetry={loadSorts} />}
      <ForYou allGames={[...new Map(sorts.data.flatMap((s) => s.games).map((g) => [g.universeId, g])).values()]} />
      <Ranked games={popular.slice(0, 10)} loading={loading} />
      <Carousel title="Trending" icon={TrendingUp} games={pick(sorts.data, "top-trending")} loading={loading} />
    </div>
  );
}


// The one thing most people open Moony for: play the last game, pick its server, or turn Boost on.
function PlayBar() {
  const { recent, play, openGame, setPage, settings, updateSettings, toast, nowPlaying } = useApp();
  const g = recent[0];
  const boost = () => { updateSettings({ boost: !settings.boost }); toast(settings.boost ? "Boost off." : "Boost on. Roblox gets priority next time it starts.", "success"); };
  if (!g) return (
    <section className="playbar empty">
      <div><b>Find something to play</b><small>Search all of Roblox or browse what's popular right now.</small></div>
      <button className="btn primary lg" onClick={() => setPage("discover")}><Compass size={17} /> Discover games</button>
    </section>
  );
  const playing = nowPlaying?.universeId === g.universeId;
  return (
    <section className="playbar">
      <Img className="playbar-ic" src={g.icon} alt="" />
      <div className="playbar-txt"><small>{playing ? "Playing now" : "Last played"}</small><b className="ellipsis">{cleanName(g.name)}</b></div>
      <button className={"playbar-boost" + (settings.boost ? " on" : "")} aria-pressed={!!settings.boost} onClick={boost} title="Give Roblox priority on your PC while you play"><Gauge size={15} /> Boost {settings.boost ? "on" : "off"}</button>
      <button className="btn ghost lg" onClick={() => openGame({ ...g, tab: "servers" })}><Server size={16} /> Pick server</button>
      <button className="btn primary lg playbar-go" onClick={() => play(g)} disabled={playing}><Play size={17} fill="currentColor" /> {playing ? "Playing" : "Play"}</button>
    </section>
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
      <Scroller className="hf2-row">
        {list.map((f) => {
          const st = f.presence?.type ?? 0;
          return (
            <div role="button" tabIndex={0} className={"hf2 s" + st} key={f.id} onClick={() => openProfile(f)} onKeyDown={(e) => e.key === "Enter" && openProfile(f)} title={f.displayName}>
              <span className="hf2-av"><Avatar src={f.avatar} size={64} alt={f.name} /><i /></span>
              <b className="ellipsis">{f.displayName}</b>
              <small className="ellipsis">{st === 2 ? f.presence.lastLocation || "In a game" : st === 3 ? "In Studio" : st ? "Online" : "Offline"}</small>
              {st === 2
                ? <button className="hf2-join" onClick={(e) => { e.stopPropagation(); joinFriend(f); }}><Play size={12} fill="currentColor" />Join</button>
                : <button className="hf2-view" onClick={(e) => { e.stopPropagation(); openProfile(f); }}>Profile</button>}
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
  const { settings, launchAs } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (settings.reduceMotion) return;
    const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, [settings.reduceMotion]);
  return (
    <header className="re-hero re-head">
      <svg className="re-corner-m" viewBox="0 0 10 10" shapeRendering="crispEdges" aria-hidden><path d={M_PATH} fill="currentColor" /></svg>
      <h1 className="re-is" aria-label={"Moony is " + WORDS.join(", ")}>
        <span className="re-is-lead" aria-hidden>Moony is</span>
        <span className="re-is-slot" aria-hidden><span key={i} className="re-is-word">{WORDS[i]}</span></span>
      </h1>
      <p className="re-is-sub">A free launcher for Roblox on Windows. Pick your server, follow friends and boost your FPS.</p>
      <div className="re-stage" aria-hidden>
        <span className="re-stage-floor" />
        {/* Moony orbit aura: two tilted rings with little moons and Moony Ms circling the avatar. */}
        {!settings.reduceMotion && (
          <span className="re-orbit">
            <span className="re-orbit-ring r1"><i className="moon" /><i className="m" /></span>
            <span className="re-orbit-ring r2"><i className="moon" /><i className="m" /></span>
            <span className="re-orbit-glow" />
          </span>
        )}
        {launchAs && !settings.lite ? <Avatar3D userId={launchAs.id} stage height="100%" /> : <Momo pose="happy" size={120} className="re-stage-momo" />}
      </div>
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
