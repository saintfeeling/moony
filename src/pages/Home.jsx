import { useEffect, useMemo, useState } from "react";
import { Play, Server, Info, RotateCw } from "lucide-react";
import { useApp, useAsync } from "../lib/store";
import { api } from "../lib/bridge";
import { cleanName, compact } from "../lib/format";
import { pickHero } from "../lib/theatre";
import { Avatar } from "../components/ui";
import { NewsBanner } from "../components/Community";
import { GameDock } from "../components/theatre/GameDock";

const popularOf = (sorts) => sorts.find((s) => s.id === "top-playing-now")?.games ?? [];
const names = (fs) => fs.length === 1 ? fs[0].displayName : fs.length === 2 ? `${fs[0].displayName} and ${fs[1].displayName}` : `${fs[0].displayName}, ${fs[1].displayName} and ${fs.length - 2} more`;

// Theatre Home: one game fills the window, your games sit in a dock along the bottom.
export default function Home() {
  const { friends, recent, sorts, loadSorts, play, joinFriend, openGame, setHeroArt } = useApp();
  const popular = popularOf(sorts.data);
  const hero = useMemo(() => pickHero({ friends: friends.data, recent, popular }), [friends.data, recent, popular]);
  const [picked, setPicked] = useState(null);
  // A game picked in the dock replaces the automatic hero until it is gone from the dock.
  const dock = useMemo(() => [...new Map((recent.length ? recent : popular).map((g) => [g.universeId, g])).values()].slice(0, 8), [recent, popular]);
  const chosen = picked && dock.find((g) => g.universeId === picked);
  const game = chosen || hero?.game;
  const kind = chosen ? (chosen.universeId === hero?.game?.universeId ? hero.kind : recent.length ? "recent" : "popular") : hero?.kind;
  const fs = kind === "friends" ? hero.friends : [];

  // A friend's game outside your lists often comes without a universe id: look it up from the place first.
  const media = useAsync(async () => {
    const id = game?.universeId || (game?.placeId ? await api("placeUniverse", game.placeId).catch(() => null) : null);
    return id ? api("gameMedia", id) : [];
  }, [game?.universeId, game?.placeId]);
  const art = media.data?.[0] || game?.banner || null;
  const [failed, setFailed] = useState(null);
  const showArt = art && failed !== art;
  useEffect(() => { setHeroArt(showArt ? art : null); }, [art, showArt, setHeroArt]);
  useEffect(() => () => setHeroArt(null), [setHeroArt]); // no lingering art behind other pages

  const name = game ? cleanName(game.name || "") : "";
  const eyebrow = kind === "friends" ? `Your friends are here · ${fs.length} online` : kind === "recent" ? "Jump back in" : game?.playing ? `Popular right now · ${compact(game.playing)} playing` : "Popular right now";

  return (
    <div className="page mr-home">
      <div className="mr-hero-bg" aria-hidden>
        {showArt && <img key={art} className="mr-hero-art" src={art} alt="" draggable={false} onError={() => setFailed(art)} />}
      </div>
      <div className="mr-hero-fade" aria-hidden />
      <div className="mr-home-news"><NewsBanner /></div>
      <section className="mr-hero" aria-busy={!game} key={game?.universeId}>
        {game ? <>
          <div className="mr-lbl mr-hero-eyebrow">{eyebrow}</div>
          <h1 className="mr-title mr-hero-title">{name}</h1>
          {fs.length > 0 && (
            <div className="mr-hero-friends">
              <span className="mr-stack">{fs.slice(0, 3).map((f) => <Avatar key={f.id} src={f.avatar} size={30} alt={f.displayName} />)}</span>
              <span>{names(fs)} {fs.length === 1 ? "is" : "are"} playing</span>
            </div>
          )}
          <div className="mr-hero-btns">
            {kind === "friends" ? <>
              <button className="mr-btn mr-hero-main" onClick={() => joinFriend(fs[0])}><Play size={17} fill="currentColor" />Join friends</button>
              <button className="mr-btn2" onClick={() => play(game)}>Play solo</button>
            </> : <>
              <button className="mr-btn mr-hero-main" onClick={() => play(game)}><Play size={17} fill="currentColor" />Play</button>
              {kind === "recent"
                ? <button className="mr-btn2" onClick={() => openGame({ ...game, tab: "servers" })}><Server size={16} />Servers</button>
                : <button className="mr-btn2" onClick={() => openGame(game)}><Info size={16} />Details</button>}
            </>}
          </div>
        </> : sorts.status === "loading" ? <div className="mr-hero-wait"><span /><span /><span /></div> : <>
          <div className="mr-lbl mr-hero-eyebrow">Offline</div>
          <h1 className="mr-title mr-hero-title">Can't reach Roblox</h1>
          <p className="mr-hero-note">Games will show up here once you're back online.</p>
          <div className="mr-hero-btns"><button className="mr-btn mr-hero-main" onClick={loadSorts}><RotateCw size={16} />Retry</button></div>
        </>}
      </section>
      {dock.length > 0 && <GameDock games={dock} selectedId={game?.universeId} onSelect={(g) => setPicked(g.universeId)} />}
    </div>
  );
}
