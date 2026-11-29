import { Flame } from "lucide-react";
import { useApp } from "../lib/store";
import { GameCard } from "./GameCard";

/** A few popular games to start from, shown under empty pages so they aren't a dead end. */
export function PopularShelf({ title = "Popular right now", count = 8 }) {
  const { sorts } = useApp();
  const games = (sorts.data?.find((s) => s.id === "top-playing-now")?.games ?? []).slice(0, count);
  if (!games.length) return null;
  return (
    <section className="popular-shelf">
      <header className="section-head"><h2><Flame size={16} />{title}</h2></header>
      <div className="tile-grid">{games.map((g) => <GameCard key={g.universeId} game={g} />)}</div>
    </section>
  );
}
