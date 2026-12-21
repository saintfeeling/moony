import { useMemo, useState } from "react";
import { Heart, Play, Server, ThumbsUp, Users } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, compact } from "../lib/format";
import { ErrorState, Img, Skeleton } from "../components/ui";
import { LnPage, LnPanel, LnRow } from "../components/LnPage";

const topGenre = (games) => { const n = {}; for (const g of games) if (g.genre) n[g.genre] = (n[g.genre] || 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || "Mixed"; };

const CHARTS = [
  { id: "top-playing-now", label: "Most playing" },
  { id: "top-trending", label: "Trending" },
  { id: "up-and-coming", label: "Up and coming" },
  { id: "top-revisited", label: "Top revisited" },
  { id: "fun-with-friends", label: "With friends" },
];

// Each chart remembers yesterday's ranks on this PC, so rows can show how far a game moved.
const RANKS_KEY = "moony:chartRanks";
function useRankMoves(chart, games) {
  return useMemo(() => {
    if (!games.length) return {};
    const today = new Date().toDateString();
    let all = {};
    try { all = JSON.parse(localStorage.getItem(RANKS_KEY)) || {}; } catch { /* starts fresh */ }
    let entry = all[chart];
    const now = Object.fromEntries(games.map((g, i) => [g.universeId, i + 1]));
    if (!entry || entry.date !== today) entry = { date: today, prev: entry?.ranks || null, ranks: now };
    else entry = { ...entry, ranks: now };
    all[chart] = entry;
    try { localStorage.setItem(RANKS_KEY, JSON.stringify(all)); } catch { /* not saved, still shows */ }
    return entry.prev || {};
  }, [chart, games]);
}

export default function Charts() {
  const { sorts, loadSorts, play, openGame, isFavorite, toggleFavorite } = useApp();
  const [chart, setChart] = useState(CHARTS[0].id);
  const games = useMemo(() => sorts.data.find((s) => s.id === chart)?.games ?? [], [sorts.data, chart]);
  const prev = useRankMoves(chart, games);
  const hasPrev = Object.keys(prev).length > 0;

  return (
    <LnPage title="Charts" sub="Live rankings from Roblox, updated every time you open Moony." className="charts"
      tabs={<div className="underline-tabs">{CHARTS.map((c) => <button key={c.id} className={chart === c.id ? "on" : ""} onClick={() => setChart(c.id)}>{c.label}</button>)}</div>}
      side={games.length > 0 && <>
        <LnPanel title="This chart">
          <div className="ln-stat-grid">
            <div className="ln-stat"><b>{compact(games.reduce((n, g) => n + (g.playing || 0), 0))}</b><small>playing all of these</small></div>
            <div className="ln-stat"><b>{Math.round(games.reduce((n, g) => n + (g.rating || 0), 0) / games.length)}%</b><small>average rating</small></div>
            <div className="ln-stat"><b>{games.length}</b><small>games ranked</small></div>
            <div className="ln-stat"><b className="ellipsis">{topGenre(games)}</b><small>top genre</small></div>
          </div>
        </LnPanel>
        <LnPanel title={hasPrev ? "Climbing since yesterday" : "Best rated"}>
          {(hasPrev ? games.map((g, i) => ({ g, d: prev[g.universeId] ? prev[g.universeId] - (i + 1) : 99 })).filter((x) => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 6)
            : [...games].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6).map((g) => ({ g }))).map(({ g, d }) => (
            <LnRow key={g.universeId} icon={<Img src={g.icon} />} title={cleanName(g.name)} detail={d == null ? `${g.rating}% liked` : d === 99 ? "New on the chart" : `Up ${d} places`} onClick={() => openGame(g)} />
          ))}
        </LnPanel>
      </>}>
      {sorts.status === "error" ? <ErrorState message={sorts.error} onRetry={loadSorts} /> : (
        <>
        {sorts.status !== "loading" && games.length >= 3 && (
          <div className="chart-podium" key={"p" + chart}>
            {games.slice(0, 3).map((g, i) => (
              <div className={"podium p" + (i + 1)} key={g.universeId} role="button" tabIndex={0} onClick={() => openGame(g)} onKeyDown={(e) => e.key === "Enter" && openGame(g)}>
                <Img src={g.icon} className="podium-art" />
                <span className="podium-rank">{i + 1}</span>
                <div className="podium-body">
                  <b>{cleanName(g.name)}</b>
                  <small><Users size={12} /> {compact(g.playing)} playing{g.rating != null ? ` · ${g.rating}%` : ""}</small>
                  <button className="podium-play" onClick={(e) => { e.stopPropagation(); play(g); }}><Play size={12} fill="currentColor" /> Play</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="chart-list" key={chart}>
          {sorts.status === "loading"
            ? Array.from({ length: 10 }, (_, i) => <div className="chart-row" key={i}><Skeleton w={20} h={14} /><Skeleton w={52} h={52} r={11} /><div className="grow"><Skeleton w="40%" h={12} /><Skeleton w="25%" h={10} style={{ marginTop: 7 }} /></div></div>)
            : games.map((g, i) => i < 3 && games.length >= 3 ? null : (() => {
              const fav = isFavorite(g.universeId);
              return (
                <div className="chart-row" key={g.universeId} style={{ animationDelay: `${Math.min(i, 15) * 22}ms` }} onClick={() => openGame(g)}>
                  <span className={"rank" + (i < 3 ? " top" : "")}>{i + 1}{hasPrev && (() => { const was = prev[g.universeId]; if (!was) return <em className="move new">New</em>; const d = was - (i + 1); return d ? <em className={"move " + (d > 0 ? "up" : "down")}>{d > 0 ? "▲" : "▼"}{Math.abs(d)}</em> : null; })()}</span>
                  <Img src={g.icon} className="chart-art" />
                  <div className="grow chart-info">
                    <b title={g.name}>{cleanName(g.name)}</b>
                    <small>{[g.creator && `by ${g.creator}`, g.genre].filter(Boolean).join(" · ")}</small>
                  </div>
                  <span className="chart-stat"><Users size={13} /> {compact(g.playing)}</span>
                  <span className="chart-stat"><ThumbsUp size={13} /> {g.rating != null ? g.rating + "%" : "—"}</span>
                  <div className="chart-actions" onClick={(e) => e.stopPropagation()}>
                    <button className={"btn ghost sm icon-only" + (fav ? " fav-on" : "")} aria-label="Favorite" onClick={() => toggleFavorite(g)}><Heart size={14} fill={fav ? "currentColor" : "none"} /></button>
                    <button className="btn ghost sm icon-only" aria-label="Servers" title="Servers" onClick={() => openGame({ ...g, tab: "servers" })}><Server size={14} /></button>
                    <button className="btn primary sm" onClick={() => play(g)}><Play size={12} fill="currentColor" /> Play</button>
                  </div>
                </div>
              );
            })())}
        </div>
        </>
      )}
    </LnPage>
  );
}
