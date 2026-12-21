import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { OverlayScrollbar } from "./components/ScrollArea";
import { AppBackdrop } from "./components/AppBackdrop";
import { RotateCcw, WifiOff, X } from "lucide-react";
import { AppProvider, useApp, ACCENTS } from "./lib/store";
import { isDesktop } from "./lib/bridge";
import { cleanName } from "./lib/format";
import { NAV, OfflineBar, ResizeHandles, Toasts, useMaximized } from "./components/Shell";
import { Setup } from "./components/theatre/Setup";
import { paletteVars, voiceFor } from "./lib/themes";
import { playSound } from "./lib/sounds";
import { Particles } from "./components/Festive";
import { MomoBuddy } from "./components/MomoBuddy";
import { loadBg, onBgChange } from "./lib/custombg";
import { Img, Skeleton } from "./components/ui";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { UpdateBanner } from "./components/UpdateBanner";
import { WhatsNew, FoundUs, FeedbackModal, FeedbackNudge, useLaunchCounter } from "./components/Engage";
import { TopBar } from "./components/theatre/TopBar";
import { FriendsPanel } from "./components/theatre/FriendsPanel";
import { SearchOverlay } from "./components/theatre/SearchOverlay";
import Home from "./pages/Home";
import { Boot } from "./components/Boot";
import { FriendAlerts } from "./components/theatre/FriendAlerts";
import { LaunchTakeover, SessionRecap } from "./components/theatre/Session";
import { PAGES } from "./lib/pages";
import { splitNav } from "./lib/theatre";
import { AchievementWatcher } from "./components/achievements/Watcher";
import { ConstellationSync } from "./components/constellation/ConstellationSync";

const Discover = lazy(PAGES.discover);
const Favorites = lazy(PAGES.favorites);
const Charts = lazy(PAGES.charts);
const Servers = lazy(PAGES.servers);
const Friends = lazy(PAGES.friends);
const Accounts = lazy(PAGES.accounts);
const Settings = lazy(PAGES.settings);
const Game = lazy(PAGES.game);
const Profile = lazy(PAGES.profile);
const Library = lazy(PAGES.library);
const Market = lazy(PAGES.market);
const News = lazy(PAGES.news);
const AvatarPage = lazy(PAGES.avatar);
const Tweaks = lazy(PAGES.tweaks);
const Themes = lazy(PAGES.themes);
const Versions = lazy(PAGES.versions);
const Chat = lazy(PAGES.chat);
const Hud = lazy(PAGES.hud);
const Performance = lazy(PAGES.performance);
const Network = lazy(PAGES.network);
const Party = lazy(PAGES.party);
const Wrapped = lazy(PAGES.wrapped);
const Achievements = lazy(PAGES.achievements);
const Constellation = lazy(PAGES.constellation);
const PageLoading = () => <div className="page"><Skeleton w={180} h={26} /><Skeleton w="45%" h={12} style={{ marginTop: 12 }} /></div>;

// Beta test builds (installer/build.ps1 -Beta) are marked loudly so nobody mistakes them for a release.
const BETA = import.meta.env.VITE_MOONY_BETA === "1";
if (BETA) document.title = "Moony BETA — test build";
function BetaMarks() {
  return (
    <div className="beta-marks" aria-hidden>
      <div className="beta-strip"><span>BETA BUILD · TEST VERSION · NOT A RELEASE · BETA BUILD · TEST VERSION · NOT A RELEASE · BETA BUILD · TEST VERSION · NOT A RELEASE</span></div>
      <div className="beta-ribbon">BETA</div>
      <div className="beta-water">{Array.from({ length: 24 }, (_, i) => <b key={i}>TEST BUILD</b>)}</div>
    </div>
  );
}

export default function App() {
  return <AppProvider><Frame /></AppProvider>;
}

function Frame() {
  const { page, route, setPage, back, settings, updateSettings, nowPlaying, heroArt } = useApp();
  const max = useMaximized();
  const [searchKey] = useState(0);
  const [fb, setFb] = useState(false);
  const [panel, setPanel] = useState(null); // null | "friends" | "search"
  const opener = useRef(null);
  const openPanel = (p) => { opener.current = document.activeElement; setPanel(p); };
  const closePanel = useCallback(() => { setPanel(null); opener.current?.focus?.(); opener.current = null; }, []);
  useLaunchCounter();
  useEffect(() => { const h = () => setFb(true); window.addEventListener("moony:feedback", h); return () => window.removeEventListener("moony:feedback", h); }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); back(); return; }
      if ((e.key === "?" || (e.key === "/" && e.shiftKey)) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && !document.activeElement?.isContentEditable) { e.preventDefault(); window.dispatchEvent(new Event("moony:keyhelp")); return; }
      if (!e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "k") { e.preventDefault(); if (panel === "search") closePanel(); else openPanel("search"); return; }
      const n = Number(e.key);
      const tabs = splitNav(NAV).tabs; // Ctrl+1..5 follow the top-bar tabs
      if (n >= 1 && n <= tabs.length) { e.preventDefault(); setPage(tabs[n - 1].id); }
      else if (e.key === ",") { e.preventDefault(); setPage("settings"); }
    };
    const onMouse = (e) => { if (e.button === 3) { e.preventDefault(); back(); } };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mouseup", onMouse);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mouseup", onMouse); };
  });

  useEffect(() => {
    const z = Math.min(1.5, Math.max(0.75, (settings.scale || 100) / 100));
    document.documentElement.style.setProperty("--ui-scale", String(z));
    window.orbit?.setZoom?.(z);
  }, [settings.scale]);
  useEffect(() => { window.orbit?.setRadius?.(settings.winRadius ?? 16); }, [settings.winRadius]);
  useEffect(() => { window.orbit?.multi?.set(!!settings.multiLaunch).catch(() => {}); }, [settings.multiLaunch]);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t;
    const off = () => { clearTimeout(t); t = setTimeout(() => setIdle(true), 3000); };
    const on = () => { clearTimeout(t); setIdle(false); };
    window.addEventListener("blur", off); window.addEventListener("focus", on);
    const vis = () => (document.hidden ? setIdle(true) : on());
    document.addEventListener("visibilitychange", vis);
    return () => { clearTimeout(t); window.removeEventListener("blur", off); window.removeEventListener("focus", on); document.removeEventListener("visibilitychange", vis); };
  }, []);
  // Changes made to the HUD in game (Ctrl+Shift+H) come back here to be saved.
  // UI sounds: one on start, a soft tap on buttons and pages, a two-note one on switches and picks.
  const sound = useRef(null); sound.current = { on: settings.uiSounds !== false, voice: voiceFor(settings), vol: (settings.soundVolume ?? 50) / 100 };
  const started = useRef(false);
  useEffect(() => {
    if (started.current || settings.startupSound === false) return;
    started.current = true;
    const t = setTimeout(() => playSound(sound.current.voice, "start", sound.current.vol), 700); // a blocked AudioContext plays it on the first click instead
    return () => clearTimeout(t);
  }, [settings.startupSound]);
  useEffect(() => {
    const onDown = (e) => {
      const s = sound.current; if (!s.on) return;
      const el = e.target.closest?.('[role="switch"], [role="radio"], [role="tab"], .sb-item, .btn, .th-card, .mr-btn, .mr-btn2, .mr-tab, .mr-ic, .mr-tile');
      if (el && !el.disabled && !el.closest("[data-nosound]")) playSound(s.voice, el.matches('[role="switch"], [role="radio"]') ? "toggle" : "tap", s.vol);
    };
    const onSfx = (e) => { const s = sound.current; if (s.on) playSound(s.voice, e.detail, s.vol); };
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("moony:sfx", onSfx);
    return () => { document.removeEventListener("pointerdown", onDown, true); window.removeEventListener("moony:sfx", onSfx); };
  }, []);
  // A game with its own crosshair keeps in-game crosshair edits to itself.
  const hudNow = useRef(null); hudNow.current = { hud: settings.hud, u: nowPlaying?.universeId };
  useEffect(() => window.orbit?.hud?.onEdited?.((h) => {
    if (!h) return;
    const { hud, u } = hudNow.current;
    updateSettings({ hud: u && hud?.crosshairs?.[u] ? { ...h, crosshair: hud.crosshair, crosshairs: { ...hud.crosshairs, [u]: h.crosshair } } : h });
  }), [updateSettings]);
  // Background videos stop while Moony is in the background.
  useEffect(() => { document.querySelectorAll(".custom-bg video").forEach((v) => (idle ? v.pause() : v.play().catch(() => {}))); }, [idle]);
  const [bgUrl, setBgUrl] = useState(null);
  const [bgKind, setBgKind] = useState("image");
  useEffect(() => {
    let url = null, alive = true;
    const load = () => loadBg().then((blob) => {
      if (!alive) return;
      if (url) URL.revokeObjectURL(url);
      url = blob ? URL.createObjectURL(blob) : null;
      setBgUrl(url);
      setBgKind(blob?.type?.startsWith("video/") ? "video" : "image");
    });
    load();
    const off = onBgChange(load);
    return () => { alive = false; off(); if (url) URL.revokeObjectURL(url); };
  }, []);
  useEffect(() => {
    if (settings.reduceMotion) return;
    let raf = 0;
    const onMove = (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = document.querySelector(".custom-bg"); // only the background parallax reads these; setting them on .frame restyled the whole app
        if (!el) return;
        el.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => { window.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, [settings.reduceMotion]);
  const style = { "--win-r": `${settings.winRadius ?? 16}px`, ...paletteVars(MONO, settings.bgStyle && settings.bgStyle !== "auto" ? settings.bgStyle : undefined) };
  const cls = ["frame", "mr", "theme-moonlight", isDesktop && "desktop", max && "maximized", settings.reduceMotion && "reduce-motion no-anim", settings.lite && "lite", bgUrl && "has-bg has-art", idle && "idle", nowPlaying && "playing"].filter(Boolean).join(" ");
  const key = page + JSON.stringify(route.param?.id ?? route.param?.universeId ?? route.param?.q ?? "");
  // Pages slide in from the side of the dock button you came from.
  const order = (p) => { const i = NAV.findIndex((n) => n.id === p); return i < 0 ? NAV.length : i; };
  const prevPage = useRef(page), dir = useRef("f");
  if (prevPage.current !== page) { dir.current = order(page) >= order(prevPage.current) ? "f" : "b"; prevPage.current = page; }

  return (
    <div className={cls} style={style}>
      {!bgUrl && !settings.lite && <AppBackdrop />}
      {bgUrl && <div className={"custom-bg fit-" + (settings.bgFit || "cover")} aria-hidden style={{ "--bg-dim": (settings.bgDim ?? 55) / 100, "--bg-blur": `${settings.bgBlur ?? 0}px` }}>{bgKind === "video" ? <video src={bgUrl} autoPlay loop muted playsInline /> : <img src={bgUrl} alt="" />}</div>}
      {page !== "home" && heroArt && !bgUrl && <div className="mr-backdrop" aria-hidden><img src={heroArt} alt="" /></div>}
      <TopBar onSearch={() => openPanel("search")} onFriends={() => openPanel("friends")} />
      <FriendsPanel open={panel === "friends"} onClose={closePanel} />
      <SearchOverlay open={panel === "search"} onClose={closePanel} />
      <OfflineBar />
      <OverlayScrollbar />
      <main className={"content slide-" + dir.current + (page === "game" ? " flush" : "")} key={key}>
        <ErrorBoundary resetKey={key}>
        <Suspense fallback={<PageLoading />}>
        {page === "home" && <Home />}
        {page === "discover" && <Discover focusKey={searchKey} />}
        {page === "charts" && <Charts />}
        {page === "servers" && <Servers />}
        {page === "market" && <Market />}
        {page === "news" && <News />}
        {page === "avatar" && <AvatarPage />}
        {page === "tweaks" && <Tweaks />}
        {page === "themes" && <Themes />}
        {page === "versions" && <Versions />}
        {page === "chat" && <Chat />}
        {page === "hud" && <Hud />}
        {page === "performance" && <Performance />}
        {page === "network" && <Network />}
        {page === "party" && <Party />}
        {page === "wrapped" && <Wrapped />}
        {page === "achievements" && <Achievements />}
        {page === "constellation" && <Constellation />}
        {page === "library" && <Library />}
        {page === "favorites" && <Favorites />}
        {page === "friends" && <Friends />}
        {page === "accounts" && <Accounts />}
        {page === "settings" && <Settings />}
        {page === "game" && route.param && <Game seed={route.param} />}
        {page === "profile" && route.param && <Profile seed={route.param} />}
        </Suspense>
        </ErrorBoundary>
      </main>
      <RejoinPrompt />
      <SessionRecap />
      <LaunchTakeover />
      <Setup />
      <WhatsNew />
      <div className="eng-stack"><FoundUs /><FeedbackNudge onOpen={() => setFb(true)} /></div>
      {fb && <FeedbackModal onClose={() => setFb(false)} />}
      <UpdateBanner />
      {BETA && <BetaMarks />}
      <Toasts />
      <KeyHelp />
      <ResizeHandles />
      <MomoBuddy />
      <Boot />
      <FriendAlerts />
      <AchievementWatcher />
      <ConstellationSync />
    </div>
  );
}

// The one palette: the old page rules read their colours from these variables.
const MONO = { bg: "#09090b", side: "#111113", card: "#111113", tx: "#fafafa", mute: "#63636b", ac: "#ffffff", ac2: "#a1a1aa" };

function BgMode({ mode }) {
  const { favorites, recent } = useApp();
  const art = mode === "art" ? (favorites[0] || recent[0])?.icon : null;
  return <div className={"bg-mode bg-" + mode} aria-hidden>{art && <img src={art} alt="" />}</div>;
}

const KEYS = [["Ctrl 1 – 5", "Top-bar tabs"], ["Ctrl ,", "Settings"], ["Alt ←", "Back"], ["?", "This list"], ["Esc", "Close"]];
function KeyHelp() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = () => setOpen((o) => !o);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("moony:keyhelp", t); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("moony:keyhelp", t); window.removeEventListener("keydown", esc); };
  }, []);
  if (!open) return null;
  return (
    <div className="keyhelp" role="dialog" aria-label="Keyboard shortcuts" onClick={() => setOpen(false)}>
      <div className="keyhelp-card" onClick={(e) => e.stopPropagation()}>
        <b>Keyboard shortcuts</b>
        <ul>{KEYS.map(([k, d]) => <li key={k}><span>{d}</span><kbd>{k}</kbd></li>)}</ul>
      </div>
    </div>
  );
}

function RejoinPrompt() {
  const { rejoinOffer, setRejoinOffer, play } = useApp();
  if (!rejoinOffer) return null;
  const o = rejoinOffer;
  return (
    <div className="rejoin">
      <Img src={o.icon} className="rejoin-art" />
      <div className="grow">
        <b><WifiOff size={13} /> Disconnected</b>
        <small>You lost connection to {cleanName(o.name)}. Rejoin the same server?</small>
      </div>
      <button className="btn primary sm" onClick={() => { setRejoinOffer(null); play({ placeId: o.placeId, universeId: o.universeId, name: o.name, icon: o.icon }, { jobId: o.jobId }); }}><RotateCcw size={13} /> Rejoin</button>
      <button className="btn ghost sm icon-only" aria-label="Dismiss" onClick={() => setRejoinOffer(null)}><X size={14} /></button>
    </div>
  );
}
