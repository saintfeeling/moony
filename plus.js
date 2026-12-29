// Moony+: the trailer plays while it's on screen, and the preview swaps real screenshots of the app.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-film]").forEach((f) => {
    const v = f.querySelector("video"), b = f.querySelector("button");
    if (!still) new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.35 }).observe(v);
    b?.addEventListener("click", () => { v.muted = false; v.loop = false; v.controls = true; v.currentTime = 0; v.play().catch(() => {}); b.remove(); v.focus(); });
  });

  const win = document.querySelector(".px-win");
  if (!win) return;
  const NAME = { free: "Moony's own black and white", glacier: "Glacier", moonrise: "Moonrise", borealis: "Borealis" };
  const PAGE = { friends: "Friends page", servers: "Servers page", home: "Home page", launch: "launch screen" };
  const NOTE = {
    friends: "The wallpaper sits behind every page, and buttons and panels take its colours.",
    servers: "The wallpaper sits behind every page, and buttons and panels take its colours.",
    home: "On Home, the artwork of the game you're about to play covers the wallpaper. The colours still change.",
    launch: "What you see while Roblox starts. The scenery moves along with the loading bar.",
  };
  const FREE = "This is free Moony, with its standard player card, overlay and launch screen.";
  const WIPE = { free: "fade", glacier: "round", moonrise: "up", borealis: "side" };
  const picks = [...document.querySelectorAll("[data-t]")], views = [...document.querySelectorAll("[data-v]")];
  const music = document.querySelector(".px-music"), note = document.querySelector(".px-note"), panel = document.querySelector("#px-panel");
  let t = "glacier", v = "friends", turn = 0;
  const src = (a, b) => `img/plus/${a}-${b}.webp`;

  const show = async (kind) => {
    picks.forEach((b) => { const on = b.dataset.t === t; b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; });
    views.forEach((b) => { const on = b.dataset.v === v; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; if (on) panel.setAttribute("aria-labelledby", b.id); });
    note.textContent = t === "free" ? FREE : NOTE[v];
    const mine = ++turn, img = new Image(1320, 820);
    img.src = src(t, v); img.alt = `Moony's ${PAGE[v]} in ${NAME[t]}`;
    await img.decode().catch(() => {});
    if (mine !== turn) return; // something else was picked while it loaded
    img.className = kind;
    win.append(img);
    const old = [...win.children].slice(0, -1), clear = () => old.forEach((o) => o.remove());
    if (still) clear(); else img.addEventListener("animationend", clear, { once: true });
    if (music.dataset.is !== t) {
      music.dataset.is = t; music.src = src(t, "music");
      document.querySelectorAll("[data-card]").forEach((c) => { c.hidden = c.dataset.card !== t; c.classList.add("px-swap"); });
    }
  };
  const wire = (list, pick) => list.forEach((b, i) => {
    b.addEventListener("click", () => pick(b));
    b.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); const n = list[(i + d + list.length) % list.length]; n.focus(); pick(n);
    });
  });
  wire(picks, (b) => { if (b.dataset.t !== t) { t = b.dataset.t; show(WIPE[t]); } });
  wire(views, (b) => { if (b.dataset.v !== v) { v = b.dataset.v; show("fade"); } });
  note.textContent = NOTE[v]; music.dataset.is = t;
  // Get the other themes ready once the preview is close, so switching is instant.
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); picks.forEach((b) => { new Image().src = src(b.dataset.t, v); new Image().src = src(b.dataset.t, "music"); }); } }, { rootMargin: "500px" }).observe(win);
})();
