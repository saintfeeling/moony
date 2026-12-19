import { Check, Lock } from "lucide-react";
import { RedeemButton } from "../components/Community";
import { useApp } from "../lib/store";
import { BG_STYLES, PALETTES, PALETTE_GROUPS, activePalette, bgGradient, customPalette } from "../lib/themes";
import { SOUND_VOICES, playSound } from "../lib/sounds";
import { Slider, Toggle } from "../components/ui";
import "../design/themes.css";

const vars = (p) => ({ "--p-bg": p.bg, "--p-side": p.side, "--p-card": p.card, "--p-tx": p.tx, "--p-mute": p.mute, "--p-ac": p.ac, "--p-ac2": p.ac2 || p.ac });

// A tiny Moony window in the theme's own colours: flat sidebar, the framed page with its glow, a banner and game tiles.
function Preview({ big }) {
  return (
    <div className={"th-mock" + (big ? " big" : "")} aria-hidden>
      <div className="th-side">
        <i className="th-logo" />
        <i className="th-nav on" /><i className="th-nav" /><i className="th-nav" /><i className="th-nav" />{big && <><i className="th-nav" /><i className="th-nav" /></>}
      </div>
      <div className="th-main">
        <div className="th-hero"><i className="th-t1" /><i className="th-t2" /><i className="th-btn" /><i className="th-fig" /></div>
        <div className="th-row">{Array.from({ length: big ? 5 : 3 }, (_, n) => <i key={n} />)}</div>
      </div>
    </div>
  );
}

function Card({ p, on, onPick, locked }) {
  return (
    <button role="radio" aria-checked={on} aria-disabled={locked || undefined} className={"th-card" + (on ? " on" : "") + (locked ? " locked" : "")} onClick={locked ? undefined : onPick} style={vars(p)} title={locked ? "Unlock with a code from the Moony Discord" : undefined}>
      <Preview />
      <span className="th-info">
        <span className="th-dots"><i style={{ background: p.ac }} /><i style={{ background: p.ac2 || p.ac }} /></span>
        <span><b>{p.name}</b><small>{p.desc}</small></span>
      </span>
      {on && <span className="th-check"><Check size={13} strokeWidth={3} /></span>}
      {locked && <span className="th-lock"><Lock size={11} /> Code</span>}
    </button>
  );
}

export default function Themes() {
  const { settings, updateSettings } = useApp();
  const current = settings.palette || "frost";
  const custom = customPalette(settings.customTheme);
  const active = activePalette(settings);
  const setCustom = (c) => updateSettings({ palette: "custom", customTheme: { ...settings.customTheme, ...c } });
  return (
    <div className="page th-page">
      <section className="th-top" style={vars(active)}>
        <div className="th-top-tx">
          <small>Your theme</small>
          <h1>{active.name}</h1>
          <p>{active.desc}. It changes the whole app right away and stays after a restart.</p>
          <span className="th-dots big"><i style={{ background: active.ac }} /><i style={{ background: active.ac2 || active.ac }} /><i style={{ background: active.card }} /><i style={{ background: active.bg }} /></span>
        </div>
        <Preview big />
      </section>

      <h2 className="th-h">Background style<small>Works with every theme, using its colours</small></h2>
      <div className="th-bgs" role="radiogroup" aria-label="Background style">
        {[["auto", "Auto", "Picks one to suit the theme"], ...BG_STYLES].map(([id, name, desc]) => {
          const pal = activePalette(settings), on = (settings.bgStyle || "auto") === id;
          return (
            <button key={id} role="radio" aria-checked={on} className={"th-bg" + (on ? " on" : "")} onClick={() => updateSettings({ bgStyle: id })} title={desc}>
              <span className="th-bg-swatch" style={{ background: `${bgGradient(id === "auto" ? (pal.glow ? "glow" : "top") : id, pal).replace(/(\d+)px (\d+)px/g, "70% 70%")}, ${pal.bg}` }} />
              <b>{name}</b><small>{desc}</small>
            </button>
          );
        })}
      </div>

      {PALETTE_GROUPS.map(([g, sub]) => (
        <div key={g}>
          {g === "Rewards"
            ? <div className="th-h-row"><h2 className="th-h">{g}<small>{sub}</small></h2><RedeemButton /></div>
            : <h2 className="th-h">{g}<small>{sub}</small></h2>}
          <div className="th-grid" role="radiogroup" aria-label={g + " themes"}>
            {PALETTES.filter((p) => p.group === g).map((p) => <Card key={p.id} p={p} on={current === p.id} locked={p.reward && !(settings.unlocked || []).includes(p.id)} onPick={() => updateSettings({ palette: p.id })} />)}
          </div>
        </div>
      ))}

      <h2 className="th-h">Make your own<small>Three colours, mixed into a full theme</small></h2>
      <div className="th-custom">
        <Card p={{ ...custom, desc: "Your own colours" }} on={current === "custom"} onPick={() => updateSettings({ palette: "custom" })} />
        <div className="th-pickers">
          <label className="th-pick"><input type="color" value={settings.customTheme?.bg || "#0c0d10"} onChange={(e) => setCustom({ bg: e.target.value })} /><span><b>Background</b><small>Keep it dark so text stays readable</small></span></label>
          <label className="th-pick"><input type="color" value={settings.customTheme?.ac || "#3a66f5"} onChange={(e) => setCustom({ ac: e.target.value })} /><span><b>Accent</b><small>Buttons, the active page and the logo</small></span></label>
          <label className="th-pick"><input type="color" value={settings.customTheme?.ac2 || settings.customTheme?.ac || "#3a66f5"} onChange={(e) => setCustom({ ac2: e.target.value })} /><span><b>Glow</b><small>The colour at the top of the window frame</small></span></label>
        </div>
      </div>

      <h2 className="th-h">Sounds</h2>
      <div className="th-sounds">
        <div className="th-srow"><span><b>UI sounds</b><small>A soft sound on buttons, pages and switches, in your theme's voice.</small></span><Toggle checked={settings.uiSounds !== false} onChange={(v) => updateSettings({ uiSounds: v })} label="UI sounds" /></div>
        <div className="th-srow"><span><b>Startup sound</b><small>Plays once when Moony opens.</small></span><Toggle checked={settings.startupSound !== false} onChange={(v) => updateSettings({ startupSound: v })} label="Startup sound" /></div>
        <div className="th-srow"><span><b>Volume</b></span><Slider value={settings.soundVolume ?? 50} min={5} max={100} step={5} onChange={(v) => updateSettings({ soundVolume: v })} format={(v) => v + "%"} /></div>
        <div className="th-srow col"><span><b>Voice</b><small>{`Theme's own is ${activePalette(settings).sound} for ${activePalette(settings).name}. Click one to hear it.`}</small></span>
          <div className="th-chips" role="radiogroup" aria-label="Sound voice" data-nosound>
            {["auto", ...SOUND_VOICES].map((id) => <button key={id} role="radio" aria-checked={(settings.soundVoice || "auto") === id} className={(settings.soundVoice || "auto") === id ? "on" : ""} onClick={() => { updateSettings({ soundVoice: id }); playSound(id === "auto" ? activePalette(settings).sound : id, "start", (settings.soundVolume ?? 50) / 100); }}>{id === "auto" ? "Theme's own" : id[0].toUpperCase() + id.slice(1)}</button>)}
          </div>
        </div>
      </div>

    </div>
  );
}
