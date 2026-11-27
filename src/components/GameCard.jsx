import { Heart, History, Play, ThumbsUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { ago, cleanName, compact } from "../lib/format";
import { Img, Skeleton } from "./ui";

// Tilt the card toward the pointer. Writes CSS variables straight to the element so moving the mouse never re-renders React.
const tilt = (e) => {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  el.style.setProperty("--ry", `${(x * 10).toFixed(2)}deg`);
  el.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
  el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(1)}%`);
  el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(1)}%`);
};
const untilt = (e) => { for (const k of ["--rx", "--ry"]) e.currentTarget.style.removeProperty(k); };

/** The one game card used across Moony: big art, badges, title and stats inside, tilts toward you on hover. */
export function GameCard({ game }) {
  const { openGame, play, isFavorite, toggleFavorite, settings } = useApp();
  const fav = isFavorite(game.universeId);
  const motion = settings.reduceMotion ? {} : { onPointerMove: tilt, onPointerLeave: untilt };
  return (
    <article className="gcard" {...motion} onClick={() => openGame(game)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openGame(game)} aria-label={cleanName(game.name)}>
      <div className="gcard-art">
        <Img src={game.banner || game.icon} alt="" />
        <span className="gcard-glare" aria-hidden />
        <span className="gcard-badge left">
          {game.playedAt ? <><History size={12} /> {ago(game.playedAt)}</> : game.playing != null ? <><i className="gcard-live" /> {compact(game.playing)} playing</> : <><Users size={12} /> Roblox</>}
        </span>
        <button className={"gcard-badge right fav" + (fav ? " on" : "")} aria-label={fav ? "Remove from favorites" : "Add to favorites"} aria-pressed={fav}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(game); }}><Heart size={13} fill={fav ? "currentColor" : "none"} /></button>
        <button className="gcard-play" aria-label={`Play ${cleanName(game.name)}`} onClick={(e) => { e.stopPropagation(); play(game); }}><Play size={18} fill="currentColor" /></button>
        {(game.genre || game.icon) && (
          <span className="gcard-chip"><Img src={game.icon} alt="" />{game.genre || "Game"}</span>
        )}
      </div>
      <h3 className="gcard-title" title={game.name}>{cleanName(game.name)}</h3>
      <footer className="gcard-foot">
        <span className="gcard-by">{game.creator ? <>by <b>{game.creator}</b></> : <span className="muted-text">Roblox game</span>}</span>
        <span className="gcard-stats">
          {game.playing != null && <span title="Playing now"><Users size={13} /> {compact(game.playing)}</span>}
          {game.rating != null && <span title="Rating"><ThumbsUp size={13} /> {game.rating}%</span>}
        </span>
      </footer>
    </article>
  );
}

export function GameCardSkeleton() {
  return (
    <div className="gcard skeleton-card" aria-hidden>
      <Skeleton w="100%" h="auto" r={14} style={{ aspectRatio: "16 / 9" }} />
      <Skeleton w="85%" h={14} style={{ marginTop: 14 }} />
      <Skeleton w="55%" h={14} style={{ marginTop: 8 }} />
      <Skeleton w="40%" h={11} style={{ marginTop: 16 }} />
    </div>
  );
}

// Older names kept so every page that shows games gets the new card.
export const GameTile = GameCard;
export const GameWide = GameCard;
export const GameTileSkeleton = GameCardSkeleton;
export const GameWideSkeleton = GameCardSkeleton;
