import { useEffect, useRef, useState } from "react";
import { useApp } from "../lib/store";
import { activePalette, seasonFor } from "../lib/themes";
import { duration } from "../lib/format";
import { api } from "../lib/bridge";
import { propFor } from "../lib/genre";
import { Momo } from "./Momo";

const GREET = { christmas: "Merry Christmas! I found a hat.", newyear: "Happy New Year! Party hat on.", valentine: "Happy Valentine's! Sending hearts.", halloween: "Happy Halloween! Spooky hat time." };

// Momo pops up in the corner with a line when something happens: a game starts or ends, a long session, a new theme, a holiday.
export function MomoBuddy() {
  const { settings, nowPlaying, friends } = useApp();
  const [say, setSay] = useState(null);
  const timer = useRef(0);
  const show = (pose, text, prop = null, buddy = null) => { clearTimeout(timer.current); setSay({ pose, text, prop, buddy, id: Date.now() }); timer.current = setTimeout(() => setSay(null), 7000); };
  const on = !!settings.momoPops; // off by default since 5.0: the pop-ups covered game tiles

  // Holiday hello, once per season per year.
  useEffect(() => {
    const s = settings.seasonal !== false && seasonFor();
    const key = s && s.id + new Date().getFullYear();
    if (!on || !s || localStorage.getItem("moony:momo-greet") === key) return;
    const t = setTimeout(() => { localStorage.setItem("moony:momo-greet", key); show("wave", GREET[s.id]); }, 2500); // mark it seen only once it shows
    return () => clearTimeout(t);
  }, [on, settings.seasonal]);

  // New theme picked.
  const pal = activePalette(settings);
  const lastPal = useRef(pal.id);
  useEffect(() => {
    if (lastPal.current === pal.id) return;
    lastPal.current = pal.id;
    if (on) show("happy", `Ooh, ${pal.name}! That looks good on us.`);
  }, [pal.id, pal.name, on]);

  // Game start, game end and every full hour in between.
  // Momo holds gear that matches the game's genre.
  const game = useRef(null);
  useEffect(() => {
    const prev = game.current;
    if (nowPlaying?.universeId && nowPlaying.name && prev?.universeId !== nowPlaying.universeId) {
      const cur = { ...nowPlaying, friend: null };
      game.current = cur;
      api("gameDetails", nowPlaying.universeId).catch(() => null).then((g) => {
        if (on && game.current === cur) show("wave", `Have fun in ${nowPlaying.name}!`, propFor(g?.genre));
      });
    } else if (!nowPlaying && prev) {
      game.current = null;
      const secs = Math.round((Date.now() - (prev.startedAt || Date.now())) / 1000);
      if (on && secs >= 600) show("happy", `GG! ${duration(secs)} in ${prev.name}.`);
    }
  }, [nowPlaying, on]);

  // Momo duo: a Roblox friend is in your exact server, so their Momo drops by. Once per friend per session.
  useEffect(() => {
    const cur = game.current;
    if (!cur?.jobId || cur.friend) return;
    const f = friends.data.find((x) => x.presence?.gameId && x.presence.gameId === cur.jobId);
    if (!f) return;
    cur.friend = f.displayName;
    if (on) show("happy", `${f.displayName} is in your server! Their Momo came to say hi.`, null, f.displayName);
  }, [friends.data, nowPlaying?.jobId, on]);
  useEffect(() => {
    if (!on || !nowPlaying?.startedAt) return;
    let hours = Math.floor((Date.now() - nowPlaying.startedAt) / 3600000);
    const t = setInterval(() => {
      const h = Math.floor((Date.now() - nowPlaying.startedAt) / 3600000);
      if (h > hours) { hours = h; show("sleep", `${h} hour${h > 1 ? "s" : ""} in ${nowPlaying.name || "Roblox"}. Stretch and grab some water?`); }
    }, 60000);
    return () => clearInterval(t);
  }, [nowPlaying?.startedAt, nowPlaying?.name, on]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!say || !on) return null;
  return (
    <button key={say.id} className="momo-buddy" onClick={() => setSay(null)} aria-label={`Momo says: ${say.text}. Click to close.`}>
      <span className="mb-bubble">{say.text}</span>
      {say.buddy && <Momo pose="wave" size={46} hat={null} tint="#ffe3ef" title={`${say.buddy}'s Momo`} />}
      <Momo pose={say.pose} size={58} prop={say.prop} />
    </button>
  );
}
