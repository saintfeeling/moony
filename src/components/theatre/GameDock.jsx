import { Plus } from "lucide-react";
import { useApp } from "../../lib/store";
import { cleanName } from "../../lib/format";
import { Img } from "../ui";

// "Your games" row along the bottom of Home: square tiles, a ring on the selected one, and a + tile to Discover.
export function GameDock({ games, selectedId, onSelect }) {
  const { setPage } = useApp();
  return (
    <nav className="mr-dock" aria-label="Your games">
      <div className="mr-lbl">Your games</div>
      <div className="mr-dock-row">
        {games.map((g) => (
          <button key={g.universeId} className={"mr-tile" + (g.universeId === selectedId ? " on" : "")} aria-pressed={g.universeId === selectedId}
            onClick={() => onSelect(g)} title={cleanName(g.name)} aria-label={cleanName(g.name)}>
            <Img src={g.icon} alt="" />
          </button>
        ))}
        <button className="mr-tile add" onClick={() => setPage("discover")} aria-label="Find more games" title="Find more games"><Plus size={24} /></button>
      </div>
    </nav>
  );
}
