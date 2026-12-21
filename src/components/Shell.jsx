import { IcHome, IcDiscover, IcLibrary, IcFavorites, IcFriends, IcParty, IcServers, IcPerformance, IcNetwork, IcHud, IcTweaks, IcThemes, IcAvatar, IcVersions, IcAccounts, IcSettings, IcAchievements, IcConstellation } from "./NavIcons";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Info, UserPlus, UsersRound, AlertCircle, WifiOff } from "lucide-react";
import { useApp } from "../lib/store";
import { win } from "../lib/bridge";
import { friendly } from "../lib/errors";
import { Avatar } from "./ui";

export const NAV = [
  { id: "home", label: "Home", icon: IcHome, group: 0, desc: "Pick up where you left off and launch Roblox" },
  { id: "discover", label: "Discover", icon: IcDiscover, group: 0, desc: "Search Roblox and browse by genre" },
  { id: "library", label: "Library", icon: IcLibrary, group: 0, desc: "Every game you've played, with hours" },
  { id: "favorites", label: "Favorites", icon: IcFavorites, group: 0, more: true, desc: "Games you've saved" },
  { id: "friends", label: "Friends", icon: IcFriends, group: 1, desc: "Who's online and what they're playing" },
  { id: "party", label: "Party", icon: IcParty, group: 1, more: true, desc: "Follow a friend into every server they join" },
  { id: "servers", label: "Servers", icon: IcServers, group: 1, desc: "Pick a server, rejoin old ones, private links" },
  { id: "performance", label: "Boost FPS", icon: IcPerformance, group: 1, desc: "Make Roblox run smoother and see your FPS and ping" },
  { id: "network", label: "Lag check", icon: IcNetwork, group: 3, more: true, desc: "Find out if lag is your Wi-Fi, your internet or the server" },
  { id: "hud", label: "In-game overlay", icon: IcHud, group: 3, more: true, desc: "FPS, ping and a crosshair shown on top of Roblox" },
  { id: "tweaks", label: "Game tweaks", icon: IcTweaks, group: 3, more: true, desc: "Extra Roblox settings, like an FPS cap and graphics options" },
  { id: "themes", label: "Themes", icon: IcThemes, group: 2, desc: "Background style, your own background and sounds" },
  { id: "avatar", label: "Avatar", icon: IcAvatar, group: 2, desc: "Change your avatar and make pictures with auras" },
  { id: "achievements", label: "Achievements", icon: IcAchievements, group: 2, more: true, desc: "Badges you earn by playing through Moony" },
  { id: "constellation", label: "Constellation", icon: IcConstellation, group: 1, desc: "Other Moony players and the badges they've earned" },
  { id: "versions", label: "Roblox version", icon: IcVersions, group: 3, more: true, desc: "Use an older Roblox version or keep the one you have" },
  { id: "accounts", label: "Accounts", icon: IcAccounts, group: 4, desc: "Sign in and switch accounts" },
  { id: "settings", label: "Settings", icon: IcSettings, group: 4, desc: "Theme, launching, notifications, Discord" },
];
export function useMaximized() {
  const [max, setMax] = useState(false);
  useEffect(() => {
    if (!win) return;
    win.isMaximized().then(setMax);
    return win.onMaximized(setMax);
  }, []);
  return max;
}

export function AccountMenu({ collapsed }) {
  const { activeAccount, accounts, setActiveId, setPage, openProfile, isSignedIn } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    // Capture phase + stop: Esc closes only this menu, not a panel behind it.
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("mousedown", close); window.addEventListener("keydown", esc, true);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", esc, true); };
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
        <div className="popover-sep" />
        {activeAccount && <button className="popover-item muted" role="menuitem" onClick={() => go(() => openProfile(activeAccount))}><UsersRound size={15} /> View my profile</button>}
        <button className="popover-item muted" role="menuitem" onClick={() => go(() => setPage("accounts"))}><UserPlus size={15} /> Manage accounts</button>
      </div>
    </div>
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

export function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toasts">
      {toasts.map((t) => (
        <div key={t.id} className={"toast " + t.kind}>
          {t.kind === "error" ? <AlertCircle size={16} /> : t.kind === "success" ? <CheckCircle2 size={16} /> : <Info size={16} />}
          <span>{t.kind === "error" ? friendly(t.text) : t.text}</span>
          {t.action && <button className="toast-action" onClick={t.action.run}>{t.action.label}</button>}
          {t.pct != null ? <i className="toast-bar" style={{ transform: `scaleX(${t.pct / 100})` }} /> : t.ms ? <i key={t.kind + t.text} className="toast-bar timer" style={{ animationDuration: t.ms + "ms" }} /> : null}
        </div>
      ))}
    </div>
  );
}
