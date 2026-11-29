import { Flame, Heart, Play, Server, ThumbsUp, Users } from "lucide-react";
import { isHot } from "../lib/hot";
import { useApp } from "../lib/store";
import { ago, cleanName, compact } from "../lib/format";
import { Img, Skeleton } from "./ui";

/** The one game card used across Moony: a rounded cover leaned back toward the viewer, like the Moony Tweaks library. */
export function GameCard({ game }) {
  const { openGame, play, isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite(game.universeId);
  const name = cleanName(game.name);
  return (
    <article className="gcard" onClick={() => openGame(game)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && openGame(game)} aria-label={name}>
      <div className="gcard-art">
        <Img src={game.icon} alt="" />
        {game.playing != null && <span className="gcard-live"><i />{compact(game.playing)}</span>}
        {isHot(game) && <span className="gcard-hot" title="Player count is way up today"><Flame size={11} fill="currentColor" />Hot</span>}
        <button className={"gcard-fav" + (fav ? " on" : "")} aria-label={fav ? "Remove from favorites" : "Add to favorites"} aria-pressed={fav}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(game); }}><Heart size={14} fill={fav ? "currentColor" : "none"} /></button>
        <div className="gcard-actions">
          <button className="btn primary sm" onClick={(e) => { e.stopPropagation(); play(game); }}><Play size={13} fill="currentColor" /> Play</button>
          <button className="btn secondary sm" onClick={(e) => { e.stopPropagation(); openGame({ ...game, tab: "servers" }); }}><Server size={13} /> Servers</button>
        </div>
      </div>
      <h3 className="gcard-title" title={game.name}>{name}</h3>
      <p className="gcard-meta">
        {game.playedAt ? <span>Played {ago(game.playedAt)}</span> : game.creator ? <span className="gcard-by">{game.creator}</span> : null}
        {game.rating != null && <span><ThumbsUp size={12} /> {game.rating}%</span>}
        {!game.playedAt && !game.creator && game.playing != null && <span><Users size={12} /> {compact(game.playing)}</span>}
      </p>
    </article>
  );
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

// Older names kept so every page that shows games gets the new card.
export const GameTile = GameCard;
export const GameWide = GameCard;
export const GameTileSkeleton = GameCardSkeleton;
export const GameWideSkeleton = GameCardSkeleton;
