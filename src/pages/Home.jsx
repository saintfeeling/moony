import { useEffect, useMemo, useState } from "react";
import { Gauge, Heart, History, Play, Server, TrendingUp, Users } from "lucide-react";
import { DiscordIcon } from "../components/DiscordIcon";
import { DISCORD_URL } from "../lib/links";
import { useApp, useAsync } from "../lib/store";
import { api } from "../lib/bridge";
import { cleanName, compact } from "../lib/format";
import { Carousel } from "../components/Carousel";
import { inGame } from "../components/GameCard";
import { NowPlaying } from "../components/Playtime";
import { Avatar, ErrorState, Img, Skeleton } from "../components/ui";
import { Scroller } from "../components/Scroller";
import { ForYou } from "./Discover";
import { NewsBanner } from "../components/Community";

const pick = (sorts, id) => (sorts.find((s) => s.id === id)?.games ?? []).slice(0, 30);

export default function Home() {
  const { sorts, loadSorts, recent, favorites } = useApp();
  const loading = sorts.status === "loading";
  const popular = pick(sorts.data, "top-playing-now");

  return (
    <div className="page home v5-home">
      <NewsBanner />
      <Spotlight fallback={popular[0]} loading={loading} />
      <NowPlaying />
      <FriendsStrip />
      {recent.length > 1 && <Carousel title="Jump back in" icon={History} games={recent.slice(1, 16)} />}
      {favorites.length > 0 && <Carousel title="Favorites" icon={Heart} games={favorites.slice(0, 20)} />}
      <DiscordRow />
      {sorts.status === "error" && !recent.length && <ErrorState message={sorts.error} onRetry={loadSorts} />}
      <ForYou allGames={[...new Map(sorts.data.flatMap((s) => s.games).map((g) => [g.universeId, g])).values()]} />
      <Ranked games={popular.slice(0, 10)} loading={loading} />
      <Carousel title="Trending" icon={TrendingUp} games={pick(sorts.data, "top-trending")} loading={loading} />
    </div>
  );
}

// The first thing on Home: the game you'll most likely play next, big, with Play one click away.
// Your last game if you have one, otherwise the most played game on Roblox right now.
function Spotlight({ fallback, loading }) {
  const { recent, play, openGame, settings, updateSettings, toast, nowPlaying, playtime, friends } = useApp();
  const g = recent[0] || fallback;
  const media = useAsync(() => (g?.universeId ? api("gameMedia", g.universeId) : Promise.resolve([])), [g?.universeId]);
  if (!g) return <section className="spot skeleton-spot" aria-busy={loading}><Skeleton w="100%" h="100%" r={20} /></section>;
  const mine = !!recent[0];
  const playing = nowPlaying?.universeId === g.universeId;
  const hours = Math.round((playtime.games?.[g.universeId]?.seconds || 0) / 360) / 10;
  const here = (friends.data || []).filter((f) => inGame(f.presence, g, cleanName(g.name)));
  const boost = () => { updateSettings({ boost: !settings.boost }); toast(settings.boost ? "Boost off." : "Boost on. Roblox gets priority next time it starts.", "success"); };
  const art = media.data?.[0] || g.banner || g.icon;
  return (
    <section className="spot" aria-label={cleanName(g.name)}>
      <Img key={art} src={art} className="spot-art" alt="" />
      <div className="spot-body">
        <span className="spot-kicker">{playing ? "Playing now" : mine ? "Jump back in" : "Most played right now"}</span>
        <h1 className="spot-title" title={g.name}>{cleanName(g.name)}</h1>
        <p className="spot-meta">
          {g.playing != null && <span><i className="live-dot" />{compact(g.playing)} playing</span>}
          {hours > 0 && <span>{hours} h played</span>}
          {here.length > 0 && <span className="spot-friends">{here.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={20} alt={f.name} />)}{here.length === 1 ? here[0].displayName + " is here" : here.length + " friends here"}</span>}
        </p>
        <div className="spot-actions">
          <button className="btn primary lg" onClick={() => play(g)} disabled={playing}><Play size={17} fill="currentColor" /> {playing ? "Playing" : "Play"}</button>
          <button className="btn secondary lg" onClick={() => openGame({ ...g, tab: "servers" })}><Server size={16} /> Pick a server</button>
          <button className={"btn ghost lg spot-boost" + (settings.boost ? " on" : "")} aria-pressed={!!settings.boost} onClick={boost} title="Give Roblox priority on your PC while you play"><Gauge size={16} /> Boost {settings.boost ? "on" : "off"}</button>
        </div>
      </div>
    </section>
  );
}

// One slim line for the Discord, with how many people are online there right now.
function DiscordRow() {
  const [online, setOnline] = useState(null);
  useEffect(() => {
    const code = DISCORD_URL.split("/").pop();
    fetch(`https://discord.com/api/v9/invites/${code}?with_counts=true`).then((r) => r.json()).then((d) => setOnline(d.approximate_presence_count ?? null)).catch(() => {});
  }, []);
  return (
    <a className="dc-row" href={DISCORD_URL} target="_blank" rel="noreferrer">
      <span className="dc-ic" aria-hidden><DiscordIcon size={22} /></span>
      <span className="grow"><b>Moony on Discord</b><small>Daily codes, giveaways and new builds before anyone else.{online > 0 && <> <i className="live-dot" /> {online} online now</>}</small></span>
      <span className="btn secondary">Join</span>
    </a>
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
