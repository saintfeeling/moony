import { Info, Play, Users } from "lucide-react";
import { useApp, useAsync } from "../../lib/store";
import { api, cachedCopy } from "../../lib/bridge";
import { cleanName, compact } from "../../lib/format";
import { Img, Skeleton } from "../ui";
import { Scroller } from "../Scroller";

// Discover like a streaming app: one featured game across the top, then rows that scroll sideways.
export function DiscoverTheatre() {
  const { sorts, play, openGame } = useApp();
  const rows = sorts.data.filter((s) => s.games?.length >= 4);
  const pool = sorts.data.find((s) => s.id === "top-trending")?.games || rows[0]?.games || [];
  // A different featured game each day, from the top of trending.
  const feat = pool.length ? pool[Math.floor(Date.now() / 864e5) % Math.min(5, pool.length)] : null;
  const media = useAsync(() => (feat ? api("gameMedia", feat.universeId).catch(() => []) : []), [feat?.universeId]);
  const art = media.data?.[0] || (feat && cachedCopy("gameMedia", feat.universeId)?.[0]) || feat?.banner || feat?.icon;

  if (!feat) return sorts.status === "loading" ? <div className="dt-feat skeleton" aria-busy /> : null;
  return (
    <div className="dt">
      <section className="dt-feat">
        <Img src={art} className="dt-feat-art" />
        <div className="dt-feat-tx">
          <h2 className="mr-title">{cleanName(feat.name)}</h2>
          <p><Users size={14} /> {compact(feat.playing)} playing now{feat.rating != null ? ` · ${feat.rating}% like it` : ""}</p>
          <div className="dt-feat-btns">
            <button className="mr-btn" onClick={() => play(feat)}><Play size={16} fill="currentColor" />Play</button>
            <button className="mr-btn2" onClick={() => openGame(feat)}><Info size={15} />Details</button>
          </div>
        </div>
      </section>
      {rows.map((s) => (
        <section key={s.id} className="dt-row">
          <h3 className="mr-title">{s.title}</h3>
          <Scroller className="dt-track">
            {s.games.slice(0, 20).map((g) => (
              <button key={g.universeId} className="dt-tile" onClick={() => openGame(g)}>
                <Img src={g.banner || g.icon} />
                <span><b>{cleanName(g.name)}</b><small>{compact(g.playing)} playing</small></span>
              </button>
            ))}
          </Scroller>
        </section>
      ))}
      {sorts.status === "loading" && !rows.length && <Skeleton w="100%" h={160} r={14} />}
    </div>
  );
}
