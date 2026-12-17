// Momo, Moony's mascot: a pixel-art snow sprite with a pixel-M tuft.
// Each pose is rows of characters; each character is a colour from PAL, "." is empty.
import { useApp } from "../lib/store";
import { seasonFor } from "../lib/themes";
import { formFor, petStats } from "../lib/pet";
export { propFor } from "../lib/genre";

// The tuft and the Z take the theme's colour.
const PAL = { d: "var(--logo-1, #6cc4f5)", w: "#f4fbff", v: "#cfe6f6", k: "#0c1f3b", p: "#ffb3cb", s: "#cfe6f6", z: "var(--re-ac, #8fd8ff)",
  r: "#e5384a", R: "#b8202f", W: "#f4f8ff", P: "#3b1f5c", Q: "#2a1542", O: "#ff8a1f", G: "#ffd166", Y: "#fff6d6", H: "#ff6b9a",
  B: "#4f8cff", b: "#2f5fc4", C: "#ff5a5f", c: "#c23a3f", E: "#2a2f3a", e: "#ff7eb6", F: "#ffd1e6", f: "#ffb000", N: "#2b2f7a", n: "#ffd166", A: "#ffe9a3",
  i: "#e6f7ff", I: "#9fd6f5", x: "#ffffff", X: "#dfe8f2", T: "#ffd166", h: "#8a5a35", L: "#59606c", l: "#ffe9a3", o: "#ff8a1f", q: "var(--re-ac, #8fd8ff)", j: "#cfd6df", K: "#ff6b9a", m: "#8d95a3", u: "#a0703f", t: "#cfe6f6", y: "#e5384a" };
const EXTRA = "rRWPQOGYHBbCcEeFfNnAiIxXThLloqjKmuty"; // hat, wing and prop pixels: drawn with the body, not animated as parts

// Props Momo holds for the game's genre: rows from base row `at`, drawn to the right of Momo (x 18-21).
const PROPS = {
  sword: { at: 1, rows: ["..X.", "..X.", "..X.", "..X.", "..X.", ".TTT", "..h.", "..h."] },
  rod: { at: 0, rows: ["...u", "..ut", "..ut", ".u.t", ".u.t", "u..t", "u..y", "u...", "u..."] },
  blaster: { at: 7, rows: ["LLLL", "LL..", "L..."] },
  ball: { at: 9, rows: [".oo.", "oooo", ".oo."] },
  flag: { at: 1, rows: ["Lqqq", "Lqqq", "Lqq.", "L...", "L...", "L...", "L...", "L..."] },
  flashlight: { at: 8, rows: ["LLLl", "LLLl"] },
  balloon: { at: 0, rows: [".KK.", "KKKK", "KKKK", ".KK.", "..j.", "..j.", ".j..", ".j..", "j..."] },
  hammer: { at: 4, rows: ["mmmm", "mmmm", ".h..", ".h..", ".h..", ".h.."] },
  heart: { at: 5, rows: ["H.H.", "HHH.", ".H.."] },
};
const AURORA = ["#c9fff0", "#c4f2ff", "#cfe0ff", "#ddd3ff", "#eed0ff", "#f8d6f0"];
const WING = ["ii....", "iIi...", ".iI...", "..i..."]; // left wing rows 3-6; the right one is mirrored
const SPARKS = [[1, 1], [16, 0], [0, 12], [17, 11]];

// Evolutions: wings at level 10, an icy body at 20, aurora colours at 30.
function evolve(r, form) {
  if (form === "baby") return r;
  const put = (out, x, y, c) => { if (out[y] && (out[y][x] ?? ".") === ".") out[y] = out[y].padEnd(x + 1, ".").slice(0, x) + c + out[y].slice(x + 1); };
  const out = r.map((row) => row.padEnd(18, "."));
  WING.forEach((w, i) => [...w].forEach((c, x) => { if (c !== ".") { put(out, x, 3 + i, c); put(out, 17 - x, 3 + i, c); } }));
  if (form !== "snow") SPARKS.forEach(([x, y]) => put(out, x, y, "x"));
  return out;
}
// Hats: rows drawn over Momo starting at row `at` (the tuft is rows 0-2; negative adds rows on top).
const HATS = {
  santa: { at: -2, rows: ["........rrrr......", ".....rrrrrrrr.....", "WW.rrrrrrrrrrr....", "WWW.rrrrrrrrRr....", ".W.WWWWWWWWWWWW..."] }, // tip hangs left, clear of the waving arm
  witch: { at: -3, rows: [".........PP.......", "........PPP.......", ".......PPPP.......", "......PPPPPP......", "......OOOOOO......", "..QQQQQQQQQQQQQQ.."] },
  party: { at: -3, rows: ["........WW........", "........GG........", ".......GYYG.......", ".......GGGG.......", "......GYYYYG......", "......GGGGGG......"] },
  heart: { at: -1, keepTuft: true, rows: ["............HH.HH.", "............HHHHH.", ".............HHH..", "..............H..."] },
  beanie: { at: -1, rows: ["........bb........", "......BBBBBB......", ".....BBBBBBBB.....", "....BBBBBBBBBB....", "....bbbbbbbbbb...."] },
  cap: { at: 0, rows: [".......CCCC.......", ".....CCCCCCCC.....", ".....cccccccccccc."] },
  headphones: { at: -1, keepTuft: true, rows: [".....EEEEEEEE.....", "....E........E....", "...E..........E...", "...E..........E...", "..E............E..", ".ee............ee.", ".ee............ee.", ".ee............ee."] },
  flower: { at: 0, keepTuft: true, rows: ["...F..............", "..FfF.............", "...F.............."] },
  crown: { at: -1, rows: [".....Y...Y...Y....", ".....GG.GGG.GG....", ".....GGGGGGGGG....", ".....GrGGHGGrG...."] },
  wizard: { at: -4, rows: ["..........N.......", ".........NN.......", "........NNnN......", ".......NNNNN......", "......NnNNNNN.....", ".....NNNNNNNNN....", "...NNNNNNNNNNNNN.."] },
  halo: { at: -3, keepTuft: true, rows: [".....AAAAAAAA.....", "....AA......AA....", ".....AAAAAAAA....."] },
};
const SEASON_HAT = { christmas: "santa", halloween: "witch", newyear: "party", valentine: "heart" };
// The hat you picked wins; "auto" (default) wears the holiday hat when there is one.
export const hatFor = (s) => {
  if (s?.momoHat && s.momoHat !== "auto") return s.momoHat === "none" ? null : s.momoHat;
  return (s && s.seasonal !== false ? SEASON_HAT[seasonFor()?.id] : null) || null;
};

function wear(r, hat) {
  const H = HATS[hat];
  if (!H) return { r, extra: 0 };
  const extra = Math.max(0, -H.at), off = H.at + extra, blank = ".".repeat(18);
  const out = [...Array(extra).fill(blank), ...r].map((row) => row.padEnd(18, "."));
  if (!H.keepTuft) for (let i = extra; i < extra + 3; i++) out[i] = out[i].replace(/d/g, ".");
  H.rows.forEach((hr, i) => { const y = off + i; if (out[y]) out[y] = [...out[y]].map((c, x) => (hr[x] && hr[x] !== "." ? hr[x] : c)).join(""); });
  return { r: out, extra };
}
const TUFT = ["......dd.dd.......", "......dddddd......", "......dd..dd......"];
const BODY_TOP = ["....wwwwwwwwww....", "...wwwwwwwwwwww...", "..wwwwwwwwwwwwww.."];
const BODY_BOTTOM = [".wwwwwwwwwwwwwwww.", "..vwwwwwwwwwwwwv..", "...vvwwwwwwwwvv...", ".....vvvvvvvv....."];
const FACES = {
  idle: [".wwwwkkwwwwkkwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwkwwkwwwpwws", ".wwwwwwwkkwwwwwww."],
  happy: [".wwwwwkwwwwkwwwww.", ".wwwwkwkwwkwkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwkwwkwwwpwws", ".wwwwwwwkkwwwwwww."],
  sleep: [".wwwwwwwwwwwwwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwwwwwwwwpwws", ".wwwwwwwkkwwwwwww."],
  sad: [".wwwwkkwwwwkkwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwwkkwwwwpwws", ".wwwwwwkwwkwwwwww."],
};
const ARM_UP = ["..................", "..................", "...............ww.", "...............wwv", "...............vv.", "...............vv."]; // wave: right arm up beside the tuft

function rows(pose) {
  const face = FACES[pose === "wave" ? "happy" : pose] || FACES.idle;
  let r = [...TUFT, ...BODY_TOP, ...face, ...BODY_BOTTOM];
  if (pose === "wave") {
    r = r.map((row, i) => (i === 8 || i === 9 ? row.slice(0, 17) + "." : row)); // the right side nub becomes the raised arm
    r = r.map((row, i) => { const a = ARM_UP[i]; if (!a) return row; return [...row].map((c, x) => (a[x] && a[x] !== "." ? a[x] : c)).join(""); });
  }
  if (pose === "sleep") { const Z = ["zzzz", "..z.", ".z..", "zzzz"]; r = r.map((row, i) => (Z[i] ? [...row.padEnd(18, ".")].map((c, x) => (x >= 14 && Z[i][x - 14] === "z" ? "z" : c)).join("") : row)); }
  return r;
}

// Which group a pixel belongs to, so parts can move on their own: eyes blink, the arm waves, the Z floats.
const part = (pose, c, x, y) => (c === "z" ? "z" : c === "k" && (y === 6 || y === 7) && pose !== "sleep" ? "eye" : pose === "wave" && x >= 15 && y >= 2 && y <= 7 && (c === "w" || c === "v") && (x >= 16 || y <= 3) ? "arm" : y <= 2 && c === "d" ? "tuft" : "body");

export function Momo({ pose = "idle", size = 72, className, animate = true, title, hat, form, prop, tint }) {
  const app = useApp();
  const f = form || (app?.playtime ? formFor(petStats(app.playtime).level).id : "baby");
  let base = evolve(rows(pose), f);
  const P = PROPS[prop];
  if (P) base = base.map((row, y) => row.padEnd(18, ".") + (P.rows[y - P.at] || "...."));
  const { r, extra } = wear(base, hat === undefined ? hatFor(app?.settings) : hat);
  const body = (c, y) => (f === "aurora" && (c === "w" || c === "i") ? AURORA[Math.min(AURORA.length - 1, Math.floor(((y - extra) / 15) * AURORA.length))] : f === "frost" && c === "w" ? "#e3f4ff" : f === "frost" && c === "v" ? "#a9d6f2" : f === "aurora" && c === "v" ? "#b9c8f5" : tint && c === "w" ? tint : PAL[c]);
  const w = Math.max(18, ...r.map((x) => x.length)), h = r.length;
  const groups = { body: [], tuft: [], eye: [], arm: [], z: [], spark: [] };
  r.forEach((row, y) => [...row].forEach((c, x) => { if (PAL[c]) groups[c === "x" ? "spark" : y < extra || EXTRA.includes(c) ? "body" : part(pose, c, x, y - extra)].push(<rect key={x + "-" + y} x={x} y={y} width="1.02" height="1.02" style={{ fill: body(c, y) }} />); }));
  return (
    <svg className={"momo momo-" + pose + (animate ? " momo-anim" : "") + (className ? " " + className : "")} width={(size * w) / 18} height={(size * h) / 18} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g className="momo-all">
        <g className="momo-tuft">{groups.tuft}</g>
        {groups.body}
        <g className="momo-eyes">{groups.eye}</g>
        <g className="momo-arm">{groups.arm}</g>
      </g>
      <g className="momo-z">{groups.z}</g>
      <g className="momo-spark">{groups.spark}</g>
    </svg>
  );
}

export const MOMO_POSES = ["idle", "wave", "happy", "sleep", "sad"];
