import { PRESETS, mergeFlags } from "./visuals.js";
import catalog from "./skies.json" with { type: "json" };

const look = (id) => PRESETS.find((p) => p.id === id)?.profile ?? null;

/** Ready-made setups. Their `hud` is merged over the current HUD, so your widget layout stays. */
export const STARTERS = [
  { id: "competitive", name: "Competitive", desc: "Fast Performance look, Boost on and a crosshair.", visuals: look("performance"), boost: true, hud: { enabled: true, crosshair: { on: true } } },
  { id: "chill", name: "Chill", desc: "Cinematic sunset, no crosshair, HUD kept quiet.", visuals: look("cinematic"), boost: false, hud: { enabled: true, style: "bare", crosshair: { on: false } } },
  { id: "streaming", name: "Streaming", desc: "Vanilla Enhanced look with the HUD off, so the game is clean on stream.", visuals: look("vanilla-enhanced"), boost: true, hud: { enabled: false, crosshair: { on: false } } },
];

/** Everything a profile captures from the current state. `flags` is the full FFlag set, or null outside the desktop app. */
export function snapshot(name, settings, flags) {
  return { id: "p-" + Date.now().toString(36), name: name.trim().slice(0, 40), visuals: settings.visuals?.applied ?? null, hud: settings.hud ?? null, boost: !!settings.boost, flags: flags ?? null, savedAt: Date.now() };
}

/** The settings patch a profile makes. Starter HUD patches merge into the current HUD; saved profiles replace it. */
export function settingsPatch(profile, settings) {
  const cur = settings.hud || {};
  const hud = !profile.hud ? cur : profile.savedAt ? profile.hud : { ...cur, ...profile.hud, crosshair: { ...(cur.crosshair || {}), ...(profile.hud.crosshair || {}) } };
  return { hud, boost: !!profile.boost, visuals: { ...(settings.visuals || { profiles: [] }), applied: profile.visuals ?? null }, activeProfile: profile.id };
}

/** The FFlags a profile writes: its own saved set (visual keys refreshed from its look), or the current flags with only the look changed. */
export function flagsFor(profile, currentFlags) {
  return mergeFlags(profile.flags ?? currentFlags ?? {}, profile.visuals ?? null);
}

/** Apply a profile through the desktop APIs, then the settings. */
export async function applyProfile(profile, { settings, updateSettings, modsApi, fflagsApi }) {
  if (modsApi && fflagsApi) {
    const sky = profile.visuals?.sky;
    if (sky === null || sky === undefined) await modsApi.remove("sky");
    else if (sky !== "custom") { const item = catalog.items.find((s) => s.id === sky); if (item) { const r = await modsApi.skyOnline(item); if (!r.ok) throw new Error(r.error); } }
    const cur = await fflagsApi.get();
    await fflagsApi.set(flagsFor(profile, cur.flags));
  }
  updateSettings(settingsPatch(profile, settings));
}
