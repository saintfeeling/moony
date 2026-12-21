import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Copy, Ellipsis, Minus, Search, Square, Users, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { cleanName } from "../../lib/format";
import { win } from "../../lib/bridge";
import { prefetch } from "../../lib/pages";
import { splitNav } from "../../lib/theatre";
import { NAV, AccountMenu, useMaximized } from "../Shell";
import { Logo } from "../Logo";
import { Robux } from "../RobuxIcon";
import { MoreMenu } from "./MoreMenu";
import { NowPill } from "./Session";
import { Notifications } from "./Notifications";

const NARROW = "(max-width: 999px)";
const useNarrow = () => {
  const [n, setN] = useState(() => matchMedia(NARROW).matches);
  useEffect(() => { const m = matchMedia(NARROW), f = () => setN(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  return n;
};

export function TopBar({ onSearch, onFriends }) {
  const { page, setPage, settings, friends, robux, back, canGoBack, prevRoute } = useApp();
  const prevLabel = prevRoute ? (NAV.find((n) => n.id === prevRoute.page)?.label || (prevRoute.page === "game" ? prevRoute.param?.name : prevRoute.page === "profile" ? "Profile" : null)) : null;
  const backText = prevLabel ? `Back to ${cleanName(prevLabel)}` : "Back";
  const max = useMaximized(), narrow = useNarrow();
  const [more, setMore] = useState(false);
  const { tabs, more: rest } = splitNav(NAV);
  const close = useCallback(() => setMore(false), []);
  const go = (id) => { setPage(id); setMore(false); };
  const online = (friends?.data || []).filter((f) => f.presence?.type > 0).length;
  return (
    <header className="mr-top" data-tauri-drag-region onDoubleClick={(e) => e.target === e.currentTarget && win?.toggleMaximize()}>
      {canGoBack && <button className="mr-ic mr-back" onClick={back} aria-label={backText} title={backText}><ArrowLeft size={16} /></button>}
      <button className="mr-logo" onClick={() => go("home")} aria-label="Moony home"><Logo size={20} /><span className="mr-title">moony</span></button>
      {!narrow && <nav className="mr-tabs" aria-label="Main">
        {tabs.map((n) => (
          <button key={n.id} data-nav={n.id} className={"mr-tab" + (page === n.id ? " on" : "")} aria-current={page === n.id ? "page" : undefined} onMouseEnter={() => prefetch(n.id)} onFocus={() => prefetch(n.id)} onClick={() => go(n.id)}>{n.label}</button>
        ))}
      </nav>}
      <div className="mr-more-wrap">
        <button className={"mr-ic" + (more ? " on" : "")} data-more-btn aria-label="More pages" aria-haspopup="menu" aria-expanded={more} onClick={() => setMore((o) => !o)}><Ellipsis size={18} /></button>
        <MoreMenu open={more} onClose={close} items={narrow ? NAV : rest} page={page} onPick={go} />
      </div>
      <span className="mr-fill" data-tauri-drag-region />
      <NowPill />
      <Notifications />
      <button className="mr-ic" data-search-btn aria-label="Search" onClick={onSearch}><Search size={17} /></button>
      <button className="mr-pill" data-friends-btn onClick={onFriends} aria-label={`Friends, ${online} online`}><Users size={15} /><b>{online}</b></button>
      {robux != null && <span className="mr-pill static" title="Robux"><Robux size={14} /><b>{robux.toLocaleString()}</b></span>}
      <AccountMenu />
      {win && (
        <div className="mr-win">
          <button onClick={() => win.minimize()} aria-label="Minimize"><Minus size={15} /></button>
          <button onClick={() => win.toggleMaximize()} aria-label={max ? "Restore" : "Maximize"}>{max ? <Copy size={12} style={{ transform: "scaleX(-1)" }} /> : <Square size={12} />}</button>
          <button className="close" onClick={() => (settings.closeToTray && win.hide ? win.hide() : win.close())} aria-label={settings.closeToTray ? "Close to tray" : "Close"}><X size={16} /></button>
        </div>
      )}
    </header>
  );
}
