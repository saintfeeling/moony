import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Code2, Download, RotateCcw, Search, Upload, X } from "lucide-react";
import { useApp } from "../../lib/store";
import { fflagsApi } from "../../lib/bridge";
import { Empty, Select, Toggle } from "../ui";
import { PRESETS, SECTIONS, TWEAKS, TWEAK_FLAGS, applyPreset, byId, exportText, isChanged, label, parseImport, presetOn, readTweak, resetTweaks, writeTweak } from "../../lib/tweaks";
import "./tweaks.css";

// Tune: the friendly side of FFlags. Each change is saved straight to Roblox's ClientAppSettings.json.
export default function TuneFlags({ onAdvanced }) {
  const { toast } = useApp();
  const [st, setSt] = useState(null);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const file = useRef(null);
  useEffect(() => { fflagsApi.get().then(setSt).catch(() => setSt({ installed: false, flags: {} })); }, []);
  const flags = useMemo(() => st?.flags || {}, [st]);

  const save = async (next, msg) => {
    setBusy(true);
    try { const s = await fflagsApi.set(next); setSt(s); setSaved(true); if (msg) toast(msg, "success"); }
    catch (e) { toast(String(e?.message || e).replace(/^.*Error: /, ""), "error"); }
    setBusy(false);
  };

  if (!st) return <div className="tn-loading" />;
  if (!st.installed) return <Empty icon={Code2} title="Roblox isn't installed" text="Install Roblox, then come back to tune it." action={<a className="btn primary" href="https://www.roblox.com/download" target="_blank" rel="noreferrer">Get Roblox</a>} />;

  const changed = TWEAKS.filter((t) => isChanged(t, flags));
  const other = Object.keys(flags).filter((k) => !TWEAK_FLAGS.has(k));
  const needle = q.trim().toLowerCase();
  const match = (t) => (!only || isChanged(t, flags)) && (!needle || [t.label, t.text, SECTIONS.find((s) => s.id === t.section).title, ...(t.kind === "toggle" ? Object.keys(t.on) : t.options.flatMap(([, l, f]) => [l, ...Object.keys(f)]))].join(" ").toLowerCase().includes(needle));
  const shown = TWEAKS.filter(match);

  const doExport = () => {
    const url = URL.createObjectURL(new Blob([exportText(flags)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "moony-tweaks.json" });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Tweaks exported", "success");
  };
  const doImport = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    try { const next = parseImport(await f.text()); await save(next, `Imported ${Object.keys(next).length} flags. Restart Roblox to use them.`); }
    catch (x) { toast(x.message, "error"); }
  };

  return (
    <div className="tn">
      <section className="tn-presets" aria-label="Presets">
        {PRESETS.map((p, i) => {
          const on = presetOn(p, flags);
          return (
            <button key={p.id} className={"tn-preset" + (on ? " on" : "")} disabled={busy} aria-pressed={on}
              onClick={() => save(on ? resetTweaks(TWEAKS, flags) : applyPreset(p, flags), on ? `${p.name} removed` : `${p.name} applied. Restart Roblox to use it.`)}>
              <span className="tn-preset-head"><span className="tn-preset-n">{String(i + 1).padStart(2, "0")}</span>{on && <span className="tn-preset-tick"><Check size={12} /></span>}</span>
              <b>{p.name}</b>
              <small>{p.text}</small>
              <ul>{Object.entries(p.values).filter(([id]) => byId[id].kind !== "toggle" || p.values[id]).slice(0, 4).map(([id, v]) => <li key={id}><span>{byId[id].label}</span><em>{label(byId[id], v)}</em></li>)}
                {Object.keys(p.values).length > 4 && <li className="more">+{Object.keys(p.values).length - 4} more</li>}</ul>
              <span className="tn-preset-act">{on ? "In use · click to undo" : "Use preset"}</span>
            </button>
          );
        })}
      </section>

      <div className="tn-bar">
        <label className="tn-search"><Search size={14} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tweaks or flag names" aria-label="Search tweaks" />{q && <button onClick={() => setQ("")} aria-label="Clear search"><X size={13} /></button>}</label>
        <div className="tn-seg" role="group" aria-label="Filter">
          <button className={!only ? "on" : ""} onClick={() => setOnly(false)} aria-pressed={!only}>All</button>
          <button className={only ? "on" : ""} onClick={() => setOnly(true)} aria-pressed={only}>Changed<i>{changed.length}</i></button>
        </div>
        <span className="grow" />
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={doImport} />
        <button className="btn sm ghost" onClick={() => file.current?.click()}><Upload size={13} /> Import</button>
        <button className="btn sm ghost" onClick={doExport}><Download size={13} /> Export</button>
        <button className="btn sm secondary" disabled={!changed.length || busy} onClick={() => save(resetTweaks(TWEAKS, flags), "Tweaks reset to Roblox's defaults")}><RotateCcw size={13} /> Reset all</button>
      </div>

      <div className={"tn-note" + (saved ? " hot" : "")}>
        <RotateCcw size={13} />
        {saved ? <span><b>Saved.</b> Close and reopen Roblox to see the change. Every tweak here needs a Roblox restart.</span>
          : <span>Every tweak here is read when Roblox starts, so restart Roblox after changing one. Roblox {st.version ? <code>{st.version.replace(/^version-/, "")}</code> : "player"}.</span>}
      </div>

      {SECTIONS.map((s) => {
        const list = shown.filter((t) => t.section === s.id);
        if (!list.length) return null;
        const dirty = list.filter((t) => isChanged(t, flags));
        return (
          <section key={s.id} className="tn-sec">
            <header>
              <div><h3>{s.title}</h3><p>{s.text}</p></div>
              {dirty.length > 0 && <button className="tn-reset" disabled={busy} onClick={() => save(resetTweaks(list, flags), `${s.title} reset`)}><RotateCcw size={12} /> Reset {s.title.toLowerCase()}</button>}
            </header>
            <div className="tn-rows">{list.map((t) => <Row key={t.id} t={t} flags={flags} busy={busy} onSet={(v) => save(writeTweak(t, flags, v))} />)}</div>
          </section>
        );
      })}
      {!shown.length && <div className="tn-none">{only ? "Nothing changed yet. Every tweak is at Roblox's default." : <>No tweak matches “{q}”.</>}</div>}

      {(only || needle === "") && other.length > 0 && (
        <section className="tn-sec tn-other">
          <header><div><h3>Other flags in your file</h3><p>Set by hand or by a library preset. Edit them in Advanced.</p></div><button className="tn-reset" onClick={onAdvanced}><Code2 size={12} /> Open Advanced</button></header>
          <div className="tn-flaglist">{other.map((k) => <span key={k}><code>{k}</code><em>{String(flags[k])}</em></span>)}</div>
        </section>
      )}
    </div>
  );
}

function Row({ t, flags, busy, onSet }) {
  const v = readTweak(t, flags);
  const changed = isChanged(t, flags);
  const opts = t.kind === "choice" ? t.options.map(([o, l]) => ({ value: o, label: l })) : null;
  return (
    <div className={"tn-row" + (changed ? " changed" : "")}>
      <div className="tn-row-txt">
        <b>{t.label}{changed && <span className="tn-dot">Changed</span>}</b>
        <small>{t.text}</small>
      </div>
      <div className="tn-ctl">
        {t.kind === "toggle" ? <>{v === "custom" && <em className="tn-custom">Custom</em>}<Toggle checked={v === true} onChange={(x) => !busy && onSet(x)} label={t.label} /></>
          : opts.length <= 5 ? (
            <div className="tn-seg small" role="radiogroup" aria-label={t.label}>
              {opts.map((o) => <button key={o.value} role="radio" aria-checked={v === o.value} className={v === o.value ? "on" : ""} disabled={busy} onClick={() => onSet(o.value)}>{o.label}</button>)}
              {v === "custom" && <span className="tn-custom">Custom</span>}
            </div>
          ) : <Select value={v} options={v === "custom" ? [{ value: "custom", label: "Custom" }, ...opts] : opts} onChange={(x) => x !== "custom" && onSet(x)} width={150} />}
      </div>
    </div>
  );
}
