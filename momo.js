// Momo, Moony's mascot, drawn as pixel art into any element with data-momo="idle|wave|happy|sleep|sad".
// Same drawing as the app's Momo component. Hero Momo's eyes follow the mouse and it says hi when clicked.
(() => {
  const PAL = { d: "#6cc4f5", w: "#f4fbff", v: "#cfe6f6", k: "#0c1f3b", p: "#ffb3cb", s: "#cfe6f6", z: "#8fd8ff" };
  const TUFT = ["......dd.dd.......", "......dddddd......", "......dd..dd......"];
  const TOP = ["....wwwwwwwwww....", "...wwwwwwwwwwww...", "..wwwwwwwwwwwwww.."];
  const BOTTOM = [".wwwwwwwwwwwwwwww.", "..vwwwwwwwwwwwwv..", "...vvwwwwwwwwvv...", ".....vvvvvvvv....."];
  const FACES = {
    idle: [".wwwwkkwwwwkkwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwkwwkwwwpwws", ".wwwwwwwkkwwwwwww."],
    happy: [".wwwwwkwwwwkwwwww.", ".wwwwkwkwwkwkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwkwwkwwwpwws", ".wwwwwwwkkwwwwwww."],
    sleep: [".wwwwwwwwwwwwwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwwwwwwwwpwws", ".wwwwwwwkkwwwwwww."],
    sad: [".wwwwkkwwwwkkwwww.", ".wwwwkkwwwwkkwwww.", "swwwwwwwwwwwwwwwws", "swpwwwwwkkwwwwpwws", ".wwwwwwkwwkwwwwww."],
  };
  const ARM = ["..................", "..................", "...............ww.", "...............wwv", "...............vv.", "...............vv."];
  const rows = (pose) => {
    if (pose === "peek") return [...TUFT, ...TOP, ...FACES.idle.slice(0, 2), ".wwwwwwwwwwwwwwww."];
    let r = [...TUFT, ...TOP, ...(FACES[pose === "wave" ? "idle" : pose === "trophy" ? "happy" : pose] || FACES.idle), ...BOTTOM];
    if (pose === "wave") {
      r = r.map((row, i) => (i === 8 || i === 9 ? row.slice(0, 17) + "." : row));
      r = r.map((row, i) => (ARM[i] ? [...row].map((c, x) => (ARM[i][x] && ARM[i][x] !== "." ? ARM[i][x] : c)).join("") : row));
    }
    if (pose === "sleep") { const Z = ["zzzz", "..z.", ".z..", "zzzz"]; r = r.map((row, i) => (Z[i] ? [...row.padEnd(18, ".")].map((c, x) => (x >= 14 && Z[i][x - 14] === "z" ? "z" : c)).join("") : row)); }
    return r;
  };
  const part = (pose, c, x, y) => (c === "z" ? "z" : c === "k" && (y === 6 || y === 7) && pose !== "sleep" ? "eye" : pose === "wave" && x >= 15 && y >= 2 && y <= 7 && (c === "w" || c === "v") && (x >= 16 || y <= 3) ? "arm" : y <= 2 && c === "d" ? "tuft" : "body");
  const TROPHY = `<svg class="momo-trophy" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#f5c451" d="M2 1h8v1h2v3h-1v1h-2v1h-1v2h2v2H2V9h2V7H3V6H1V5H0V2h2zM1 3v1h1V3zm9 0v1h1V3z"/><path fill="#ffe08a" d="M3 2h1v4H3z"/><path fill="#c9942a" d="M4 10h4v1H4z"/></svg>`;
  const svg = (pose) => {
    const r = rows(pose), w = 18, h = r.length, g = { body: "", tuft: "", eye: "", arm: "", z: "" };
    r.forEach((row, y) => [...row].forEach((c, x) => { if (PAL[c]) g[part(pose, c, x, y)] += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[c]}"/>`; }));
    const extra = pose === "trophy" ? TROPHY : "";
    return extra + `<svg class="momo momo-${pose === "trophy" ? "happy" : pose} momo-anim" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true"><g class="momo-all"><g class="momo-tuft">${g.tuft}</g>${g.body}<g class="momo-eyes">${g.eye}</g><g class="momo-arm">${g.arm}</g></g><g class="momo-z">${g.z}</g></svg>`;
  };

  document.head.insertAdjacentHTML("beforeend", `<style>
.momo { display: block; width: 100%; height: auto; overflow: visible; }
.momo-anim .momo-all { animation: momo-bob 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.momo-anim .momo-eyes { animation: momo-blink 4.2s infinite; transform-box: fill-box; transform-origin: 50% 50%; transition: translate .25s ease-out; }
.momo-anim .momo-tuft { animation: momo-tuft 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.momo-anim.momo-wave .momo-arm { animation: momo-wave .9s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 0% 100%; }
.momo-anim.momo-sleep .momo-all { animation-duration: 4s; }
.momo-anim.momo-sleep .momo-z { animation: momo-z 2.8s ease-in-out infinite; transform-box: fill-box; transform-origin: 0 100%; }
.momo-anim.momo-happy .momo-all, [data-momo].hop .momo-all { animation: momo-hop 1.1s cubic-bezier(.3,.7,.4,1) infinite; }
@keyframes momo-bob { 0%,100% { transform: translateY(0) scale(1,1); } 50% { transform: translateY(-.6px) scale(1.02,.98); } }
@keyframes momo-hop { 0%,100% { transform: translateY(0) scale(1.04,.96); } 35% { transform: translateY(-1.8px) scale(.97,1.03); } 70% { transform: translateY(0) scale(1.05,.95); } }
@keyframes momo-blink { 0%,92%,100% { transform: scaleY(1); } 95% { transform: scaleY(.15); } }
@keyframes momo-tuft { 0%,100% { transform: rotate(0); } 50% { transform: rotate(-6deg); } }
@keyframes momo-wave { from { transform: rotate(-18deg); } to { transform: rotate(16deg); } }
@keyframes momo-z { 0% { transform: translate(0,0) scale(.7); opacity: 0; } 30% { opacity: 1; } 100% { transform: translate(1.5px,-2.5px) scale(1.1); opacity: 0; } }
:where([data-momo]) { position: relative; width: 96px; max-width: 100%; } [data-momo] { filter: drop-shadow(0 10px 14px rgba(10, 30, 60, .45)); }
[data-momo].clicky { cursor: pointer; }
.momo-trophy { position: absolute; z-index: 2; left: 50%; bottom: 4%; width: 34%; transform: translateX(-50%) rotate(-6deg); filter: drop-shadow(0 4px 0 rgba(0,0,0,.25)); animation: momo-tro 1.1s cubic-bezier(.3,.7,.4,1) infinite; }
@keyframes momo-tro { 0%,100% { transform: translateX(-50%) rotate(-6deg); } 35% { transform: translate(-50%, -6%) rotate(-2deg); } }
.momo-say { position: absolute; left: 50%; bottom: 100%; transform: translate(-50%, 6px) scale(.8); padding: 6px 12px; border-radius: 10px; background: #fbfdff; color: #0f2238; font: 800 15px Rubik, sans-serif; white-space: nowrap; opacity: 0; transition: opacity .2s, transform .3s cubic-bezier(.3,1.6,.5,1); pointer-events: none; box-shadow: 0 6px 0 rgba(10,30,60,.25); }
.momo-say::after { content: ""; position: absolute; left: 50%; top: 100%; margin-left: -6px; border: 6px solid transparent; border-top-color: #fbfdff; }
.momo-say.on { opacity: 1; transform: translate(-50%, -6px) scale(1); }
@media (prefers-reduced-motion: reduce) { .momo-anim * { animation: none !important; } }
</style>`);

  const LINES = ["Hi! I'm Momo", "Pick a server!", "Brr, it's snowy", "Boost your FPS!", "Join the Discord!", "Free, forever"];
  window.drawMomo = (el, pose) => { el.innerHTML = svg(pose); };
  document.querySelectorAll("[data-momo]").forEach((el) => {
    el.innerHTML = svg(el.dataset.momo || "idle");
    if (!el.hasAttribute("data-momo-talk")) return;
    // Click to hear from Momo; it hops while it talks.
    el.classList.add("clicky");
    el.setAttribute("role", "button"); el.setAttribute("tabindex", "0"); el.setAttribute("aria-label", "Momo, Moony's mascot");
    const say = document.createElement("span"); say.className = "momo-say"; el.appendChild(say);
    let n = 0, t = 0;
    const talk = () => { say.textContent = LINES[n++ % LINES.length]; say.classList.add("on"); el.classList.add("hop"); clearTimeout(t); t = setTimeout(() => { say.classList.remove("on"); el.classList.remove("hop"); }, 1800); };
    el.addEventListener("click", talk);
    el.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), talk()));
    setTimeout(talk, 1600);
    // Eyes follow the pointer a little.
    const eyes = el.querySelector(".momo-eyes");
    if (eyes && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let raf = 0;
      addEventListener("pointermove", (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const b = el.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height * 0.45);
          const d = Math.hypot(dx, dy) || 1;
          eyes.style.translate = `${((dx / d) * 0.6).toFixed(2)}px ${((dy / d) * 0.5).toFixed(2)}px`;
        });
      }, { passive: true });
    }
  });
})();
