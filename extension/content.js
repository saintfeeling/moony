// Moony for Roblox: the Moony look on roblox.com and a server picker on game pages.
// Joining uses Roblox's own roblox:// launch link, so the extension never handles your login.
(() => {
  const ICON = chrome.runtime.getURL("icons/icon48.png");
  let themeOn = true;

  // ---------- Look ----------
  // Roblox already ships a dark theme; switch to it, then theme.css adds Moony's colours on top.
  const applyTheme = () => {
    document.documentElement.classList.toggle("moony", themeOn);
    const b = document.body;
    if (!b) return;
    if (themeOn) {
      if (!b.classList.contains("dark-theme")) b.classList.replace("light-theme", "dark-theme") || b.classList.add("dark-theme");
      b.classList.replace("color-mode-light", "color-mode-dark");
    }
  };
  chrome.storage.sync.get({ theme: true }, (s) => { themeOn = s.theme; applyTheme(); });
  chrome.storage.onChanged.addListener((c) => { if (c.theme) { themeOn = c.theme.newValue; if (!themeOn) location.reload(); else applyTheme(); } });
  // Roblox can reset the body classes while the page loads, so keep them in step.
  new MutationObserver(() => applyTheme()).observe(document.documentElement, { childList: true, subtree: false });
  document.addEventListener("DOMContentLoaded", () => {
    applyTheme();
    new MutationObserver(() => themeOn && !document.body.classList.contains("dark-theme") && applyTheme()).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  });

  // ---------- Server picker ----------
  const placeId = () => (location.pathname.match(/^\/(?:[a-z]{2}\/)?games\/(\d+)/) || [])[1];
  const join = (pid, id) => { location.href = `roblox://experiences/start?placeId=${pid}${id ? `&gameInstanceId=${id}` : ""}`; };
  const pingClass = (ms) => (ms == null ? "na" : ms < 80 ? "good" : ms < 150 ? "ok" : "bad");

  async function loadServers(pid, onWait) {
    const out = [];
    let cursor = "", tries = 0;
    for (let page = 0; page < 3; page++) {
      const r = await fetch(`https://games.roblox.com/v1/games/${pid}/servers/Public?sortOrder=Desc&excludeFullGames=true&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { credentials: "include" });
      if (r.status === 429) {
        // Roblox rate limit: keep what we have, or wait and retry if we have nothing yet.
        if (out.length || tries >= 4) break;
        tries++; onWait?.(); await new Promise((ok) => setTimeout(ok, 2500 * tries)); page--; continue;
      }
      if (!r.ok) throw new Error(`Roblox said ${r.status}`);
      const j = await r.json();
      out.push(...(j.data || []));
      cursor = j.nextPageCursor;
      if (!cursor) break;
    }
    return out;
  }

  // Build elements with the DOM API only: text from Roblox never becomes HTML.
  // h("div", { class: "x", data: { join: id } }, child, "text", ...)
  function h(tag, props = {}, ...kids) {
    const e = tag === "svg" || tag === "path" ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "data") Object.entries(v).forEach(([dk, dv]) => (e.dataset[dk] = dv));
      else if (k === "style") Object.assign(e.style, v);
      else if (k === "hidden" || k === "disabled") e[k] = !!v;
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }

  function panel(pid) {
    const el = h("section", { class: "moony-servers" },
      h("header", {},
        h("img", { src: ICON, alt: "" }),
        h("div", { class: "ms-title" }, h("b", {}, "Moony servers"), h("small", { class: "ms-sub" }, "Loading servers…")),
        h("button", { class: "ms-btn primary", data: { act: "fast" }, disabled: true }, "Fast join"),
        h("button", { class: "ms-btn", data: { act: "hop" }, disabled: true }, "Server hop"),
        h("button", { class: "ms-btn icon", data: { act: "refresh" }, title: "Refresh", "aria-label": "Refresh" },
          h("svg", { viewBox: "0 0 24 24", width: "16", height: "16", "aria-hidden": "true" },
            h("path", { d: "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7", fill: "none", stroke: "currentColor", "stroke-width": "2.4", "stroke-linecap": "round", "stroke-linejoin": "round" })))),
      h("div", { class: "ms-sorts", role: "tablist" },
        h("button", { class: "on", data: { sort: "ping" } }, "Best ping"),
        h("button", { data: { sort: "most" } }, "Most players"),
        h("button", { data: { sort: "fewest" } }, "Fewest players")),
      h("div", { class: "ms-list", "aria-live": "polite" }),
      h("button", { class: "ms-more", hidden: true }, "Show more"));
    let servers = [], sort = "ping", shown = 9;
    const $ = (s) => el.querySelector(s);
    const room = (s) => s.playing < s.maxPlayers;
    // Player faces: Roblox gives each server a token per player; its thumbnail service turns tokens into headshots.
    const faces = new Map();
    const loadFaces = async (tokens) => {
      const need = [...new Set(tokens)].filter((t) => !faces.has(t));
      for (let i = 0; i < need.length; i += 100) {
        const batch = need.slice(i, i + 100);
        batch.forEach((t) => faces.set(t, ""));
        try {
          const r = await fetch("https://thumbnails.roblox.com/v1/batch", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
            body: JSON.stringify(batch.map((t) => ({ requestId: t, token: t, type: "AvatarHeadShot", size: "48x48", format: "webp" }))) });
          const j = await r.json();
          for (const d of j.data || []) if (d.imageUrl) faces.set(d.requestId, d.imageUrl);
        } catch { /* faces are a nice extra; the list still works without them */ }
      }
      el.querySelectorAll(".ms-faces img[data-tok]").forEach((img) => { const u = faces.get(img.dataset.tok); if (u && !img.src) img.src = u; });
    };

    const render = () => {
      let list = servers.filter(room);
      list = [...list].sort(sort === "ping" ? (a, b) => (a.ping ?? 999) - (b.ping ?? 999) : sort === "most" ? (a, b) => b.playing - a.playing : (a, b) => a.playing - b.playing);
      const page = list.slice(0, shown);
      // Server cards like Roblox's own: the faces of who's inside, how full it is, its ping and a Join button.
      const cards = page.map((s) => {
        const toks = (s.playerTokens || []).slice(0, 6);
        const more = toks.length ? s.playing - toks.length : s.playing - 6;
        const heads = toks.length
          ? toks.map((t) => h("img", { alt: "", data: { tok: t }, src: faces.get(t) || null }))
          : Array.from({ length: Math.min(6, s.playing) }, () => h("i"));
        return h("div", { class: "ms-card" },
          h("div", { class: "ms-faces" }, heads, more > 0 ? h("span", { class: "ms-plus" }, `+${more}`) : null),
          h("div", { class: "ms-meta" },
            h("span", { class: "ms-count" }, `${s.playing} of ${s.maxPlayers} people max`),
            h("span", { class: "ms-ping " + pingClass(s.ping) }, h("i"), s.ping != null ? `${s.ping} ms` : "—")),
          h("span", { class: "ms-bar" }, h("i", { style: { width: Math.round((s.playing / s.maxPlayers) * 100) + "%" } })),
          h("button", { class: "ms-btn small", data: { join: String(s.id) } }, "Join"));
      });
      $(".ms-list").replaceChildren(...(cards.length ? cards : [h("p", { class: "ms-empty" }, "No servers with room right now.")]));
      loadFaces(page.flatMap((s) => (s.playerTokens || []).slice(0, 6)));
      $(".ms-more").hidden = list.length <= shown;
      const best = servers.filter(room).sort((a, b) => (a.ping ?? 999) - (b.ping ?? 999))[0];
      $(".ms-sub").textContent = servers.length ? `${servers.length}${servers.length >= 300 ? "+" : ""} servers with room${best?.ping != null ? ` · best ${best.ping} ms` : ""}` : "No public servers";
      el.querySelectorAll("[data-act=fast],[data-act=hop]").forEach((b) => (b.disabled = !servers.some(room)));
    };

    const refresh = async () => {
      $(".ms-sub").textContent = "Loading servers…";
      try { servers = await loadServers(pid, () => ($(".ms-sub").textContent = "Roblox is busy, retrying…")); render(); }
      catch (e) { $(".ms-sub").textContent = `Couldn't load servers (${e.message}). Try refresh.`; }
    };

    el.addEventListener("click", (e) => {
      const t = e.target.closest("button, input");
      if (!t) return;
      if (t.dataset.join) return join(pid, t.dataset.join);
      if (t.dataset.sort) { sort = t.dataset.sort; el.querySelectorAll("[data-sort]").forEach((b) => b.classList.toggle("on", b === t)); shown = 9; render(); }
      if (t.classList.contains("ms-more")) { shown += 9; render(); }
      const act = t.dataset.act;
      if (act === "refresh") refresh();
      if (act === "fast") { const best = servers.filter(room).sort((a, b) => (a.ping ?? 999) - (b.ping ?? 999))[0]; if (best) join(pid, best.id); }
      if (act === "hop") { const open = servers.filter(room); const pick = open[Math.floor(Math.random() * open.length)]; if (pick) join(pid, pick.id); }
    });
    refresh();
    return el;
  }

  // Roblox builds the page with scripts, so wait for the tabs, then put the panel just above them.
  let mountedFor = null;
  const mount = () => {
    const pid = placeId();
    if (!pid || mountedFor === pid) return;
    const tabs = document.querySelector(".rbx-tabs-horizontal");
    if (!tabs) return;
    document.querySelector(".moony-servers")?.remove();
    tabs.parentElement.insertBefore(panel(pid), tabs);
    mountedFor = pid;
  };
  new MutationObserver(mount).observe(document, { childList: true, subtree: true });
})();
