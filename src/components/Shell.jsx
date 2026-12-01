import { DiscordIcon } from "./DiscordIcon";
import { api } from "../lib/bridge";
import { DISCORD_URL } from "../lib/links";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { SlidersHorizontal, CloudMoon, MessageSquareHeart, LayoutDashboard, MessageSquare, Newspaper, Shirt, Wand2, ArrowLeft, LibraryBig, ShoppingBag, ChartNoAxesColumn, Server, CheckCircle2, ChevronDown, Compass, Heart, Home, Info, Minus, PanelRight, Play, Search, Settings, Square, Copy, UserPlus, Users, UsersRound, X, AlertCircle, Layers, Gauge, PartyPopper, Sparkles, PanelLeft, WifiOff } from "lucide-react";
import { useApp } from "../lib/store";
import { win } from "../lib/bridge";
import { cleanName } from "../lib/format";
import { prefetch } from "../lib/pages";
import { Avatar, Img, Odo } from "./ui";
import { Logo } from "./Logo";
import { NowPlaying, RecentServers } from "./Playtime";
import { Robux } from "./RobuxIcon";

export const NAV = [
  { id: "home", label: "Home", icon: Home, group: 0, desc: "Pick up where you left off and launch Roblox" },
  { id: "discover", label: "Discover", icon: Compass, group: 0, desc: "Search Roblox and browse by genre" },
  { id: "charts", label: "Charts", icon: ChartNoAxesColumn, group: 0, desc: "Live rankings: most played, trending, rising" },
  { id: "library", label: "Library", icon: LibraryBig, group: 0, desc: "Every game you've played, with hours" },
  { id: "favorites", label: "Favorites", icon: Heart, group: 0, desc: "Games you've saved" },
  { id: "friends", label: "Friends", icon: Users, group: 1, desc: "Who's online and what they're playing" },
  { id: "chat", label: "Chat", icon: MessageSquare, group: 1, desc: "Message your Roblox friends" },
  { id: "party", label: "Party", icon: PartyPopper, group: 1, desc: "Follow a friend into every server they join" },
  { id: "servers", label: "Servers", icon: Server, group: 2, desc: "Pick a server, rejoin old ones, private links" },
  { id: "avatar", label: "Avatar", icon: Shirt, group: 2, desc: "Change your avatar in 3D" },
  { id: "market", label: "Marketplace", icon: ShoppingBag, group: 2, desc: "Browse and buy catalog items" },
  { id: "news", label: "News", icon: Newspaper, group: 2, desc: "Roblox announcements and game updates" },
  { id: "performance", label: "Performance", icon: Gauge, group: 3, desc: "Boost mode, ping, CPU and RAM per session" },
  { id: "hud", label: "HUD", icon: LayoutDashboard, group: 3, desc: "The overlay you see on top of Roblox" },
  { id: "tweaks", label: "Tweaks", icon: Wand2, group: 3, desc: "Mods and engine settings (FFlags)" },
  { id: "visuals", label: "Visuals", icon: CloudMoon, group: 3, desc: "Custom skies and graphics looks for Roblox" },
  { id: "profiles", label: "Profiles", icon: SlidersHorizontal, group: 3, desc: "Switch Visuals, Tweaks, HUD and Boost together" },
  { id: "versions", label: "Versions", icon: Layers, group: 3, desc: "Pick or download a Roblox version" },
  { id: "wrapped", label: "Wrapped", icon: Sparkles, group: 3, desc: "Your Roblox month and year, as a card to share" },
  { id: "accounts", label: "Accounts", icon: UsersRound, group: 4, desc: "Sign in and switch accounts" },
  { id: "settings", label: "Settings", icon: Settings, group: 4, desc: "Theme, launching, notifications, Discord" },
];
export const NAV_GROUPS = ["Play", "Together", "Roblox", "Tools"];

export function Tour() {
  const { settings, updateSettings, setPage } = useApp();
  if (settings.tourDone) return null;
  const done = (to) => { updateSettings({ tourDone: true }); if (to) setPage(to); };
  return (
    <div className="tour-root" onMouseDown={(e) => e.target === e.currentTarget && done()}>
      <div className="tour">
        <h2><Logo size={26}  /> Welcome to Moony</h2>
        <p>Here's what each page does. The main ones are in the bar at the bottom, and the rest are under More.</p>
        <div className="tour-grid">
          {NAV.map((n) => (
            <button key={n.id} className="tour-item" onClick={() => done(n.id)}>
              <span className="tour-ic"><n.icon size={17} /></span>
              <span><b>{n.label}</b><small>{n.desc}</small></span>
            </button>
          ))}
        </div>
        <div className="tour-actions"><button className="btn primary" onClick={() => done()}>Got it</button></div>
      </div>
    </div>
  );
}

export function useMaximized() {
  const [max, setMax] = useState(false);
  useEffect(() => {
    if (!win) return;
    win.isMaximized().then(setMax);
    return win.onMaximized(setMax);
  }, []);
  return max;
}

export function TitleBar({ onSearch }) {
  const { settings, updateSettings, setPage, back, canGoBack, robux, toast, page, nowPlaying, friends, launchAs, prevRoute } = useApp();
  const prevLabel = prevRoute ? (NAV.find((n) => n.id === prevRoute.page)?.label || (prevRoute.page === "game" ? prevRoute.param?.name : prevRoute.page === "profile" ? "Profile" : null)) : null;
  const max = useMaximized();
  const here = NAV.find((n) => n.id === page);
  const crumb = here ? here.label : page === "game" ? "Game" : page === "profile" ? "Profile" : "";
  const CrumbIcon = here?.icon || (page === "game" ? Play : page === "profile" ? UsersRound : null);
  const online = launchAs ? (friends.data || []).filter((f) => f.presence?.type > 0).length : null;
  return (
    <header className="titlebar" data-tauri-drag-region onDoubleClick={(e) => e.target === e.currentTarget && win?.toggleMaximize()}>
      <div className="tb-left" data-tauri-drag-region>
        <button className="tb-logo" onClick={() => setPage("home")} aria-label="Moony home"><Logo size={20} /><span>moony</span></button>
        <button className="tb-icon tb-back" onClick={back} disabled={!canGoBack} aria-label={prevLabel ? `Back to ${prevLabel}` : "Back"} data-peek={prevLabel ? `Back to ${cleanName(prevLabel)}` : undefined}><ArrowLeft size={16} /></button>
        {crumb && <span className="tb-crumb" key={page} data-tauri-drag-region>{CrumbIcon && <i className="tb-crumb-ic"><CrumbIcon size={13} /></i>}<b>{crumb}</b></span>}
      </div>
      <button className="tb-search" onClick={onSearch}>
        <Search size={14} /><span>Search Roblox games</span><kbd>Ctrl K</kbd>
      </button>
      <div className="tb-right">
        {nowPlaying ? <button className="tb-status live" onClick={() => setPage("performance")} title="Roblox is running"><i />Playing{nowPlaying.name ? <b>{nowPlaying.name}</b> : null}</button>
          : online != null && <button className="tb-status" onClick={() => setPage("friends")} title="Friends online"><i className={online ? "on" : ""} /><b>{online}</b> online</button>}
        {robux != null && <button className="robux-pill" title="Your Robux" onClick={() => setPage("market")}><Robux size={13} /> <Odo value={robux} /></button>}
        <div className="tb-group">
        <button className="tb-icon" title="Send feedback" aria-label="Send feedback" onClick={() => window.dispatchEvent(new Event("moony:feedback"))}><MessageSquareHeart size={16} /></button>
        {DISCORD_URL ? <a className="tb-icon discord" href={DISCORD_URL} target="_blank" rel="noreferrer" title="Join the Moony Discord" aria-label="Moony Discord"><DiscordIcon size={16} /></a>
          : <button className="tb-icon discord" title="Moony Discord: coming soon" aria-label="Moony Discord" onClick={() => toast("The Moony Discord server is coming soon")}><DiscordIcon size={16} /></button>}
        <button className={"tb-icon" + (settings.rightPanel ? " on" : "")} title="Side panel (Ctrl+B)" aria-label="Toggle side panel" onClick={() => updateSettings({ rightPanel: !settings.rightPanel })}>
          <PanelRight size={16} />
        </button>
        </div>
        {win && (
          <div className="winctl">
            <button onClick={() => win.minimize()} aria-label="Minimize"><Minus size={15} /></button>
            <button onClick={() => win.toggleMaximize()} aria-label={max ? "Restore" : "Maximize"}>{max ? <Copy size={12} style={{ transform: "scaleX(-1)" }} /> : <Square size={12} />}</button>
            <button className="close" onClick={() => (settings.closeToTray && win.hide ? win.hide() : win.close())} aria-label={settings.closeToTray ? "Close to tray" : "Close"} title={settings.closeToTray ? "Moony keeps running in the tray" : undefined}><X size={16} /></button>
          </div>
        )}
      </div>
    </header>
  );
}

function AccountMenu({ collapsed }) {
  const { activeAccount, accounts, setActiveId, setPage, openProfile, isSignedIn } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", close); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", esc); };
  }, [open]);
  const go = (fn) => { fn(); setOpen(false); };
  return (
    <div className="side-acct" ref={ref}>
      <button className={"side-acct-btn" + (open ? " open" : "")} onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} title={collapsed ? (activeAccount ? activeAccount.displayName : "Add account") : undefined}>
        {activeAccount ? <Avatar src={activeAccount.avatar} size={30} alt={activeAccount.name} /> : <span className="side-acct-empty"><UserPlus size={15} /></span>}
        <span className="side-acct-txt">
          <b>{activeAccount ? activeAccount.label || activeAccount.displayName : "Add an account"}</b>
          <small>{activeAccount ? (isSignedIn(activeAccount.id) ? "@" + activeAccount.name : "Profile only") : "Sign in to Roblox"}</small>
        </span>
        <ChevronDown size={14} className="side-acct-chev" />
      </button>
      <div className={"popover side-pop" + (open ? " open" : "")} role="menu">
        <div className="popover-label">Switch account</div>
        {accounts.filter((a) => !a.hidden).map((a) => (
          <button key={a.id} className="popover-item" role="menuitem" onClick={() => go(() => setActiveId(a.id))}>
            <Avatar src={a.avatar} size={26} alt={a.name} />
            <span className="grow"><b>{a.label || a.displayName}</b><small>@{a.name}</small></span>
            {activeAccount?.id === a.id && <CheckCircle2 size={15} className="accent" />}
          </button>
        ))}
        {accounts.length === 0 && <p className="popover-empty">No accounts linked yet.</p>}
        {activeAccount && <button className="popover-item muted" role="menuitem" onClick={() => go(() => openProfile(activeAccount))}><UsersRound size={15} /> View my profile</button>}
        <button className="popover-item muted" role="menuitem" onClick={() => go(() => setPage("accounts"))}><UserPlus size={15} /> Manage accounts</button>
      </div>
    </div>
  );
}

function SideNowPlaying() {
  const { nowPlaying, openGame } = useApp();
  const [, tick] = useState(0);
  useEffect(() => { if (!nowPlaying) return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [nowPlaying]);
  if (!nowPlaying) return null;
  const secs = Math.max(0, Math.floor((Date.now() - nowPlaying.startedAt) / 1000));
  const clock = `${Math.floor(secs / 3600) ? Math.floor(secs / 3600) + ":" : ""}${String(Math.floor(secs / 60) % 60).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <button className="side-now" onClick={() => nowPlaying.universeId && openGame({ universeId: nowPlaying.universeId, placeId: nowPlaying.placeId, name: nowPlaying.name || "Roblox", icon: nowPlaying.icon })} title="Now playing">
      <Img src={nowPlaying.icon} className="side-now-art" />
      <span className="side-now-txt"><small><i className="live-dot" /> Playing</small><b>{nowPlaying.name ? cleanName(nowPlaying.name) : "Joining…"}</b></span>
      <span className="side-now-clock">{clock}</span>
    </button>
  );
}

function useNewsDot(page) {
  const { settings, updateSettings } = useApp();
  const [newest, setNewest] = useState(0);
  useEffect(() => {
    let alive = true;
    const check = () => api("news").then((list) => { if (!alive || !Array.isArray(list)) return; setNewest(Math.max(0, ...list.map((n) => Date.parse(n.date) || 0))); }).catch(() => {});
    check();
    const t = setInterval(check, 15 * 60e3);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const seen = settings.newsSeenAt;
  useEffect(() => {
    if (!newest) return;
    if (seen == null || page === "news") { if (seen !== newest) updateSettings({ newsSeenAt: newest }); }
  }, [newest, page, seen, updateSettings]);
  return newest > 0 && seen != null && newest > seen && page !== "news";
}

const DOCK_MAIN = ["home", "discover", "servers", "friends", "library"];

// Left sidebar: logo, "Find a page" search, grouped pages, now playing and the account card.
export function Sidebar() {
  const { page, setPage } = useApp();
  const newsDot = useNewsDot(page);
  const [q, setQ] = useState("");
  const input = useRef(null);
  const found = q.trim() ? NAV.filter((n) => (n.label + " " + n.desc).toLowerCase().includes(q.trim().toLowerCase())) : null;
  const go = (id) => { setPage(id); setQ(""); input.current?.blur(); };
  const item = (n) => (
    <button key={n.id} className={"sb-item" + (page === n.id ? " on" : "")} aria-current={page === n.id ? "page" : undefined} onMouseEnter={() => prefetch(n.id)} onFocus={() => prefetch(n.id)} onClick={() => go(n.id)} title={n.desc}>
      <n.icon size={17} /><span>{n.label}</span>{n.id === "news" && newsDot && <i className="sb-dot" aria-label="New" />}
    </button>
  );
  return (
    <aside className="sidebar sb" aria-label="Main">
      <button className="sb-brand" onClick={() => go("home")} aria-label="Moony home">
        <svg viewBox="0 0 10 10" shape-rendering="crispEdges" width="26" height="27" aria-hidden="true"><defs><linearGradient id="sbm" x1="0" y1="0" x2="0" y2="10" gradientUnits="userSpaceOnUse"><stop offset="0.18" stop-color="#6cc4f5" /><stop offset="0.55" stop-color="#a8e4ff" /><stop offset="1" stop-color="#f2fbff" /></linearGradient></defs><path fill="url(#sbm)" d="M0 1 H1 V0 H3 V1 H4 V2 H6 V1 H7 V0 H9 V1 H10 V10 H7 V5 H6 V6 H4 V5 H3 V10 H0 Z" /></svg>
        <span>Moony</span>
      </button>
      <label className="sb-search">
        <Search size={14} />
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && found?.[0]) go(found[0].id); if (e.key === "Escape") setQ(""); }} placeholder="Find a page" aria-label="Find a page" />
      </label>
      <nav className="sb-nav">
        {found ? (found.length ? found.map(item) : <p className="sb-none">No page called “{q}”.</p>)
          : NAV_GROUPS.map((g, gi) => (
            <div key={g} className="sb-group"><span className="sb-h">{g}</span>{NAV.filter((n) => n.group === gi).map(item)}</div>
          ))}
      </nav>
      {!found && <div className="sb-foot">{NAV.filter((n) => n.group === 4).map(item)}</div>}
      <SideNowPlaying />
      <AccountMenu />
    </aside>
  );
}

export function Dock() {
  const { page, setPage } = useApp();
  const newsDot = useNewsDot(page);
  const [more, setMore] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!more) return;
    const close = (e) => !ref.current?.contains(e.target) && setMore(false);
    const esc = (e) => e.key === "Escape" && setMore(false);
    window.addEventListener("mousedown", close); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", esc); };
  }, [more]);
  const go = (id) => { setPage(id); setMore(false); };
  const main = DOCK_MAIN.map((id) => NAV.find((n) => n.id === id));
  const rest = NAV.filter((n) => !DOCK_MAIN.includes(n.id) && n.id !== "settings");
  const inMore = rest.some((n) => n.id === page);
  // A highlight that slides to the active dock button instead of jumping.
  const inRef = useRef(null);
  const [pill, setPill] = useState(null);
  const [scrolling, setScrolling] = useState(false);
  useEffect(() => {
    let t;
    const on = (e) => { if (e.target === document || ref.current?.contains(e.target)) return; setScrolling(true); clearTimeout(t); t = setTimeout(() => setScrolling(false), 450); };
    window.addEventListener("scroll", on, { capture: true, passive: true });
    return () => { window.removeEventListener("scroll", on, { capture: true }); clearTimeout(t); };
  }, []);
  useLayoutEffect(() => {
    const measure = () => { const b = inRef.current?.querySelector(".dock-btn.on"); setPill(b ? { x: b.offsetLeft, w: b.offsetWidth } : null); };
    measure();
    const ro = new ResizeObserver(measure); if (inRef.current) ro.observe(inRef.current);
    return () => ro.disconnect();
  }, [page, inMore]);
  return (
    <nav className={"dock" + (scrolling && !more ? " quiet" : "")} aria-label="Main" ref={ref}>
      <div className={"dock-more" + (more ? " open" : "")} role="menu" aria-hidden={!more}>
        {NAV_GROUPS.map((label, grp) => {
          const items = rest.filter((n) => n.group === grp);
          return items.length ? (
            <div key={grp} className="dm-group">
              <span className="dm-h">{label}</span>
              {items.map((n) => (
                <button key={n.id} role="menuitem" tabIndex={more ? 0 : -1} className={"dm-item" + (page === n.id ? " on" : "")} onClick={() => go(n.id)}>
                  <span className="dm-ic"><n.icon size={16} /></span>
                  <span><b>{n.label}{n.id === "news" && newsDot && <i className="nav-dot" aria-label="New posts" />}</b><small>{n.desc}</small></span>
                </button>
              ))}
            </div>
          ) : null;
        })}
      </div>
      <div className="dock-in" ref={inRef}>
        {pill && <i className="dock-pill" aria-hidden style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />}
        <SideNowPlaying />
        {main.map((n) => (
          <button key={n.id} data-tip={n.label} className={"dock-btn" + (page === n.id ? " on" : "")} onMouseEnter={() => prefetch(n.id)} onFocus={() => prefetch(n.id)} onClick={() => go(n.id)} aria-current={page === n.id ? "page" : undefined}>
            <n.icon size={17} strokeWidth={page === n.id ? 2.1 : 1.75} /><span>{n.label}</span>
          </button>
        ))}
        <button data-tip="More" className={"dock-btn" + (inMore ? " on" : "")} onClick={() => setMore((m) => !m)} aria-haspopup="menu" aria-expanded={more}>
          <LayoutDashboard size={17} /><span>{inMore ? NAV.find((n) => n.id === page).label : "More"}</span>{newsDot && <i className="nav-dot" aria-hidden />}
        </button>
        <span className="dock-sep" aria-hidden />
        <AccountMenu collapsed />
        <button data-tip="Settings" className={"dock-btn icon" + (page === "settings" ? " on" : "")} onClick={() => go("settings")} aria-label="Settings" title="Settings (Ctrl+,)"><Settings size={17} /></button>
      </div>
    </nav>
  );
}

export function RightPanel() {
  const { accounts, activeAccount, setActiveId, recent, play, openGame, tracked, setPage, launchAs, friends, joinFriend, isSignedIn, openProfile } = useApp();
  const source = launchAs ? friends.data : tracked;
  const online = source.filter((t) => t.presence && t.presence.type > 0).sort((a, b) => (a.displayName || a.name || "").localeCompare(b.displayName || b.name || "", undefined, { sensitivity: "base" }) || a.id - b.id);
  return (
    <aside className="rpanel">
      <NowPlaying compact />
      <section className="rp-section">
        <div className="rp-head"><h3>Accounts</h3><button className="link" onClick={() => setPage("accounts")}>Manage</button></div>
        {accounts.length === 0 ? (
          <button className="rp-empty-btn" onClick={() => setPage("accounts")}><UserPlus size={15} /> Link a Roblox account</button>
        ) : (
          <div className="rp-accounts">
            {accounts.filter((a) => !a.hidden).slice(0, 4).map((a) => (
              <button key={a.id} className={"rp-acct" + (activeAccount?.id === a.id ? " on" : "")} onClick={() => setActiveId(a.id)} title={`Switch to ${a.displayName}`}>
                <Avatar src={a.avatar} size={30} alt={a.name} />
                <span className="grow"><b>{a.label || a.displayName}</b><small className={isSignedIn(a.id) ? "signed" : ""}>{isSignedIn(a.id) ? "Signed in" : "Profile only"}</small></span>
                {activeAccount?.id === a.id && <span className="active-dot" />}
              </button>
            ))}
          </div>
        )}
      </section>

      {(source.length > 0 || (launchAs && friends.status === "loading")) && <section className="rp-section">
        <div className="rp-head"><h3>{launchAs ? "Friends online" : "Players online"} <span className="count">{online.length}</span></h3><button className="link" onClick={() => setPage("friends")}>View all</button></div>
        {launchAs && friends.status === "loading" ? (
          <p className="rp-note">Loading friends…</p>
        ) : source.length === 0 ? (
          <p className="rp-note">{launchAs ? "Your friends show up here when they're online." : "Sign in, or follow players on the Friends page, to see who's online."}</p>
        ) : online.length === 0 ? (
          <p className="rp-note">{launchAs ? "None of your friends are online right now." : tracked.length === 1 ? "The player you follow isn't online." : `None of the ${tracked.length} players you follow are online.`}</p>
        ) : online.slice(0, 6).map((t) => (
          <div className="rp-person clickable" key={t.id} onClick={() => openProfile(t)}>
            <Avatar src={t.avatar} size={30} alt={t.name} status={t.presence.type} />
            <span className="grow"><b>{t.displayName}</b><small className={"st" + t.presence.type}>{t.presence.type === 2 && t.presence.lastLocation ? t.presence.lastLocation : t.presence.label}</small></span>
            {launchAs && t.presence.type === 2 && <button className="rp-play show" aria-label={`Join ${t.displayName}`} title="Join" onClick={(e) => { e.stopPropagation(); joinFriend(t); }}><Play size={12} fill="currentColor" /></button>}
          </div>
        ))}
      </section>}

      {recent.length > 0 && <section className="rp-section">
        <div className="rp-head"><h3>Recent servers</h3><button className="link" onClick={() => setPage("servers")}>View all</button></div>
        <RecentServers limit={2} compact />
      </section>}

      {recent.length > 0 && <section className="rp-section">
        <div className="rp-head"><h3>Recently played</h3></div>
        {recent.length === 0 ? <p className="rp-note">Games you launch from Moony show up here.</p> : recent.slice(0, 5).map((g) => (
          <div className="rp-game" key={g.universeId} onClick={() => openGame(g)}>
            <Img src={g.icon} className="rp-game-art" />
            <span className="grow"><b title={g.name}>{cleanName(g.name)}</b><small>{g.creator || g.genre || "Roblox"}</small></span>
            <button className="rp-play" aria-label={`Play ${g.name}`} onClick={(e) => { e.stopPropagation(); play(g); }}><Play size={12} fill="currentColor" /></button>
          </div>
        ))}
      </section>}
      <PromoFrame />
    </aside>
  );
}

const EDGES = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
export function ResizeHandles() {
  const max = useMaximized();
  if (!win || max) return null;
  const start = (edge) => (e) => {
    e.preventDefault();
    win.resizeStart(edge);
    const move = () => win.resizeMove();
    const up = () => { win.resizeEnd(); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return EDGES.map((e) => <div key={e} className={"rz rz-" + e} onPointerDown={start(e)} />);
}

export function OfflineBar() {
  const { offline, loadSorts } = useApp();
  if (!offline) return null;
  return (
    <div className="offline-bar" role="status">
      <WifiOff size={15} />
      <span><b>You're offline.</b> Showing the games and details Moony saved last time.</span>
      <button className="btn ghost sm" onClick={loadSorts}>Try again</button>
    </div>
  );
}

export function LaunchBar() {
  const { launching, setLaunching } = useApp();
  if (!launching) return null;
  return (
    <div className="launch-bar" key={launching.at} role="status">
      {launching.icon && <img src={launching.icon} alt="" />}
      <div className="grow"><small>Starting Roblox</small><b>{cleanName(launching.name || "your game")}</b></div>
      <button className="icon-btn" aria-label="Hide" onClick={() => setLaunching(null)}><X size={14} /></button>
      <i className="launch-fill" />
    </div>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts">
      <LaunchBar />
      {toasts.map((t) => (
        <div key={t.id} className={"toast " + t.kind}>
          {t.kind === "error" ? <AlertCircle size={16} /> : t.kind === "success" ? <CheckCircle2 size={16} /> : <Info size={16} />}
          <span>{t.text}</span>
          {t.action && <button className="toast-action" onClick={t.action.run}>{t.action.label}</button>}
          {t.pct != null ? <i className="toast-bar" style={{ transform: `scaleX(${t.pct / 100})` }} /> : t.ms ? <i key={t.kind + t.text} className="toast-bar timer" style={{ animationDuration: t.ms + "ms" }} /> : null}
        </div>
      ))}
    </div>
  );
}

const PROMO_FEED = "https://moonylauncher.xyz/promos.json";
function PromoFrame() {
  const [items, setItems] = useState([]);
  const [i, setI] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => fetch(PROMO_FEED + "?t=" + Math.floor(Date.now() / 6e5), { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (!alive) return; const now = Date.now(); setItems((j.items || []).filter((x) => /^https:\/\//.test(x.video || "") && (!x.until || Date.parse(x.until) > now))); })
      .catch(() => {});
    load();
    const t = setInterval(load, 30 * 60e3);
    return () => { alive = false; clearInterval(t); };
  }, []);
  useEffect(() => {
    if (items.length < 2) return;
    const it = items[i % items.length];
    const t = setTimeout(() => setI((n) => (n + 1) % items.length), (it.seconds || 12) * 1000);
    return () => clearTimeout(t);
  }, [i, items]);
  if (!items.length) return (
    <section className="rp-section">
      <div className="rp-head"><h3>Community</h3></div>
      <a className="rp-community" href={DISCORD_URL} target="_blank" rel="noreferrer">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden><g fill="var(--accent)" transform="translate(4.5 -1) skewX(-14)"><rect x="3" y="6" width="6" height="22" rx="3" /><rect x="13" y="6" width="6" height="22" rx="3" /><rect x="23" y="6" width="6" height="22" rx="3" /></g></svg>
        <b>Join the Moony Discord</b>
        <small>Get help, share ideas and hear about updates first.</small>
        <span className="btn primary sm"><DiscordIcon size={14} /> Join</span>
      </a>
    </section>
  );
  const it = items[i % items.length];
  const open = () => { if (/^https:\/\//.test(it.link || "")) window.open(it.link, "_blank"); };
  return (
    <section className="rp-section rp-promo-wrap">
      {it.label && <div className="rp-head"><h3>{it.label}</h3></div>}
      <button className={"rp-promo" + (it.link ? " link" : "")} onClick={open} title={it.title || ""} style={{ aspectRatio: it.ratio || "1 / 1" }}>
        <video key={it.video} src={it.video} poster={it.poster} autoPlay loop muted playsInline />
      </button>
      {items.length > 1 && <div className="rp-promo-dots">{items.map((_, k) => <i key={k} className={k === i % items.length ? "on" : ""} onClick={() => setI(k)} />)}</div>}
    </section>
  );
}
