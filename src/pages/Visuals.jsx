import { useMemo, useState } from "react";
import { Check, Download, FileUp, ImagePlus, Info, Power, Save, Trash2, Upload } from "lucide-react";
import { useApp } from "../lib/store";
import { fflagsApi, modsApi } from "../lib/bridge";
import { OPTIONS, PRESETS, QUALITY, mergeFlags, validate } from "../lib/visuals";
import catalog from "../lib/skies.json";
import { Scroller } from "../components/Scroller";

// Previews come from the website; in development they're served by the local site server.
const SITE = import.meta.env.DEV ? "http://localhost:8093/" : "https://moonylauncher.xyz/";
const SKIES = catalog.items;
const skyOf = (id) => SKIES.find((s) => s.id === id);
const previewOf = (id) => (skyOf(id) ? SITE + skyOf(id).preview : null);
const same = (a, b) => a && b && ["sky", ...Object.keys(OPTIONS)].every((k) => a[k] === b[k]);

export default function Visuals() {
  const { settings, updateSettings, toast } = useApp();
  const saved = settings.visuals || { applied: null, profiles: [] };
  const [draft, setDraft] = useState(() => saved.applied || PRESETS[0].profile);
  const [busy, setBusy] = useState(false);
  const desktop = !!modsApi && !!fflagsApi;
  const preset = PRESETS.find((p) => same(p.profile, draft));
  const dirty = !same(draft, saved.applied);
  const edit = (patch) => setDraft((d) => ({ ...d, ...patch, ...(("textures" in patch || "aa" in patch || "grass" in patch || "detail" in patch) && !("quality" in patch) ? { quality: "custom" } : {}) }));

  const apply = async (p) => {
    setBusy(true);
    try {
      if (p.sky && p.sky !== "custom") { const r = await modsApi.skyOnline(skyOf(p.sky)); if (!r.ok) throw new Error(r.error); }
      else if (p.sky === null) { const r = await modsApi.remove("sky"); if (r.ok === false) throw new Error(r.error); }
      const cur = await fflagsApi.get();
      await fflagsApi.set(mergeFlags(cur.flags, p));
      updateSettings({ visuals: { ...saved, applied: p } });
      toast("Visuals applied. They show the next time a game starts.", "success");
    } catch (e) { toast(e.message || String(e), "error"); }
    setBusy(false);
  };
  const turnOff = async () => {
    setBusy(true);
    try {
      await modsApi.remove("sky");
      const cur = await fflagsApi.get();
      await fflagsApi.set(mergeFlags(cur.flags, null));
      updateSettings({ visuals: { ...saved, applied: null } });
      toast("Visuals are off. Roblox looks the way the game made it.", "success");
    } catch (e) { toast(e.message || String(e), "error"); }
    setBusy(false);
  };
  const importSky = async () => {
    const r = await modsApi.skyImport();
    if (r.cancelled) return;
    if (!r.ok) return toast(r.error, "error");
    const next = { ...draft, sky: "custom" };
    setDraft(next); updateSettings({ visuals: { ...saved, applied: { ...next } } });
    toast("Your sky is in. It shows the next time a game starts.", "success");
  };
  const saveProfile = () => {
    const name = window.prompt("Name this look", preset ? `My ${preset.name}` : "My look");
    if (!name) return;
    const p = validate({ ...draft, name });
    updateSettings({ visuals: { ...saved, profiles: [...saved.profiles.filter((x) => x.name !== p.name), p] } });
    setDraft(p); toast(`Saved “${p.name}”.`, "success");
  };
  const exportProfile = () => {
    const blob = new Blob([JSON.stringify(validate({ ...draft, name: draft.name || "Moony look" }), null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${(draft.name || "moony-look").replace(/[^\w-]+/g, "-").toLowerCase()}.moonyvisuals.json` });
    a.click(); URL.revokeObjectURL(a.href);
  };
  const importProfile = () => {
    const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json" });
    input.onchange = async () => {
      try {
        const p = validate(JSON.parse(await input.files[0].text()));
        if (p.sky && p.sky !== "custom" && !skyOf(p.sky)) p.sky = null; // a sky this Moony doesn't have falls back to Roblox's
        if (p.sky === "custom") p.sky = null; // imported skies aren't inside profile files
        updateSettings({ visuals: { ...saved, profiles: [...saved.profiles.filter((x) => x.name !== p.name), p] } });
        setDraft(p); toast(`Imported “${p.name}”. Press Apply to use it.`, "success");
      } catch (e) { toast(e instanceof SyntaxError ? "That file isn't valid JSON." : e.message, "error"); }
    };
    input.click();
  };

  const hero = previewOf(draft.sky);
  const before = saved.applied ? previewOf(saved.applied.sky) : null;
  const compare = hero && saved.applied && saved.applied.sky !== draft.sky;
  const [cut, setCut] = useState(50);
  const status = useMemo(() => !saved.applied ? "Off" : dirty ? "Changes not applied" : "On", [saved.applied, dirty]);

  return (
    <div className="page visuals">
      <header className="page-head">
        <h1>Visuals</h1>
        <p>Skies and graphics settings for Roblox, applied by Moony every time a game starts.</p>
      </header>

      <section className="vx-hero">
        {hero ? <img className="vx-hero-img" src={hero} alt="" key={hero} /> : <div className="vx-hero-img vx-default">{draft.sky === "custom" ? "Your imported sky" : "Roblox's own sky"}</div>}
        {compare && (
          <div className="vx-compare" style={{ "--cut": cut + "%" }}>
            {before ? <img src={before} alt="" className="vx-before" /> : <div className="vx-before vx-default">Roblox's own sky</div>}
            <i className="vx-cut" /><span className="vx-tag l">Now</span><span className="vx-tag r">New</span>
            <input type="range" min="0" max="100" value={cut} onChange={(e) => setCut(Number(e.target.value))} aria-label="Compare current and new sky" />
          </div>
        )}
        <div className="vx-hero-top">
          <div className={"vx-status " + (status === "On" ? "on" : status === "Off" ? "off" : "pending")}><i />{status}</div>
        </div>
        <div className="vx-hero-body">
          <div className="vx-hero-title">
            <small>{preset ? "Preset" : "Custom look"}</small>
            <b>{preset ? preset.name : draft.name || "Custom look"}</b>
            <span>{preset ? preset.desc : `${draft.sky === null ? "Roblox sky" : draft.sky === "custom" ? "Your sky" : skyOf(draft.sky)?.name} · ${QUALITY[draft.quality]?.label || "Custom"} quality`}</span>
          </div>
          <div className="vx-actions">
            <button className="btn secondary" disabled={!desktop || busy || !saved.applied} onClick={turnOff}><Power size={14} /> Turn off</button>
            <button className="btn primary lg" disabled={!desktop || busy || !dirty} onClick={() => apply(draft)}><Check size={16} /> {busy ? "Applying…" : dirty ? "Apply" : "Applied"}</button>
          </div>
        </div>
        <Scroller className="vx-strip">
          {PRESETS.map((p) => (
            <button key={p.id} className={"vx-chipset" + (same(p.profile, draft) ? " on" : "")} onClick={() => setDraft(p.profile)}>
              <span>{previewOf(p.profile.sky) ? <img src={previewOf(p.profile.sky)} alt="" loading="lazy" /> : null}</span>
              <b>{p.name}</b>
            </button>
          ))}
        </Scroller>
      </section>
      <p className="vx-note vx-under">{desktop ? "Shows when you start a game from Moony. Bloxstrap, Fishstrap and the Roblox website use their own copy of Roblox, so they won't show it." : "Visuals change files in your Roblox install, so they work in the desktop app."}</p>

      <div className="vx-cols">
        <section className="vx-block">
          <h2>Sky</h2>
          <div className="vx-skies">
            <button className={"vx-sky" + (draft.sky === null ? " on" : "")} onClick={() => edit({ sky: null })}><span className="vx-thumb"><i>Roblox sky</i></span><b>Roblox default</b></button>
            {SKIES.map((s) => (
              <button key={s.id} className={"vx-sky" + (draft.sky === s.id ? " on" : "")} onClick={() => edit({ sky: s.id })} title={s.mood}>
                <span className="vx-thumb"><img src={SITE + s.preview} alt="" loading="lazy" /></span><b>{s.name}</b>
              </button>
            ))}
            {draft.sky === "custom" && <button className="vx-sky on"><span className="vx-thumb"><i>Imported</i></span><b>Your sky</b></button>}
          </div>
          <button className="btn ghost sm vx-import" disabled={!desktop} onClick={importSky}><ImagePlus size={14} /> Import your own sky (6 images)</button>
        </section>

        <section className="vx-block">
          <h2>Graphics</h2>
          <div className="vx-row">
            <span>Quality</span>
            <div className="segmented">
              {Object.entries(QUALITY).map(([k, q]) => <button key={k} className={draft.quality === k ? "on" : ""} onClick={() => { const vals = { ...q }; delete vals.label; edit({ quality: k, ...vals }); }}>{q.label}</button>)}
            </div>
          </div>
          {Object.entries(OPTIONS).map(([k, o]) => (
            <div className="vx-row" key={k}>
              <span>{o.label}</span>
              <div className="segmented">{o.values.map((v) => <button key={String(v)} className={draft[k] === v ? "on" : ""} onClick={() => edit({ [k]: v })}>{o.names[v]}</button>)}</div>
            </div>
          ))}
        </section>
      </div>

      <section className="vx-block">
        <h2>Your looks</h2>
        <div className="vx-profiles">
          {saved.profiles.length === 0 && <p className="vx-note">Change anything above, then save it here to switch back to it in one click.</p>}
          {saved.profiles.map((p) => (
            <div key={p.name} className={"vx-prof" + (same(p, draft) ? " on" : "")}>
              <button className="vx-prof-main" onClick={() => setDraft(p)}><b>{p.name}</b><small>{p.sky === null ? "Roblox sky" : p.sky === "custom" ? "Your sky" : skyOf(p.sky)?.name || "Roblox sky"} · {QUALITY[p.quality]?.label || "Custom"}</small></button>
              <button className="icon-btn" aria-label={`Delete ${p.name}`} onClick={() => updateSettings({ visuals: { ...saved, profiles: saved.profiles.filter((x) => x.name !== p.name) } })}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="vx-tools">
          <button className="btn secondary sm" onClick={saveProfile}><Save size={14} /> Save this look</button>
          <button className="btn ghost sm" onClick={exportProfile}><Download size={14} /> Export</button>
          <button className="btn ghost sm" onClick={importProfile}><Upload size={14} /> Import</button>
          <button className="btn ghost sm" onClick={() => setDraft(PRESETS[0].profile)}><FileUp size={14} /> Reset to Vanilla Enhanced</button>
        </div>
      </section>

      <details className="vx-limits">
        <summary><Info size={14} /> What Roblox lets Moony change</summary>
        <ul>
          <li><b>Works:</b> the sky (in games that use Roblox's default sky), texture detail, anti-aliasing, grass and far detail.</li>
          <li><b>Set by each game, not by Moony:</b> lighting, bloom, colour, fog, shadows and time of day. Games that place their own sky also keep it.</li>
          <li><b>Not possible:</b> moving skies and custom shaders. Roblox reads sky images once when a game starts, and drawing shaders on top of Roblox would mean injecting into it, which Roblox's anti-cheat bans.</li>
        </ul>
      </details>
    </div>
  );
}
