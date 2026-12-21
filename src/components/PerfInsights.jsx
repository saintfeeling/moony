import { useEffect, useState } from "react";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "../lib/store";
import { friendly } from "../lib/errors";
import { boostCompare, lagReasons } from "../lib/perf";

const n = (v, unit) => (v == null ? "—" : `${v}${unit}`);
const delta = (off, on, unit) => {
  if (off == null || on == null || off === on) return null;
  const better = on < off;
  return <em className={better ? "good" : "bad"}>{better ? "−" : "+"}{Math.abs(off - on)}{unit}</em>;
};

// Boost before and after, plus why a session lagged. Shown under the selected session.
export function PerfInsights({ sessions, sel }) {
  const cmp = boostCompare(sessions, sel);
  const reasons = lagReasons(sel);
  const rows = cmp && [["Average ping", "ping", " ms"], ["Worst ping", "pingMax", " ms"], ["Average CPU", "cpu", "%"], ["Average RAM", "ram", "%"]];
  return (
    <>
      {reasons.length > 0 && (
        <div className="pi-why">
          <b>Why it lagged</b>
          <ul>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      )}
      <div className="pi-boost">
        <b>Boost before and after</b>
        {cmp ? (
          <>
            <div className="pi-grid" role="table">
              <span /><small>Without Boost</small><small>With Boost</small><span />
              {rows.map(([name, k, unit]) => (
                <div key={k} className="pi-row" role="row"><span>{name}</span><strong>{n(cmp.off[k], unit)}</strong><strong>{n(cmp.on[k], unit)}</strong>{delta(cmp.off[k], cmp.on[k], unit) || <span />}</div>
              ))}
            </div>
            <small className="pi-note">Compared with {cmp.count} {cmp.count === 1 ? "session" : "sessions"} {cmp.sameGame ? "of this game" : "of other games"} {sel.boost ? "without" : "with"} Boost. FPS isn't shown: Moony can't read Roblox's frame rate yet.</small>
          </>
        ) : <small className="pi-note">Play this game once with Boost on and once with it off, and the difference shows here.</small>}
      </div>
    </>
  );
}

const size = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : b > 0 ? "under 1 MB" : "empty");

// One-click clean-up of Roblox's logs and caches.
export function CleanUp() {
  const { nowPlaying, toast } = useApp();
  const api = window.orbit?.clean;
  const [parts, setParts] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api?.scan().then(setParts).catch(() => setParts([])); }, [api]);
  if (!api) return <p className="cu-off">Clean-up needs the latest Moony desktop app.</p>;
  const total = parts?.reduce((t, p) => t + p.bytes, 0) || 0;
  const run = async () => {
    setBusy(true);
    try {
      const r = await api.run();
      toast(r.freed ? `Freed ${size(r.freed)}.${r.skipped ? ` ${r.skipped} files were in use and stayed.` : ""}` : "Nothing to clean right now.", "success");
      setParts(await api.scan());
    } catch (e) { toast(friendly(e?.message || e), "error"); }
    setBusy(false);
  };
  return (
    <div className="cu">
      <h2>Clean up Roblox</h2>
      <div className="cu-list">
        {parts ? parts.map((p) => <div key={p.name}><span>{p.name}</span><b>{size(p.bytes)}</b></div>) : <div><Loader2 size={14} className="spin" /><span>Measuring…</span></div>}
      </div>
      <button className="btn secondary" disabled={busy || !total || !!nowPlaying} onClick={run}>
        {busy ? <Loader2 size={14} className="spin" /> : total ? <Trash2 size={14} /> : <Sparkles size={14} />}
        {busy ? "Cleaning…" : nowPlaying ? "Close Roblox first" : total ? `Clean up ${size(total)}` : "Already clean"}
      </button>
      <small>Roblox rebuilds these by itself. Your settings, mods and games stay.</small>
    </div>
  );
}
