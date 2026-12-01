// Illustrated backgrounds and foregrounds for sections, built from the page's own SVG symbols
// (#pine, #bush, #frond, #rock, #flake). Put <div data-scene="night|drift|dim"></div> inside a section.
(() => {
  const P = (x, y, s, c, o = 1) => `<use href="#pine" x="-110" y="-330" width="220" height="350" transform="translate(${x} ${y}) scale(${s})" color="${c}" opacity="${o}"/>`;
  const B = (x, y, s, c, flip) => `<use href="#bush" x="-80" y="-80" width="160" height="90" transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" color="${c}"/>`;
  const F = (x, y, s, r, c) => `<use href="#frond" x="-30" y="-150" width="60" height="154" transform="translate(${x} ${y}) rotate(${r}) scale(${s})" color="${c}"/>`;
  const R = (x, y, s, c) => `<use href="#rock" transform="translate(${x} ${y}) scale(${s})" color="${c}"/>`;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const row = (n, y, s, c, o, jitter) => Array.from({ length: n }, (_, i) => P(((i + 0.5) / n) * 1440 + (rnd() - 0.5) * jitter, y + rnd() * 16, s * (0.8 + rnd() * 0.4), c, o)).join("");
  const snowdots = (n, w, h) => Array.from({ length: n }, () => `<circle cx="${(rnd() * w).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${(rnd() * 2 + 0.8).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.5 + 0.2).toFixed(2)}"/>`).join("");

  const SCENES = {
    // A snowy forest at night: moon glow, layered pines fading into mist, snow on the ground, frosted bushes in front.
    night: () => `<svg class="sc-svg" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="sc-moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe9ff" stop-opacity=".55"/><stop offset=".35" stop-color="#8fc8f0" stop-opacity=".18"/><stop offset="1" stop-color="#8fc8f0" stop-opacity="0"/></radialGradient>
        <linearGradient id="sc-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a7a" stop-opacity="0"/><stop offset=".55" stop-color="#2a5d92" stop-opacity=".55"/><stop offset="1" stop-color="#2a5d92" stop-opacity="0"/></linearGradient>
      </defs>
      <circle cx="1080" cy="40" r="360" fill="url(#sc-moon)"/>
      ${snowdots(70, 1440, 360)}
      <g>${row(14, 520, 0.36, "#24527f", 0.45, 60)}</g>
      <rect y="430" width="1440" height="140" fill="url(#sc-mist)"/>
      <g>${row(10, 590, 0.5, "#183d66", 0.8, 90)}</g>
      <rect y="520" width="1440" height="90" fill="url(#sc-mist)" opacity=".7"/>
      <path d="M0 560 C180 528 360 552 540 540 C760 526 940 556 1140 540 C1280 530 1380 538 1440 546 L1440 640 L0 640 Z" fill="#2a5582"/>
      <path d="M0 586 C220 566 420 590 640 578 C860 566 1080 592 1300 578 C1370 574 1420 578 1440 582 L1440 640 L0 640 Z" fill="#3d6f9f"/>
      
      ${P(40, 700, 1.5, "#0f2a4a")}${P(170, 680, 0.95, "#133457")}${P(1400, 700, 1.6, "#0f2a4a")}${P(1270, 684, 0.9, "#133457")}
      ${B(250, 640, 1.6, "#16395f")}${B(1190, 640, 1.7, "#16395f", true)}${B(80, 650, 1.9, "#1b4570")}${B(1360, 650, 2, "#1b4570", true)}
      ${F(330, 640, 0.8, -18, "#2b6aa3")}${F(1110, 640, 0.85, 16, "#2b6aa3")}
    </svg>`,
    // A snowdrift edge with sparkles, for the top of a lighter section.
    drift: () => `<svg class="sc-svg" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      
      <path d="M0 92 C120 70 240 106 380 88 C540 68 660 112 820 92 C980 72 1120 112 1280 92 C1360 82 1410 88 1440 90 L1440 112 C1400 104 1340 118 1260 112 C1100 100 980 130 820 114 C660 98 540 128 380 112 C240 98 120 124 0 112 Z" fill="#f4fbff"/>
      <path d="M0 112 C120 124 240 98 380 112 C540 128 660 98 820 114 C980 130 1100 100 1260 112 C1340 118 1400 104 1440 112 L1440 160 L0 160 Z" fill="var(--sc-below, #2f6fae)"/>
      ${Array.from({ length: 46 }, () => { const x = rnd() * 1440; return `<circle cx="${x.toFixed(0)}" cy="${(92 + Math.sin(x / 70) * 10 + rnd() * 16).toFixed(0)}" r="${(rnd() * 5 + 2).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.35).toFixed(2)}"/>`; }).join("")}
      ${Array.from({ length: 26 }, () => `<circle cx="${(rnd() * 1440).toFixed(0)}" cy="${(124 + rnd() * 30).toFixed(0)}" r="${(rnd() * 2.4 + 1).toFixed(1)}" fill="none" stroke="#cfe6f6" stroke-width="1.2" opacity=".55"/>`).join("")}
    </svg>`,
    // A soft, dark snowy forest behind content blocks.
    dim: () => `<svg class="sc-svg" viewBox="0 0 1440 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      ${snowdots(50, 1440, 700)}
      <g opacity=".45">${row(9, 700, 0.6, "#163a62", 1, 120)}</g>
      <g opacity=".85">${P(60, 760, 1.6, "#12304f")}${P(1380, 760, 1.7, "#12304f")}${P(230, 720, 1, "#153659")}${P(1220, 724, 1.05, "#153659")}</g>
      ${B(140, 700, 2.2, "#183f69")}${B(1300, 700, 2.3, "#183f69", true)}${B(420, 712, 1.4, "#1c4673")}${B(1020, 712, 1.5, "#1c4673", true)}
      ${F(520, 700, 0.9, -12, "#24578c")}${F(930, 700, 0.95, 14, "#24578c")}
    </svg>`,
  };
  document.querySelectorAll("[data-scene]").forEach((el) => { const f = SCENES[el.dataset.scene]; if (f) el.innerHTML = f(); });
})();
