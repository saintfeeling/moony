import { useEffect, useRef, useState } from "react";
import { BestSetupPrompt } from "../components/BestSetup";
import { LikeThisBut } from "../components/LikeThisBut";
import { bump } from "../lib/counters";
import { ArrowLeft, Activity, Award, Clock3, Gauge, Loader2, BadgeCheck, CalendarClock, ChevronLeft, ChevronRight, Copy, ExternalLink, Eye, Heart, Lock, LogIn, Play, RotateCcw, Server, Star, ThumbsUp, UserRound, Users, X } from "lucide-react";
import { useApp, useAsync } from "../lib/store";
import { api, isDesktop } from "../lib/bridge";
import { ago, cleanName, compact } from "../lib/format";
import { ServerList } from "../components/ServerList";
import { pickServer } from "../lib/servers";
import { useDragScroll } from "../components/useDragScroll";
import { GamePlaytime } from "../components/Playtime";
import { RichStats } from "../components/Stats";
import { useImageTint } from "../lib/tint";
import { Avatar, Empty, ErrorState, Img, Skeleton } from "../components/ui";
import { CardStack } from "../components/theatre/CardStack";
import { gameCodes } from "../lib/codes";

const TABS = [["overview", "Overview"], ["servers", "Servers"], ["badges", "Badges"], ["friends", "Friends"], ["stats", "Your stats"]];

export default function Game({ seed }) {
  const { play, isFavorite, toggleFavorite, playtime } = useApp();
  const [tab, setTab] = useState(seed.tab || "overview");
  const st = useAsync(() => api("gameDetails", seed.universeId), [seed.universeId]);
  const media = useAsync(() => api("gameMedia", seed.universeId), [seed.universeId]);
  const g = { ...seed, ...(st.data || {}) };
  const fav = isFavorite(g.universeId);
  const mine = playtime.games?.[g.universeId];
  const tint = useImageTint(g.icon);
  // The title bar sits outside this page, so the tint goes on the document while the page is open.
  useEffect(() => { if (!tint) return; const r = document.documentElement; r.style.setProperty("--gp-tint", tint.join(" ")); r.classList.add("gp-tinted"); return () => { r.classList.remove("gp-tinted"); r.style.removeProperty("--gp-tint"); }; }, [tint]);
  const body = useReveal(g.universeId, tab);
  useEffect(() => setTab(seed.tab || "overview"), [seed.universeId, seed.tab]);

  return (
    <div className={"game-page gp-poster" + (tint ? " tinted" : "")} style={tint ? { "--gp-tint": tint.join(" ") } : undefined}>
      <Img src={(media.data && media.data[0]) || g.banner || g.icon} className="gp-ambient" />
      <div className="gp-hero">
        <Reel shots={media.data?.length ? media.data : [g.banner || g.icon]} />
        <div className="gp-hero-shade" />
        <div className="gp-hero-content">
          <Img src={g.icon} className="gp-icon" />
          <div className="grow">
            <h1 title={g.name}>{cleanName(g.name || "")}</h1>
            <div className="gp-meta">
              {g.creator?.name && <span><UserRound size={13} /> {g.creator.name} {g.creator.verified && <BadgeCheck size={13} className="verified" />}</span>}
              {g.playing != null && <span><Users size={13} /> {compact(g.playing)} playing</span>}
              {g.rating != null && <span><ThumbsUp size={13} /> {g.rating}%</span>}
              {g.genre && <span>{g.genre}</span>}
            </div>
            <HeroFriends g={g} />
          </div>
          <div className="gp-actions">
            <button className={"btn glass lg icon-only" + (fav ? " fav-on" : "")} onClick={() => toggleFavorite(g)} aria-label="Favorite"><Heart size={17} fill={fav ? "currentColor" : "none"} /></button>
            <button className="btn glass lg" onClick={() => setTab("servers")}><Server size={15} /> Servers</button>
            <BestServer g={g} />
            <button className="btn primary lg" onClick={() => play(g)}><Play size={16} fill="currentColor" /> Play</button>
          </div>
        </div>
      </div>

      <MiniHeader g={g} fav={fav} />
      <div className="page gp-body">
        <div className="underline-tabs">
          {TABS.filter(([id]) => isDesktop || id !== "stats").map(([id, label]) => (
            <button key={id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>{label}{id === "stats" && mine?.seconds ? <span className="count">{Math.round(mine.seconds / 3600)}h</span> : null}</button>
          ))}
        </div>

        <div key={tab} className="tab-body" ref={body}>
          {tab === "overview" && <Overview g={g} st={st} media={media} />}
          {tab === "servers" && <ServerList game={g} />}
          {tab === "badges" && <Badges universeId={g.universeId} />}
          {tab === "friends" && <GameFriends game={g} />}
          {tab === "stats" && <><GamePlaytime universeId={g.universeId} /><RichStats universeId={g.universeId} /><GameHistory universeId={g.universeId} /></>}
        </div>
      </div>
    </div>
  );
}

// Sections rise in as they scroll into view, but only the first time a game is opened this session.
const seen = new Set();
function useReveal(id, tab) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const key = id + ":" + tab, first = !seen.has(key); seen.add(key);
    if (!first || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -40px" });
    const mark = () => [...root.children].forEach((el) => { if (!el.classList.contains("gp-rev")) { el.classList.add("gp-rev"); io.observe(el); } });
    mark(); const mo = new MutationObserver(mark); mo.observe(root, { childList: true });
    // on cleanup nothing may stay hidden (also covers React running effects twice in development)
    return () => { io.disconnect(); mo.disconnect(); root.querySelectorAll(".gp-rev").forEach((el) => el.classList.add("in")); };
  }, [id, tab]);
  return ref;
}

// A slim bar with the game and Play that appears once the big header scrolls away.
function MiniHeader({ g }) {
  const { play } = useApp();
  const [show, setShow] = useState(false);
  const probe = useRef(null);
  useEffect(() => {
    const el = probe.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0)), { root: el.closest(".content") });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <>
      <i ref={probe} className="gp-mini-probe" aria-hidden />
      <div className="gp-mini-wrap"><div className={"gp-mini" + (show ? " on" : "")} aria-hidden={!show}>
        <Img src={g.icon} className="gp-mini-icon" /><b>{cleanName(g.name || "")}</b>
        <button className="btn primary sm" tabIndex={show ? 0 : -1} onClick={() => play(g)}><Play size={13} fill="currentColor" /> Play</button>
      </div></div>
    </>
  );
}

function Overview({ g, st, media }) {
  const [more, setMore] = useState(false);
  const [view, setView] = useState(null);
  const shotsRef = useRef(null);
  useDragScroll(shotsRef, media.status);
  // Screenshots drift slowly until you hover them.
  useEffect(() => {
    const el = shotsRef.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector(".frame.reduce-motion")) return;
    let hover = false, dir = 1;
    const on = () => (hover = true), off = () => (hover = false);
    el.addEventListener("mouseenter", on); el.addEventListener("mouseleave", off);
    const t = setInterval(() => { if (hover || document.hidden) return; if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) dir = -1; else if (el.scrollLeft <= 0) dir = 1; el.scrollLeft += dir; }, 40);
    return () => { clearInterval(t); el.removeEventListener("mouseenter", on); el.removeEventListener("mouseleave", off); };
  }, [media.status]);
  const shots = [...new Set(media.data || [])]; // Roblox sometimes lists the same picture twice
  const desc = g.description || "";
  return (
    <>
      <BestSetupPrompt game={g} />
      <div className="gp-dash">
        <Pulse g={g} />
        <YouHere g={g} />
        <FriendsHere g={g} />
      </div>
      {media.status === "loading" ? <div className="shots"><Skeleton h={150} r={12} /><Skeleton h={150} r={12} /><Skeleton h={150} r={12} /></div>
        : shots.length > 0 && (
          <div className="shots" ref={shotsRef}>
            {shots.map((s, i) => <button key={s} className="shot" onClick={() => setView(i)}><Img src={s} /></button>)}
          </div>
        )}
      <div className="stats">
        <Stat icon={Users} label="Playing" value={st.data ? compact(g.playing) : null} />
        <Stat icon={ThumbsUp} label="Rating" value={st.data ? (g.rating != null ? g.rating + "%" : "—") : null} bar={st.data ? g.rating : null} />
        <Stat icon={Eye} label="Visits" value={st.data ? compact(g.visits) : null} />
        <Stat icon={Star} label="Favorites" value={st.data ? compact(g.favorites) : null} />
        <Stat icon={CalendarClock} label="Updated" value={st.data ? ago(g.updated) : null} />
      </div>
      <div className="gp-about">
        <GamePlaytime universeId={g.universeId} />
        <h4>About</h4>
        {st.status === "error" ? <ErrorState message={st.error} /> : !st.data ? <><Skeleton w="100%" h={11} /><Skeleton w="80%" h={11} style={{ marginTop: 7 }} /></> : (
          <>
            <p className={"desc" + (more ? " open" : "")}>{desc || "This experience has no description."}</p>
            {desc.length > 280 && <button className="link" onClick={() => setMore((m) => !m)}>{more ? "Show less" : "Show more"}</button>}
          </>
        )}
        <div className="details-foot">
          {st.data?.maxPlayers && <span className="tag">{st.data.maxPlayers} max per server</span>}
          {st.data?.created && <span className="tag">Created {new Date(st.data.created).toLocaleDateString(undefined, { year: "numeric", month: "short" })}</span>}
        </div>
      </div>
      <Codes universeId={g.universeId} name={g.name} />
      <Similar g={g} />
      <LikeThisBut base={g} />
      {view != null && (
        <div className="lightbox" onClick={() => setView(null)}>
          <button className="lb-close" aria-label="Close"><X size={18} /></button>
          {shots.length > 1 && <button className="lb-nav l" onClick={(e) => { e.stopPropagation(); setView((v) => (v + shots.length - 1) % shots.length); }}><ChevronLeft size={22} /></button>}
          <img src={shots[view]} alt="" onClick={(e) => e.stopPropagation()} />
          {shots.length > 1 && <button className="lb-nav r" onClick={(e) => { e.stopPropagation(); setView((v) => (v + 1) % shots.length); }}><ChevronRight size={22} /></button>}
        </div>
      )}
    </>
  );
}

const Stat = ({ icon: Icon, label, value, bar }) => (
  <div className="stat"><span className="stat-label"><Icon size={12} /> {label}</span>{value == null ? <Skeleton w={54} h={16} style={{ marginTop: 6 }} /> : <b>{value}</b>}
    {bar != null && <span className="stat-bar" title={`${bar}% likes · ${100 - bar}% dislikes`}><i style={{ width: bar + "%" }} /></span>}</div>
);

function Badges({ universeId }) {
  const { activeAccount } = useApp();
  const st = useAsync(() => api("badges", universeId, activeAccount?.id), [universeId, activeAccount?.id]);
  const [filter, setFilter] = useState("all");
  if (st.status === "loading") return <div className="badge-grid">{Array.from({ length: 8 }, (_, i) => <div className="badge" key={i}><Skeleton w={56} h={56} r={14} /><div className="grow"><Skeleton w="60%" h={12} /><Skeleton w="90%" h={10} style={{ marginTop: 6 }} /></div></div>)}</div>;
  if (st.status === "error") return <ErrorState message={st.error} />;
  const all = st.data || [];
  if (!all.length) return <Empty icon={Award} title="No badges" text="This game doesn't award any badges." />;
  const owned = all.filter((b) => b.owned).length;
  const list = filter === "owned" ? all.filter((b) => b.owned) : filter === "missing" ? all.filter((b) => !b.owned) : all;
  return (
    <>
      <div className="badges-head">
        {activeAccount ? <span><b>{owned}</b> of {all.length} earned by {activeAccount.displayName}</span> : <span>{all.length} badges · add an account to see which you have</span>}
        {activeAccount && <div className="segmented">{[["all", "All"], ["owned", "Earned"], ["missing", "Not yet"]].map(([v, l]) => <button key={v} className={filter === v ? "on" : ""} onClick={() => setFilter(v)}>{l}</button>)}</div>}
      </div>
      {activeAccount && <div className="badge-progress"><i style={{ width: `${(owned / all.length) * 100}%` }} /></div>}
      <div className="badge-grid">
        {list.map((b) => (
          <div key={b.id} className={"badge" + (activeAccount && !b.owned ? " locked" : "")}>
            <div className="badge-icon"><Img src={b.icon} />{activeAccount && !b.owned && <Lock size={14} className="badge-lock" />}</div>
            <div className="grow">
              <b>{b.name}</b>
              <small className="badge-desc">{b.description}</small>
              <small>{b.owned ? `Earned ${new Date(b.owned).toLocaleDateString()}` : `${compact(b.awarded)} players have it`}{b.winRate ? ` · ${(b.winRate * 100).toFixed(b.winRate < 0.01 ? 2 : 1)}% win rate` : ""}</small>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function GameFriends({ game }) {
  const { launchAs, friends, joinFriend, openProfile, signIn } = useApp();
  if (!launchAs) return <Empty icon={Users} title="Sign in to see friends here" text="See which of your friends are playing this game right now." action={<button className="btn primary" onClick={() => signIn()}><LogIn size={14} /> Sign in</button>} />;
  const here = friends.data.filter((f) => f.presence?.type === 2 && (Number(f.presence.placeId) === Number(game.placeId) || (game.name && f.presence.lastLocation && cleanName(f.presence.lastLocation) === cleanName(game.name))));
  if (!here.length) return <Empty icon={Users} title="No friends playing right now" text="Friends who are in this game show up here with a Join button." />;
  return (
    <div className="people">
      {here.map((f) => (
        <div className="person-row clickable" key={f.id} onClick={() => openProfile(f)}>
          <Avatar src={f.avatar} size={40} alt={f.name} status={2} />
          <div className="grow"><b>{f.displayName}</b><small className="st2">Playing now</small></div>
          <button className="btn primary sm" onClick={(e) => { e.stopPropagation(); joinFriend(f); }}><LogIn size={13} /> Join</button>
        </div>
      ))}
    </div>
  );
}

function GameHistory({ universeId }) {
  const { playtime, play } = useApp();
  const list = (playtime.history || []).filter((h) => h.universeId === Number(universeId)).slice(0, 6);
  if (!list.length) return null;
  const g = playtime.games?.[universeId] || {};
  return (
    <>
      <h3 className="list-title" style={{ marginTop: 24 }}>Your recent servers</h3>
      <div className="recent-servers">
        {list.map((h) => (
          <div className="rs-row" key={h.jobId}>
            <div className="grow"><b>Server {h.jobId.slice(0, 8)}</b><small>{ago(h.at)}</small></div>
            <button className="btn secondary sm" onClick={() => play({ universeId: h.universeId, placeId: h.placeId, name: g.name || "game", icon: g.icon }, { jobId: h.jobId })}><RotateCcw size={12} /> Rejoin</button>
          </div>
        ))}
      </div>
    </>
  );
}

// Header art: the game's screenshots crossfade with a slow push-in, like a muted trailer.
function Reel({ shots }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(0);
    if (shots.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setI((n) => (n + 1) % shots.length); }, 5000);
    return () => clearInterval(t);
  }, [shots]);
  return <div className="gp-reel">{shots.slice(0, 8).map((s, n) => <Img key={s + n} src={s} className={"gp-hero-art" + (n === i ? " on" : "")} />)}</div>;
}

function BestServer({ g }) {
  const { play, toast, nowPlaying } = useApp();
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const s = await pickServer(g.placeId, "ping", nowPlaying?.jobId); if (s) play(g, { jobId: s.id }); else toast?.("No open server found right now"); }
    catch (e) { toast?.(e.message); }
    setBusy(false);
  };
  return <button className="btn glass lg" onClick={go} disabled={busy || !g.placeId} title="Join the open server with the lowest ping">{busy ? <Loader2 size={15} className="spin" /> : <Gauge size={15} />} Best server</button>;
}

// Player count over time. Roblox only gives the current number, so Moony keeps its own samples (24 h, per game).
const PULSE_MS = 24 * 3600e3;
function Pulse({ g }) {
  const key = "moony:pulse:" + g.universeId;
  const [pts, setPts] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  useEffect(() => {
    const add = (n) => setPts((old) => {
      if (n == null) return old;
      const now = Date.now(), list = old.filter((p) => now - p.t < PULSE_MS);
      if (list.length && now - list[list.length - 1].t < 50e3) list[list.length - 1] = { t: now, n }; else list.push({ t: now, n });
      try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* storage full: keep in memory */ }
      return list;
    });
    add(g.playing);
    const t = setInterval(() => api("gameDetails", g.universeId).then((d) => add(d?.playing)).catch(() => {}), 60e3);
    return () => clearInterval(t);
  }, [g.universeId, g.playing, key]);
  const n = pts.length, last = pts[n - 1]?.n ?? g.playing, first = pts[0]?.n;
  const diff = n > 1 && first ? Math.round(((last - first) / first) * 100) : null;
  const W = 260, H = 64, max = Math.max(...pts.map((p) => p.n), 1), min = Math.min(...pts.map((p) => p.n), max);
  const t0 = pts[0]?.t ?? 0, span = Math.max((pts[n - 1]?.t ?? 1) - t0, 1);
  const xy = pts.map((p) => [((p.t - t0) / span) * W, H - 4 - ((p.n - min) / Math.max(max - min, 1)) * (H - 10)]);
  const line = xy.map(([x, y], k) => (k ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
  return (
    <section className="gp-card gp-pulse">
      <header><Activity size={14} /> Live players {diff != null && <span className={"gp-diff " + (diff >= 0 ? "up" : "down")}>{diff >= 0 ? "+" : ""}{diff}%</span>}</header>
      <b className="gp-big">{last != null ? compact(last) : "—"}</b>
      {n > 1 ? (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="gp-spark" aria-label={`Player count over the last ${ago(t0).replace(" ago", "")}`}>
          <path d={line + ` L${W} ${H} L0 ${H} Z`} className="fill" /><path d={line} className="stroke" />
        </svg>
      ) : <small className="gp-note">Moony samples this every minute while the page is open. The graph fills in as you come back.</small>}
      {n > 1 && <small className="gp-note">Since {new Date(t0).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>}
    </section>
  );
}

function YouHere({ g }) {
  const { playtime } = useApp();
  const games = playtime.games || {}, mine = games[g.universeId];
  const rank = mine?.seconds ? Object.values(games).filter((x) => (x.seconds || 0) > mine.seconds).length + 1 : null;
  const h = (mine?.seconds || 0) / 3600;
  return (
    <section className="gp-card gp-you">
      <header><Clock3 size={14} /> You in this game</header>
      {!mine?.seconds ? <><b className="gp-big">New</b><small className="gp-note">You haven't played this with Moony yet. Your hours and sessions show up here.</small></> : (
        <>
          <b className="gp-big">{h >= 1 ? h.toFixed(h < 10 ? 1 : 0) + "h" : Math.max(1, Math.round(h * 60)) + "m"}</b>
          <div className="gp-you-row">
            <span><i>{mine.sessions || 0}</i> sessions</span>
            {mine.lastPlayed ? <span><i>{ago(mine.lastPlayed)}</i> last played</span> : null}
            {rank && <span><i>#{rank}</i> of your games</span>}
          </div>
        </>
      )}
    </section>
  );
}

function FriendsHere({ g }) {
  const { launchAs, friends, joinFriend, openProfile } = useApp();
  const here = launchAs ? (friends.data || []).filter((f) => f.presence?.type === 2 && (Number(f.presence.placeId) === Number(g.placeId) || (g.name && f.presence.lastLocation && cleanName(f.presence.lastLocation) === cleanName(g.name)))) : [];
  return (
    <section className="gp-card gp-fr">
      <header><Users size={14} /> Friends here now</header>
      {!here.length ? <><b className="gp-big">0</b><small className="gp-note">{launchAs ? "When friends join this game they show up here with a Join button." : "Sign in to see friends in this game."}</small></> : (
        <div className="gp-fr-list">
          {here.slice(0, 3).map((f) => (
            <div key={f.id} className="gp-fr-row">
              <button className="gp-fr-who" onClick={() => openProfile(f)}><Avatar src={f.avatar} size={30} alt={f.name} status={2} /><b>{f.displayName}</b></button>
              <button className="btn primary sm" onClick={() => joinFriend(f)}><LogIn size={12} /> Join</button>
            </div>
          ))}
          {here.length > 3 && <small className="gp-note">+{here.length - 3} more in the Friends tab</small>}
        </div>
      )}
    </section>
  );
}

// Friends inside this game, shown on the poster itself.
const inGame = (g, friends) => (friends || []).filter((f) => f.presence?.type === 2 && (Number(f.presence.placeId) === Number(g.placeId) || (g.name && f.presence.lastLocation && cleanName(f.presence.lastLocation) === cleanName(g.name))));
function HeroFriends({ g }) {
  const { friends, joinFriend } = useApp();
  const here = inGame(g, friends.data);
  if (!here.length) return null;
  return (
    <button className="gp-hf" onClick={() => joinFriend(here[0])}>
      <span className="mr-stack">{here.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={26} alt={f.displayName} status={2} />)}</span>
      {here.length === 1 ? `${here[0].displayName} is here` : `${here[0].displayName} and ${here.length - 1} more are here`} · Join
    </button>
  );
}

// Active codes for this game: moonylauncher.xyz/codes.json plus the code sites. Hidden when there are none.
function Codes({ universeId, name }) {
  const { toast } = useApp();
  const st = useAsync(() => gameCodes(universeId, name), [universeId, name]);
  const codes = st.data || [];
  if (!codes.length) return null;
  const copy = (c) => navigator.clipboard.writeText(c).then(() => { bump("codesCopied"); toast?.(`Copied ${c}`); }, () => toast?.("Couldn't copy the code. Select it and copy it by hand."));
  return (
    <section className="gp-codes">
      <h4>Codes</h4>
      <ul>
        {codes.map((c) => (
          <li key={c.code}>
            <span><b>{c.code}</b>{(c.reward || c.source) && <small>{c.reward}{c.reward && c.source && c.source !== "Moony" ? " · " : ""}{c.source !== "Moony" && c.source}</small>}</span>
            <button className="btn secondary sm" onClick={() => copy(c.code)}><Copy size={12} /> Copy</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// "If you like this": popular games in the same genre, as a stack of large cards.
function Similar({ g }) {
  const { openGame } = useApp();
  const list = useAsync(() => (g.genre ? api("genreGames", g.genre).catch(() => []) : []), [g.genre]);
  const picks = (list.data || []).filter((x) => x.universeId !== g.universeId && (x.rating ?? 80) >= 70).sort((a, b) => (b.playing || 0) - (a.playing || 0)).slice(0, 8);
  if (!picks.length) return null;
  return (
    <section className="gp-similar">
      <h4>If you like this</h4>
      <CardStack label="Similar games" items={picks} keyOf={(x) => x.universeId} render={(x) => (
        <button className="gp-sim-card" onClick={() => openGame(x)}>
          <Img src={x.banner || x.icon} className="gp-sim-art" />
          <span className="gp-sim-tx"><b className="mr-title">{cleanName(x.name)}</b><small>{compact(x.playing)} playing{x.rating != null ? ` · ${x.rating}% like it` : ""}</small></span>
        </button>
      )} />
    </section>
  );
}
