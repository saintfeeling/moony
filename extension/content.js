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

  function panel(pid) {
    const el = document.createElement("section");
    el.className = "moony-servers";
    el.innerHTML = `
      <header>
        <img src="${ICON}" alt="">
        <div class="ms-title"><b>Moony servers</b><small class="ms-sub">Loading servers…</small></div>
        <button class="ms-btn primary" data-act="fast" disabled>Fast join</button>
        <button class="ms-btn" data-act="hop" disabled>Server hop</button>
        <button class="ms-btn icon" data-act="refresh" title="Refresh" aria-label="Refresh"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </header>
      <div class="ms-sorts" role="tablist">
        <button data-sort="ping" class="on">Best ping</button><button data-sort="most">Most players</button><button data-sort="fewest">Fewest players</button>
      </div>
      <div class="ms-list" aria-live="polite"></div>
      <button class="ms-more" hidden>Show more</button>`;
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
      $(".ms-list").innerHTML = page.map((s) => {
        const toks = (s.playerTokens || []).slice(0, 6), extra = s.playing - toks.length;
        return `
        <div class="ms-card">
          <div class="ms-faces">${toks.length ? toks.map((t) => `<img data-tok="${t}" alt="" ${faces.get(t) ? `src="${faces.get(t)}"` : ""}>`).join("") : "<i></i>".repeat(Math.min(6, s.playing))}${(toks.length ? extra : s.playing - 6) > 0 ? `<span class="ms-plus">+${toks.length ? extra : s.playing - 6}</span>` : ""}</div>
          <div class="ms-meta"><span class="ms-count">${s.playing} of ${s.maxPlayers} people max</span><span class="ms-ping ${pingClass(s.ping)}"><i></i>${s.ping != null ? `${s.ping} ms` : "—"}</span></div>
          <span class="ms-bar"><i style="width:${Math.round((s.playing / s.maxPlayers) * 100)}%"></i></span>
          <button class="ms-btn small" data-join="${s.id}">Join</button>
        </div>`;
      }).join("") || `<p class="ms-empty">No servers with room right now.</p>`;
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
