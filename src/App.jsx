import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { RotateCcw, WifiOff, X } from "lucide-react";
import { AppProvider, useApp, ACCENTS } from "./lib/store";
import { isDesktop } from "./lib/bridge";
import { cleanName } from "./lib/format";
import { NAV, OfflineBar, ResizeHandles, RightPanel, Sidebar, TitleBar, Toasts, Tour, useMaximized } from "./components/Shell";
import { themeById } from "./lib/themes";
import { loadBg, onBgChange } from "./lib/custombg";
import { Img, Skeleton } from "./components/ui";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { UpdateBanner } from "./components/UpdateBanner";
import { WhatsNew, FoundUs, FeedbackModal, FeedbackNudge, useLaunchCounter } from "./components/Engage";
import Home from "./pages/Home";
import { Boot } from "./components/Boot";
import { PAGES } from "./lib/pages";
const Snow = lazy(() => import("./components/Festive").then((m) => ({ default: m.Snow })));

const Discover = lazy(PAGES.discover);
const Favorites = lazy(PAGES.favorites);
const Visuals = lazy(PAGES.visuals);
const Profiles = lazy(PAGES.profiles);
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
const Versions = lazy(PAGES.versions);
const Chat = lazy(PAGES.chat);
const Hud = lazy(PAGES.hud);
const Performance = lazy(PAGES.performance);
const Party = lazy(PAGES.party);
const Wrapped = lazy(PAGES.wrapped);
const PageLoading = () => <div className="page"><Skeleton w={180} h={26} /><Skeleton w="45%" h={12} style={{ marginTop: 12 }} /></div>;

export default function App() {
  return <AppProvider><Frame /></AppProvider>;
}

function Frame() {
  const { page, route, setPage, back, settings, updateSettings, nowPlaying } = useApp();
  const max = useMaximized();
  const [searchKey, setSearchKey] = useState(0);
  const [fb, setFb] = useState(false);
  useLaunchCounter();
  useEffect(() => { const h = () => setFb(true); window.addEventListener("moony:feedback", h); return () => window.removeEventListener("moony:feedback", h); }, []);
  const openSearch = () => { setPage("discover"); setSearchKey((k) => k + 1); };

  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && e.key === "ArrowLeft") { e.preventDefault(); back(); return; }
      if ((e.key === "?" || (e.key === "/" && e.shiftKey)) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && !document.activeElement?.isContentEditable) { e.preventDefault(); window.dispatchEvent(new Event("moony:keyhelp")); return; }
      if (!e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 9 && NAV[n - 1]) { e.preventDefault(); setPage(NAV[n - 1].id); }
      else if (e.key === ",") { e.preventDefault(); setPage("settings"); }
      else if (e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
      else if (e.key.toLowerCase() === "b") { e.preventDefault(); updateSettings({ rightPanel: !settings.rightPanel }); }
    };
    const onMouse = (e) => { if (e.button === 3) { e.preventDefault(); back(); } };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mouseup", onMouse);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mouseup", onMouse); };
  });

  const theme = themeById("moonlight");
  // Frost: ice blue unless the user picked another accent.
  const [a, b] = (settings.accent && ACCENTS[settings.accent]) || ["#8fd8ff", "#4aa8e8"];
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
  // Background videos stop while Moony is in the background.
  useEffect(() => { document.querySelectorAll(".custom-bg video").forEach((v) => (idle ? v.pause() : v.play().catch(() => {}))); }, [idle]);
  // Snow only in December, and only if seasonal effects are on.
  const seasonal = new Date().getMonth() === 11 && settings.seasonal !== false && !settings.reduceMotion;
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const check = () => setNarrow(window.innerWidth / ((settings.scale || 100) / 100) < 1440);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [settings.scale]);
  const showPanel = settings.rightPanel && !narrow;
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
        const el = document.querySelector(".frame");
        if (!el) return;
        el.style.setProperty("--mx", ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        el.style.setProperty("--my", ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => { window.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, [settings.reduceMotion]);
  const style = { "--win-r": `${settings.winRadius ?? 16}px`, ...theme.vars, ...FROST, "--accent": a, "--accent-2": b, "--amb-1": theme.ambient[0], "--amb-2": theme.ambient[1], "--amb-3": theme.ambient[2], "--wm-1": theme.wordmark[0], "--wm-2": theme.wordmark[1], "--wm-3": theme.wordmark[2] };
  const cls = ["frame", "nf", "fx", "theme-moonlight", settings.navCollapsed && "nav-collapsed", isDesktop && "desktop", max && "maximized", settings.reduceMotion && "reduce-motion no-anim", showPanel && "with-panel", bgUrl && "has-bg has-art", idle && "idle", "corners-" + (settings.corners || "medium"), settings.compact && "compact", !bgUrl && settings.bgMode && settings.bgMode !== "plain" && "has-mode", settings.glass && "glass", settings.font && settings.font !== "default" && "font-" + settings.font, nowPlaying && "playing"].filter(Boolean).join(" ");
  const key = page + JSON.stringify(route.param?.id ?? route.param?.universeId ?? "");
  // Pages slide in from the side of the dock button you came from.
  const order = (p) => { const i = NAV.findIndex((n) => n.id === p); return i < 0 ? NAV.length : i; };
  const prevPage = useRef(page), dir = useRef("f");
  if (prevPage.current !== page) { dir.current = order(page) >= order(prevPage.current) ? "f" : "b"; prevPage.current = page; }

  return (
    <div className={cls} style={style}>
      
      {bgUrl && <div className={"custom-bg fit-" + (settings.bgFit || "cover")} aria-hidden style={{ "--bg-dim": (settings.bgDim ?? 55) / 100, "--bg-blur": `${settings.bgBlur ?? 0}px` }}>{bgKind === "video" ? <video src={bgUrl} autoPlay loop muted playsInline /> : <img src={bgUrl} alt="" />}</div>}
      {!bgUrl && settings.bgMode && settings.bgMode !== "plain" && <BgMode mode={settings.bgMode} />}
      <TitleBar onSearch={openSearch} />
      <OfflineBar />
      {seasonal && page === "home" && <Suspense fallback={null}><Snow density={0.5} /></Suspense>}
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
        {page === "visuals" && <Visuals />}
        {page === "profiles" && <Profiles />}
        {page === "versions" && <Versions />}
        {page === "chat" && <Chat />}
        {page === "hud" && <Hud />}
        {page === "performance" && <Performance />}
        {page === "party" && <Party />}
        {page === "wrapped" && <Wrapped />}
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
      {showPanel && <RightPanel />}
      <Sidebar />
      <RejoinPrompt />
      <Tour />
      <WhatsNew />
      <div className="eng-stack"><FoundUs /><FeedbackNudge onOpen={() => setFb(true)} /></div>
      {fb && <FeedbackModal onClose={() => setFb(false)} />}
      <UpdateBanner />
      <Toasts />
      <KeyHelp />
      <ResizeHandles />
      <Boot />
    </div>
  );
}

// Optional backdrops behind the app when no custom background is set.
// Frost palette: deep navy, ice-blue surfaces, white text.
const FROST = {
  // Charcoal surfaces like the redENGINE menu, with ice as the accent.
  "--bg-0": "#101215", "--bg-1": "#14161a", "--surface": "#1a1d21", "--surface-2": "#202328", "--surface-3": "#272b31",
  "--line": "rgba(255, 255, 255, 0.07)", "--line-2": "rgba(255, 255, 255, 0.12)",
  "--text": "#f3f5f7", "--text-2": "#b9c0c8", "--text-3": "#7f8893",
  "--o-surface": "#1a1d21", "--o-surface-2": "#202328", "--o-surface-3": "#272b31", "--o-line": "rgba(255, 255, 255, 0.08)", "--o-line-hi": "rgba(255, 255, 255, 0.16)", "--o-ink": "#0b0d10", "--o-light": "#f3f5f7",
};

function BgMode({ mode }) {
  const { favorites, recent } = useApp();
  const art = mode === "art" ? (favorites[0] || recent[0])?.icon : null;
  return <div className={"bg-mode bg-" + mode} aria-hidden>{art && <img src={art} alt="" />}</div>;
}

const KEYS = [["Ctrl K", "Search games and pages"], ["Ctrl 1 – 7", "Switch page"], ["Ctrl ,", "Settings"], ["Ctrl B", "Side panel"], ["Alt ←", "Back"], ["?", "This list"], ["Esc", "Close"]];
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
