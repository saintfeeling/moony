// Overlay layout presets. Widgets are placed by an anchor point (x, y in % of the screen);
// ax says which side of the widget sits on that point: "0%" left edge, "-50%" centre, "-100%" right edge.

// Rough on-screen height of each widget at scale 1, in px, so stacks don't overlap.
const H = { game: 42, session: 42, region: 42, friends: 42, card: 60, clock: 42, bigclock: 64, date: 42, breaks: 48, ping: 42, pinggraph: 52, system: 46, gauges: 72, signal: 42, battery: 34, music: 40, musicctl: 250, visualizer: 74, text: 42, watermark: 28, stats: 36, fps: 46 };
const GAP = 10, EDGE = 24, COL = 360;

const order = (ws) => Object.entries(ws).filter(([, w]) => w.on).map(([k]) => k);

function stack(ws, screen, scale, corner) {
  const ids = order(ws);
  const left = corner.includes("left"), top = corner.includes("top");
  const out = { ...ws };
  let y = EDGE, col = 0;
  for (const id of top ? ids : [...ids].reverse()) {
    const h = (H[id] || 42) * scale * (ws[id].scale || 1);
    if (y + h > screen.height - EDGE && y > EDGE) { col++; y = EDGE; } // full column: start the next one further in
    const cy = y + h / 2, cx = EDGE + col * COL * scale;
    out[id] = { ...ws[id], x: round(((left ? cx : screen.width - cx) / screen.width) * 100), y: round(((top ? cy : screen.height - cy) / screen.height) * 100), ax: left ? "0%" : "-100%" };
    y += h + GAP;
  }
  return out;
}
function row(ws, screen, scale, top) {
  const ids = order(ws);
  const out = { ...ws };
  const step = 100 / (ids.length + 1);
  ids.forEach((id, n) => {
    const h = (H[id] || 42) * scale * (ws[id].scale || 1);
    const cy = EDGE + h / 2;
    out[id] = { ...ws[id], x: round(step * (n + 1)), y: round(((top ? cy : screen.height - cy) / screen.height) * 100), ax: "-50%" };
  });
  return out;
}
const round = (v) => Math.min(99.5, Math.max(0.5, Math.round(v * 10) / 10));

export const LAYOUTS = [
  ["tl", "Top left", (ws, s, k) => stack(ws, s, k, "top-left")],
  ["tr", "Top right", (ws, s, k) => stack(ws, s, k, "top-right")],
  ["bl", "Bottom left", (ws, s, k) => stack(ws, s, k, "bottom-left")],
  ["br", "Bottom right", (ws, s, k) => stack(ws, s, k, "bottom-right")],
  ["top", "Top bar", (ws, s, k) => row(ws, s, k, true)],
  ["bottom", "Bottom bar", (ws, s, k) => row(ws, s, k, false)],
];

// Density: compact hides labels and shrinks, expanded shows labels a bit larger.
export const DENSITY = [
  ["compact", "Compact", 0.85, false],
  ["normal", "Normal", 1, true],
  ["expanded", "Expanded", 1.15, true],
];
export const densityOf = (hud) => DENSITY.find(([, , s, l]) => Math.abs(hud.scale - s) < 0.01 && Object.values(hud.widgets).filter((w) => w.on).every((w) => (w.labels !== false) === l))?.[0] || null;
export const withDensity = (hud, id) => {
  const [, , scale, labels] = DENSITY.find(([d]) => d === id);
  return { scale, widgets: Object.fromEntries(Object.entries(hud.widgets).map(([k, w]) => [k, { ...w, labels }])) };
};

// CSS variables for a widget's anchor: translate by ax, and grow from the same side when scaled.
export const anchorVars = (w) => { const ax = ["0%", "-50%", "-100%"].includes(w.ax) ? w.ax : "-50%"; return { "--ax": ax, "--ao": ax === "0%" ? "0%" : ax === "-100%" ? "100%" : "50%" }; };
