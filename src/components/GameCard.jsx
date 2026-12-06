import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Flame, Heart, Play, Server, ThumbsUp, Users, Info, Link } from "lucide-react";
import { isHot } from "../lib/hot";
import { prefetch } from "../lib/pages";
import { useApp } from "../lib/store";
import { ago, cleanName, compact } from "../lib/format";
import { Avatar, Img, Skeleton, Odo } from "./ui";

/** The one game card used across Moony: a rounded cover leaned back toward the viewer, like the Moony Tweaks library. */
export function GameCard({ game }) {
  const { openGame, play, isFavorite, toggleFavorite, friends } = useApp();
  const fav = isFavorite(game.universeId);
  const name = cleanName(game.name);
  const here = friends.data.filter((f) => inGame(f.presence, game, name));
  const [menu, setMenu] = useState(null);
  return (
    <>
    {menu && <CardMenu at={menu} game={game} onClose={() => setMenu(null)} />}
    <article className="gcard" onMouseEnter={() => prefetch("game")} onMouseMove={tilt} onMouseLeave={untilt} onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); }} onClick={() => openGame(game)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openGame(game)} aria-label={name}>
      <div className="gcard-art">
        <Img src={game.icon} alt="" />
        {game.playing != null && <span className="gcard-live"><i /><Odo value={compact(game.playing)} /></span>}
        {here.length > 0 && <span className="gcard-friends" title={here.map((f) => f.displayName).join(", ") + " playing now"}>{here.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={22} alt={f.name} />)}{here.length > 3 && <b>+{here.length - 3}</b>}</span>}
        {isHot(game) && <span className="gcard-hot" title="Player count is way up today"><Flame size={11} fill="currentColor" />Hot</span>}
        <button className={"gcard-fav" + (fav ? " on" : "")} aria-label={fav ? "Remove from favorites" : "Add to favorites"} aria-pressed={fav}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(game); }}><Heart size={14} fill={fav ? "currentColor" : "none"} /></button>
        <button className="gcard-play" aria-label={`Play ${name}`} title="Play" onClick={(e) => { e.stopPropagation(); play(game); }}><Play size={15} fill="currentColor" /><span>Play</span></button>
        <button className="gcard-srv" aria-label={`Servers for ${name}`} title="Servers" onClick={(e) => { e.stopPropagation(); openGame({ ...game, tab: "servers" }); }}><Server size={14} /><span>Servers</span></button>
      </div>
      <h3 className="gcard-title" title={game.name}>{name}</h3>
      <p className="gcard-meta">
        {game.playedAt ? <span>Played {ago(game.playedAt)}</span> : game.creator ? <span className="gcard-by">{game.creator}</span> : null}
        {game.rating != null && <span><ThumbsUp size={12} /> {game.rating}%</span>}
        {!game.playedAt && !game.creator && game.playing != null && <span><Users size={12} /> {compact(game.playing)}</span>}
      </p>
    </article>
    </>
  );
}

/** A friend is in this game right now (Roblox may hide the ids, so the game name is the last resort). */
const inGame = (p, g, name) => p?.type === 2 && ((g.placeId && (Number(p.placeId) === Number(g.placeId) || Number(p.rootPlaceId) === Number(g.placeId))) || (p.universeId && Number(p.universeId) === Number(g.universeId)) || (!!p.lastLocation && cleanName(p.lastLocation) === name));

// Cards lean slightly toward the cursor.
function tilt(e) {
  if (document.querySelector(".frame.reduce-motion")) return;
  const art = e.currentTarget.querySelector(".gcard-art"); if (!art) return;
  const r = art.getBoundingClientRect();
  art.style.setProperty("--tx", (((e.clientX - r.left) / r.width - 0.5) * 8).toFixed(2) + "deg");
  art.style.setProperty("--ty", (((e.clientY - r.top) / r.height - 0.5) * -8).toFixed(2) + "deg");
}
function untilt(e) { const art = e.currentTarget.querySelector(".gcard-art"); art?.style.removeProperty("--tx"); art?.style.removeProperty("--ty"); }

function CardMenu({ at, game, onClose }) {
  const { play, openGame, isFavorite, toggleFavorite, toast } = useApp();
  const ref = useRef(null);
  useEffect(() => {
    const off = (e) => !ref.current?.contains(e.target) && onClose();
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("mousedown", off); window.addEventListener("keydown", esc); window.addEventListener("scroll", onClose, true);
    ref.current?.querySelector("button")?.focus();
    return () => { window.removeEventListener("mousedown", off); window.removeEventListener("keydown", esc); window.removeEventListener("scroll", onClose, true); };
  }, [onClose]);
  const fav = isFavorite(game.universeId);
  const run = (fn) => () => { fn(); onClose(); };
  const host = document.querySelector(".frame") || document.body;
  const x = Math.min(at.x, innerWidth - 210), y = Math.min(at.y, innerHeight - 190);
  return createPortal(
    <div className="card-menu" role="menu" ref={ref} style={{ left: x, top: y }}>
      <button role="menuitem" onClick={run(() => play(game))}><Play size={14} fill="currentColor" /> Play</button>
      <button role="menuitem" onClick={run(() => openGame({ ...game, tab: "servers" }))}><Server size={14} /> Servers</button>
      <button role="menuitem" onClick={run(() => openGame(game))}><Info size={14} /> Details</button>
      <button role="menuitem" onClick={run(() => toggleFavorite(game))}><Heart size={14} fill={fav ? "currentColor" : "none"} /> {fav ? "Remove favorite" : "Favorite"}</button>
      <button role="menuitem" onClick={run(() => navigator.clipboard?.writeText(`https://www.roblox.com/games/${game.placeId || ""}`).then(() => toast("Link copied")))} disabled={!game.placeId}><Link size={14} /> Copy link</button>
    </div>, host);
}

export function GameCardSkeleton() {
  return (
    <div className="gcard" aria-hidden>
      <div className="gcard-art"><Skeleton w="100%" h="100%" r={18} /></div>
      <Skeleton w="80%" h={13} style={{ marginTop: 12 }} />
      <Skeleton w="45%" h={11} style={{ marginTop: 7 }} />
    </div>
  );
}

