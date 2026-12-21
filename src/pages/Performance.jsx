import { useEffect, useMemo, useState } from "react";
import { Activity, AppWindow, Cpu, Gauge, MemoryStick, Plus, Rocket, Signal, Trash2, Wand2, X } from "lucide-react";
import { useApp } from "../lib/store";
import { cleanName, duration } from "../lib/format";
import { Empty } from "../components/ui";
import { fflagsApi } from "../lib/bridge";
import { CleanUp, PerfInsights } from "../components/PerfInsights";

const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
const col = (samples, i) => samples.map((s) => s[i]).filter((v) => v != null && v >= 0);
const stats = (samples) => {
  const p = col(samples, 1), c = col(samples, 2), r = col(samples, 3);
  return { ping: avg(p), pingMax: p.length ? Math.max(...p) : null, spikes: p.filter((v) => v > 250).length, cpu: avg(c), ram: avg(r) };
};

function Spark({ samples, i, max, color, h = 70 }) {
  const pts = samples.map((s, k) => [k, s[i]]).filter(([, v]) => v != null && v >= 0);
  if (pts.length < 2) return <div className="spark empty" style={{ height: h }}>Collecting…</div>;
  const top = max || Math.max(...pts.map(([, v]) => v)) * 1.2 || 1;
  const n = samples.length - 1 || 1;
  const d = pts.map(([k, v], j) => `${j ? "L" : "M"}${((k / n) * 100).toFixed(2)},${(h - (Math.min(v, top) / top) * (h - 4)).toFixed(1)}`).join(" ");
  return (
    <svg className="spark" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" style={{ height: h }}>
      <path d={`${d} L100,${h} L0,${h} Z`} fill={color} opacity=".14" />
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const pingClass = (p) => (p == null ? "" : p < 90 ? "good" : p < 180 ? "ok" : "bad");
import { LnPage, LnPanel } from "../components/LnPage";

export default function Performance() {
  const { settings, updateSettings, nowPlaying, setPage, toast } = useApp();
  const [log, setLog] = useState({ sessions: [] });
  const [live, setLive] = useState(null);
  const [open, setOpen] = useState(0);
  useEffect(() => {
    const p = window.orbit?.perf;
    if (!p) return;
    p.get().then((l) => l && setLog(l));
    p.live().then(setLive);
    const offs = [p.onLive((v) => setLive({ ...v, samples: [...v.samples] })), p.onUpdate(setLog)];
    return () => offs.forEach((f) => f?.());
  }, []);
  useEffect(() => { if (!nowPlaying) setLive(null); }, [nowPlaying]);
  const last = live?.samples.at(-1);
  const compare = useMemo(() => {
    const b = log.sessions.filter((s) => s.boost).map((s) => stats(s.samples).ping).filter((v) => v != null);
    const n = log.sessions.filter((s) => !s.boost).map((s) => stats(s.samples).ping).filter((v) => v != null);
    return b.length && n.length ? { on: avg(b), off: avg(n) } : null;
  }, [log]);
  const sel = log.sessions[open];
  const st = sel ? stats(sel.samples) : null;

  return (
    <LnPage title="Boost FPS" sub="Make Roblox run smoother while you play, and see how your FPS and ping held up in each game." className="perf-page"
      side={<>
        <LnPanel><FpsLimit /></LnPanel>
        {settings.boost && <LnPanel title="While you play"><CloseApps /></LnPanel>}
        <LnPanel><CleanUp /></LnPanel>
      </>}>
      <section className={"boost-hero" + (settings.boost ? " on" : "")}>
        <span className="boost-hero-ic" aria-hidden><Rocket size={26} /></span>
        <div className="grow">
          <h2>{settings.boost ? "Boost is on" : "Boost is off"}</h2>
          <p>While a game runs, Roblox gets high CPU priority and Windows switches to the High performance power plan. Everything goes back to normal when you leave.</p>
        </div>
        <button className={"btn lg " + (settings.boost ? "ghost" : "primary")} aria-pressed={!!settings.boost}
          onClick={() => { const v = !settings.boost; updateSettings({ boost: v }); if (v && nowPlaying) window.orbit?.perf?.boostNow(); toast(v ? "Boost on. Roblox gets priority next time it starts." : "Boost off.", "success"); }}>
          <Rocket size={16} /> {settings.boost ? "Turn off" : "Turn on Boost"}
        </button>
      </section>


      {(last || compare) && <div className="perf-tiles">
        <div className="perf-tile"><Signal size={15} /><small>Ping now</small><b className={pingClass(last?.[1] > 0 ? last[1] : null)}>{last?.[1] > 0 ? `${last[1]} ms` : "—"}</b>{!(last?.[1] > 0) && <small>Shows while you play</small>}</div>
        <div className="perf-tile"><Cpu size={15} /><small>CPU</small><b>{last?.[2] != null ? `${last[2]}%` : "—"}</b>{last?.[2] == null && <small>Shows while you play</small>}</div>
        <div className="perf-tile"><MemoryStick size={15} /><small>RAM</small><b>{last?.[3] != null ? `${last[3]}%` : "—"}</b>{last?.[3] == null && <small>Shows while you play</small>}</div>
        <div className="perf-tile"><Gauge size={15} /><small>Boost effect</small><b>{compare ? `${compare.off - compare.on >= 0 ? "−" : "+"}${Math.abs(compare.off - compare.on)} ms` : "—"}</b><small>{compare ? `avg ping ${compare.on} vs ${compare.off} ms` : "Play with and without Boost"}</small></div>
      </div>}

      {live && (
        <div className="settings-group perf-live">
          <div className="perf-sec-head"><Activity size={14} /> <b>Live: {nowPlaying?.name ? cleanName(nowPlaying.name) : "this game"}</b>{live.boost && <span className="pill good">Boosted</span>}</div>
          <div className="perf-charts">
            <div><small>Ping</small><Spark samples={live.samples} i={1} color="#3ff0ff" /></div>
            <div><small>CPU %</small><Spark samples={live.samples} i={2} max={100} color="#ffb84d" /></div>
            <div><small>RAM %</small><Spark samples={live.samples} i={3} max={100} color="#b18cff" /></div>
          </div>
          <small className="pi-note">FPS isn&apos;t graphed: Moony can&apos;t read Roblox&apos;s frame rate yet. Ping, CPU and RAM are saved with the session.</small>
        </div>
      )}

      <div className="perf-sec-head" style={{ marginTop: 22 }}>
        <b>Recent sessions</b><span className="grow" />
        <button className="btn ghost sm" onClick={() => setPage("tweaks")}><Wand2 size={13} /> FPS tweaks</button>
        {log.sessions.length > 0 && <button className="btn ghost sm" onClick={() => window.orbit?.perf?.clear().then(() => { setLog({ sessions: [] }); toast?.("Cleared"); })}><Trash2 size={13} /> Clear</button>}
      </div>
      {!log.sessions.length ? (
        <div className="perf-sample">
          <svg viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,80 40,74 80,78 120,60 160,66 200,52 240,58 280,40 320,48 360,44 400,62 440,50 480,56 520,38 560,46 600,42" /><polyline className="b" points="0,100 60,96 120,98 180,90 240,94 300,86 360,90 420,84 480,88 540,82 600,86" /></svg>
          <div><b>No sessions yet</b><p>Play a game and Moony records your ping, CPU and RAM every 5 seconds. Each session shows up here as a graph like this one.</p></div>
        </div>
      ) : (
        <div className="perf-layout">
          <div className="perf-list">
            {log.sessions.map((s, i) => (
              <button key={s.start} className={"perf-row" + (open === i ? " sel" : "")} onClick={() => setOpen(i)}>
                <div className="grow"><b>{s.name ? cleanName(s.name) : "Roblox"}</b><small>{new Date(s.start).toLocaleString([], { dateStyle: "short", timeStyle: "short" })} · {duration((s.end - s.start) / 1000)}{s.boost ? " · Boosted" : ""}</small></div>
                <span className={"server-ping " + pingClass(stats(s.samples).ping)}>{stats(s.samples).ping ?? "—"} ms</span>
              </button>
            ))}
          </div>
          {sel && (
            <div className="settings-group perf-detail">
              <div className="perf-nums">
                <div><small>Avg ping</small><b className={pingClass(st.ping)}>{st.ping ?? "—"} ms</b></div>
                <div><small>Worst ping</small><b>{st.pingMax ?? "—"} ms</b></div>
                <div><small>Lag spikes</small><b>{st.spikes}</b></div>
                <div><small>Avg CPU</small><b>{st.cpu ?? "—"}%</b></div>
                <div><small>Avg RAM</small><b>{st.ram ?? "—"}%</b></div>
              </div>
              <small>Ping</small><Spark samples={sel.samples} i={1} color="#3ff0ff" h={90} />
              <small>CPU %</small><Spark samples={sel.samples} i={2} max={100} color="#ffb84d" />
              <small>RAM %</small><Spark samples={sel.samples} i={3} max={100} color="#b18cff" />
              <PerfInsights sessions={log.sessions} sel={sel} />
            </div>
          )}
        </div>
      )}
    </LnPage>
  );
}

// Apps Boost closes when a game starts and opens again when you leave Roblox.
function CloseApps() {
  const { settings, updateSettings } = useApp();
  const list = settings.boostClose || [];
  const [running, setRunning] = useState(null);
  const set = (l) => updateSettings({ boostClose: l });
  const pick = async () => { setRunning("loading"); setRunning((await window.orbit?.perf?.apps?.().catch(() => null)) || []); };
  const options = Array.isArray(running) ? running.filter((a) => !list.includes(a.name)) : [];
  return (
    <div className="boost-apps settings-group">
      <div className="ba-head">
        <AppWindow size={16} />
        <div className="grow"><b>Close apps while playing</b><small>Closed normally when the game starts, so nothing loses unsaved work, then opened again when you leave Roblox.</small></div>
        <button className="btn secondary sm" onClick={pick} disabled={running === "loading"}><Plus size={13} /> Add app</button>
      </div>
      <div className="ba-chips">
        {list.length ? list.map((n) => <span key={n} className="ba-chip">{n}<button aria-label={"Stop closing " + n} onClick={() => set(list.filter((x) => x !== n))}><X size={12} /></button></span>)
          : <small className="ba-empty">No apps yet. Good picks: browsers, launchers and anything heavy you leave open.</small>}
      </div>
      {Array.isArray(running) && (
        <div className="ba-pick">
          {options.length ? options.map((a) => <button key={a.name} className="ba-opt" title={a.title} onClick={() => set([...list, a.name])}><b>{a.name}</b><small>{a.title}</small></button>)
            : <small className="ba-empty">No other open apps found.</small>}
          <button className="link" onClick={() => setRunning(null)}>Done</button>
        </div>
      )}
    </div>
  );
}

// The FPS limit players look for first. Same flag as Tweaks (DFIntTaskSchedulerTargetFps), so the two always agree.
const FPS_OPTS = [[0, "Default"], [60, "60"], [144, "144"], [240, "240"], [360, "360"]];
function FpsLimit() {
  const { toast } = useApp();
  const [st, setSt] = useState(null);
  useEffect(() => { fflagsApi?.get().then(setSt).catch(() => {}); }, []);
  if (!fflagsApi || !st) return null;
  const cur = Number(st.flags?.DFIntTaskSchedulerTargetFps) || 0;
  const custom = cur && !FPS_OPTS.some(([n]) => n === cur);
  const pick = async (n) => {
    const flags = { ...st.flags };
    if (n) flags.DFIntTaskSchedulerTargetFps = n; else delete flags.DFIntTaskSchedulerTargetFps;
    try { setSt(await fflagsApi.set(flags)); toast(n ? `FPS limit set to ${n}. It applies the next time Roblox starts.` : "FPS limit back to Roblox's default. It applies the next time Roblox starts.", "success"); }
    catch (e) { toast(String(e.message || e).replace(/^.*Error: /, ""), "error"); }
  };
  return (
    <section className="fps-limit">
      <div className="grow">
        <h2>FPS limit</h2>
        <p>{!st.installed ? "Install Roblox to change this." : custom ? `Set to ${cur} in Tweaks. Pick one here to change it.` : "Roblox runs at 60 FPS unless you change it. Pick the refresh rate of your monitor."}</p>
      </div>
      <div className="segmented" role="radiogroup" aria-label="FPS limit">
        {FPS_OPTS.map(([n, l]) => <button key={n} role="radio" aria-checked={cur === n} className={cur === n ? "on" : ""} disabled={!st.installed} onClick={() => cur !== n && pick(n)}>{l}</button>)}
      </div>
    </section>
  );
}
