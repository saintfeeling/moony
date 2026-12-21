import { useMemo } from "react";
import { History, RotateCcw } from "lucide-react";
import { useApp } from "../lib/store";
import { isDesktop } from "../lib/bridge";
import { ago, cleanName, duration } from "../lib/format";
import { Img } from "./ui";
import "./recent-servers.css";

const place = (r) => (!r ? "" : r.country === "US" ? `${r.region || r.city}, US` : [r.city, r.country].filter(Boolean).join(", "));

/** "Recent servers" side panel: the last servers you were in, with where and how long, and a one-click rejoin. */
export function RecentServersPanel({ limit = 5 }) {
  const { playtime, play, nowPlaying } = useApp();
  const rows = useMemo(() => {
    const log = playtime.sessions || [];
    return (playtime.history || []).slice(0, limit).map((h) => {
      const s = log.find((x) => x.u === h.universeId && Math.abs(x.start - h.at) < 5000);
      return { ...h, game: playtime.games?.[h.universeId] || {}, secs: s ? Math.round((s.end - s.start) / 1000) : 0 };
    });
  }, [playtime, limit]);
  if (!isDesktop) return null;
  return (
    <section className="ln-panel rsx">
      <header className="rsx-head">
        <h2>Recent servers</h2>
        {rows.length > 0 && <span>{rows.length}</span>}
      </header>
      {!rows.length ? (
        <div className="rsx-empty">
          <span className="rsx-empty-ic"><History size={18} /></span>
          <b>No servers yet</b>
          <p>Play a game and the server you were in shows up here, so you can get back into it after a disconnect.</p>
        </div>
      ) : (
        <ul className="rsx-list">
          {rows.map((h) => {
            const here = nowPlaying && h.jobId === nowPlaying.jobId;
            const name = cleanName(h.game.name || "Roblox game");
            const where = place(h.region);
            const game = { universeId: h.universeId, placeId: h.placeId, name: h.game.name || "Roblox game", icon: h.game.icon };
            return (
              <li key={h.jobId} className={"rsx-row" + (here ? " here" : "")}>
                <Img src={h.game.icon} className="rsx-art" />
                <div className="rsx-txt">
                  <b title={name}>{name}</b>
                  <small>
                    {here ? <><i className="rsx-live" />You're in this server</>
                      : <>{[ago(h.at), h.secs >= 60 ? `played ${duration(h.secs)}` : null].filter(Boolean).join(" · ")}{where && <span>{where}</span>}</>}
                  </small>
                </div>
                {!here && (
                  <button className="rsx-go" onClick={() => play(game, { jobId: h.jobId })} title={`Rejoin this ${name} server`} aria-label={`Rejoin this ${name} server`}>
                    <RotateCcw size={13} /><span>Rejoin</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
