// Moony homepage: loader, snow, parallax, nav highlight, skies reel and the little live demos.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Loader: hide once the page and fonts are ready (and the M has had time to fill).
  const ready = Promise.all([new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r, { once: true }))), document.fonts?.ready, new Promise((r) => setTimeout(r, still ? 0 : 1300))]);
  Promise.race([ready, new Promise((r) => setTimeout(r, 4000))]).then(() => {
    document.body.classList.remove("loading");
    document.querySelectorAll(".hero .reveal").forEach((el) => el.classList.add("in"));
  });

  // Falling snow in the hero.
  const snow = document.querySelector(".snow");
  if (snow && !still) {
    const n = innerWidth < 600 ? 34 : 70;
    for (let i = 0; i < n; i++) {
      const f = document.createElement("i");
      const size = Math.random() * 3.6 + 1.4;
      f.className = "flake";
      f.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${(Math.random() * 0.5 + 0.4).toFixed(2)};animation-duration:${(Math.random() * 10 + 9).toFixed(1)}s;animation-delay:-${(Math.random() * 18).toFixed(1)}s;--drift:${Math.round(Math.random() * 80 - 30)}px;${size > 4 ? "filter:blur(1px);" : ""}`;
      snow.appendChild(f);
    }
  }

  // Parallax: layers drift at different speeds as the hero scrolls away.
  const layers = [...document.querySelectorAll(".hero [data-depth]")];
  if (layers.length && !still) {
    let raf = 0;
    const move = () => {
      raf = 0;
      const y = scrollY;
      if (y > innerHeight * 1.4) return;
      layers.forEach((l) => (l.style.transform = `translate3d(0, ${(y * Number(l.dataset.depth)).toFixed(1)}px, 0)`));
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(move); }, { passive: true });
  }

  // Nav: a highlight that slides to the section you're reading.
  const links = [...document.querySelectorAll(".nav-links [data-spy]")];
  const ink = document.querySelector(".nav-ink");
  const spot = (a) => {
    if (!ink) return;
    if (!a) { ink.style.opacity = 0; return; }
    ink.style.left = a.offsetLeft + "px"; ink.style.width = a.offsetWidth + "px"; ink.style.opacity = 1;
  };
  const sections = links.map((a) => document.getElementById(a.dataset.spy)).filter(Boolean);
  if (sections.length) {
    // The current section is the last one whose top has passed 40% down the screen, until the next one starts.
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      let cur = null;
      for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= line && r.bottom > line) cur = s; }
      spot(cur ? links.find((a) => a.dataset.spy === cur.id) : null);
    };
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener("resize", update);
    // The nav shrinks with an animation when you scroll, which moves the links: measure again once it settles.
    document.querySelector(".nav")?.addEventListener("transitionend", (e) => { if (e.propertyName === "width") update(); });
    update();
  }
  document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => document.querySelector(".nav")?.classList.remove("open")));

  // Skies reel from the same list the app uses (duplicated so it loops).
  const reel = document.querySelector("[data-skies]");
  if (reel) {
    fetch("skies.json").then((r) => r.json()).then(({ items }) => {
      const make = (s, hidden) => {
        const fig = document.createElement("figure");
        fig.className = "sky";
        if (hidden) fig.setAttribute("aria-hidden", "true");
        const img = Object.assign(document.createElement("img"), { src: s.preview, alt: hidden ? "" : `${s.name}: ${s.mood}`, loading: "lazy", decoding: "async" });
        const cap = Object.assign(document.createElement("figcaption"), { textContent: s.name });
        fig.append(img, cap);
        return fig;
      };
      items.forEach((s) => reel.appendChild(make(s, false)));
      items.forEach((s) => reel.appendChild(make(s, true)));
    }).catch(() => reel.remove());
  }

  // Live numbers in the HUD demos.
  const fps = document.querySelectorAll("[data-fps]"), ping = document.querySelectorAll("[data-ping]"), clock = document.querySelectorAll("[data-clock]");
  const tick = () => {
    const f = 138 + Math.round(Math.random() * 18), p = 32 + Math.round(Math.random() * 12);
    fps.forEach((e) => (e.textContent = f));
    ping.forEach((e) => (e.textContent = e.closest(".row") ? `${p} ms` : p));
    const d = new Date();
    clock.forEach((e) => (e.textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })));
  };
  tick();
  if (!still) setInterval(tick, 900);
})();
