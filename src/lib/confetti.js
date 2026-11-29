// A short confetti burst from a point, built from plain DOM so it needs no canvas or library.
export function confetti(x = innerWidth / 2, y = innerHeight / 2) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || document.querySelector(".frame.reduce-motion")) return;
  const box = Object.assign(document.createElement("div"), { className: "confetti" });
  const colors = ["#ffd84d", "#4dd8ff", "#ff5ad8", "#7dff8a", "#ffffff", "var(--accent)"];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("i"), a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
    p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v - 140}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 80}ms`;
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 1800);
}
