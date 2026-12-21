import { useEffect, useRef, useState } from "react";
import { BestSetupPrompt } from "../BestSetup";
import { Play, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { cachedCopy } from "../../lib/bridge";
import { cleanName, duration } from "../../lib/format";
import { Img } from "../ui";
import { gameCodes, showCodesInGame } from "../../lib/codes";

// Best art we already have for a game, without a network call.
const artFor = (g, heroArt) => (g?.universeId && cachedCopy("gameMedia", g.universeId)?.[0]) || heroArt || g?.icon || null;

// Play fills the window with the game's art and a progress line until Roblox reports the game is open.
export function LaunchTakeover() {
  const { launching, setLaunching, heroArt } = useApp();
  if (!launching) return null;
  const art = artFor(launching, heroArt);
  return (
    <div className="mr-takeover" key={launching.at} role="status" aria-live="polite">
      {art && <img className="mr-takeover-art" src={art} alt="" />}
      <div className="mr-takeover-body">
        <span className="mr-lbl">Starting Roblox</span>
        <h1 className="mr-title">{cleanName(launching.name || "your game")}</h1>
        <i className="mr-takeover-line" />
        <BestSetupPrompt game={launching} compact />
        <button className="mr-btn2" onClick={() => setLaunching(null)}>Hide</button>
      </div>
    </div>
  );
}

// The small "Now playing" pill in the top bar while Roblox is open.
export function NowPill() {
  const { nowPlaying, openGame } = useApp();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!nowPlaying?.startedAt) return;
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, [nowPlaying?.startedAt]);
  if (!nowPlaying) return null;
  const mins = nowPlaying.startedAt ? Math.floor((Date.now() - nowPlaying.startedAt) / 60000) : null;
  const name = nowPlaying.name ? cleanName(nowPlaying.name) : "Roblox";
  return (
    <button className="mr-pill mr-now" title={`Now playing ${name}`} disabled={!nowPlaying.universeId}
      onClick={() => openGame({ universeId: nowPlaying.universeId, placeId: nowPlaying.placeId, name, icon: nowPlaying.icon })}>
      <i className="mr-live-dot" /><span>{name}</span>{mins != null && <small>{mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`}</small>}
    </button>
  );
}

// When Roblox closes, a card sums up the session: time, game and the friends who were in it.
// When a game starts, its working codes (codes.json + code sites) show in game for 4 minutes. Once per session.
function useCodesInGame(nowPlaying) {
  const { settings } = useApp();
  const shown = useRef(null);
  const on = settings.codesInGame !== false;
  const still = !!settings.reduceMotion;
  useEffect(() => {
    const id = nowPlaying?.universeId;
    if (!on || !id || shown.current === `${id}:${nowPlaying.startedAt}`) return;
    shown.current = `${id}:${nowPlaying.startedAt}`;
    gameCodes(id, nowPlaying.name).then((codes) => { if (codes.length) showCodesInGame({ game: nowPlaying.name, codes, still }); });
  }, [nowPlaying?.universeId, nowPlaying?.startedAt, on]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function SessionRecap() {
  const { nowPlaying, friends, play, launching } = useApp();
  useCodesInGame(nowPlaying);
  const last = useRef(null), seen = useRef(new Map());
  const [recap, setRecap] = useState(null);
  useEffect(() => {
    if (nowPlaying) {
      if (last.current?.startedAt !== nowPlaying.startedAt) seen.current = new Map();
      last.current = nowPlaying;
      setRecap(null);
    } else if (last.current) {
      const s = last.current;
      last.current = null;
      if (s.startedAt && Date.now() - s.startedAt >= 60000) setRecap({ ...s, secs: Math.floor((Date.now() - s.startedAt) / 1000), with: [...seen.current.values()] });
    }
  }, [nowPlaying]);
  // Friends seen in the same server or place while you played.
  useEffect(() => {
    const np = nowPlaying;
    if (!np) return;
    for (const f of friends.data || []) {
      const p = f.presence;
      if (p?.type === 2 && ((np.jobId && p.gameId === np.jobId) || (np.placeId && p.placeId === np.placeId))) seen.current.set(f.id, f.displayName || f.name);
    }
  }, [friends.data, nowPlaying]);
  useEffect(() => { if (launching) setRecap(null); }, [launching]);
  if (!recap) return null;
  const name = recap.name ? cleanName(recap.name) : "Roblox";
  const w = recap.with;
  return (
    <div className="mr-recap" role="dialog" aria-label="Session recap">
      <Img src={recap.icon} className="mr-recap-art" />
      <div className="mr-recap-txt">
        <span className="mr-lbl">Session over</span>
        <b className="mr-recap-time">{duration(recap.secs)}</b>
        <small>in {name}{w.length ? ` · with ${w.slice(0, 2).join(", ")}${w.length > 2 ? ` +${w.length - 2}` : ""}` : ""}</small>
      </div>
      {recap.placeId && <button className="mr-btn" onClick={() => { setRecap(null); play({ placeId: recap.placeId, universeId: recap.universeId, name: recap.name, icon: recap.icon }); }}><Play size={14} fill="currentColor" />Play again</button>}
      <button className="mr-ic" aria-label="Dismiss" onClick={() => setRecap(null)}><X size={15} /></button>
    </div>
  );
}
