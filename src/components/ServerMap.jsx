import { useEffect, useMemo, useState } from "react";
import { Loader2, LogIn, MapPin } from "lucide-react";
import { useApp } from "../lib/store";
import { auth } from "../lib/bridge";
import { H, W, landDots, locate, project } from "../lib/worldmap";

// Shared with the server cards, so a server is only looked up once.
export const regionCache = new Map();
const LAND = landDots();
const MAX = 24;
const glow = (p) => (p == null ? 0.35 : p < 60 ? 1 : p < 120 ? 0.75 : p < 180 ? 0.5 : 0.3);
const best = (servers) => servers.filter((s) => s.playing < s.max).sort((a, b) => (a.ping ?? 9e9) - (b.ping ?? 9e9))[0];

// Servers as dots on a world map: size is players, brightness is ping, click to join the best one there.
export function ServerMap({ game, list, join, joining }) {
  const { launchAs } = useApp();
  const canLocate = !!(launchAs && auth?.region);
  const [tick, setTick] = useState(0);
  const [pick, setPick] = useState(null);
  const todo = useMemo(() => [...list].sort((a, b) => b.playing - a.playing).slice(0, MAX), [list]);
  const pending = todo.filter((s) => !regionCache.has(s.id)).length;

  useEffect(() => {
    if (!canLocate) return;
    let live = true;
    const queue = todo.filter((s) => !regionCache.has(s.id));
    const worker = async () => {
      while (live && queue.length) {
        const s = queue.shift();
        const v = await auth.region(launchAs.id, game.placeId, s.id).then((region) => (region ? { region } : { error: "Unknown" })).catch(() => ({ error: "Unknown" }));
        regionCache.set(s.id, v);
        if (live) setTick((t) => t + 1);
      }
    };
    Promise.all([worker(), worker(), worker()]);
    return () => { live = false; };
  }, [todo, canLocate, launchAs?.id, game.placeId]);

  const { groups, unplaced } = useMemo(() => {
    const m = new Map();
    let unplaced = 0;
    for (const s of todo) {
      const r = regionCache.get(s.id)?.region;
      const at = locate(r);
      if (!at) { if (regionCache.has(s.id)) unplaced++; continue; }
      const key = at.join();
      const g = m.get(key) || { key, at, label: r.city || r.region || r.country, servers: [] };
      g.servers.push(s); m.set(key, g);
    }
    const groups = [...m.values()].map((g) => {
      const pings = g.servers.map((s) => s.ping).filter((p) => p != null);
      return { ...g, players: g.servers.reduce((n, s) => n + s.playing, 0), ping: pings.length ? Math.min(...pings) : null };
    });
    return { groups, unplaced };
  }, [todo, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const sel = groups.find((g) => g.key === pick) || null;
  const target = sel && best(sel.servers);

  if (!canLocate) return (
    <div className="smap smap-off">
      <MapPin size={20} />
      <div><b>Sign in to see the map</b><p>Roblox only tells signed-in players where a server is. Add an account in Accounts, then come back.</p></div>
    </div>
  );

  return (
    <div className="smap">
      <svg className="smap-svg" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Server map">
        {LAND.map(([x, y]) => <circle key={x + "," + y} cx={x + 0.5} cy={y + 0.5} r=".26" className="smap-land" />)}
        {groups.map((g) => {
          const [x, y] = project(...g.at);
          const r = Math.min(1.9, 0.6 + Math.sqrt(g.players) * 0.1);
          return (
            <g key={g.key} className={"smap-dot" + (pick === g.key ? " on" : "")} role="button" tabIndex={0} aria-label={`${g.label}: ${g.servers.length} servers, ${g.players} players`}
              onClick={() => setPick(g.key)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(g.key); } }}>
              <circle cx={x} cy={y} r={r + 0.9} className="smap-halo" />
              <circle cx={x} cy={y} r={r} style={{ opacity: glow(g.ping) }} />
            </g>
          );
        })}
      </svg>
      <div className="smap-foot">
        {sel ? (
          <>
            <div className="grow"><b>{sel.label}</b><small>{sel.servers.length} {sel.servers.length === 1 ? "server" : "servers"} · {sel.players.toLocaleString()} players{sel.ping != null ? ` · best ${sel.ping} ms` : ""}</small></div>
            <button className="btn primary sm" disabled={!target} onClick={() => join(target.id)}>{joining === target?.id ? "Launching…" : target ? <><LogIn size={13} /> Join best server here</> : "All full"}</button>
          </>
        ) : (
          <div className="grow"><b>{pending ? <><Loader2 size={13} className="spin" /> Finding servers… {todo.length - pending} of {todo.length}</> : groups.length ? "Pick a dot to join a server there" : "No servers could be placed"}</b>
            <small>Bigger dots have more players. Brighter dots have better ping.{unplaced ? ` ${unplaced} couldn't be placed.` : ""}{list.length > MAX ? ` Showing the ${MAX} busiest servers.` : ""}</small></div>
        )}
      </div>
    </div>
  );
}
