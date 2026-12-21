import { useEffect, useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import { useApp } from "../lib/store";
import { api } from "../lib/bridge";
import { cleanName, compact } from "../lib/format";
import { TWISTS, rankTwist, twistQueries } from "../lib/likethis";
import { Img, Skeleton } from "./ui";
import "./likethis.css";

// Real candidates for one twist on one game: its genre's games plus the twist searches, then (for "newer") creation dates.
async function findTwist(base, twist, friendsIn) {
  const lists = await Promise.all([
    base.genre ? api("genreGames", base.genre).catch(() => []) : [],
    ...twistQueries(base, twist).map((q) => api("searchMany", q, 1).catch(() => [])),
  ]);
  let pool = lists.flat();
  if (twist.newer) {
    const seen = new Set();
    const top = pool.filter((g) => g.rating >= 70 && !seen.has(g.universeId) && seen.add(g.universeId)).sort((a, b) => (b.playing || 0) - (a.playing || 0)).slice(0, 18);
    pool = (await Promise.all(top.map((g) => api("gameDetails", g.universeId).then((d) => ({ ...g, created: d.created }), () => null)))).filter(Boolean);
  }
  return rankTwist(pool, base, twist, { friendsIn });
}

/** "Like this but…": a game (given, or picked from yours) plus a twist chip, answered with real Roblox games. */
export function LikeThisBut({ base: given, pickFrom = [], title = "Like this but…" }) {
  const { openGame, friends } = useApp();
  const choices = useMemo(() => {
    const seen = new Set();
    return pickFrom.filter((g) => g?.universeId && !seen.has(g.universeId) && seen.add(g.universeId)).slice(0, 8);
  }, [pickFrom]);
  const [pickedId, setPickedId] = useState(null);
  const base = given || choices.find((g) => g.universeId === pickedId) || choices[0] || null;
  const [twist, setTwist] = useState(null);
  const [res, setRes] = useState({ status: "idle", data: [] });
  const friendsIn = useMemo(() => {
    const m = {};
    for (const f of friends?.data || []) { const u = f.presence?.type === 2 ? f.presence.universeId : null; if (u) m[u] = (m[u] || 0) + 1; }
    return m;
  }, [friends?.data]);

  useEffect(() => {
    if (!twist || !base?.universeId) return;
    let live = true;
    setRes({ status: "loading", data: [] });
    // A picked game from the list may lack its genre; fetch details first so the twist has something to work from.
    (base.genre ? Promise.resolve(base) : api("gameDetails", base.universeId).then((d) => ({ ...base, ...d }), () => base))
      .then((b) => findTwist(b, twist, friendsIn))
      .then((data) => live && setRes({ status: "ready", data }), () => live && setRes({ status: "error", data: [] }));
    return () => { live = false; };
  }, [twist, base?.universeId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!base) return null;
  const name = cleanName(base.name || "this");
  return (
    <section className="ltb" aria-label="Like this but">
      <header className="ltb-head">
        <h4><Shuffle size={15} /> {title}</h4>
        {!given && <small>Pick a game you like, then how it should be different.</small>}
      </header>
      {!given && choices.length > 1 && (
        <div className="ltb-picks" role="radiogroup" aria-label="Game to start from">
          {choices.map((g) => (
            <button key={g.universeId} role="radio" aria-checked={g.universeId === base.universeId} className={g.universeId === base.universeId ? "on" : ""} onClick={() => { setPickedId(g.universeId); setRes({ status: "idle", data: [] }); setTwist(null); }} title={cleanName(g.name)}>
              <Img src={g.icon} /><span>{cleanName(g.name)}</span>
            </button>
          ))}
        </div>
      )}
      <div className="ltb-chips" role="radiogroup" aria-label={`Like ${name} but`}>
        <span className="ltb-lead">{name}</span>
        {TWISTS.map((t) => <button key={t.id} role="radio" aria-checked={twist?.id === t.id} className={twist?.id === t.id ? "on" : ""} onClick={() => setTwist(t)}>{t.label}</button>)}
      </div>
      {twist && (
        res.status === "loading" ? <div className="ltb-row">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} h={150} r={14} />)}</div>
          : res.data.length ? (
            <div className="ltb-row">
              {res.data.map((g) => (
                <button key={g.universeId} className="ltb-card" onClick={() => openGame(g)}>
                  <Img src={g.banner || g.icon} className="ltb-art" />
                  <span className="ltb-tx"><b>{cleanName(g.name)}</b><small>{compact(g.playing)} playing · {g.rating}% like it{friendsIn[g.universeId] ? ` · ${friendsIn[g.universeId]} friend${friendsIn[g.universeId] > 1 ? "s" : ""} here` : ""}</small></span>
                </button>
              ))}
            </div>
          ) : <p className="ltb-empty">{res.status === "error" ? "Roblox didn't answer. Try again in a moment." : `Nothing well-liked fits "${twist.label}" for ${name} right now. Try another twist.`}</p>
      )}
    </section>
  );
}
