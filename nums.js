// "Built in the open": live figures and a release trail from Moony's GitHub. Falls back quietly if GitHub is unreachable.
(() => {
  const box = document.getElementById("numbers");
  if (!box) return;
  const $ = (s) => box.querySelector(s);
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, "") + "k" : String(n));
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // First bullet or sentence of the release notes, without markdown.
  const blurb = (body) => {
    const line = (body || "").split(/\r?\n/).map((l) => l.trim()).find((l) => l && !/^#|^sha-?256|^moony updates itself/i.test(l)) || "";
    return esc(line.replace(/^[-*]\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/`/g, "").slice(0, 120));
  };
  // Count up when the number scrolls into view.
  const count = (el, to) => {
    const run = () => { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 1100); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { run(); o.disconnect(); } }, { threshold: 0.4 }).observe(el);
  };
  fetch("https://api.github.com/repos/saintfeeling/moony/releases?per_page=100").then((r) => (r.ok ? r.json() : Promise.reject())).then((list) => {
    list = list.filter((r) => !r.draft);
    count($("[data-dl]"), list.reduce((t, r) => t + (r.assets || []).filter((a) => /\.exe$/i.test(a.name)).reduce((x, a) => x + a.download_count, 0), 0));
    count($("[data-rel]"), list.length);
    if (list[0]) {
      const h = (Date.now() - Date.parse(list[0].published_at)) / 36e5;
      const [n, unit] = h < 1 ? [Math.max(1, Math.round(h * 60)), "min"] : h < 48 ? [Math.round(h), Math.round(h) === 1 ? "hour" : "hours"] : [Math.round(h / 24), "days"];
      $("[data-age]").innerHTML = `${n}<span class="nc-unit">${unit}</span>`;
    }
    // Oldest on the left, newest on the right with Momo standing on it.
    const trail = $("[data-trail]");
    const items = list.slice(0, 12).reverse();
    trail.innerHTML = items.map((r, i) => {
      const last = i === items.length - 1;
      return `<a class="n2-stop${last ? " now" : ""}" href="${esc(r.html_url)}" target="_blank" rel="noreferrer"><span class="n2-tip"><b>${esc(r.name || r.tag_name)}</b>${blurb(r.body)}</span>${last ? '<span class="n2-momo" data-n2momo></span>' : ""}<span class="n2-dot"></span><span class="n2-ver">${esc(r.tag_name)}</span><span class="n2-date">${new Date(r.published_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span></a>`;
    }).join("");
    const m = trail.querySelector("[data-n2momo]");
    if (m) window.drawMomo?.(m, "wave");
    trail.scrollLeft = trail.scrollWidth;
  }).catch(() => {
    for (const s of ["[data-dl]", "[data-rel]", "[data-age]"]) $(s).textContent = "—";
    $("[data-trail]").innerHTML = '<p class="n2-wait">Couldn\'t reach GitHub right now. See the <a href="changelog.html">changelog</a>.</p>';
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
