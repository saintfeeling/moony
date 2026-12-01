// Drifting snowflakes in any element with data-drift="count" (like Matcha's falling leaves, but snow).
const FLAKE = '<g stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M0 -11 V11 M-9.5 -5.5 L9.5 5.5 M-9.5 5.5 L9.5 -5.5 M0 -11 L-3 -8 M0 -11 L3 -8 M0 11 L-3 8 M0 11 L3 8 M-9.5 -5.5 L-9.2 -1.6 M-9.5 -5.5 L-5.8 -6.8 M9.5 5.5 L9.2 1.6 M9.5 5.5 L5.8 6.8 M-9.5 5.5 L-5.8 6.8 M-9.5 5.5 L-9.2 1.6 M9.5 -5.5 L5.8 -6.8 M9.5 -5.5 L9.2 -1.6"></path></g>';

(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const small = innerWidth < 600;
  document.querySelectorAll("[data-drift]").forEach((box) => {
    const n = Math.max(2, Math.round(Number(box.dataset.drift) * (small ? 0.5 : 1)));
    const layer = document.createElement("div");
    layer.className = "drift-layer";
    layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < n; i++) {
      const s = Math.round(Math.random() * 14 + 10);
      const f = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      f.setAttribute("viewBox", "-12 -12 24 24");
      f.setAttribute("class", "drift-flake");
      f.style.cssText = `left:${(Math.random() * 96).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(Math.random() * 0.35 + 0.25).toFixed(2)};animation-duration:${(Math.random() * 12 + 14).toFixed(1)}s,${(Math.random() * 3 + 3).toFixed(1)}s;animation-delay:-${(Math.random() * 24).toFixed(1)}s,-${(Math.random() * 6).toFixed(1)}s;--sx:${Math.round(Math.random() * 120 - 60)}px`;
      // Drawn inline: Firefox draws only part of a <use> made from script.
      f.innerHTML = FLAKE;
      layer.appendChild(f);
    }
    box.prepend(layer);
  });
})();
