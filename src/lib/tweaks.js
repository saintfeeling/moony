// The Tune tab of Game tweaks. Every tweak here is a flag on Roblox's 2024 FFlag allowlist
// (the same ones the bundled preset library uses), written to ClientSettings/ClientAppSettings.json.
// A tweak's options map a value to the exact flags it sets; "default" means none of its flags are set.

const LOD = ["DFIntCSGLevelOfDetailSwitchingDistance", "DFIntCSGLevelOfDetailSwitchingDistanceL12", "DFIntCSGLevelOfDetailSwitchingDistanceL23", "DFIntCSGLevelOfDetailSwitchingDistanceL34"];
const lodFlags = (v) => Object.fromEntries(LOD.map((k) => [k, v]));

export const SECTIONS = [
  { id: "speed", title: "Frame rate", text: "How many frames Roblox tries to draw." },
  { id: "render", title: "Renderer", text: "Which graphics API Roblox talks to your GPU with." },
  { id: "look", title: "Graphics", text: "Detail and smoothing. Lower is faster." },
  { id: "world", title: "World", text: "Grass, sky, lighting and far-away models." },
  { id: "window", title: "Window", text: "How the Roblox window behaves." },
];

export const TWEAKS = [
  { id: "fps", section: "speed", label: "FPS cap", text: "Roblox stops at 60 FPS. Raise it if your monitor is faster than 60 Hz.", kind: "choice",
    options: [["default", "60 (Roblox)", {}], ["120", "120", { DFIntTaskSchedulerTargetFps: 120 }], ["144", "144", { DFIntTaskSchedulerTargetFps: 144 }], ["165", "165", { DFIntTaskSchedulerTargetFps: 165 }], ["240", "240", { DFIntTaskSchedulerTargetFps: 240 }], ["360", "360", { DFIntTaskSchedulerTargetFps: 360 }], ["999", "No cap", { DFIntTaskSchedulerTargetFps: 999 }]] },
  { id: "renderer", section: "render", label: "Graphics API", text: "Vulkan can be smoother on some AMD cards. Switch back if Roblox won't open.", kind: "choice",
    options: [["default", "Auto", {}], ["d3d11", "DirectX 11", { FFlagDebugGraphicsPreferD3D11: true }], ["vulkan", "Vulkan", { FFlagDebugGraphicsPreferVulkan: true }], ["opengl", "OpenGL", { FFlagDebugGraphicsPreferOpenGL: true }]] },
  { id: "quality", section: "look", label: "Lock graphics level", text: "Holds the graphics slider at one level so Roblox doesn't change it on its own.", kind: "choice",
    options: [["default", "Auto", {}], ["1", "Lowest", { DFIntDebugFRMQualityLevelOverride: 1 }], ["5", "Low", { DFIntDebugFRMQualityLevelOverride: 5 }], ["10", "Medium", { DFIntDebugFRMQualityLevelOverride: 10 }], ["15", "High", { DFIntDebugFRMQualityLevelOverride: 15 }], ["21", "Max", { DFIntDebugFRMQualityLevelOverride: 21 }]] },
  { id: "textures", section: "look", label: "Texture quality", text: "Forces one texture size. Lowest saves the most video memory.", kind: "choice",
    options: [["default", "Auto", {}], ["0", "Lowest", { DFFlagTextureQualityOverrideEnabled: true, DFIntTextureQualityOverride: 0 }], ["1", "Low", { DFFlagTextureQualityOverrideEnabled: true, DFIntTextureQualityOverride: 1 }], ["2", "Medium", { DFFlagTextureQualityOverrideEnabled: true, DFIntTextureQualityOverride: 2 }], ["3", "High", { DFFlagTextureQualityOverrideEnabled: true, DFIntTextureQualityOverride: 3 }]] },
  { id: "msaa", section: "look", label: "Anti-aliasing", text: "Smooths jagged edges. Off is fastest, 8x is sharpest.", kind: "choice",
    options: [["default", "Auto", {}], ["0", "Off", { FIntDebugForceMSAASamples: 0 }], ["2", "2x", { FIntDebugForceMSAASamples: 2 }], ["4", "4x", { FIntDebugForceMSAASamples: 4 }], ["8", "8x", { FIntDebugForceMSAASamples: 8 }]] },
  { id: "dpi", section: "look", label: "Ignore Windows scaling", text: "Renders at your real resolution when Windows display scale is above 100%. Sharper, a little slower.", kind: "toggle", on: { DFFlagDisableDPIScale: true } },
  { id: "grass", section: "world", label: "Hide grass", text: "Removes terrain grass. Big help on low-end PCs.", kind: "toggle", on: { FIntFRMMinGrassDistance: 0, FIntFRMMaxGrassDistance: 0 } },
  { id: "grassMotion", section: "world", label: "Still grass", text: "Grass stops swaying in the wind.", kind: "toggle", on: { FIntGrassMovementReducedMotionFactor: 0 } },
  { id: "sky", section: "world", label: "Plain grey sky", text: "Swaps the skybox for flat grey. Easier to spot players against.", kind: "toggle", on: { FFlagDebugSkyGray: true } },
  { id: "voxel", section: "world", label: "Freeze lighting updates", text: "Stops Roblox recalculating light and shadows as things move. Faster, but shadows can look stuck.", kind: "toggle", on: { DFFlagDebugPauseVoxelizer: true } },
  { id: "lod", section: "world", label: "Low-detail models", text: "Uses simpler versions of unions and meshes at every distance.", kind: "toggle", on: lodFlags(0) },
  { id: "altEnter", section: "window", label: "Alt+Enter fullscreen", text: "Lets Alt+Enter switch Roblox between window and fullscreen.", kind: "toggle", on: { FFlagHandleAltEnterFullscreenManually: true } },
];

export const TWEAK_FLAGS = new Set(TWEAKS.flatMap((t) => (t.kind === "toggle" ? Object.keys(t.on) : t.options.flatMap(([, , f]) => Object.keys(f)))));

const same = (a, b) => String(a) === String(b);
const has = (flags, set) => Object.entries(set).every(([k, v]) => Object.prototype.hasOwnProperty.call(flags, k) && same(flags[k], v));
const keysOf = (t) => (t.kind === "toggle" ? Object.keys(t.on) : [...new Set(t.options.flatMap(([, , f]) => Object.keys(f)))]);

// The value a tweak shows for these flags. "custom" means the user set its flags by hand to something this list doesn't offer.
export function readTweak(t, flags) {
  const touched = keysOf(t).some((k) => Object.prototype.hasOwnProperty.call(flags, k));
  if (t.kind === "toggle") return has(flags, t.on) ? true : touched ? "custom" : false;
  if (!touched) return "default";
  const hit = t.options.find(([v, , f]) => v !== "default" && has(flags, f));
  return hit ? hit[0] : "custom";
}

export function writeTweak(t, flags, value) {
  const next = { ...flags };
  for (const k of keysOf(t)) delete next[k];
  const add = t.kind === "toggle" ? (value === true ? t.on : {}) : t.options.find(([v]) => v === value)?.[2] || {};
  return Object.assign(next, add);
}

export const isChanged = (t, flags) => { const v = readTweak(t, flags); return t.kind === "toggle" ? v !== false : v !== "default"; };
export const resetTweaks = (list, flags) => list.reduce((f, t) => writeTweak(t, f, t.kind === "toggle" ? false : "default"), flags);

// The four big presets. Each lists its values so the card can say what it changes.
export const PRESETS = [
  { id: "performance", name: "Performance", text: "Most frames on any PC.", values: { fps: "240", quality: "1", textures: "0", msaa: "0", grass: true, grassMotion: true, voxel: true, lod: true } },
  { id: "balanced", name: "Balanced", text: "Smooth, still looks like the game.", values: { fps: "144", quality: "10", textures: "default", msaa: "2", grassMotion: true } },
  { id: "quality", name: "Quality", text: "Best picture for strong PCs.", values: { fps: "144", quality: "21", textures: "3", msaa: "8" } },
  { id: "competitive", name: "Competitive", text: "Clear view, no distractions.", values: { fps: "999", quality: "5", msaa: "0", grass: true, sky: true, grassMotion: true } },
];

export const byId = Object.fromEntries(TWEAKS.map((t) => [t.id, t]));
export const label = (t, v) => (t.kind === "toggle" ? (v === true ? "On" : v === "custom" ? "Custom" : "Off") : v === "custom" ? "Custom" : t.options.find(([o]) => o === v)?.[1] ?? v);

// A preset resets every tweak to default first, so presets never stack on each other.
export const applyPreset = (p, flags) => Object.entries(p.values).reduce((f, [id, v]) => writeTweak(byId[id], f, v), resetTweaks(TWEAKS, flags));
export const presetOn = (p, flags) => TWEAKS.every((t) => same(readTweak(t, flags), p.values[t.id] ?? (t.kind === "toggle" ? false : "default")));

// Import: accepts a Moony export ({ moonyTweaks: 1, flags }) or a plain flags object, keeping only values Roblox can read.
export function parseImport(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error("That file isn't valid JSON"); }
  const flags = j && typeof j === "object" && !Array.isArray(j) ? (j.moonyTweaks ? j.flags : j) : null;
  if (!flags || typeof flags !== "object" || Array.isArray(flags)) throw new Error("No flags found in that file");
  const out = {};
  for (const [k, v] of Object.entries(flags)) if (/^[A-Za-z][A-Za-z0-9_]{2,100}$/.test(k) && ["string", "number", "boolean"].includes(typeof v)) out[k] = v;
  return out;
}
export const exportText = (flags) => JSON.stringify({ moonyTweaks: 1, exported: new Date().toISOString().slice(0, 10), flags }, null, 2);
