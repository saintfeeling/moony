import { useEffect, useMemo, useState } from "react";
import { Brush, Check, Code2, FileUp, Globe, Plus, RefreshCw, RotateCcw, Save, Sliders, Wand2, Braces, Eraser, WifiOff } from "lucide-react";
import { MousePointer2, Type } from "lucide-react";
import { useApp } from "../lib/store";
import { fflagsApi, modsApi } from "../lib/bridge";
import { Empty } from "../components/ui";
import TuneFlags from "../components/tweaks/TuneFlags";

// Only cursors and text are offered; sounds were dropped from Moony.
const GROUPS = ["Cursors", "Text"];
const GROUP_ICON = { Cursors: MousePointer2, Text: Type };

import { LnPage, LnPanel } from "../components/LnPage";

export default function Tweaks() {
  const [tab, setTab] = useState("tune");
  return (
    <LnPage title="Game tweaks" sub="Frame rate, graphics, cursors and fonts for Roblox. Changes apply the next time Roblox starts." className="tweaks twx"
      actions={<div className="twx-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "tune"} className={tab === "tune" ? "on" : ""} onClick={() => setTab("tune")}><Wand2 size={14} />Tune</button>
          <button role="tab" aria-selected={tab === "mods"} className={tab === "mods" ? "on" : ""} onClick={() => setTab("mods")}><Brush size={14} />Mods</button>
          <button role="tab" aria-selected={tab === "fflags"} className={tab === "fflags" ? "on" : ""} onClick={() => setTab("fflags")}><Sliders size={14} />Advanced</button>
        </div>}>
      {!modsApi ? <Empty icon={Wand2} title="Desktop app only" text="Tweaks change files in your Roblox install, so they work in the desktop app." />
        : tab === "tune" ? <TuneFlags onAdvanced={() => setTab("fflags")} /> : tab === "mods" ? <Mods /> : <FFlags />}
    </LnPage>
  );
}

function Mods() {
  const { toast } = useApp();
  const [st, setSt] = useState(null);
  const [sel, setSel] = useState("cursor");
  const [rev, setRev] = useState(0);
  useEffect(() => { modsApi.status().then(setSt); return modsApi.onReapplied((s) => { setSt(s); toast("Roblox updated, so Moony re-applied your mods", "success"); }); }, [toast]);
  const run = async (p, msg) => {
    const r = await p;
    if (r?.cancelled) return;
    if (!r?.ok) return toast(r?.error || "Something went wrong", "error");
    setSt(r.status); setRev((x) => x + 1);
    toast(msg + " Restart Roblox to see it in game.", "success");
  };
  const kinds = useMemo(() => (st ? Object.entries(st.kinds).filter(([, v]) => v.available && GROUPS.includes(v.group)) : []), [st]);
  if (!st) return null;
  if (!st.installed) return <Empty icon={Wand2} title="Roblox isn't installed" text="Install Roblox, then come back to mod it." action={<a className="btn primary" href="https://www.roblox.com/download" target="_blank" rel="noreferrer">Get Roblox</a>} />;
  const key = kinds.some(([k]) => k === sel) ? sel : kinds[0]?.[0];
  const cur = key && st.kinds[key];
  if (!cur) return <Empty icon={Wand2} title="Nothing to change here yet" text="This Roblox version has no cursor or font files Moony can swap." />;

  return (
    <>
      {GROUPS.map((g) => {
        const items = kinds.filter(([, v]) => v.group === g);
        if (!items.length) return null;
        const Icon = GROUP_ICON[g];
        return (
          <section key={g} className="twx-group">
            <h3 className="twx-h">{g}</h3>
            <div className="twx-picks">
              {items.map(([k, v]) => (
                <button key={k} className={"twx-pick" + (key === k ? " on" : "")} onClick={() => setSel(k)}>
                  <span className="twx-pick-ic"><Icon size={16} /></span>
                  <span className="twx-pick-txt"><b>{v.label}</b><small>{v.current ? v.current.name : "Roblox default"}</small></span>
                  {v.current && <span className="twx-changed"><Check size={11} /></span>}
                </button>
              ))}
            </div>
          </section>
        );
      })}

      <section className="twx-detail" key={key}>
        <header>
          <div><b>{cur.label}</b><small>{cur.current ? `Using ${cur.current.name}` : "Using Roblox's default"}</small></div>
          <div className="twx-actions">
            {Object.entries(cur.presets).map(([pk, label]) => (
              <button key={pk} className={"btn sm " + (cur.current?.preset === pk ? "primary" : "secondary")} onClick={() => run(modsApi.preset(key, pk), `${label} applied.`)}>{label}</button>
            ))}
            <button className="btn sm secondary" onClick={() => run(modsApi.pick(key), `${cur.label} applied.`)}><FileUp size={13} /> Choose file</button>
            {cur.current && <button className="btn sm ghost" onClick={() => run(modsApi.remove(key), `${cur.label} reset to Roblox's default.`)}><RotateCcw size={13} /> Reset</button>}
          </div>
        </header>
        <ModPreview kind={key} group={cur.group} rev={rev} />
        {cur.group === "Cursors" && modsApi.online && <OnlineCursors kind={key} current={cur.current?.name} onPick={(item) => run(modsApi.online(key, item), `${item.name} applied.`)} />}
        <p className="twx-foot">Accepts {cur.ext.join(", ")}. Moony keeps Roblox's originals and puts your mods back after Roblox updates ({st.version}{st.upToDate ? ", applied" : ""}).</p>
      </section>
    </>
  );
}

let cursorCache = null;
function OnlineCursors({ kind, current, onPick }) {
  const [items, setItems] = useState(cursorCache);
  useEffect(() => { if (!cursorCache) fetch("https://moonylauncher.xyz/cursors.json", { cache: "no-store" }).then((r) => r.json()).then((j) => { cursorCache = j.items || []; setItems(cursorCache); }).catch(() => setItems([])); }, []);
  const want = kind === "crosshair" ? "crosshair" : "cursor";
  const list = (items || []).filter((x) => x.kind === want);
  if (!items || !list.length) return null;
  return (
    <div className="twx-cursors">
      {list.map((it) => (
        <button key={it.id} className={"twx-cur" + (current === it.name ? " on" : "")} onClick={() => onPick(it)} title={it.name}>
          <span><img src={it.url} alt="" /></span><small>{it.name}</small>
        </button>
      ))}
    </div>
  );
}

// Roblox cursor images are 64px; draw them at normal mouse size so the preview matches what you see in game.
const SMALL = 32;
function useSmall(src) {
  const [out, setOut] = useState(null);
  useEffect(() => {
    if (!src) return setOut(null);
    const img = new Image();
    img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = SMALL; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, SMALL, SMALL); setOut(c.toDataURL()); };
    img.onerror = () => setOut(src);
    img.src = src;
  }, [src]);
  return out;
}

function ModPreview({ kind, group, rev }) {
  const [p, setP] = useState(null);
  const [compare, setCompare] = useState(false);
  useEffect(() => { modsApi.preview(kind).then(setP).catch(() => setP({})); }, [kind, rev]);
  const raw = p && (compare || !p.current ? p.original : p.current);
  const shown = useSmall(group === "Cursors" ? raw : null);
  if (!p) return <div className="twx-stage" />;
  if (group === "Cursors") {
    return (
      <div className="twx-stage cursor" style={{ cursor: shown ? `url(${shown}) ${SMALL / 2} ${SMALL / 2}, auto` : "auto" }}>
        {shown && <img src={shown} alt="" className="twx-cur-big" />}
        <span className="twx-hint">Move your mouse here to try {compare ? "the original" : "it"}</span>
        {p.current && <button className="btn sm secondary twx-compare" onMouseDown={() => setCompare(true)} onMouseUp={() => setCompare(false)} onMouseLeave={() => setCompare(false)}>Hold to compare</button>}
      </div>
    );
  }
  return <FontPreview src={p.current} />;
}

function FontPreview({ src }) {
  const [family, setFamily] = useState(null);
  useEffect(() => {
    if (!src) return setFamily(null);
    const f = new FontFace("MoonyModFont", `url(${src})`);
    f.load().then((ff) => { document.fonts.add(ff); setFamily("MoonyModFont"); }).catch(() => setFamily(null));
  }, [src]);
  return (
    <div className="twx-stage font" style={{ fontFamily: family ? `${family}, sans-serif` : "'Builder Sans', 'Inter Variable', sans-serif" }}>
      <div className="twx-font-big">The quick brown fox</div>
      <div className="twx-font-ui"><span>PLAY</span><span>Settings</span><span>Leaderboard</span></div>
      <div className="twx-font-chat"><b>Player123:</b> gg everyone, that obby was hard!</div>
    </div>
  );
}

// FFlags: online presets plus one JSON editor. What you save here is exactly what Roblox gets.
const sameFlag = (a, b) => String(a) === String(b);

function FFlags() {
  const { toast } = useApp();
  const [st, setSt] = useState(null);
  const [raw, setRaw] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { fflagsApi.get().then((s) => { setSt(s); setRaw(JSON.stringify(s.flags, null, 2)); }); }, []);
  if (!st) return null;
  if (!st.installed) return <Empty icon={Code2} title="Roblox isn't installed" text="Install Roblox, then come back." action={<a className="btn primary" href="https://www.roblox.com/download" target="_blank" rel="noreferrer">Get Roblox</a>} />;
  const saved = JSON.stringify(st.flags, null, 2);
  let parsed = null; try { parsed = JSON.parse(raw || "{}"); } catch { /* shown below */ }
  const valid = parsed && typeof parsed === "object" && !Array.isArray(parsed);
  const count = valid ? Object.keys(parsed).length : 0;
  const dirty = raw.trim() !== saved.trim();
  const lines = raw.split("\n").length;
  const edit = (v) => { setRaw(v); try { const j = JSON.parse(v || "{}"); setErr(j && typeof j === "object" && !Array.isArray(j) ? "" : "Flags must be one JSON object, like {\"FFlagName\": true}"); } catch (x) { setErr(x.message); } };
  const save = async () => {
    if (!valid) return toast("Fix the JSON first", "error");
    try { const s = await fflagsApi.set(parsed); setSt(s); setRaw(JSON.stringify(s.flags, null, 2)); toast("Flags saved. Restart Roblox to apply them.", "success"); }
    catch (e) { toast(e.message.replace(/^.*Error: /, ""), "error"); }
  };
  const applyPreset = (p) => {
    if (!valid) return toast("Fix the JSON first", "error");
    const next = { ...parsed };
    const on = Object.entries(p.flags).every(([k, v]) => Object.prototype.hasOwnProperty.call(next, k) && sameFlag(next[k], v));
    if (on) for (const k of Object.keys(p.flags)) delete next[k];
    else {
      // Renderers conflict, so only one can be on at a time.
      if (Object.keys(p.flags).some((k) => /^FFlagDebugGraphicsPrefer/.test(k))) for (const k of Object.keys(next)) if (/^FFlagDebugGraphicsPrefer/.test(k)) delete next[k];
      Object.assign(next, p.flags);
    }
    edit(JSON.stringify(next, null, 2));
    toast(on ? `${p.name} removed from your flags` : `${p.name} added. Save to apply.`, on ? "info" : "success");
  };
  return (
    <>
    <PresetLibrary draft={valid ? parsed : null} onToggle={applyPreset} />
    <section className="twx-json">
      <header>
        <div><b>Engine flags</b><small>{valid ? `${count} flag${count === 1 ? "" : "s"}` : "Not valid JSON yet"}{dirty ? " · not saved" : ""}</small></div>
        <div className="twx-actions">
          <button className="btn sm ghost" disabled={!valid} onClick={() => edit(JSON.stringify(parsed, null, 2))}><Braces size={13} /> Format</button>
          <button className="btn sm ghost" onClick={() => edit("{\n}")}><Eraser size={13} /> Clear</button>
          {dirty && <button className="btn sm ghost" onClick={() => edit(saved)}><RotateCcw size={13} /> Undo changes</button>}
          <button className="btn sm primary" disabled={!dirty || !valid} onClick={save}><Save size={13} /> Save to Roblox</button>
        </div>
      </header>
      <div className={"twx-editor" + (err ? " bad" : "")}>
        <pre className="twx-lines" aria-hidden>{Array.from({ length: lines }, (_, i) => i + 1).join("\n")}</pre>
        <textarea spellCheck={false} value={raw} onChange={(e) => edit(e.target.value)} aria-label="FFlags JSON" onScroll={(e) => (e.currentTarget.previousSibling.scrollTop = e.currentTarget.scrollTop)}
          onKeyDown={(e) => { if (e.key === "Tab") { e.preventDefault(); const t = e.currentTarget, a = t.selectionStart; edit(raw.slice(0, a) + "  " + raw.slice(t.selectionEnd)); requestAnimationFrame(() => (t.selectionStart = t.selectionEnd = a + 2)); } if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); } }} />
      </div>
      <p className={"twx-foot" + (err ? " bad" : "")}>{err || "Paste a JSON object of flags. Saving replaces all your flags. Roblox ignores flags that aren't on its allowlist. Ctrl+S saves."}</p>
    </section>
    </>
  );
}

// Preset library: fetched from moonylauncher.xyz by the desktop host, with a bundled offline copy.
function PresetLibrary({ draft, onToggle }) {
  const [lib, setLib] = useState(null);
  const [tag, setTag] = useState("All");
  useEffect(() => {
    let alive = true;
    Promise.resolve(fflagsApi?.presets?.()).then((v) => {
      if (alive) setLib(v && Array.isArray(v.presets) ? v : { presets: [], online: false });
    }).catch(() => alive && setLib({ presets: [], online: false }));
    return () => { alive = false; };
  }, []);
  if (!lib) return <div className="twx-presets loading"><RefreshCw size={14} className="spin" /> Loading presets…</div>;
  const presets = lib.presets.filter((p) => p && typeof p.name === "string" && p.flags && typeof p.flags === "object");
  if (!presets.length) return null;
  const tags = ["All", ...new Set(presets.map((p) => p.tag).filter(Boolean))];
  const list = presets.filter((p) => tag === "All" || p.tag === tag);
  const updated = lib.updated ? new Date(`${lib.updated}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : null;
  const applied = (p) => !!draft && Object.entries(p.flags).every(([k, v]) => Object.prototype.hasOwnProperty.call(draft, k) && sameFlag(draft[k], v));
  return (
    <div className="twx-presets">
      <header>
        <div className="twx-presets-title">
          <b>Preset library</b>
          <small>{lib.online ? "Fetched from moonylauncher.xyz" : "Offline copy bundled with Moony"}{updated ? ` · updated ${updated}` : ""}</small>
        </div>
        <span className={"twx-preset-src" + (lib.online ? " on" : "")}>{lib.online ? <Globe size={12} /> : <WifiOff size={12} />}{lib.online ? "Online" : "Offline"}</span>
        <div className="twx-preset-tags" role="group" aria-label="Preset categories">
          {tags.map((t) => <button key={t} type="button" className={"twx-ptag" + (tag === t ? " on" : "")} onClick={() => setTag(t)} aria-pressed={tag === t}>{t}</button>)}
        </div>
      </header>
      <div className="twx-preset-grid">
        {list.map((p) => {
          const on = applied(p);
          const n = Object.keys(p.flags).length;
          return (
            <button key={p.id || p.name} type="button" className={"twx-preset" + (on ? " on" : "")} onClick={() => onToggle(p)} disabled={!draft} aria-pressed={on}
              title={Object.entries(p.flags).map(([k, v]) => `${k} = ${v}`).join("\n")}>
              <span className="twx-preset-top"><span>{p.tag || "Preset"}</span><span>{n} flag{n === 1 ? "" : "s"}</span></span>
              <b>{p.name}</b>
              <small>{p.desc || "Adds this preset's engine flags."}</small>
              <span className="twx-preset-act">{on ? <><Check size={13} /> Added · click to remove</> : <><Plus size={13} /> Add to flags</>}</span>
            </button>
          );
        })}
      </div>
      <p className="twx-preset-foot">Click a preset to add its flags to the editor. Review them, then save to apply.</p>
    </div>
  );
}
