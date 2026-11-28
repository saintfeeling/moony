// Renders Moony's sky packs procedurally into Roblox's 6 sky faces (DXT1 .tex) plus a preview image.
// Every pixel is computed from its 3D view direction, so faces join without seams.
// Face orientation was measured from Roblox's own default sky (see edges.mjs).
// Usage: node scripts/sky/gen-skies.mjs [id ...]   -> website/skies/<id>/sky512_*.tex, preview.jpg, and website/skies.json
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { encodeDDS } from "../../src/lib/dds.js";

const OUT = new URL("../../website/skies/", import.meta.url).pathname.replace(/^\/(\w:)/, "$1");
const N = Number(process.env.SKY_SIZE || 1024);

// ---------- face layout (Y up). Side faces turn right in the order bk -> rt -> ft -> lf. ----------
const FACES = {
  bk: { f: [0, 0, 1], r: [1, 0, 0], d: [0, -1, 0] },
  rt: { f: [1, 0, 0], r: [0, 0, -1], d: [0, -1, 0] },
  ft: { f: [0, 0, -1], r: [-1, 0, 0], d: [0, -1, 0] },
  lf: { f: [-1, 0, 0], r: [0, 0, 1], d: [0, -1, 0] },
  up: { f: [0, 1, 0], r: [0, 0, -1], d: [1, 0, 0] },
  dn: { f: [0, -1, 0], r: [0, 0, -1], d: [-1, 0, 0] },
};
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };

// ---------- noise ----------
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const sm = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), xf), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), xf), yf),
           l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), xf), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}
const fbm = (x, y, z, oct = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => sm(clamp((t - a) / (b - a)));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = (stops, t) => { t = clamp(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };

// stars: one candidate per cell of a 3D grid on the sphere; brightness falls off with distance to the star centre
function stars(d, density = 320, amount = 0.018, size = 0.7) {
  const p = [d[0] * density, d[1] * density, d[2] * density], c = p.map(Math.floor);
  let best = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    const x = c[0] + dx, y = c[1] + dy, z = c[2] + dz, h = hash(x, y, z);
    if (h > amount) continue;
    const s = [x + hash(y, z, x) - 0.5, y + hash(z, x, y) - 0.5, z + hash(x, z, y) - 0.5];
    const dist = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
    best = Math.max(best, Math.exp(-(dist * dist) * (6 / size)) * (0.35 + 0.65 * (h / amount)));
  }
  return best;
}
const sunGlow = (d, sun, r, glow) => { const c = d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]; return { disk: smooth(1 - r * 1.15, 1 - r, c), halo: Math.pow(Math.max(0, c), glow) }; };

// ---------- the skies ----------
const SKIES = {
  "clear-day": {
    name: "Clear Day", mood: "Bright blue sky with soft clouds",
    fn(d) {
      const h = d[1];
      let col = ramp([[0, hex("#cfe3f6")], [0.08, hex("#9cc8ee")], [0.45, hex("#4f93d8")], [1, hex("#2a6cc0")]], h);
      if (h < 0) col = mix(hex("#cfe3f6"), hex("#8a9aa8"), smooth(0, 0.25, -h));
      const sun = norm([0.4, 0.55, 0.73]), s = sunGlow(d, sun, 0.0025, 900);
      col = mix(col, hex("#fff7e6"), clamp(s.halo * 0.8)); col = mix(col, [255, 255, 250], s.disk);
      if (h > 0.02) { const q = [d[0] / (h + 0.25), d[2] / (h + 0.25)]; const n = fbm(q[0] * 2.2, 3.1, q[1] * 2.2, 6);
        const cl = smooth(0.5, 0.72, n) * smooth(0.02, 0.18, h); col = mix(col, mix([255, 255, 255], hex("#c9d6e6"), smooth(0.7, 0.9, n)), cl * 0.92); }
      return col;
    },
  },
  "sunset": {
    name: "Golden Sunset", mood: "Warm sun low on the horizon, pink clouds",
    fn(d) {
      const h = d[1], sun = norm([0, 0.06, -1]), s = sunGlow(d, sun, 0.004, 40);
      let col = ramp([[0, hex("#ffb26b")], [0.12, hex("#f2777a")], [0.35, hex("#7d5aa6")], [1, hex("#2a2a5a")]], h + 0.02);
      col = mix(col, hex("#ffd48a"), clamp(s.halo * 0.9));
      if (h < 0) col = mix(hex("#ffb26b"), hex("#2b1e2e"), smooth(0, 0.2, -h));
      col = mix(col, [255, 240, 210], s.disk);
      if (h > 0.01) { const q = [d[0] / (h + 0.2), d[2] / (h + 0.2)]; const n = fbm(q[0] * 1.6, 7.7, q[1] * 1.6, 6);
        const cl = smooth(0.52, 0.75, n) * smooth(0.01, 0.12, h);
        const lit = mix(hex("#ff9f7a"), hex("#ffd3a0"), clamp(s.halo * 2)); col = mix(col, mix(lit, hex("#5a3d6b"), smooth(0.68, 0.9, n)), cl * 0.85); }
      return col;
    },
  },
  "midnight": {
    name: "Midnight", mood: "Deep blue night, thousands of stars, a faint galaxy",
    fn(d) {
      const h = d[1];
      let col = ramp([[0, hex("#1b2a4a")], [0.15, hex("#0e1730")], [1, hex("#060a16")]], Math.max(0, h));
      if (h < 0) col = mix(hex("#1b2a4a"), hex("#05070d"), smooth(0, 0.2, -h));
      const band = Math.exp(-Math.pow((d[0] * 0.6 + d[1] * 0.75 - d[2] * 0.28) * 3.2, 2));
      const gal = band * fbm(d[0] * 4, d[1] * 4, d[2] * 4, 6);
      col = mix(col, hex("#6f83c4"), clamp(gal * 0.55));
      const st = stars(d, 340, 0.02) + stars(d, 120, 0.006, 1.2) * 1.2;
      col = mix(col, [235, 242, 255], clamp(st * smooth(-0.02, 0.1, h)));
      return col;
    },
  },
  "aurora": {
    name: "Aurora", mood: "Green and violet northern lights over a starry night",
    fn(d) {
      const h = d[1];
      let col = ramp([[0, hex("#14283a")], [0.2, hex("#0a1626")], [1, hex("#050a14")]], Math.max(0, h));
      if (h < 0) col = mix(hex("#14283a"), hex("#04070c"), smooth(0, 0.2, -h));
      col = mix(col, [230, 240, 255], clamp(stars(d, 340, 0.018) * smooth(0, 0.12, h)));
      if (h > 0.03) {
        const az = Math.atan2(d[0], -d[2]), el = h;
        const wave = Math.sin(az * 3 + fbm(az * 2, 1.3, 0.5, 3) * 4) * 0.08;
        const curtain = Math.exp(-Math.pow((el - 0.32 - wave) / 0.16, 2));
        const rays = fbm(az * 18, el * 2, 4.2, 4);
        const front = smooth(-0.2, 0.6, -d[2]) * 0.9 + 0.25; // strongest toward one side of the sky
        const a = clamp(curtain * Math.pow(rays, 2.2) * 2.4 * front);
        const c = mix(hex("#3cf2a0"), hex("#9b6bff"), smooth(0.3, 0.6, el - wave));
        col = col.map((v, i) => Math.min(255, v + c[i] * a * 0.85));
      }
      return col;
    },
  },
  "nebula": {
    name: "Nebula", mood: "Deep space with violet and blue nebula clouds",
    fn(d) {
      const n1 = fbm(d[0] * 2.4 + 3, d[1] * 2.4, d[2] * 2.4, 6), n2 = fbm(d[0] * 4 + 9, d[1] * 4 + 1, d[2] * 4, 5);
      let col = mix(hex("#05040c"), hex("#1a0f3a"), smooth(0.35, 0.75, n1));
      col = mix(col, hex("#6a2fa8"), smooth(0.55, 0.85, n1) * 0.8);
      col = mix(col, hex("#2f6fd6"), smooth(0.6, 0.85, n2) * 0.6);
      col = mix(col, hex("#ff7ab8"), smooth(0.74, 0.92, n1 * n2 * 1.6) * 0.5);
      col = mix(col, [240, 236, 255], clamp(stars(d, 360, 0.022) + stars(d, 110, 0.005, 1.3)));
      return col;
    },
  },
  "storm": {
    name: "Storm", mood: "Heavy grey clouds rolling in",
    fn(d) {
      const h = d[1];
      let col = ramp([[0, hex("#7d8791")], [0.3, hex("#5a636e")], [1, hex("#3f4650")]], Math.max(0, h));
      if (h < 0) col = mix(hex("#7d8791"), hex("#2b2f35"), smooth(0, 0.2, -h));
      if (h > -0.02) { const q = [d[0] / (h + 0.3), d[2] / (h + 0.3)]; const n = fbm(q[0] * 1.3, 2.2, q[1] * 1.3, 7);
        col = mix(col, mix(hex("#9aa3ad"), hex("#2e333a"), smooth(0.35, 0.75, n)), smooth(0.3, 0.55, n) * smooth(-0.02, 0.1, h)); }
      return col;
    },
  },
  "moony": {
    name: "Moony Night", mood: "Moony's blue night with a big glowing moon",
    fn(d) {
      const h = d[1], moon = norm([-0.5, 0.42, -0.75]);
      let col = ramp([[0, hex("#21407a")], [0.2, hex("#122650")], [1, hex("#070d1e")]], Math.max(0, h));
      if (h < 0) col = mix(hex("#21407a"), hex("#05080f"), smooth(0, 0.2, -h));
      col = mix(col, [240, 245, 255], clamp(stars(d, 330, 0.016) * smooth(0, 0.1, h)));
      const m = sunGlow(d, moon, 0.0035, 120);
      col = mix(col, hex("#a6c8ff"), clamp(m.halo * 0.55));
      if (m.disk > 0) { const crater = fbm(d[0] * 90, d[1] * 90, d[2] * 90, 3); col = mix(col, mix([238, 244, 255], [196, 210, 235], smooth(0.45, 0.7, crater)), m.disk); }
      if (h > 0.02) { const q = [d[0] / (h + 0.25), d[2] / (h + 0.25)]; const n = fbm(q[0] * 1.8, 5.5, q[1] * 1.8, 6);
        col = mix(col, mix(hex("#3a5590"), hex("#16264a"), smooth(0.65, 0.9, n)), smooth(0.55, 0.78, n) * smooth(0.02, 0.15, h) * 0.75); }
      return col;
    },
  },
};

function renderFace(fn, face, size) {
  const { f, r, d: dn } = FACES[face], px = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = ((x + 0.5) / size) * 2 - 1, v = ((y + 0.5) / size) * 2 - 1;
    const dir = norm([f[0] + u * r[0] + v * dn[0], f[1] + u * r[1] + v * dn[1], f[2] + u * r[2] + v * dn[2]]);
    const c = fn(dir), i = (y * size + x) * 4;
    px[i] = Math.round(clamp(c[0] / 255) * 255); px[i + 1] = Math.round(clamp(c[1] / 255) * 255); px[i + 2] = Math.round(clamp(c[2] / 255) * 255); px[i + 3] = 255;
  }
  return px;
}

// Preview: a 16:9 camera looking at the horizon, slightly up, like standing in a game.
function renderPreview(fn, W = 800, H = 450) {
  const px = Buffer.alloc(W * H * 3), fov = 1.25, pitch = 0.18;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = ((x + 0.5) / W * 2 - 1) * fov, v = (1 - (y + 0.5) / H * 2) * fov * H / W;
    const yv = v * Math.cos(pitch) + Math.sin(pitch), zv = -Math.cos(pitch) + v * Math.sin(pitch);
    const c = fn(norm([u, yv, zv])), i = (y * W + x) * 3;
    px[i] = clamp(c[0] / 255) * 255; px[i + 1] = clamp(c[1] / 255) * 255; px[i + 2] = clamp(c[2] / 255) * 255;
  }
  return { px, W, H };
}

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SKIES);
const catalog = [];
for (const id of Object.keys(SKIES)) {
  const s = SKIES[id], dir = OUT + id + "/";
  if (ids.includes(id)) {
    const t = Date.now();
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    for (const face of Object.keys(FACES)) writeFileSync(`${dir}sky512_${face}.tex`, encodeDDS(renderFace(s.fn, face, N), N, N));
    const p = renderPreview(s.fn);
    writeFileSync(dir + "preview.ppm", Buffer.concat([Buffer.from(`P6 ${p.W} ${p.H} 255\n`), p.px]));
    execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", dir + "preview.ppm", "-q:v", "3", dir + "preview.jpg"]);
    rmSync(dir + "preview.ppm");
    console.log(id, ((Date.now() - t) / 1000).toFixed(1) + "s");
  }
  catalog.push({ id, name: s.name, mood: s.mood, preview: `skies/${id}/preview.jpg`, files: Object.keys(FACES).map((f) => `skies/${id}/sky512_${f}.tex`) });
}
const json = JSON.stringify({ version: 1, items: catalog }, null, 2) + "\n";
writeFileSync(OUT + "../skies.json", json); // served from the website
writeFileSync(new URL("../../src/lib/skies.json", import.meta.url), json); // bundled into the app
console.log("catalog", catalog.length);
