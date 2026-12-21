import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Download, ExternalLink, FileArchive, FolderOpen, History, Layers, Pin, PinOff, RefreshCw, Search, Trash2 } from "lucide-react";
import { useApp } from "../lib/store";
import { Empty } from "../components/ui";
import { ago } from "../lib/format";

const api = window.orbit?.versions;
const GUID = /^version-[0-9a-f]{16}$/i;
const mb = (n) => (n / 1e6).toFixed(n > 1e8 ? 0 : 1);
// Sites that hand out official Roblox builds. Downloads from them can be imported below.
const SITES = [
  { name: "Roblox Deployment Downloader", url: "https://rdd.latte.to", desc: "Pick a version hash and it zips the official Roblox files for you." },
  { name: "Roblox deploy history", url: "https://setup.rbxcdn.com/DeployHistory.txt", desc: "Roblox's own list of every build it has shipped." },
];
import { LnPage, LnPanel } from "../components/LnPage";

export default function Versions() {
  const { toast } = useApp();
  const [info, setInfo] = useState(null);
  const [hist, setHist] = useState(null);
  const [hash, setHash] = useState("");
  const [q, setQ] = useState("");
  const [prog, setProg] = useState({});
  const load = useCallback(() => api?.info().then(setInfo), []);
  const live = useRef({});
  useEffect(() => {
    load();
    api?.history?.().then((r) => setHist(r?.ok ? r.list : [])).catch(() => setHist([]));
    return api?.onProgress((p) => {
      setProg((o) => ({ ...o, [p.guid]: p }));
      const t = live.current[p.guid];
      if (t && p.total) t.set((p.done / p.total) * 100, `Downloading ${p.guid} · ${mb(p.done)} / ${mb(p.total)} MB`);
    });
  }, [load]);
  if (!api) return <div className="page"><div className="page-head"><h1>Roblox version</h1><p>Choose which Roblox build Moony launches.</p></div><Empty icon={Layers} title="Desktop app only" text="Versions are managed by the desktop app." /></div>;

  const download = async (g) => {
    const guid = g.trim().toLowerCase();
    if (!GUID.test(guid)) return toast("Paste a version hash like version-1a2b3c4d5e6f7a8b", "error");
    const t = toast(`Downloading ${guid}`, "info", { progress: true });
    live.current[guid] = t;
    const r = await api.install(guid);
    delete live.current[guid];
    if (!r.ok) return t.done(r.error, "error");
    t.done(`${guid} downloaded`); setHash(""); load();
  };
  const importZip = async () => {
    const r = await api.import();
    if (r?.cancelled) return;
    if (!r?.ok) return toast(r?.error || "Couldn't import that file", "error");
    toast(`${r.guid} imported`, "success"); load();
  };
  const pin = async (guid) => { const r = await api.pin(guid); if (!r.ok) return toast(r.error, "error"); toast(guid ? `Moony will launch ${guid}` : "Moony will launch the latest Roblox", "success"); load(); };
  const remove = async (guid) => { await api.remove(guid); load(); };
  const active = info?.pinned || info?.latest?.guid;
  const have = new Set((info?.installed || []).filter((v) => v.complete).map((v) => v.guid));
  const busy = (g) => { const p = prog[g]; return p && p.phase && p.phase !== "done" && p.phase !== "error"; };
  const shown = (hist || []).filter((h) => !q.trim() || (h.guid + " " + h.version + " " + h.at).toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <LnPage title="Roblox version" sub="Pick which Roblox build Moony launches, download older ones, or import a build from another site." className="versions vx2"
      side={info && <LnPanel title="Right now">
        <div className="ln-stat-grid">
          <div className="ln-stat"><b className="ellipsis">{info.pinned ? "Pinned" : "Latest"}</b><small>launch mode</small></div>
          <div className="ln-stat"><b className="ellipsis">{(info.latest?.version || "—").split(".").slice(0, 2).join(".")}</b><small>newest Roblox</small></div>
        </div>
        <p className="ln-note" style={{ marginTop: 10 }}>{info.pinned ? "Moony keeps launching the build you pinned, even after Roblox updates." : "Moony launches whatever Roblox released most recently."}</p>
      </LnPanel>}>
      {!info ? <div className="muted-text"><RefreshCw size={14} className="spin" /> Checking Roblox…</div> : <>
        <div className="vx2-modes">
          <button className={"vx2-mode" + (!info.pinned ? " on" : "")} onClick={() => info.pinned && pin(null)}>
            <span className="vx2-box">{!info.pinned && <Check size={12} strokeWidth={3} />}</span>
            <span><b>Always the latest</b><small>{info.latest ? `${info.latest.version} · ${info.latest.guid}` : info.error || "Offline"}</small></span>
          </button>
          <div className={"vx2-mode" + (info.pinned ? " on" : "")}>
            <span className="vx2-box">{info.pinned && <Check size={12} strokeWidth={3} />}</span>
            <span><b>Stay on one version</b><small>{info.pinned || "Pin a version below. Roblox may refuse very old ones."}</small></span>
          </div>
        </div>

        <section className="vx2-sec">
          <header><h3><Download size={15} /> Get a version</h3></header>
          <form className="vx2-hash" onSubmit={(e) => { e.preventDefault(); download(hash); }}>
            <input className="input mono" placeholder="version-xxxxxxxxxxxxxxxx" value={hash} onChange={(e) => setHash(e.target.value)} spellCheck={false} aria-label="Version hash" />
            <button className="btn primary" disabled={!GUID.test(hash.trim()) || busy(hash.trim().toLowerCase())}><Download size={14} /> Download from Roblox</button>
            <button type="button" className="btn secondary" onClick={importZip}><FileArchive size={14} /> Import a .zip</button>
          </form>
          {Object.values(prog).filter((p) => busy(p.guid)).map((p) => (
            <div key={p.guid} className="vx2-prog">
              <span className="mono">{p.guid}</span>
              <div className="vx2-bar"><i style={{ width: p.total ? `${(p.done / p.total) * 100}%` : "12%" }} /></div>
              <small>{p.total ? `${mb(p.done)} / ${mb(p.total)} MB` : p.phase}</small>
            </div>
          ))}
          <div className="vx2-sites">
            {SITES.map((s) => (
              <a key={s.url} className="vx2-site" href={s.url} target="_blank" rel="noreferrer">
                <span><b>{s.name}</b><small>{s.desc}</small></span><ExternalLink size={14} />
              </a>
            ))}
          </div>
          <p className="vx2-foot">Downloaded a build as a zip? Use <b>Import a .zip</b>. The file name must include its version hash.</p>
        </section>

        <section className="vx2-sec">
          <header>
            <h3><History size={15} /> Older Roblox releases</h3>
            <label className="vx2-search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by hash, version or date" /></label>
          </header>
          <p className="vx2-foot" style={{ marginTop: -4, marginBottom: 10 }}>From Roblox's deploy history. Roblox stopped publishing hashes for builds after March 2026, so the newest ones only come from the latest version or sites like the ones above.</p>
          {!hist ? <p className="muted-text">Loading Roblox's release list…</p>
            : !shown.length ? <p className="muted-text">{hist.length ? "No release matches that." : "Couldn't load Roblox's release list."}</p>
            : <div className="vx2-list">
              {shown.map((h, i) => (
                <div key={h.guid} className="vx2-row">
                  <span className="vx2-ver"><b>{h.version || "Unknown"}</b>{i === 0 && !q && <em>Newest listed</em>}</span>
                  <code>{h.guid}</code>
                  <small>{h.at}</small>
                  {have.has(h.guid) ? <span className="vx2-have"><Check size={12} /> On this PC</span>
                    : <button className="btn sm secondary" disabled={busy(h.guid)} onClick={() => download(h.guid)}><Download size={13} /> {busy(h.guid) ? "Downloading…" : "Download"}</button>}
                </div>
              ))}
            </div>}
        </section>

        <section className="vx2-sec">
          <header><h3><Layers size={15} /> On this PC</h3></header>
          {info.installed.length === 0 ? <p className="muted-text">Nothing yet. Moony downloads Roblox the first time you play.</p> :
            <div className="vx2-list">
              {info.installed.map((v) => {
                const inUse = v.guid === active;
                return (
                  <div key={v.guid} className={"vx2-row" + (inUse ? " on" : "")}>
                    <span className="vx2-ver"><b>{v.version && v.version !== v.guid ? v.version : v.complete ? "Imported" : "Incomplete"}</b>{inUse && <em>In use</em>}{v.guid === info.pinned && <em className="pin">Pinned</em>}</span>
                    <code>{v.guid}</code>
                    <small>{v.at ? ago(v.at) : v.complete ? "" : "Didn't finish"}</small>
                    <span className="vx2-acts">
                      {v.complete && v.guid !== info.pinned && <button className="btn sm secondary" onClick={() => pin(v.guid)}><Pin size={13} /> Pin</button>}
                      {v.guid === info.pinned && <button className="btn sm secondary" onClick={() => pin(null)}><PinOff size={13} /> Unpin</button>}
                      <button className="btn sm ghost icon-only" title="Open folder" aria-label="Open folder" onClick={() => api.open(v.guid)}><FolderOpen size={14} /></button>
                      <button className="btn sm ghost icon-only" title="Delete" aria-label={`Delete ${v.guid}`} disabled={inUse} onClick={() => remove(v.guid)}><Trash2 size={14} /></button>
                    </span>
                  </div>
                );
              })}
            </div>}
        </section>
      </>}
    </LnPage>
  );
}
