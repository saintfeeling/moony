import { useEffect, useRef, useState } from "react";
import { Globe, Loader2, Play, Router, Server, Wifi } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName } from "../lib/format";
import { Empty } from "../components/ui";
import { summarize, verdict } from "../lib/netcheck";
import { RegionSuggest } from "../components/RegionSuggest";

const tone = (ms) => (ms == null ? "" : ms < 60 ? "good" : ms < 130 ? "ok" : "bad");
import { LnPage, LnPanel } from "../components/LnPage";

export default function Network() {
  const { nowPlaying, openGame } = useApp();
  const net = window.orbit?.net;
  const [res, setRes] = useState({});
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setRes({});
    const hop = (key, host) => net.probe(host, 12).then((r) => setRes((o) => ({ ...o, [key]: r?.ok ? { ...summarize(r.samples), host: r.host } : { error: r?.error || "No answer" } })));
    await Promise.all([hop("router", "router"), hop("roblox", "www.roblox.com"), nowPlaying?.ip ? hop("server", nowPlaying.ip) : null]);
    setBusy(false);
  };
  const done = !busy && (res.router || res.roblox);
  const v = done ? verdict(res) : null;
  if (!net) return <div className="page"><div className="page-head"><h1>Lag check</h1></div><Empty icon={Wifi} title="Only in the Moony app" text="Network tests need the desktop app." /></div>;

  const hops = [
    ["router", Router, "Your router", "Wi-Fi or cable to your home router"],
    ["roblox", Globe, "Roblox", "Your internet to Roblox's servers"],
    ["server", Server, "Game server", nowPlaying?.ip ? cleanName(nowPlaying.name || "Your game") + (nowPlaying.region ? " · " + nowPlaying.region : "") : "Join a game to test its server"],
  ];
  return (
    <LnPage title="Lag check" sub="Find out where lag comes from: your Wi-Fi, your internet, or the Roblox server." className="net-page"
      side={<LnPanel title="Reading the numbers">
        <div className="ln-legend">
          <div><i className="good" /><span><b>Under 60 ms</b><small>Smooth. You won't feel it.</small></span></div>
          <div><i className="ok" /><span><b>60 to 150 ms</b><small>Playable, with a little delay on hits.</small></span></div>
          <div><i className="bad" /><span><b>Over 150 ms</b><small>Laggy. Try a closer server or a cable.</small></span></div>
          <div><i className="loss" /><span><b>Lost packets</b><small>Any loss causes rubber-banding. Wi-Fi is the usual cause.</small></span></div>
        </div>
      </LnPanel>}>
      <div className="net-path">
        {hops.map(([key, Icon, title, sub], i) => {
          const r = res[key];
          return (
            <div key={key} className={"net-hop" + (r?.avg != null ? " " + tone(r.avg) : "") + (key === "server" && !nowPlaying?.ip ? " off" : "")}>
              {i > 0 && <i className={"net-link" + (busy ? " busy" : "")} aria-hidden />}
              <div className="net-ic"><Icon size={18} /></div>
              <b>{title}</b><small>{sub}</small>
              <div className="net-num">{busy && !r && (key !== "server" || nowPlaying?.ip) ? <Loader2 size={18} className="spin" /> : r?.avg != null ? <>{r.avg}<span>ms</span></> : r?.error || r?.loss === 100 ? <em>No reply</em> : "—"}</div>
              {r?.avg != null && <div className="net-sub"><span>±{r.jitter} ms jitter</span><span>{r.loss}% lost</span></div>}
            </div>
          );
        })}
      </div>

      <div className="net-actions">
        <button className="btn primary lg" onClick={run} disabled={busy}>{busy ? <><Loader2 size={15} className="spin" /> Testing…</> : <><Wifi size={15} /> {done ? "Test again" : "Run connection test"}</>}</button>
        <small>Takes about 5 seconds. Sends a few small pings, like Windows' ping command.</small>
      </div>

      {v && (
        <div className={"net-verdict " + v.tone}>
          <small>Lag detective</small>
          <b>{v.title}</b><p>{v.text}</p>
          {v.title.startsWith("The game server") && nowPlaying?.universeId && <button className="btn secondary sm" onClick={() => openGame({ ...nowPlaying, tab: "servers" })}><Play size={12} /> Pick another server</button>}
        </div>
      )}

      {done && <RegionSuggest />}

      {nowPlaying?.ip && <LiveServer ip={nowPlaying.ip} />}
    </LnPage>
  );
}

// Pings the game server every 3 s while this page is open and you're in a game.
function LiveServer({ ip }) {
  const [pts, setPts] = useState([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true; setPts([]);
    const tick = async () => {
      while (alive.current) {
        const r = await window.orbit.net.probe(ip, 1).catch(() => null);
        if (!alive.current) break;
        setPts((p) => [...p.slice(-59), r?.samples?.[0] ?? -1]);
        await new Promise((ok) => setTimeout(ok, 3000));
      }
    };
    tick();
    return () => { alive.current = false; };
  }, [ip]);
  const s = summarize(pts), W = 600, H = 70, ok = pts.filter((v) => v > 0), max = Math.max(...ok, 60);
  const path = pts.map((v, i) => (v > 0 ? `${i && pts[i - 1] > 0 ? "L" : "M"}${(i / 59) * W} ${H - 4 - (v / max) * (H - 10)}` : "")).join(" ");
  return (
    <div className="net-live settings-group">
      <div className="net-live-head"><b>Live game server ping</b>{s.avg != null && <span className={tone(s.avg)}>{ok[ok.length - 1]} ms now · avg {s.avg} · {s.loss}% lost</span>}</div>
      {pts.length && !ok.length ? <small className="net-note">This server doesn't answer pings. That's common and doesn't mean anything is wrong.</small>
        : <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="net-spark"><path d={path} /></svg>}
    </div>
  );
}
