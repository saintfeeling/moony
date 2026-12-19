import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Flame, Heart, Play, Server, ThumbsUp, Info, Link } from "lucide-react";
import { isHot } from "../lib/hot";
import { prefetch } from "../lib/pages";
import { useApp } from "../lib/store";
import { ago, cleanName, compact } from "../lib/format";
import { Avatar, Img, Skeleton } from "./ui";
import { api } from "../lib/bridge";

/** The one game card used across Moony: a cover, its name and a live player count. Actions live in the right-click menu. */
const soon = (t) => { const m = Math.max(1, Math.round((t - Date.now()) / 60000)); return m < 60 ? `In ${m}m` : `In ${Math.round(m / 60)}h`; };

export function GameCard({ game }) {
  const { openGame, play, friends, gameEvents } = useApp();
  const ev = gameEvents?.[game.universeId];
  const name = cleanName(game.name);
  const here = friends.data.filter((f) => inGame(f.presence, game, name));
  const [menu, setMenu] = useState(null);
  const [hover, setHover] = useState(false);
  const ref = useRef(null);
  useEffect(() => tiltWatch(ref.current), []);
  return (
    <>
    {menu && <CardMenu at={menu} game={game} onClose={() => setMenu(null)} />}
    <article ref={ref} data-u={game.universeId} className={"gc" + (hover ? " wide" : "")} onMouseEnter={() => { if (performance.now() - scrolledAt < 150) return; prefetch("game"); morph(ref.current, true); setHover(true); }} onMouseLeave={() => { morph(ref.current, false); setHover(false); }}
      onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); }}
      onClick={() => openGame(game)} onDoubleClick={(e) => { e.preventDefault(); play(game); }}
      role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openGame(game)} aria-label={name} title="Click for details, double-click to play">
      <div className="gc-art">
        <Img src={game.icon} alt="" />
        {hover && <Trailer id={game.universeId} />}
        <i className="gc-shine" aria-hidden />
        {isHot(game) && <span className="gc-tag hot" title="Player count is way up today"><Flame size={11} fill="currentColor" />Hot</span>}
        {ev && <span className={"gc-tag ev" + (ev.live ? " live" : "")} title={[ev.title, ev.subtitle].filter(Boolean).join(": ")}><b>{ev.live ? "Live" : soon(ev.start)}</b>{ev.title}</span>}
        {here.length > 0 && <span className="gc-friends" title={here.map((f) => f.displayName).join(", ") + " playing now"}>{here.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={20} alt={f.name} />)}{here.length > 3 && <b>+{here.length - 3}</b>}</span>}
      </div>
      <div className="gc-body">
        <h3 className="gc-title" title={game.name}>{name}</h3>
        <p className="gc-meta">
          {game.playing != null ? <span className="gc-live"><i />{compact(game.playing)}</span> : null}
          {game.playedAt ? <span>{ago(game.playedAt)}</span> : null}
          {game.rating != null && <span className="gc-rate"><ThumbsUp size={11} />{game.rating}%</span>}
        </p>
      </div>
    </article>
    </>
  );
}

// Hover turns the square cover into a 16:9 rectangle at the same height. In a row the card itself grows
// (the .wide class); in a grid it spreads over its neighbours with negative margins, so the layout never moves.
// It grows toward whichever side has room, so cards at the edge of the page stay inside it.
function morph(el, on) {
  const art = el?.querySelector(".gc-art");
  if (!art || el.closest(".tile-grid.list")) return;
  clearTimeout(art._t);
  art.style.height = art.offsetHeight + "px";
  if (!on) art._t = setTimeout(() => { art.style.height = ""; }, 420); // back to a plain square, so window resizes still fit
  if (el.closest(".gc-row")) return;
  if (!on) { el.style.marginLeft = el.style.marginRight = ""; return; }
  const extra = Math.round(art.offsetHeight * 16 / 9 - art.offsetWidth);
  const r = el.getBoundingClientRect(), box = (el.closest(".scroller") || el.closest("main") || document.body).getBoundingClientRect(); // a scrolling row clips at its own edges
  const roomL = Math.max(0, r.left - box.left - 4), roomR = Math.max(0, box.right - r.right - 4);
  const left = Math.min(roomL, Math.max(extra / 2, extra - roomR)), right = Math.min(roomR, extra - left);
  el.style.marginLeft = -left + "px"; el.style.marginRight = -right + "px";
}

const media = new Map(), want = new Set();
let batch = 0;
// Cards that scroll into view ask for their screenshots together; images are decoded right away so hover shows them instantly.
function preload(id) {
  if (!id || media.has(id) || want.has(id)) return;
  want.add(id);
  clearTimeout(batch);
  batch = setTimeout(() => {
    const ids = [...want].slice(0, 50); ids.forEach((x) => want.delete(x));
    api("gameMediaMany", ids).then((m) => {
      for (const x of ids) { const v = (m?.[x] || []).slice(0, 5); media.set(x, v); v.slice(0, 2).forEach((u) => { new Image().src = u; }); window.dispatchEvent(new CustomEvent("gc-media", { detail: x })); }
    }).catch(() => ids.forEach((x) => media.delete(x)));
    if (want.size) preload([...want][0]);
  }, 120);
}

// Hovering a card plays its screenshots like a short muted trailer, starting with the first one right away.
function Trailer({ id }) {
  const [shots, setShots] = useState(media.get(id) || null);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (shots) return;
    const got = (e) => e.detail === id && setShots(media.get(id));
    window.addEventListener("gc-media", got);
    if (!want.has(id)) api("gameMedia", id).then((l) => { const v = (l || []).slice(0, 5); media.set(id, v); setShots(v); }).catch(() => {});
    return () => window.removeEventListener("gc-media", got);
  }, [id, shots]);
  useEffect(() => {
    if (!shots || shots.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % shots.length), 1600);
    return () => clearInterval(t);
  }, [shots]);
  if (!shots?.length) return null;
  return <div className="gc-trailer" aria-hidden>{shots.map((u, n) => <img key={n} src={u} alt="" className={n === i ? "on" : ""} decoding="async" />)}</div>;
}

// Cards sit straight; the watcher only preloads the art of cards about to come on screen.
const live = new Set();
let io = null, raf = 0;
function frame() { raf = 0; }
// While the page scrolls, the pointer sliding over cards shouldn't start the widening and previews mid-scroll.
let scrolledAt = 0;
const queue = (e) => {
  if (e?.type === "scroll") scrolledAt = performance.now();
  if (!raf && live.size) raf = requestAnimationFrame(frame);
};
function tiltWatch(el) {
  if (!el || document.querySelector(".frame.reduce-motion, .frame.lite")) return;
  if (!io) {
    io = new IntersectionObserver((list) => { for (const e of list) { if (e.isIntersecting) { live.add(e.target); preload(Number(e.target.dataset.u)); } else live.delete(e.target); } queue(); }, { rootMargin: "60px" });
    window.addEventListener("scroll", queue, { capture: true, passive: true });
    window.addEventListener("resize", queue, { passive: true });
  }
  io.observe(el);
  return () => { io.unobserve(el); live.delete(el); };
}

/** A friend is in this game right now (Roblox may hide the ids, so the game name is the last resort). */
export const inGame = (p, g, name) => p?.type === 2 && ((g.placeId && (Number(p.placeId) === Number(g.placeId) || Number(p.rootPlaceId) === Number(g.placeId))) || (p.universeId && Number(p.universeId) === Number(g.universeId)) || (!!p.lastLocation && cleanName(p.lastLocation) === name));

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
    <div className="gc" aria-hidden>
      <div className="gc-art"><Skeleton w="100%" h="100%" r={14} /></div>
      <Skeleton w="80%" h={13} style={{ marginTop: 12 }} />
      <Skeleton w="45%" h={11} style={{ marginTop: 7 }} />
    </div>
  );
}

