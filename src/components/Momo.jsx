// Momo, Moony's mascot: a pixel-art snow sprite with a pixel-M tuft.
// Each pose is rows of characters; each character is a colour from PAL, "." is empty.
const PAL = { d: "#6cc4f5", w: "#f4fbff", v: "#cfe6f6", k: "#0c1f3b", p: "#ffb3cb", s: "#cfe6f6", z: "#8fd8ff" };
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

export function Momo({ pose = "idle", size = 72, className, animate = true, title }) {
  const r = rows(pose);
  const w = Math.max(...r.map((x) => x.length)), h = r.length;
  const groups = { body: [], tuft: [], eye: [], arm: [], z: [] };
  r.forEach((row, y) => [...row].forEach((c, x) => { if (PAL[c]) groups[part(pose, c, x, y)].push(<rect key={x + "-" + y} x={x} y={y} width="1.02" height="1.02" fill={PAL[c]} />); }));
  return (
    <svg className={"momo momo-" + pose + (animate ? " momo-anim" : "") + (className ? " " + className : "")} width={size} height={(size * h) / w} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g className="momo-all">
        <g className="momo-tuft">{groups.tuft}</g>
        {groups.body}
        <g className="momo-eyes">{groups.eye}</g>
        <g className="momo-arm">{groups.arm}</g>
      </g>
      <g className="momo-z">{groups.z}</g>
    </svg>
  );
}

export const MOMO_POSES = ["idle", "wave", "happy", "sleep", "sad"];
