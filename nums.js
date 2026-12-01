// "By the numbers": real figures from Moony's GitHub releases. Falls back quietly if GitHub is unreachable.
(() => {
  const box = document.getElementById("numbers");
  if (!box) return;
  const $ = (s) => box.querySelector(s);
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k" : String(n));
  const ago = (d) => { const h = (Date.now() - d) / 36e5; return h < 1 ? [Math.max(1, Math.round(h * 60)), "min"] : h < 48 ? [Math.round(h), Math.round(h) === 1 ? "hour" : "hours"] : [Math.round(h / 24), "days"]; };
  const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  // First bullet or sentence of the notes, without markdown.
  const blurb = (body) => {
    const line = (body || "").split(/\r?\n/).map((l) => l.trim()).find((l) => l && !/^#|^sha-?256|^moony updates itself/i.test(l)) || "";
    return esc(line.replace(/^[-*]\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/`/g, "").slice(0, 150));
  };
  // Count up when the card comes into view.
  const count = (el, to, suffix = "") => {
    const run = () => { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))) + suffix; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { run(); o.disconnect(); } }, { threshold: 0.4 }).observe(el);
  };
  fetch("https://api.github.com/repos/saintfeeling/moony/releases?per_page=100").then((r) => (r.ok ? r.json() : Promise.reject())).then((list) => {
    list = list.filter((r) => !r.draft);
    const dl = list.reduce((t, r) => t + (r.assets || []).filter((a) => /\.exe$/i.test(a.name)).reduce((x, a) => x + a.download_count, 0), 0);
    count($("[data-dl]"), dl);
    count($("[data-rel]"), list.length);
    const dots = $("[data-dots]");
    dots.innerHTML = Array.from({ length: Math.min(list.length, 60) }, () => "<i></i>").join("");
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); [...dots.children].forEach((d, i) => setTimeout(() => d.classList.add("on"), i * 35)); }, { threshold: 0.3 }).observe(dots);
    const newest = list[0];
    if (newest) {
      const [n, unit] = ago(Date.parse(newest.published_at));
      $("[data-age]").innerHTML = `${n}<span class="nc-unit">${unit}</span>`;
      $("[data-ver]").textContent = newest.tag_name;
    }
    // The four newest releases as messages, oldest first, sliding in one by one.
    const feed = $("[data-feed]");
    feed.innerHTML = list.slice(0, 4).reverse().map((r) => `<div class="uf-msg"><span class="uf-av" data-av></span><div><b>Momo</b><span class="uf-bot">BOT</span><time>${new Date(r.published_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</time><p><a href="${r.html_url}" target="_blank" rel="noreferrer">${esc(r.name || r.tag_name)}</a> is out. ${blurb(r.body)}</p></div></div>`).join("");
    feed.querySelectorAll("[data-av]").forEach((el) => window.drawMomo?.(el, "idle"));
    new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); [...feed.children].forEach((m, i) => setTimeout(() => m.classList.add("on"), 250 + i * 450)); }, { threshold: 0.3 }).observe(feed);
  }).catch(() => {
    for (const s of ["[data-dl]", "[data-rel]", "[data-age]"]) $(s).textContent = "—";
    $("[data-feed]").innerHTML = '<p class="uf-wait">Couldn\'t reach GitHub right now. See the <a href="changelog.html">changelog</a>.</p>';
  });
})();

// Games strip: two rows of icons, and the intro's "last updated" pill.
(() => {
  const box = document.querySelector("[data-games]");
  if (box) {
    const ids = ["383310974", "1686885941", "994732206", "66654135", "111958650", "2440500124", "703124385", "3317771874", "6035872082", "7436755782", "5203828273", "245662005", "601130232"];
    const row = (list) => `<div class="gs-row">${list.map((id) => `<span class="gs-icon"><img src="img/games/g${id}.webp" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>`).join("")}</div>`;
    box.innerHTML = row(ids.slice(0, 7)) + row(ids.slice(7));
  }
  const age = document.querySelector("[data-intro-age]");
  if (age) fetch("https://api.github.com/repos/saintfeeling/moony/releases/latest").then((r) => (r.ok ? r.json() : Promise.reject())).then((r) => {
    const h = (Date.now() - Date.parse(r.published_at)) / 36e5;
    age.textContent = h < 1 ? "minutes ago" : h < 48 ? Math.round(h) + (Math.round(h) === 1 ? " hour ago" : " hours ago") : Math.round(h / 24) + " days ago";
  }).catch(() => {});
})();
