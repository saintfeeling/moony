import { useApp } from "../lib/store";
import { BG_STYLES, activePalette, bgGradient } from "../lib/themes";
import { SOUND_VOICES, playSound } from "../lib/sounds";
import { Slider, Toggle } from "../components/ui";
import { BackgroundCard } from "./Settings";

// The swatches preview each background style in the app's own greys.
const MONO = { bg: "#09090b", ac: "#ffffff", ac2: "#a1a1aa" };

export default function Themes() {
  const { settings, updateSettings } = useApp();
  const voice = activePalette(settings).sound;
  return (
    <div className="page th-page">
      <header className="ln-head"><div className="ln-head-txt"><h1>Themes</h1><p>The background behind the app, and how it sounds.</p></div></header>
      <h2 className="th-h">Background style<small>A soft light painted behind every page</small></h2>
      <div className="th-bgs" role="radiogroup" aria-label="Background style">
        {[["auto", "Auto", "Plain, the default"], ...BG_STYLES].map(([id, name, desc]) => {
          const on = (settings.bgStyle || "auto") === id;
          return (
            <button key={id} role="radio" aria-checked={on} className={"th-bg" + (on ? " on" : "")} onClick={() => updateSettings({ bgStyle: id })} title={desc}>
              <span className="th-bg-swatch" style={{ background: `${bgGradient(id === "auto" ? "none" : id, MONO).replace(/(\d+)px (\d+)px/g, "70% 70%")}, ${MONO.bg}` }} />
              <b>{name}</b><small>{desc}</small>
            </button>
          );
        })}
      </div>

      <h2 className="th-h">Custom background<small>A picture, GIF or video behind the whole app</small></h2>
      <BackgroundCard s={settings} u={updateSettings} />

      <h2 className="th-h">Sounds</h2>
      <div className="th-sounds">
        <div className="th-srow"><span><b>UI sounds</b><small>A soft sound on buttons, pages and switches.</small></span><Toggle checked={settings.uiSounds !== false} onChange={(v) => updateSettings({ uiSounds: v })} label="UI sounds" /></div>
        <div className="th-srow"><span><b>Startup sound</b><small>Plays once when Moony opens.</small></span><Toggle checked={settings.startupSound !== false} onChange={(v) => updateSettings({ startupSound: v })} label="Startup sound" /></div>
        <div className="th-srow"><span><b>Volume</b></span><Slider value={settings.soundVolume ?? 50} min={5} max={100} step={5} onChange={(v) => updateSettings({ soundVolume: v })} format={(v) => v + "%"} /></div>
        <div className="th-srow col"><span><b>Voice</b><small>Click one to hear it.</small></span>
          <div className="th-chips" role="radiogroup" aria-label="Sound voice" data-nosound>
            {["auto", ...SOUND_VOICES].map((id) => <button key={id} role="radio" aria-checked={(settings.soundVoice || "auto") === id} className={(settings.soundVoice || "auto") === id ? "on" : ""} onClick={() => { updateSettings({ soundVoice: id }); playSound(id === "auto" ? voice : id, "start", (settings.soundVolume ?? 50) / 100); }}>{id === "auto" ? "Default" : id[0].toUpperCase() + id.slice(1)}</button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
