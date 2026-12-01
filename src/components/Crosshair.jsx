export const CROSSHAIRS = [
  { id: "gap", label: "Gap cross" }, { id: "plus", label: "Plus" }, { id: "dot", label: "Dot" }, { id: "ring", label: "Ring" },
  { id: "ringdot", label: "Ring and dot" }, { id: "crossring", label: "Cross and ring" }, { id: "t", label: "T" }, { id: "x", label: "X" },
  { id: "chevron", label: "Chevron" }, { id: "square", label: "Square" }, { id: "triangle", label: "Triangle" }, { id: "dash", label: "Line" },
];
export const CROSSHAIR_DEFAULT = { on: false, style: "gap", color: "#00ff88", size: 22, thickness: 2, gap: 4, outline: true, outlineColor: "#000000", dot: false, opacity: 1, rotate: 0 };
// One-click looks; each only sets the fields it lists.
export const CROSSHAIR_PRESETS = [
  { name: "Classic", c: { style: "gap", color: "#00ff88", size: 22, thickness: 2, gap: 4, outline: true, dot: false, rotate: 0 } },
  { name: "Tiny dot", c: { style: "dot", color: "#ffffff", size: 10, thickness: 2.5, outline: true, rotate: 0 } },
  { name: "Sniper", c: { style: "crossring", color: "#ff3b4e", size: 40, thickness: 1.5, gap: 6, outline: true, dot: true, rotate: 0 } },
  { name: "Circle", c: { style: "ringdot", color: "#3ff0ff", size: 26, thickness: 1.5, outline: true, rotate: 0 } },
  { name: "Tilted", c: { style: "plus", color: "#ffe14d", size: 18, thickness: 2, outline: true, dot: false, rotate: 45 } },
  { name: "Arrow", c: { style: "chevron", color: "#ff5ad8", size: 20, thickness: 2.5, outline: true, rotate: 0 } },
];

export function Crosshair({ c: c0 }) {
  const c = { ...CROSSHAIR_DEFAULT, ...c0 };
  const s = c.size, h = s / 2, t = c.thickness, g = c.gap;
  const lines = {
    plus: [[-h, 0, h, 0], [0, -h, 0, h]],
    gap: [[-h, 0, -g, 0], [g, 0, h, 0], [0, -h, 0, -g], [0, g, 0, h]],
    crossring: [[-h, 0, -g, 0], [g, 0, h, 0], [0, -h, 0, -g], [0, g, 0, h]],
    t: [[-h, 0, -g, 0], [g, 0, h, 0], [0, g, 0, h]],
    x: [[-h * 0.7, -h * 0.7, -g * 0.7, -g * 0.7], [g * 0.7, g * 0.7, h * 0.7, h * 0.7], [h * 0.7, -h * 0.7, g * 0.7, -g * 0.7], [-g * 0.7, g * 0.7, -h * 0.7, h * 0.7]],
    chevron: [[-h * 0.6, h * 0.35, 0, -h * 0.25], [0, -h * 0.25, h * 0.6, h * 0.35]],
    dash: [[-h, 0, -g, 0], [g, 0, h, 0]],
  }[c.style] || [];
  const draw = (stroke, w) => (
    <g stroke={stroke} strokeWidth={w} fill="none" strokeLinecap="square" strokeLinejoin="miter">
      {lines.map(([a, b, x, y], i) => <line key={i} x1={a} y1={b} x2={x} y2={y} />)}
      {(c.style === "ring" || c.style === "ringdot") && <circle r={h * 0.6} />}
      {c.style === "crossring" && <circle r={h * 0.82} />}
      {c.style === "square" && <rect x={-h * 0.55} y={-h * 0.55} width={h * 1.1} height={h * 1.1} />}
      {c.style === "triangle" && <polygon points={`0,${-h * 0.6} ${h * 0.55},${h * 0.42} ${-h * 0.55},${h * 0.42}`} />}
      {(c.style === "dot" || c.style === "ringdot" || c.dot) && <circle r={Math.max(1, t * (c.style === "dot" ? 1.4 : 0.9))} fill={stroke} />}
    </g>
  );
  const pad = s + 10;
  return (
    <svg className="crosshair" width={pad} height={pad} viewBox={`${-pad / 2} ${-pad / 2} ${pad} ${pad}`} style={{ opacity: c.opacity }}>
      <g transform={c.rotate ? `rotate(${c.rotate})` : undefined}>
        {c.outline && draw(c.outlineColor || "#000", t + 2)}
        {draw(c.color, t)}
      </g>
    </svg>
  );
}
