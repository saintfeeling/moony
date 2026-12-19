import { REWARD_PALETTES } from "./rewards";
const dark = (o = {}) => ({
  "--bg-0": "#0a0b0e", "--bg-1": "#0f1014", "--surface": "#14151a", "--surface-2": "#1a1b21", "--surface-3": "#22232b",
  "--text": "#ececf1", "--text-2": "#a4a6b3", "--text-3": "#6c6e7b", ...o,
});

export const THEMES = [
  {
    id: "moonlight", name: "Moonlight", desc: "Moony's own look: blue-black night with moonlight blue",
    accent: ["#8db8ff", "#5c8df5"],
    vars: dark({ "--bg-0": "#080b11", "--bg-1": "#0b0f17", "--surface": "#111723", "--surface-2": "#161e2c", "--surface-3": "#1d2737", "--text": "#e6ecf5", "--text-2": "#95a3b9", "--text-3": "#5f6c82", "--line": "rgba(150, 175, 215, 0.09)", "--line-2": "rgba(150, 175, 215, 0.15)" }),
    ambient: ["#5c8df5", "#2a3f6e", "#8db8ff"], particles: null, logo: null,
    wordmark: ["#ffffff", "#dbe7ff", "#8db8ff"],
  },
  {
    id: "midnight", name: "Midnight", desc: "Moony's clean black look, like the website",
    accent: ["#f5f5f5", "#d4d4d4"],
    vars: dark({ "--bg-0": "#050505", "--bg-1": "#0a0a0a", "--surface": "#111111", "--surface-2": "#171717", "--surface-3": "#202020", "--text": "#f5f5f5", "--text-2": "#a3a3a3", "--text-3": "#6b6b6b", "--line": "#1f1f1f", "--line-2": "#2a2a2a" }),
    ambient: ["#ffffff", "#9a9a9a", "#555555"], particles: "stars", logo: null,
    wordmark: ["#ffffff", "#ffffff", "#d4d4d4"],
  },
  {
    id: "christmas", name: "Christmas", desc: "Snow, string lights and a Santa hat",
    accent: ["#f0475a", "#c8243a"], vars: dark(), ambient: ["#d4263a", "#1f9d55", "#ffd166"], particles: "snow", festive: true, logo: "hat",
    wordmark: ["#ffffff", "#ffe1e4", "#ff9aa6"],
  },
  {
    id: "kawaii", name: "Kawaii", desc: "Pastel pink with bows and floating hearts",
    accent: ["#ff7eb6", "#e85d9f"],
    vars: dark({ "--bg-0": "#1a0f17", "--bg-1": "#21131d", "--surface": "#2a1825", "--surface-2": "#331d2d", "--surface-3": "#3e2437", "--text": "#fff0f7", "--text-2": "#e7b9cf", "--text-3": "#a87d93" }),
    ambient: ["#ff7eb6", "#c58bff", "#ffd1e6"], particles: "hearts", logo: "bow",
    wordmark: ["#ffffff", "#ffd1e6", "#ff7eb6"],
  },
  {
    id: "anime", name: "Anime Night", desc: "Neon city night with falling cherry blossoms",
    accent: ["#ff6fa8", "#7a8cff"],
    vars: dark({ "--bg-0": "#0b0a18", "--bg-1": "#100e22", "--surface": "#171431", "--surface-2": "#1e1a3d", "--surface-3": "#28224d", "--text": "#f2efff", "--text-2": "#b3acd9", "--text-3": "#776fa3" }),
    ambient: ["#ff6fa8", "#7a8cff", "#46e2ff"], particles: "sakura", logo: null,
    wordmark: ["#ffffff", "#ffc4dd", "#9aa6ff"],
  },
  {
    id: "halloween", name: "Halloween", desc: "Pumpkin orange, purple dusk and rising embers",
    accent: ["#ff8a1f", "#e0600b"],
    vars: dark({ "--bg-0": "#0d0a10", "--bg-1": "#130e17", "--surface": "#1b1420", "--surface-2": "#231a2a", "--surface-3": "#2e2236" }),
    ambient: ["#ff8a1f", "#8a3dff", "#3ddc6a"], particles: "embers", logo: "witch",
    wordmark: ["#ffe7c2", "#ffb35c", "#ff7a1a"],
  },
  {
    id: "ocean", name: "Ocean", desc: "Deep sea blues with drifting bubbles",
    accent: ["#2fb8ff", "#1386d6"],
    vars: dark({ "--bg-0": "#061018", "--bg-1": "#08151f", "--surface": "#0d1d2a", "--surface-2": "#122535", "--surface-3": "#183042", "--text": "#e9f7ff", "--text-2": "#9fc2d6", "--text-3": "#62839a" }),
    ambient: ["#2fb8ff", "#14e0c4", "#3a5cff"], particles: "bubbles", logo: null,
    wordmark: ["#ffffff", "#bdeaff", "#5cd0ff"],
  },
  {
    id: "forest", name: "Autumn Forest", desc: "Warm greens and falling leaves",
    accent: ["#7bd45a", "#4fae35"],
    vars: dark({ "--bg-0": "#0a0e09", "--bg-1": "#0e130c", "--surface": "#151c12", "--surface-2": "#1b2417", "--surface-3": "#242f1f", "--text": "#f0f5ea", "--text-2": "#b3c2a6", "--text-3": "#76866a" }),
    ambient: ["#7bd45a", "#e8a33d", "#d4572e"], particles: "leaves", logo: null,
    wordmark: ["#fffbe6", "#e7f5c8", "#9be27b"],
  },
  {
    id: "cyberpunk", name: "Cyberpunk", desc: "Electric yellow and magenta neon",
    accent: ["#f5e400", "#d1c200"],
    vars: dark({ "--bg-0": "#08070d", "--bg-1": "#0c0b13", "--surface": "#13111d", "--surface-2": "#1a1727", "--surface-3": "#241f35" }),
    ambient: ["#ff2bd6", "#00f0ff", "#f5e400"], particles: "stars", logo: null,
    wordmark: ["#fffbe0", "#f5e400", "#ff2bd6"],
  },
  {
    id: "galaxy", name: "Galaxy", desc: "Purple nebula full of stars",
    accent: ["#b07dff", "#8a4dff"],
    vars: dark({ "--bg-0": "#07051a", "--bg-1": "#0b0822", "--surface": "#120e2e", "--surface-2": "#18133a", "--surface-3": "#211a4a" }),
    ambient: ["#b07dff", "#ff5ad0", "#3f6dff"], particles: "stars", logo: null,
    wordmark: ["#ffffff", "#e3d1ff", "#b07dff"],
  },
  {
    id: "sunset", name: "Sunset", desc: "Golden hour oranges and pinks",
    accent: ["#ff8f5a", "#ff5e62"],
    vars: dark({ "--bg-0": "#120a0c", "--bg-1": "#180e10", "--surface": "#211416", "--surface-2": "#2a191c", "--surface-3": "#352024" }),
    ambient: ["#ff8f5a", "#ff5e9a", "#ffd166"], particles: null, logo: null,
    wordmark: ["#fff3e0", "#ffc89a", "#ff7a7a"],
  },
  {
    id: "mono", name: "Monochrome", desc: "Clean greys, no colour, no effects",
    accent: ["#e6e6e6", "#bdbdbd"],
    vars: dark({ "--bg-0": "#0b0b0b", "--bg-1": "#101010", "--surface": "#161616", "--surface-2": "#1d1d1d", "--surface-3": "#262626", "--text": "#f2f2f2", "--text-2": "#a8a8a8", "--text-3": "#6e6e6e" }),
    ambient: ["#ffffff", "#9a9a9a", "#5a5a5a"], particles: null, logo: null,
    wordmark: ["#ffffff", "#e0e0e0", "#a0a0a0"],
  },
];

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

export const THEME_FONTS = { moonlight: "Bricolage Grotesque", midnight: "Fredoka", kawaii: "Baloo 2", anime: "M PLUS Rounded 1c", halloween: "Creepster", christmas: "Mountains of Christmas", ocean: "Baloo 2", forest: "Baloo 2", cyberpunk: "Orbitron", galaxy: "Space Grotesk", sunset: "Pacifico", mono: "Space Grotesk" };

// Colour themes for the current layout: six base colours, the rest is mixed from them in re-app.css.
// Each theme has two accents: ac for buttons and the active page, ac2 for the glow at the top of the window frame.
// group sorts them on the Themes page. Old ids are kept so saved picks still work.
export const PALETTES = [
  { id: "frost", group: "Signature", sound: "click", name: "Moony", desc: "Black and white, Moony's own look, like the website", bg: "#08080a", side: "#08080a", card: "#131316", tx: "#f4f4f5", mute: "#8b8b93", ac: "#ffffff", ac2: "#5a5a63" },
  { id: "electric", group: "Signature", sound: "chime", name: "Electric blue", desc: "Night black with electric blue, Moony's look in 5.0", bg: "#0e0f13", side: "#0e0f13", card: "#17191f", tx: "#f3f4f7", mute: "#8b909c", ac: "#3a66f5", ac2: "#6f8fff" },
  { id: "ice", group: "Signature", sound: "chime", name: "Ice", desc: "Night blue with ice, Moony's look before 5.0", bg: "#0b0e14", side: "#080a0f", card: "#141924", tx: "#eef3fa", mute: "#7a8599", ac: "#8fd8ff", ac2: "#5b7cff" },
  { id: "midnight", group: "Signature", sound: "click", name: "OLED", desc: "Pure black and white, saves power on OLED", bg: "#000000", side: "#000000", card: "#0d0d0e", tx: "#f5f5f5", mute: "#6f6f74", ac: "#ffffff", ac2: "#3a3a40" },
  { id: "graphite", group: "Signature", sound: "click", name: "Graphite", desc: "Quiet greys with no colour at all, for focus", bg: "#121214", side: "#0d0d0f", card: "#1b1b1e", tx: "#ededf0", mute: "#83838b", ac: "#c9c9d1", ac2: "#55555e" },
  { id: "synthwave", group: "Vivid", sound: "sparkle", name: "Synthwave", desc: "Purple night, hot pink and a cyan horizon", bg: "#110a1f", side: "#0b0616", card: "#1c1130", tx: "#fbf0ff", mute: "#9a83b3", ac: "#ff4fd8", ac2: "#25e0ff" },
  { id: "toxic", group: "Vivid", sound: "glass", name: "Toxic", desc: "Black with acid lime, loud and sharp", bg: "#0a0c08", side: "#060805", card: "#141a10", tx: "#f1f7e8", mute: "#84907a", ac: "#b6ff3b", ac2: "#2bd99a" },
  { id: "ember", group: "Vivid", sound: "crackle", name: "Ember", desc: "Burnt brown with fire orange and red", bg: "#120c09", side: "#0c0806", card: "#1f1510", tx: "#fbf1e9", mute: "#97857a", ac: "#ff8a3d", ac2: "#ff3d5e" },
  { id: "crimson", group: "Vivid", sound: "thump", name: "Crimson", desc: "Dark wine with a bright red edge", bg: "#12090b", side: "#0c0607", card: "#1f1014", tx: "#fbeef1", mute: "#9a7c83", ac: "#ff4d5e", ac2: "#a32bff" },
  { id: "ocean", group: "Vivid", sound: "bubble", name: "Ocean", desc: "Navy depths with bright cyan and teal", bg: "#06111c", side: "#040c14", card: "#0d1d2e", tx: "#e9f4fc", mute: "#6d8aa6", ac: "#3cc8f5", ac2: "#1de9b6" },
  { id: "sakura", group: "Soft", sound: "pluck", name: "Sakura", desc: "Dusky plum with cherry blossom pink", bg: "#140d12", side: "#0e090c", card: "#22161e", tx: "#fdf0f6", mute: "#9c8592", ac: "#ff9ec7", ac2: "#c58bff" },
  { id: "amethyst", group: "Soft", sound: "sparkle", name: "Lavender", desc: "Violet dusk with soft lavender", bg: "#0f0d17", side: "#0a0910", card: "#1a1727", tx: "#f3effc", mute: "#8a83a1", ac: "#b9a2ff", ac2: "#6f8bff" },
  { id: "mint", group: "Soft", sound: "glass", name: "Matcha", desc: "Deep tea green with fresh mint", bg: "#0b100e", side: "#070b09", card: "#15201b", tx: "#eef8f3", mute: "#7c9389", ac: "#7fe8bc", ac2: "#d7e86f" },
  { id: "moss", group: "Soft", sound: "wood", name: "Forest", desc: "Pine and moss with warm lime", bg: "#0b0f0a", side: "#070a06", card: "#161d13", tx: "#eff5ea", mute: "#808d77", ac: "#a8dc78", ac2: "#e0b25a" },
  { id: "gold", group: "Soft", sound: "coin", name: "Royal", desc: "Ink navy with brass gold, like a trophy case", bg: "#0a0c14", side: "#06080e", card: "#151a28", tx: "#f6f2e6", mute: "#8b8a86", ac: "#f2c45a", ac2: "#3d5bd9" },
  // Friendly: softer, lighter darks with a two-colour gradient glow behind the app and on buttons.
  { id: "sunset", group: "Friendly", glow: true, sound: "pluck", name: "Sunset", desc: "Warm plum with peach and pink light", bg: "#1a1120", side: "#160e1b", card: "#26192e", tx: "#fff3f0", mute: "#a68d9e", ac: "#ffa07a", ac2: "#ff6fae" },
  { id: "ocean", group: "Friendly", glow: true, sound: "glass", name: "Ocean", desc: "Deep sea blue fading into bright aqua", bg: "#0c1a27", side: "#091521", card: "#13283a", tx: "#ecf7ff", mute: "#86a2b8", ac: "#5fd4ff", ac2: "#4f7dff" },
  { id: "aurora", group: "Friendly", glow: true, sound: "chime", name: "Aurora", desc: "Northern lights: mint into violet", bg: "#0d1a1e", side: "#0a1518", card: "#15272d", tx: "#eefcf8", mute: "#86a7a1", ac: "#6ef0c2", ac2: "#8b7bff" },
  { id: "lavender", group: "Friendly", glow: true, sound: "sparkle", name: "Lavender", desc: "Soft purple with a pink blush", bg: "#17142a", side: "#131124", card: "#221e3b", tx: "#f6f2ff", mute: "#9d96bb", ac: "#b9a6ff", ac2: "#ff9ed8" },
  { id: "bubblegum", group: "Friendly", glow: true, sound: "pluck", name: "Bubblegum", desc: "Candy pink and sky blue, playful", bg: "#1c1222", side: "#180f1d", card: "#2a1b33", tx: "#fff0fa", mute: "#ab8fa8", ac: "#ff8fd1", ac2: "#8fd8ff" },
  { id: "citrus", group: "Friendly", glow: true, sound: "coin", name: "Citrus", desc: "Warm grey with orange and lemon", bg: "#1d1916", side: "#181512", card: "#2a2420", tx: "#fff8ef", mute: "#a89a8b", ac: "#ffb35c", ac2: "#ffe06b" },
  { id: "meadow", group: "Friendly", glow: true, sound: "chime", name: "Meadow", desc: "Leafy green with a sunny glow", bg: "#0f1a14", side: "#0c1610", card: "#182a20", tx: "#f0fbf2", mute: "#8ea896", ac: "#8be08f", ac2: "#ffd36b" },
  { id: "berry", group: "Friendly", glow: true, sound: "sparkle", name: "Berry", desc: "Raspberry red into blueberry", bg: "#1a0f19", side: "#160c15", card: "#271726", tx: "#fff0f6", mute: "#a88b9f", ac: "#ff6b8b", ac2: "#7b8bff" },
  ...REWARD_PALETTES, // unlocked with codes from the Discord
];
export const PALETTE_GROUPS = [["Friendly", "Softer colours with a gradient glow"], ["Signature", "Calm and clean, Moony's own"], ["Vivid", "Bright colours with a lot of punch"], ["Soft", "Gentle, warm and easy on the eyes"], ["Rewards", "Holiday themes unlocked with codes from the Moony Discord"]];
// Seasonal looks: with seasonal themes on, these replace your pick between the dates (month 1-12, day inclusive).
export const SEASONS = [
  { id: "newyear", sound: "sparkle", art: "stars", name: "New Year", desc: "Midnight navy and gold, Dec 31 to Jan 2", from: [12, 31], to: [1, 2], bg: "#090b14", side: "#0d101b", card: "#131724", tx: "#f5f2e8", mute: "#87857c", ac: "#ffd166" },
  { id: "valentine", sound: "pluck", art: "hearts", name: "Valentine's", desc: "Rose and blush, Feb 10 to 14", from: [2, 10], to: [2, 14], bg: "#130b0f", side: "#190e14", card: "#22131b", tx: "#fff0f5", mute: "#9b7d89", ac: "#ff6b9a" },
  { id: "halloween", sound: "spooky", art: "embers", name: "Halloween", desc: "Pumpkin on purple dusk, Oct 20 to 31", from: [10, 20], to: [10, 31], bg: "#0e0a12", side: "#130e19", card: "#1b1422", tx: "#f6eefa", mute: "#8c7f96", ac: "#ff8a1f" },
  { id: "christmas", sound: "bells", art: "snow", name: "Christmas", desc: "Pine green and berry red, Dec 1 to 26", from: [12, 1], to: [12, 26], bg: "#08100c", side: "#0b1510", card: "#111d17", tx: "#f1f7f2", mute: "#7d8f84", ac: "#f0475a" },
];
const md = (m, d) => m * 100 + d;
export const seasonFor = (date = new Date()) => {
  const n = md(date.getMonth() + 1, date.getDate());
  return SEASONS.find((x) => { const a = md(...x.from), b = md(...x.to); return a <= b ? n >= a && n <= b : n >= a || n <= b; }) || null;
};
// Your own theme from two colours; the rest is mixed from them.
export const customPalette = (c = {}) => {
  const bg = c.bg || "#0c0d10", ac = c.ac || "#8fd8ff";
  return { id: "custom", sound: "chime", name: "Custom", desc: "Your own colours", bg, ac, ac2: c.ac2 || ac, tx: "#f2f4f7",
    side: `color-mix(in srgb, ${bg}, #fff 2.5%)`, card: `color-mix(in srgb, ${bg}, #fff 5%)`, mute: `color-mix(in srgb, #f2f4f7 45%, ${bg})` };
};
export const paletteById = (id, custom) => (id === "custom" ? customPalette(custom) : PALETTES.find((p) => p.id === id) || PALETTES[0]);
// The theme you picked. Seasonal looks no longer replace it; only Momo's holiday hat still follows the season.
export const activePalette = (s) => paletteById(s.palette, s.customTheme);
// Background styles painted behind the app, from the theme's two colours. "auto" = glow for Friendly themes, none otherwise.
const tint = (c, n) => `color-mix(in srgb, ${c} ${Math.round(n * 1.7)}%, transparent)`;
export const BG_STYLES = [
  ["none", "Plain", "Just the theme colour"],
  ["glow", "Glow", "Soft light in two corners"],
  ["mesh", "Mesh", "Colour blobs blended together"],
  ["aurora", "Aurora", "Ribbons of light across the window"],
  ["horizon", "Horizon", "A sunrise rising from the bottom"],
  ["spotlight", "Spotlight", "One bright light from the top"],
  ["diagonal", "Diagonal", "Colour fading corner to corner"],
];
export function bgGradient(id, p) {
  const a = p.ac, b = p.ac2 || p.ac;
  switch (id) {
    case "glow": return `radial-gradient(900px 520px at 92% -8%, ${tint(b, 20)}, transparent 65%), radial-gradient(800px 520px at -5% 105%, ${tint(a, 15)}, transparent 65%)`;
    case "mesh": return `radial-gradient(60% 55% at 15% 10%, ${tint(a, 18)}, transparent 70%), radial-gradient(55% 50% at 90% 20%, ${tint(b, 18)}, transparent 70%), radial-gradient(60% 55% at 80% 95%, ${tint(a, 14)}, transparent 70%), radial-gradient(50% 50% at 10% 90%, ${tint(b, 14)}, transparent 70%)`;
    case "aurora": return `linear-gradient(165deg, transparent 18%, ${tint(a, 16)} 32%, transparent 48%), linear-gradient(195deg, transparent 38%, ${tint(b, 16)} 55%, transparent 72%)`;
    case "horizon": return `radial-gradient(120% 60% at 50% 115%, ${tint(b, 26)}, transparent 60%), linear-gradient(180deg, transparent 55%, ${tint(a, 10)})`;
    case "spotlight": return `radial-gradient(70% 55% at 50% -12%, ${tint(a, 24)}, transparent 70%)`;
    case "diagonal": return `linear-gradient(135deg, ${tint(a, 16)}, transparent 42%, transparent 58%, ${tint(b, 16)})`;
    // The original look: a soft light along the top edge.
    case "top": return `radial-gradient(70% 320px at 15% 0%, ${tint(b, 9.4)}, transparent 100%), radial-gradient(60% 280px at 90% 0%, ${tint(a, 5.9)}, transparent 100%)`;
    default: return "none";
  }
}
// CSS variables for one palette: the re-app layer's own plus the older layers' names underneath.
// Text on the accent: white on dark accents, a dark shade of the accent on light ones (whichever has more contrast).
const lum = (hex) => { const n = parseInt(hex.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); };
export const onAccent = (ac) => { if (!/^#[0-9a-f]{6}$/i.test(ac || "")) return undefined; const L = lum(ac); return 1.05 / (L + 0.05) >= (L + 0.05) / 0.055 ? "#ffffff" : `color-mix(in srgb, ${ac}, #000 86%)`; };
export const paletteVars = (p, bg) => {
  const mix = (n) => `color-mix(in srgb, ${p.card}, ${p.tx} ${n}%)`;
  const logo = { "--logo-1": `color-mix(in srgb, ${p.ac}, #000 12%)`, "--logo-2": `color-mix(in srgb, ${p.ac}, #fff 30%)`, "--logo-3": `color-mix(in srgb, ${p.ac}, #fff 88%)`, "--logo-sh": `color-mix(in srgb, ${p.ac}, #000 55%)` };
  return {
    ...logo,
    "--re-on": onAccent(p.ac), "--re-bg": p.bg, "--re-side": p.side, "--re-card": p.card, "--re-tx": p.tx, "--re-tx-3": p.mute, "--re-ac": p.ac, "--re-ac2": p.ac2 || p.ac,
    "--bg-0": p.bg, "--bg-1": p.side, "--surface": p.card, "--surface-2": mix(3), "--surface-3": mix(6), "--text": p.tx, "--text-3": p.mute,
    "--o-surface": p.card, "--o-surface-2": mix(3), "--o-surface-3": mix(6), "--o-ink": p.bg, "--o-light": p.tx, "--o-line-hi": `color-mix(in srgb, ${p.ac} 40%, transparent)`,
    "--accent": p.ac, "--accent-2": `color-mix(in srgb, ${p.ac}, #000 18%)`,
    "--re-glow": bgGradient(bg ?? (p.glow ? "glow" : "none"), p), // plain themes stay flat; the old top light turned muddy on warm accents
    "--re-acg": `linear-gradient(${p.ac}, ${p.ac})`, // solid: buttons stay flat
  };
};

// The UI sound voice in use: "auto" follows the theme.
export const voiceFor = (s) => (!s.soundVoice || s.soundVoice === "auto" ? activePalette(s).sound : s.soundVoice);
