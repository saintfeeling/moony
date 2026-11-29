import { useState } from "react";
import { Check, Crosshair, Flag, Gauge, LayoutDashboard, Plus, RotateCcw, SlidersHorizontal, Trash2 } from "lucide-react";
import { useApp } from "../lib/store";
import { fflagsApi, modsApi } from "../lib/bridge";
import { STARTERS, applyProfile, snapshot } from "../lib/profiles";
import catalog from "../lib/skies.json";
import { Empty } from "../components/ui";

const SITE = import.meta.env.DEV ? "http://localhost:8093/" : "https://moonylauncher.xyz/";
const skyName = (v) => (!v ? "Roblox look" : v.sky === "custom" ? "Your sky" : catalog.items.find((s) => s.id === v.sky)?.name || "Roblox sky");
const skyArt = (v) => { const s = v && catalog.items.find((x) => x.id === v.sky); return s ? SITE + s.preview : null; };

function Facts({ p }) {
  const xh = p.hud?.crosshair?.on;
  return (
    <ul className="pf-facts">
      <li><Gauge size={13} />Boost {p.boost ? "on" : "off"}</li>
      <li><LayoutDashboard size={13} />HUD {p.hud?.enabled === false ? "off" : "on"}</li>
      <li><Crosshair size={13} />Crosshair {xh ? "on" : "off"}</li>
      {p.flags && <li><Flag size={13} />{Object.keys(p.flags).length} FFlags</li>}
    </ul>
  );
}

export default function Profiles() {
  const { settings, updateSettings, toast } = useApp();
  const [busy, setBusy] = useState(null);
  const [flipped, setFlipped] = useState(null);
  const mine = settings.profiles || [];
  const active = settings.activeProfile;

  const use = async (p) => {
    setBusy(p.id);
    try { await applyProfile(p, { settings, updateSettings, modsApi, fflagsApi }); toast(`Switched to ${p.name}. It shows the next time a game starts.`, "success"); }
    catch (e) { toast(e.message || String(e), "error"); }
    setBusy(null);
  };
  const save = async () => {
    const name = window.prompt("Name this profile", "My setup");
    if (!name?.trim()) return;
    let flags = null;
    try { flags = fflagsApi ? (await fflagsApi.get()).flags : null; } catch { /* saved without FFlags */ }
    const p = snapshot(name, settings, flags);
    updateSettings({ profiles: [...mine.filter((x) => x.name !== p.name), p], activeProfile: p.id });
    toast(`Saved ${p.name}.`, "success");
  };
  const remove = (p) => updateSettings({ profiles: mine.filter((x) => x.id !== p.id), ...(active === p.id ? { activeProfile: null } : {}) });

  const card = (p, own) => {
    const art = skyArt(p.visuals);
    const on = active === p.id;
    return (
      <article key={p.id + (flipped === p.id ? ":b" : "")} className={"pf-card" + (on ? " on" : "") + (flipped === p.id ? " back" : "")}>
        <div className="pf-art">{art ? <img src={art} alt="" loading="lazy" /> : <span />}{on && <em><Check size={12} /> In use</em>}</div>
        {flipped === p.id ? (
        <div className="pf-body pf-flags">
          <div className="pf-title"><b>{p.name}</b><small>{p.flags ? `${Object.keys(p.flags).length} FFlags` : "No FFlags"}</small></div>
          {p.flags && Object.keys(p.flags).length ? <ul>{Object.entries(p.flags).map(([k, v]) => <li key={k}><code>{k}</code><b>{String(v)}</b></li>)}</ul> : <p>This profile leaves Roblox's FFlags as they are.</p>}
          <div className="pf-actions"><button className="btn ghost sm" onClick={() => setFlipped(null)}><RotateCcw size={13} /> Back</button></div>
        </div>
        ) : (
        <div className="pf-body">
          <div className="pf-title"><b>{p.name}</b><small>{skyName(p.visuals)}</small></div>
          {p.desc && <p>{p.desc}</p>}
          <Facts p={p} />
          <div className="pf-actions">
            <button className={"btn sm " + (on ? "secondary" : "primary")} disabled={!!busy} onClick={() => use(p)}>{busy === p.id ? "Switching…" : on ? "Apply again" : "Use"}</button>
            <button className="btn ghost sm" onClick={() => setFlipped(p.id)}><Flag size={13} /> FFlags</button>
            {own && <button className="icon-btn" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}><Trash2 size={14} /></button>}
          </div>
        </div>
        )}
      </article>
    );
  };

  return (
    <div className="page profiles">
      <div className="page-head row">
        <div><h1>Profiles</h1><p>Switch your Visuals, Tweaks, HUD and Boost together in one click.</p></div>
        <button className="btn primary" onClick={save}><Plus size={15} /> Save current setup</button>
      </div>
      {!(modsApi && fflagsApi) && <p className="pf-note">In the desktop app, profiles also switch your sky and FFlags. Here they only change Moony's settings.</p>}

      <section>
        <header className="section-head"><h2>Your profiles</h2></header>
        {mine.length ? <div className="pf-grid">{mine.map((p) => card(p, true))}</div>
          : <Empty icon={SlidersHorizontal} title="No profiles yet" text="Set up Visuals, Tweaks and the HUD how you like, then save it here to come back to it in one click." />}
      </section>

      <section>
        <header className="section-head"><h2>Starters</h2></header>
        <div className="pf-grid">{STARTERS.map((p) => card(p, false))}</div>
      </section>
    </div>
  );
}
