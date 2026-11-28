// DXT1 (BC1) DDS textures, the format Roblox uses for its sky faces (PlatformContent/pc/textures/sky/*.tex).
// encodeDDS turns RGBA pixels into a DDS file with a full mip chain; decodeDXT1 reads one back (used by tests and previews).

const to565 = (r, g, b) => ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
const from565 = (c) => [((c >> 11) & 31) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31];

// One 4x4 block: endpoints from the colour range along the block's longest axis, then each pixel picks the nearest of 4 colours.
function block(px, out, o) {
  let mn = [255, 255, 255], mx = [0, 0, 0];
  for (let i = 0; i < 16; i++) for (let c = 0; c < 3; c++) { const v = px[i * 4 + c]; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; }
  // pull the endpoints in slightly: reduces banding from outliers
  const inset = mx.map((v, c) => (v - mn[c]) / 16);
  let a = to565(...mx.map((v, c) => Math.round(v - inset[c]))), b = to565(...mn.map((v, c) => Math.round(v + inset[c])));
  if (a < b) [a, b] = [b, a];
  const ca = from565(a), cb = from565(b);
  const pal = a === b ? [ca, ca, ca, ca] : [ca, cb, ca.map((v, c) => (2 * v + cb[c]) / 3), ca.map((v, c) => (v + 2 * cb[c]) / 3)];
  let bits = 0;
  for (let i = 15; i >= 0; i--) {
    let best = 0, bd = Infinity;
    for (let k = 0; k < 4; k++) { const d = (px[i * 4] - pal[k][0]) ** 2 + (px[i * 4 + 1] - pal[k][1]) ** 2 + (px[i * 4 + 2] - pal[k][2]) ** 2; if (d < bd) { bd = d; best = k; } }
    bits = (bits << 2) | best;
  }
  out[o] = a & 255; out[o + 1] = a >> 8; out[o + 2] = b & 255; out[o + 3] = b >> 8;
  out[o + 4] = bits & 255; out[o + 5] = (bits >>> 8) & 255; out[o + 6] = (bits >>> 16) & 255; out[o + 7] = (bits >>> 24) & 255;
}

function compress(rgba, w, h) {
  const out = new Uint8Array(Math.max(1, w / 4) * Math.max(1, h / 4) * 8), px = new Uint8Array(64);
  let o = 0;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const sx = Math.min(w - 1, bx + x), sy = Math.min(h - 1, by + y), s = (sy * w + sx) * 4, d = (y * 4 + x) * 4;
      px[d] = rgba[s]; px[d + 1] = rgba[s + 1]; px[d + 2] = rgba[s + 2]; px[d + 3] = 255;
    }
    block(px, out, o); o += 8;
  }
  return out;
}

const half = (rgba, w, h) => {
  const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out = new Uint8Array(nw * nh * 4);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) for (let c = 0; c < 4; c++) {
    const at = (xx, yy) => rgba[((Math.min(h - 1, yy) * w) + Math.min(w - 1, xx)) * 4 + c];
    out[(y * nw + x) * 4 + c] = (at(x * 2, y * 2) + at(x * 2 + 1, y * 2) + at(x * 2, y * 2 + 1) + at(x * 2 + 1, y * 2 + 1) + 2) >> 2;
  }
  return out;
};

/** RGBA (Uint8Array, w*h*4) -> DDS file bytes, DXT1 with mipmaps down to 1x1. w and h must be powers of two. */
export function encodeDDS(rgba, w, h) {
  const levels = [];
  let cur = rgba, cw = w, ch = h;
  for (;;) { levels.push(compress(cur, cw, ch)); if (cw === 1 && ch === 1) break; cur = half(cur, cw, ch); cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1); }
  const head = new DataView(new ArrayBuffer(128));
  const u32 = (off, v) => head.setUint32(off, v, true);
  u32(0, 0x20534444); u32(4, 124); u32(8, 0x1 | 0x2 | 0x4 | 0x1000 | 0x20000 | 0x80000); u32(12, h); u32(16, w);
  u32(20, levels[0].length); u32(28, levels.length);
  u32(76, 32); u32(80, 0x4); u32(84, 0x31545844); // pixel format: FourCC "DXT1"
  u32(108, 0x1000 | 0x8 | 0x400000); // texture, complex, mipmap
  const total = 128 + levels.reduce((n, l) => n + l.length, 0), file = new Uint8Array(total);
  file.set(new Uint8Array(head.buffer), 0);
  let o = 128; for (const l of levels) { file.set(l, o); o += l.length; }
  return file;
}

/** Reads the top mip level of a DXT1 DDS file back to RGBA. */
export function decodeDXT1(file) {
  const v = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (v.getUint32(0, true) !== 0x20534444 || v.getUint32(84, true) !== 0x31545844) throw new Error("Not a DXT1 DDS file");
  const h = v.getUint32(12, true), w = v.getUint32(16, true), out = new Uint8Array(w * h * 4);
  let o = 128;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) {
    const a = v.getUint16(o, true), b = v.getUint16(o + 2, true), bits = v.getUint32(o + 4, true); o += 8;
    const ca = from565(a), cb = from565(b);
    const pal = a > b ? [ca, cb, ca.map((x, c) => (2 * x + cb[c]) / 3), ca.map((x, c) => (x + 2 * cb[c]) / 3)] : [ca, cb, ca.map((x, c) => (x + cb[c]) / 2), [0, 0, 0]];
    for (let i = 0; i < 16; i++) {
      const p = pal[(bits >>> (i * 2)) & 3], x = bx + (i & 3), y = by + (i >> 2), d = (y * w + x) * 4;
      out[d] = p[0]; out[d + 1] = p[1]; out[d + 2] = p[2]; out[d + 3] = 255;
    }
  }
  return { w, h, rgba: out };
}
