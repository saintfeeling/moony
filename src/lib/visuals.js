// Moony Visuals: a profile is a sky pack plus a few graphics settings.
// Graphics settings map only to FFlags on Roblox's launcher allowlist (the same ones Moony's FFlag presets use),
// so everything here really applies. Lighting, bloom, fog and colour grading are set by each game and can't be changed from outside.

export const OPTIONS = {
  textures: { label: "Texture detail", values: ["auto", 0, 1, 2, 3], names: { auto: "Auto", 0: "Lowest", 1: "Low", 2: "Medium", 3: "Highest" } },
  aa: { label: "Anti-aliasing", values: ["auto", 0, 1, 2, 4, 8], names: { auto: "Auto", 0: "Off", 1: "1x", 2: "2x", 4: "4x", 8: "8x" } },
  grass: { label: "Grass", values: ["on", "still", "off"], names: { on: "Moving", still: "Still", off: "Hidden" } },
  detail: { label: "Far detail", values: ["auto", "low"], names: { auto: "Normal", low: "Reduced" } },
};

export const QUALITY = {
  low: { label: "Low", textures: 0, aa: 0, grass: "off", detail: "low" },
  medium: { label: "Medium", textures: 2, aa: "auto", grass: "still", detail: "auto" },
  high: { label: "High", textures: 3, aa: 4, grass: "on", detail: "auto" },
  ultra: { label: "Ultra", textures: 3, aa: 8, grass: "on", detail: "auto" },
};

const P = (id, name, sky, quality, desc) => ({ id, name, desc, profile: { v: 1, name, sky, quality, ...strip(QUALITY[quality]) } });
const strip = (q) => { const r = { ...q }; delete r.label; return r; };
export const PRESETS = [
  P("vanilla-enhanced", "Vanilla Enhanced", "clear-day", "high", "Roblox's look, sharper: a clear blue sky, top textures and 4x anti-aliasing."),
  P("cinematic", "Cinematic", "sunset", "ultra", "A golden sunset sky with the sharpest edges Roblox can draw."),
  P("realistic", "Realistic", "storm", "high", "An overcast sky with natural grey light, high textures."),
  P("midnight", "Midnight", "midnight", "high", "A deep blue starry night with a faint galaxy."),
  P("dreamscape", "Dreamscape", "aurora", "high", "Northern lights drifting over a starry sky."),
  P("vibrant", "Vibrant", "nebula", "high", "A violet and blue nebula overhead."),
  P("performance", "Performance", null, "low", "Roblox's own sky, low textures, no grass and less far detail for the most FPS."),
];

// Every flag Moony Visuals may write. Removing these restores the game's own settings.
export const VISUAL_KEYS = [
  "DFFlagTextureQualityOverrideEnabled", "DFIntTextureQualityOverride", "FIntDebugForceMSAASamples",
  "FIntGrassMovementReducedMotionFactor", "FIntFRMMaxGrassDistance", "FIntFRMMinGrassDistance",
  "DFIntCSGLevelOfDetailSwitchingDistance", "DFIntCSGLevelOfDetailSwitchingDistanceL12", "DFIntCSGLevelOfDetailSwitchingDistanceL23", "DFIntCSGLevelOfDetailSwitchingDistanceL34",
];

export function toFlags(p) {
  const f = {};
  if (p.textures !== "auto") { f.DFFlagTextureQualityOverrideEnabled = true; f.DFIntTextureQualityOverride = p.textures; }
  if (p.aa !== "auto") f.FIntDebugForceMSAASamples = p.aa;
  if (p.grass === "still") f.FIntGrassMovementReducedMotionFactor = 0;
  if (p.grass === "off") { f.FIntFRMMaxGrassDistance = 0; f.FIntFRMMinGrassDistance = 0; }
  if (p.detail === "low") for (const k of VISUAL_KEYS.filter((k) => k.startsWith("DFIntCSG"))) f[k] = 0;
  return f;
}

/** Merge a profile's flags into the user's other flags without touching anything Visuals doesn't own. */
export const mergeFlags = (existing, profile) => {
  const out = Object.fromEntries(Object.entries(existing || {}).filter(([k]) => !VISUAL_KEYS.includes(k)));
  return profile ? { ...out, ...toFlags(profile) } : out;
};

const SKY_ID = /^[a-z0-9-]{1,40}$/;
/** Checks an imported or stored profile. Returns a clean profile, or throws with a reason a person can read. */
export function validate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("That file isn't a Moony Visuals profile.");
  if (raw.v !== 1) throw new Error("This profile was made by a different version of Moony.");
  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 40) : "";
  if (!name) throw new Error("The profile needs a name.");
  const sky = raw.sky == null ? null : String(raw.sky);
  if (sky !== null && sky !== "custom" && !SKY_ID.test(sky)) throw new Error("The profile has an unknown sky.");
  const out = { v: 1, name, sky, quality: QUALITY[raw.quality] || raw.quality === "custom" ? raw.quality : "custom" };
  for (const [k, o] of Object.entries(OPTIONS)) {
    if (!o.values.includes(raw[k])) throw new Error(`"${o.label}" has a value Moony doesn't know.`);
    out[k] = raw[k];
  }
  return out;
}
