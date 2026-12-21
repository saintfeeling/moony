import { Compass, Heart } from "lucide-react";
import { useApp } from "../lib/store";
import { ago, cleanName, compact, duration } from "../lib/format";
import { GameCard } from "../components/GameCard";
import { Empty, Img } from "../components/ui";
import { PopularShelf } from "../components/PopularShelf";
import { LnPage, LnPanel, LnRow } from "../components/LnPage";
import { ViewToggle } from "./Library";

export default function Favorites() {
  const { favorites, recent, setRecent, setPage, settings, openGame, playtime } = useApp();
  const grid = "ln-grid tile-grid" + (settings.libView === "list" ? " list" : "");
  const live = favorites.reduce((n, g) => n + (g.playing || 0), 0);
  const hours = favorites.reduce((n, g) => n + (playtime.games?.[g.universeId]?.seconds || 0), 0);
  return (
    <LnPage title="Favorites" sub="Games you've saved for quick launching. Saved on this computer." className="favorites"
      actions={favorites.length > 0 && <ViewToggle />}
      side={<>
        <LnPanel title="Your favorites">
          <div className="ln-stat-grid">
            <div className="ln-stat"><b>{favorites.length}</b><small>saved</small></div>
            <div className="ln-stat"><b>{compact(live)}</b><small>playing them now</small></div>
            <div className="ln-stat"><b>{duration(hours) || "0m"}</b><small>you've played</small></div>
            <div className="ln-stat"><b>{recent.length}</b><small>played recently</small></div>
          </div>
        </LnPanel>
        <LnPanel title="Recently played" link={recent.length ? "Clear" : null} onLink={() => setRecent([])}>
          {recent.length ? recent.slice(0, 8).map((g) => <LnRow key={g.universeId} icon={<Img src={g.icon} />} title={cleanName(g.name)} detail={g.playedAt ? `Played ${ago(g.playedAt)}` : "Played recently"} onClick={() => openGame(g)} />)
            : <p className="ln-note">Games you launch show up here.</p>}
        </LnPanel>
      </>}>
      {favorites.length === 0 ? (
        <><Empty icon={Heart} title="No favorites yet" text="Tap the heart on any game to keep it here."
          action={<button className="btn primary" onClick={() => setPage("discover")}><Compass size={15} /> Browse games</button>} /><PopularShelf title="Start with these" /></>
      ) : (
        <div className={grid}>{favorites.map((g) => <GameCard key={g.universeId} game={g} />)}</div>
      )}
      {recent.length > 0 && favorites.length > 0 && (
        <LnPanel title="Jump back in" link="Clear history" onLink={() => setRecent([])}>
          <div className={grid}>{recent.slice(0, 12).map((g) => <GameCard key={g.universeId} game={g} />)}</div>
        </LnPanel>
      )}
    </LnPage>
  );
}
