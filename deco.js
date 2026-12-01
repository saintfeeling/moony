// Drifting snowflakes in any element with data-drift="count" (like Matcha's falling leaves, but snow).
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
      f.innerHTML = '<use href="#flake"></use>';
      layer.appendChild(f);
    }
    box.prepend(layer);
  });
})();
