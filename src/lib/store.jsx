import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { themeById } from "./themes";
import { bump } from "./counters";
import { REGIONS, findRegionServer } from "./regions";
import { api, auth, discordApi, launchGame, notifyApi, playtimeApi, win, cachedCopy } from "./bridge";

const read = (key, fallback) => {
  try { const v = JSON.parse(localStorage.getItem("orbit:" + key)); return v ?? fallback; } catch { return fallback; }
};
const write = (key, v) => { try { localStorage.setItem("orbit:" + key, JSON.stringify(v)); } catch { /* best effort: ignore */ } };

function usePersisted(key, fallback) {
  const [v, setV] = useState(() => read(key, fallback));
  useEffect(() => write(key, v), [key, v]);
  return [v, setV];
}

export const DEFAULT_SETTINGS = {
  startPage: "home",
  rightPanel: true,
  accent: "theme",
  theme: "moonlight",
  layout: "launcher",
  palette: "frost",
  seasonal: true,
  themeArt: "auto",
  momoPops: false,
  momoHat: "auto",
  regionLock: "any",
  miniPlayer: true,
  uiSounds: true,
  startupSound: true,
  soundVolume: 50,
  soundVoice: "auto",
  customTheme: { bg: "#0e0f13", ac: "#3a66f5" },
  navCollapsed: false,
  reduceMotion: false,
  ambience: true,
  scale: 100,
  afterLaunch: "nothing",
  keepHistory: true,
  fpsCap: 0,
  defaultAccount: null,
  confirmLaunch: false,
  autoCloseRoblox: true,
  closeToTray: false,
  autoRejoin: false,
  boost: false,
  liveBg: "off",
  loading: { style: "classic", tagline: "", gameArt: true, fx: "stars" },
  uiFont: "inter",
  discordJoinButton: true,
  hud: {
    enabled: true, opacity: 0.92, scale: 1,
    widgets: {
      game: { on: true, x: 3, y: 4 },
      session: { on: true, x: 3, y: 11 },
      clock: { on: true, x: 94, y: 4 },
      region: { on: false, x: 3, y: 18 },
      friends: { on: false, x: 94, y: 11 },
      system: { on: false, x: 94, y: 18 },
      visualizer: { on: true, x: 50, y: 93 },
      musicctl: { on: false, x: 85, y: 70, lyrics: true },
      watermark: { on: true, x: 93, y: 96 },
      date: { on: false, x: 94, y: 25 },
      ping: { on: false, x: 3, y: 25 },
      battery: { on: false, x: 94, y: 32 },
      breaks: { on: false, x: 50, y: 6 },
      crosshair: { on: false, x: 50, y: 50 },
      text: { on: false, x: 50, y: 97, label: "" },
      card: { on: false, x: 12, y: 6 },
      bigclock: { on: false, x: 91, y: 8 },
      gauges: { on: false, x: 93, y: 42 },
      signal: { on: false, x: 4, y: 32 },
      pinggraph: { on: false, x: 7, y: 39 },
      music: { on: false, x: 14, y: 93 },
      fps: { on: false, x: 3, y: 46 },
    },
  },
  christmas: true,
  snow: true,
  discordEnabled: false,
  discordClientId: "1133419230113566730",
  discordShowGame: true,
  alertsOnline: true,
  alertsInGame: true,
  alertsUpdates: true,
};

export const ACCENTS = {
  holly: ["#f0475a", "#c8243a"],
  pine: ["#34c77b", "#1f9d55"],
  iris: ["#8b7dff", "#6d5ef5"],
  ocean: ["#4f9dff", "#2f7ff0"],
  mint: ["#3ddc97", "#22b87a"],
  amber: ["#ffb547", "#f09a1a"],
  rose: ["#ff6b8b", "#ef4a6e"],
};

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [settings, setSettings] = usePersisted("settings", DEFAULT_SETTINGS);
  // One-time move to the Launcher layout in 5.0.5; a later pick in Themes sticks.
  useEffect(() => { if (!settings.launcherV1) setSettings((x) => ({ ...x, layout: "launcher", launcherV1: true })); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [accounts, setAccounts] = usePersisted("accounts", []);
  const [activeId, setActiveId] = usePersisted("activeAccount", null);
  const [favorites, setFavorites] = usePersisted("favorites", []);
  const [recent, setRecent] = usePersisted("recent", []);
  const [tracked, setTracked] = usePersisted("tracked", []);
  const [nav, setNav] = useState(() => ({ stack: [{ page: ["home", "discover", "favorites", "friends"].find((p) => p === read("settings", DEFAULT_SETTINGS).startPage) || "home", param: null }] }));
  const route = nav.stack[nav.stack.length - 1];
  const page = route.page;
  const go = useCallback((pageId, param = null) => setNav((n) => {
    const top = n.stack[n.stack.length - 1];
    if (top.page === pageId && JSON.stringify(top.param) === JSON.stringify(param)) return n;
    return { stack: [...n.stack.slice(-30), { page: pageId, param }] };
  }), []);
  const setPage = useCallback((pageId) => go(pageId), [go]);
  if (import.meta.env.DEV) window.__go = go; // dev only: lets screenshot scripts open any page
  const back = useCallback(() => setNav((n) => (n.stack.length > 1 ? { stack: n.stack.slice(0, -1) } : n)), []);
  const canGoBack = nav.stack.length > 1;
  const prevRoute = nav.stack.length > 1 ? nav.stack[nav.stack.length - 2] : null;
  const openGame = useCallback((g) => g?.universeId && go("game", { universeId: g.universeId, placeId: g.placeId, name: g.name, icon: g.icon, banner: g.banner, tab: g.tab || "overview" }), [go]);
  const openProfile = useCallback((u) => u?.id && go("profile", { id: u.id, name: u.name, displayName: u.displayName, avatar: u.avatar }), [go]);
  const gameOpen = null;
  const [toasts, setToasts] = useState([]);
  const [sorts, setSorts] = useState({ status: "loading", data: [], error: null });
  const toastId = useRef(0);

  const s = useMemo(() => ({ ...DEFAULT_SETTINGS, ...settings }), [settings]);
  useEffect(() => { if (!settings.festiveV1) setSettings((p) => ({ ...p, festiveV1: true, christmas: true })); }, [settings.festiveV1, setSettings]);
  useEffect(() => { if (!settings.theme) setSettings((p) => ({ ...p, theme: "moonlight", accent: "theme" })); }, [settings.theme, setSettings]);
  useEffect(() => { if (!settings.discordV1) setSettings((p) => ({ ...p, discordV1: true, discordEnabled: true, discordClientId: "1133419230113566730" })); }, [settings.discordV1, setSettings]);
  const updateSettings = useCallback((patch) => setSettings((p) => ({ ...p, ...patch })), [setSettings]);

  // toast(text, kind, { action, progress }). A progress toast stays until done() and returns { set(pct, text), done(text, kind) }.
  const toast = useCallback((text, kind = "info", opts = {}) => {
    const id = ++toastId.current;
    const dismiss = () => setToasts((t) => t.filter((x) => x.id !== id));
    const patch = (p) => setToasts((t) => t.map((x) => (x.id === id ? { ...x, ...p } : x)));
    const ms = opts.action ? 6000 : 3600;
    setToasts((t) => [...t, { id, text, kind, ms: opts.progress ? null : ms, pct: opts.progress ? 0 : null, action: opts.action ? { label: opts.action.label, run: () => { opts.action.run(); dismiss(); } } : null }]);
    if (!opts.progress) { setTimeout(dismiss, ms); return null; }
    return {
      set: (pct, t) => patch({ pct: Math.max(0, Math.min(100, pct)), ...(t ? { text: t } : {}) }),
      done: (t, k = "success") => { patch({ text: t ?? text, kind: k, pct: null, ms: 3600 }); setTimeout(dismiss, 3600); },
    };
  }, []);

  const loadSorts = useCallback(() => {
    // Show the last saved charts straight away, then refresh them.
    const copy = cachedCopy("sorts");
    setSorts((p) => (Array.isArray(copy) && !p.data.length ? { status: "ready", data: copy, error: null } : { ...p, status: p.data.length ? p.status : "loading", error: null }));
    api("sorts")
      .then((data) => setSorts(Array.isArray(data) ? { status: "ready", data, error: null } : { status: "error", data: [], error: "Roblox returned no games. Try again" }))
      .catch((e) => setSorts((p) => (p.data.length ? { ...p, status: "ready" } : { status: "error", data: [], error: e.message })));
  }, []);
  useEffect(loadSorts, [loadSorts]);

  const isFavorite = useCallback((id) => favorites.some((g) => g.universeId === id), [favorites]);
  const toggleFavorite = useCallback((game) => {
    const has = favorites.some((g) => g.universeId === game.universeId);
    setFavorites((list) => (has ? list.filter((g) => g.universeId !== game.universeId) : [slim(game), ...list]));
    toast(has ? `Removed ${game.name} from favorites` : `Added ${game.name} to favorites`);
  }, [favorites, setFavorites, toast]);

  const activeAccount = accounts.find((a) => a.id === activeId) || accounts[0] || null;

  const [sessions, setSessions] = useState([]);
  const refreshSessions = useCallback(() => { auth?.sessions().then(setSessions).catch(() => {}); }, []);
  useEffect(refreshSessions, [refreshSessions]);
  useEffect(() => auth?.onExpired?.(() => { refreshSessions(); toast("Roblox signed this account out. Sign in again on the Accounts page.", "error"); }), [refreshSessions]);

  useEffect(() => {
    if (!auth?.restore) return;
    auth.restore().then((users) => {
      if (!users.length) return;
      setAccounts((list) => {
        const next = list.map((a) => { const u = users.find((x) => x.id === a.id); return u ? { ...a, ...u } : a; });
        for (const u of users) if (!next.some((a) => a.id === u.id)) next.push(u);
        return next;
      });
      setActiveId((cur) => cur ?? users[0].id);
      refreshSessions();
    }).catch(() => {});
  }, []);

  const isSignedIn = useCallback((id) => sessions.includes(Number(id)), [sessions]);

  const [playtime, setPlaytime] = useState({ games: {}, days: {} });
  const [nowPlaying, setNowPlaying] = useState(null);
  const [launching, setLaunching] = useState(null);
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && navigator.onLine === false);
  useEffect(() => {
    const net = (e) => setOffline(!e.detail);
    const down = () => setOffline(true), up = () => { setOffline(false); };
    window.addEventListener("moony:net", net); window.addEventListener("offline", down); window.addEventListener("online", up);
    return () => { window.removeEventListener("moony:net", net); window.removeEventListener("offline", down); window.removeEventListener("online", up); };
  }, []);
  useEffect(() => { if (!offline) return; const t = setInterval(() => { if (navigator.onLine !== false) loadSorts(); }, 30000); return () => clearInterval(t); }, [offline]);
  useEffect(() => { if (nowPlaying) setLaunching(null); }, [nowPlaying]);
  useEffect(() => { if (!launching) return; const t = setTimeout(() => setLaunching(null), 14000); return () => clearTimeout(t); }, [launching]);
  useEffect(() => {
    if (!playtimeApi) return;
    playtimeApi.get().then((p) => { setPlaytime({ games: p.games, days: p.days, history: p.history || [], sessions: p.sessions || [] }); setNowPlaying(p.now ?? null); }).catch(() => {});
    const off1 = playtimeApi.onUpdate((p) => setPlaytime({ games: p.games, days: p.days, history: p.history || [], sessions: p.sessions || [] }));
    const off2 = playtimeApi.onNow(setNowPlaying);
    return () => { off1(); off2(); };
  }, []);

  const [discordState, setDiscordState] = useState("off");
  useEffect(() => {
    if (!discordApi) return;
    discordApi.configure({ enabled: s.discordEnabled, clientId: s.discordClientId, showGame: s.discordShowGame, joinButton: s.discordJoinButton !== false })
      .then(setDiscordState).catch(() => setDiscordState("unavailable"));
  }, [s.discordEnabled, s.discordClientId, s.discordShowGame, s.discordJoinButton]);
  useEffect(() => {
    if (!discordApi || !s.discordEnabled) return;
    const t = setInterval(() => discordApi.status().then(setDiscordState).catch(() => {}), 5000);
    return () => clearInterval(t);
  }, [s.discordEnabled]);

  const signIn = useCallback(async () => {
    if (!auth) return toast("Sign-in works in the desktop app", "error");
    const r = await auth.login();
    refreshSessions();
    if (r.cancelled) return null;
    if (!r.ok) { toast(r.error || "Sign-in failed", "error"); return null; }
    const u = r.user;
    setAccounts((list) => list.some((a) => a.id === u.id) ? list.map((a) => (a.id === u.id ? { ...a, ...u } : a)) : [...list, u]);
    setActiveId(u.id);
    toast(`Signed in as ${u.displayName}`, "success");
    return u;
  }, [refreshSessions, setAccounts, setActiveId, toast]);

  const signOut = useCallback(async (id) => {
    await auth?.logout(id);
    refreshSessions();
  }, [refreshSessions]);

  const afterLaunch = useCallback(() => {
    if (win && s.afterLaunch === "minimize") setTimeout(() => win.minimize(), 600);
    if (win && s.afterLaunch === "close") setTimeout(() => win.close(), 900);
  }, [s.afterLaunch]);

  const launchAs = activeAccount && isSignedIn(activeAccount.id) ? activeAccount : null;
  const handleLaunchError = useCallback((r) => {
    // Every launch error offers the one button that fixes it.
    if (r?.expired) { refreshSessions(); return toast("Roblox signed you out. Sign in again to play.", "error", { action: { label: "Sign in", run: () => setPage("accounts") } }); }
    const msg = r?.error || "Couldn't start Roblox. Try again in a moment.";
    if (/not installed|couldn't find roblox|no roblox/i.test(msg)) return toast("Roblox isn't installed on this PC yet.", "error", { action: { label: "Get Roblox", run: () => window.open("https://www.roblox.com/download", "_blank") } });
    if (/sign in|no account|not signed/i.test(msg)) return toast(msg, "error", { action: { label: "Sign in", run: () => setPage("accounts") } });
    toast(msg, "error", { action: { label: "Network check", run: () => setPage("network") } });
  }, [refreshSessions, toast, setPage]);

  const [friends, setFriends] = useState({ status: "idle", data: [], error: null });
  const launchAsId = launchAs?.id ?? null;
  const loadFriends = useCallback(async () => {
    if (!launchAsId) return setFriends({ status: "idle", data: [], error: null });
    setFriends((f) => ({ ...f, status: f.data.length ? "refreshing" : "loading" }));
    try { setFriends({ status: "ready", data: await auth.friends(launchAsId), error: null }); }
    catch (e) {
      setFriends((f) => ({ ...f, status: "error", error: e.message }));
      if (/expired/i.test(e.message)) refreshSessions();
    }
  }, [launchAsId, refreshSessions]);
  useEffect(() => {
    setFriends({ status: "idle", data: [], error: null });
    loadFriends();
    const t = setInterval(() => { if (!document.hidden) loadFriends(); }, 60000);
    return () => clearInterval(t);
  }, [loadFriends]);

  const play = useCallback(async (game, opts = {}) => {
    if (!game?.placeId) return;
    if (s.confirmLaunch && !window.confirm(`Launch ${game.name}${launchAs ? ` as ${launchAs.displayName}` : ""}?`)) return;
    // Region lock: find a server in the chosen region first (needs a signed-in account to look servers up).
    if (s.regionLock && s.regionLock !== "any" && !opts.jobId && !opts.linkCode && !opts.accessCode && launchAs && auth?.region) {
      const label = REGIONS.find((x) => x.value === s.regionLock)?.label;
      toast(`Looking for a server in ${label}…`, "info");
      const jobId = await findRegionServer(game.placeId, s.regionLock, {
        list: (pid) => api("servers", pid, { order: "Desc", hideFull: true }).then((x) => x.servers || []),
        region: (job) => auth.region(launchAs.id, game.placeId, job),
      }).catch(() => null);
      if (jobId) opts = { ...opts, jobId };
      else toast(`No open ${label} server found, joining the best one instead`, "info");
    }
    const r = await launchGame(game.placeId, { accountId: launchAs?.id, jobId: opts.jobId, linkCode: opts.linkCode, accessCode: opts.accessCode, name: game.name, icon: game.icon });
    if (!r?.ok) return handleLaunchError(r);
    setLaunching({ name: game.name, icon: game.icon, universeId: game.universeId, at: Date.now() });
    if (!playtime.games?.[game.universeId] && !recent.some((g) => g.universeId === game.universeId)) import("./confetti").then((m) => m.confetti(innerWidth - 190, innerHeight - 70));
    const where = opts.linkCode ? " (private server)" : opts.jobId ? " (chosen server)" : "";
    if (!window.orbit) toast(r.as ? `Opening ${game.name}${where} as ${launchAs.displayName}…` : `Opening ${game.name}${where} in Roblox…`, "success");
    if (s.keepHistory) setRecent((list) => [{ ...slim(game), playedAt: Date.now() }, ...list.filter((g) => g.universeId !== game.universeId)].slice(0, 20));
    afterLaunch();
  }, [s.confirmLaunch, s.keepHistory, s.regionLock, launchAs, handleLaunchError, afterLaunch, setRecent, toast, playtime.games, recent]);

  const joinFriend = useCallback(async (friend) => {
    if (!launchAs) return toast("Sign in to join friends.", "error", { action: { label: "Sign in", run: () => setPage("accounts") } });
    const r = await launchGame(null, { accountId: launchAs.id, followUserId: friend.id, name: friend.displayName, icon: friend.avatar });
    if (!r?.ok) return handleLaunchError(r);
    bump("friendsJoined");
    if (!window.orbit) toast(`Joining ${friend.displayName}…`, "success");
    afterLaunch();
  }, [launchAs, handleLaunchError, afterLaunch, toast, setPage]);

  const lastPresence = useRef(null);
  useEffect(() => {
    if (friends.status !== "ready") return;
    const now = new Map(friends.data.map((f) => [f.id, f]));
    const prev = lastPresence.current;
    lastPresence.current = new Map([...now].map(([id, f]) => [id, f.presence?.type ?? 0]));
    if (!prev || !notifyApi) return;
    for (const [id, f] of now) {
      const before = prev.get(id) ?? 0, after = f.presence?.type ?? 0;
      if (s.alertsInGame && after === 2 && before !== 2) {
        notifyApi.friend({ title: `${f.displayName} is playing`, body: `${f.presence.lastLocation || "a game"} · click to join`, icon: f.avatar, userId: id, canJoin: true });
      } else if (s.alertsOnline && after === 1 && before === 0) {
        notifyApi.friend({ title: `${f.displayName} is online`, body: "Click to see your friends in Moony", icon: f.avatar, userId: id, canJoin: false });
      }
    }
  }, [friends, s.alertsInGame, s.alertsOnline]);
  useEffect(() => { lastPresence.current = null; }, [launchAs?.id]);

  useEffect(() => {
    if (!notifyApi) return;
    return notifyApi.onClick(({ userId, canJoin }) => {
      const f = friends.data.find((x) => x.id === userId);
      if (canJoin && f) joinFriend(f);
      else setPage("friends");
    });
  }, [friends.data, joinFriend]);

  const [robux, setRobux] = useState(null);
  const refreshRobux = useCallback(() => {
    if (!launchAs || !auth?.robux) return setRobux(null);
    auth.robux(launchAs.id).then(setRobux).catch(() => setRobux(null));
  }, [launchAs]);
  useEffect(() => { refreshRobux(); const t = setInterval(() => { if (!document.hidden) refreshRobux(); }, 120000); return () => clearInterval(t); }, [refreshRobux]);

  const [privateServers, setPrivateServers] = usePersisted("privateServers", []);

  useEffect(() => {
    const l = window.orbit?.linkAccount;
    if (!l) return;
    const go = () => l.take().then((v) => { if (v) signIn(); });
    go();
    return l.onRequest(go);
  }, [signIn]);

  const [party, setParty] = useState(null);
  const partyRef = useRef(null); partyRef.current = party;
  const nowRef = useRef(null); nowRef.current = nowPlaying;
  useEffect(() => {
    if (!party?.leader || !launchAs || !auth?.presence) return;
    let stop = false;
    const tick = async () => {
      try {
        const p = (await auth.presence(launchAs.id, [party.leader.id]))[party.leader.id];
        if (stop || !p) return;
        const cur = partyRef.current;
        const st = p.type === 2 ? (p.gameId ? "playing" : "hidden") : p.type === 1 ? "online" : "offline";
        if (p.type === 2 && p.gameId && p.placeId && p.gameId !== cur.lastJob && nowRef.current?.jobId !== p.gameId) {
          setParty({ ...cur, state: "joining", where: p.lastLocation, lastJob: p.gameId });
          toast(`Following ${cur.leader.displayName} into ${p.lastLocation || "their game"}`, "success");
          play({ placeId: p.placeId, universeId: p.universeId, name: p.lastLocation || "Party game" }, { jobId: p.gameId });
        } else if (cur.state !== st || cur.where !== p.lastLocation) setParty({ ...cur, state: st, where: p.lastLocation });
      } catch { /* best effort: ignore */ }
    };
    tick();
    const t = setInterval(tick, 8000);
    return () => { stop = true; clearInterval(t); };
  }, [party?.leader?.id, launchAs, play, toast]);

  const [rejoinOffer, setRejoinOffer] = useState(null);
  const [heroArt, setHeroArt] = useState(null);
  const rejoinTries = useRef({ job: null, n: 0, at: 0 });
  const autoRejoinRef = useRef(false);
  autoRejoinRef.current = !!s.autoRejoin;
  useEffect(() => {
    const g = window.orbit?.game;
    if (!g) return;
    const offs = [
      g.onDisconnected((info) => {
        const now = Date.now(), r = rejoinTries.current;
        if (r.job !== info.jobId || now - r.at > 300000) { r.job = info.jobId; r.n = 0; r.at = now; }
        if (autoRejoinRef.current && r.n < 3) { r.n++; setTimeout(() => play({ placeId: info.placeId, universeId: info.universeId, name: info.name, icon: info.icon }, { jobId: info.jobId }), 3000); }
        else setRejoinOffer(info);
      }),
      g.onRejoin((info) => { setRejoinOffer(null); play({ placeId: info.placeId, universeId: info.universeId, name: info.name, icon: info.icon }, { jobId: info.jobId }); }),
      g.onOpen((game) => openGame(game)),
    ];
    return () => offs.forEach((off) => off());
  }, [play, openGame]);

  // Live and upcoming Roblox events for favourite games, checked every 10 minutes.
  const [gameEvents, setGameEvents] = useState({});
  const favIds = favorites.map((f) => f.universeId).filter(Boolean).join();
  useEffect(() => {
    if (!favIds) return setGameEvents({});
    let alive = true;
    const load = () => api("gameEvents", favIds.split(",")).then((e) => alive && setGameEvents(e || {})).catch(() => {});
    load();
    const t = setInterval(load, 10 * 60e3);
    return () => { alive = false; clearInterval(t); };
  }, [favIds]);

  const friendsOnline = friends.data.filter((f) => f.presence?.type > 0).length;
  useEffect(() => {
    const accent = themeById("moonlight").accent[0];
    window.orbit?.setPrefs?.({ loading: s.loading, boost: !!s.boost, stretchRes: s.stretchRes || "", lite: !!s.lite, autoCloseRoblox: s.autoCloseRoblox, closeToTray: !!s.closeToTray, hud: { ...s.hud, crosshair: { ...s.hud?.crosshair, ...s.hud?.crosshairs?.[nowPlaying?.universeId] }, friendsOnline, theme: "moonlight", accent }, activeAccountId: launchAs?.id ?? null, accent });
  }, [s.loading, s.boost, s.stretchRes, s.lite, s.autoCloseRoblox, s.closeToTray, s.hud, friendsOnline, launchAs?.id, nowPlaying?.universeId]);

  useEffect(() => {
    window.orbit?.game?.watchUpdates(favorites.map((f) => f.universeId), s.alertsUpdates);
  }, [favorites, s.alertsUpdates]);

  const value = useMemo(() => ({
    rejoinOffer, setRejoinOffer, heroArt, setHeroArt, party, setParty,
    settings: s, updateSettings, page, setPage, go, route, back, canGoBack, gameOpen, openGame, openProfile, closeGame: () => {},
    robux, refreshRobux, privateServers, setPrivateServers,
    accounts, setAccounts, activeAccount, setActiveId,
    favorites, setFavorites, isFavorite, toggleFavorite,
    recent, setRecent, tracked, setTracked,
    sorts, loadSorts, play, joinFriend, toast, toasts,
    isSignedIn, signIn, signOut, launchAs, friends, loadFriends, playtime, nowPlaying, discordState, launching, setLaunching, offline, prevRoute, gameEvents,
  }), [heroArt, gameEvents, launching, offline, prevRoute, party, rejoinOffer, route, back, canGoBack, openGame, openProfile, robux, refreshRobux, privateServers, setPrivateServers, playtime, nowPlaying, discordState, friends, loadFriends, s, updateSettings, page, go, gameOpen, accounts, setAccounts, activeAccount, setActiveId, favorites, setFavorites, isFavorite, toggleFavorite, recent, setRecent, tracked, setTracked, sorts, loadSorts, play, joinFriend, toast, toasts, isSignedIn, signIn, signOut, launchAs]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const slim = (g) => ({
  universeId: g.universeId, placeId: g.placeId, name: g.name, icon: g.icon, banner: g.banner,
  playing: g.playing, rating: g.rating, genre: g.genre, creator: typeof g.creator === "string" ? g.creator : g.creator?.name ?? "",
});

export function useAsync(fn, deps) {
  const [st, setSt] = useState({ status: "loading", data: null, error: null });
  useEffect(() => {
    let live = true;
    setSt((p) => ({ ...p, status: "loading", error: null }));
    Promise.resolve().then(fn)
      .then((data) => live && setSt({ status: "ready", data, error: null }))
      .catch((e) => live && setSt({ status: "error", data: null, error: e.message }));
    return () => { live = false; };
  }, deps);
  return st;
}
