import { useEffect, useState } from "react";

// Picks the most vivid colour in an image (a game icon), kept bright enough to read on the dark UI.
export function pickColor(data) {
  let best = null, score = -1;
  const bins = new Map();
  for (let i = 0; i < data.length; i += 16) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0;
    if (sat < 0.3 || max < 60) continue;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bin = bins.get(key) || { n: 0, r: 0, g: 0, b: 0, sat: 0 };
    bin.n++; bin.r += r; bin.g += g; bin.b += b; bin.sat += sat;
    bins.set(key, bin);
  }
  for (const bin of bins.values()) {
    const s = bin.n * (bin.sat / bin.n) ** 2;
    if (s > score) { score = s; best = bin; }
  }
  if (!best || best.n < 4) return null;
  let [r, g, b] = [best.r / best.n, best.g / best.n, best.b / best.n];
  const lift = 190 / Math.max(r, g, b); // brighten dark colours so text on them stays readable
  if (lift > 1) [r, g, b] = [r * lift, g * lift, b * lift];
  return [r, g, b].map((v) => Math.round(Math.min(255, v)));
}

export function useImageTint(src) {
  const [rgb, setRgb] = useState(null);
  useEffect(() => {
    setRgb(null);
    if (!src) return;
    let off = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 48;
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 48);
        if (!off) setRgb(pickColor(x.getImageData(0, 0, 48, 48).data));
      } catch { /* image host without CORS: keep the normal accent */ }
    };
    img.src = src;
    return () => { off = true; };
  }, [src]);
  return rgb;
}
