// Moony for Roblox: the Moony app's sidebar and fonts on roblox.com, so the site feels like the app.
// Shown only while the Moony look is on (html.moony); everything is built with DOM calls, no HTML strings.
(() => {
  const url = (p) => chrome.runtime.getURL(p);

  // The app's fonts, bundled with the extension: Inter for text, Rubik for headings.
  const fonts = document.createElement("style");
  fonts.textContent = `@font-face{font-family:"Moony Inter";src:url("${url("fonts/inter.woff2")}") format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Moony Rubik";src:url("${url("fonts/rubik.woff2")}") format("woff2");font-weight:300 900;font-display:swap}`;
  (document.head || document.documentElement).appendChild(fonts);

  function h(tag, props = {}, ...kids) {
    const svg = ["svg", "path", "rect", "circle", "g"].includes(tag);
    const e = svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "style") Object.assign(e.style, v); else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }

  // Two-tone icons from the Moony app (a dim body and one bright detail on a 24px grid).
  const P = (d) => h("path", { d });
  const R = (x, y, w, hh, rx = 0) => h("rect", { x, y, width: w, height: hh, rx });
  const C = (cx, cy, r) => h("circle", { cx, cy, r });
  const icon = (body, detail) => h("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true", class: "ms-ic" },
    h("g", { fill: "currentColor", opacity: ".38" }, body), h("g", { fill: "currentColor" }, detail));
  const IC = {
    home: () => icon([P("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z")], [R(9.5, 13, 5, 8, 1)]),
    discover: () => icon([C(12, 12, 9.5)], [P("m15.8 8.2-2 5.6-5.6 2 2-5.6z")]),
    market: () => icon([P("M4 7h16l-1.3 12.2a2 2 0 0 1-2 1.8H7.3a2 2 0 0 1-2-1.8z")], [P("M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9h-1.8V6.5a1.7 1.7 0 0 0-3.4 0V9z")]),
    avatar: () => icon([P("M8 3 3 6.5l2 4 2-1V21h10V9.5l2 1 2-4L16 3z")], [P("M8 3h8a4 4 0 0 1-8 0z")]),
    friends: () => icon([C(16.5, 8, 3), P("M13 20c0-3.6 1.6-6 4.2-6S22 16.4 22 20z")], [C(9, 8, 4), P("M2 21c0-4.4 2.8-7 7-7s7 2.6 7 7z")]),
    groups: () => icon([C(5.5, 9, 2.5), C(18.5, 9, 2.5), P("M1 19c0-3 1.7-5 4.5-5s4.5 2 4.5 5zM14 19c0-3 1.7-5 4.5-5s4.5 2 4.5 5z")], [C(12, 7.5, 3.5), P("M6 21c0-4 2.5-6.5 6-6.5s6 2.5 6 6.5z")]),
    messages: () => icon([R(2.5, 4, 19, 14, 3)], [P("M2.5 7 12 13l9.5-6V5.5L12 11 2.5 5.5z"), P("M7 18h5l-4 4z")]),
    create: () => icon([R(3, 3, 18, 18, 4)], [P("M11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z")]),
    robux: () => icon([P("M12 2 21 7v10l-9 5-9-5V7z")], [P("M12 7.5 16 9.8v4.4L12 16.5 8 14.2V9.8zm0 2.4-1.9 1.1v2l1.9 1.1 1.9-1.1v-2z")]),
    settings: () => icon([P("M10.3 2h3.4l.6 2.6 1.8.8 2.3-1.4 2.4 2.4-1.4 2.3.8 1.8 2.6.6v3.4l-2.6.6-.8 1.8 1.4 2.3-2.4 2.4-2.3-1.4-1.8.8-.6 2.6h-3.4l-.6-2.6-1.8-.8-2.3 1.4-2.4-2.4 1.4-2.3-.8-1.8L2 13.7v-3.4l2.6-.6.8-1.8L4 5.6 6.4 3.2l2.3 1.4 1.8-.8z")], [C(12, 12, 3.2)]),
  };
  const M_PATH = "M0 1H1V0H3V1H4V2H6V1H7V0H9V1H10V10H7V5H6V6H4V5H3V10H0Z";

  const NAV = [
    ["Play", [["Home", "/home", "home", /^\/home/], ["Discover", "/charts", "discover", /^\/(charts|discover|games)/], ["Marketplace", "/catalog", "market", /^\/(catalog|bundles)/], ["Avatar", "/my/avatar", "avatar", /^\/my\/avatar/]]],
    ["Together", [["Friends", "/users/friends", "friends", /^\/users\/(\d+\/)?friends/], ["Communities", "/communities", "groups", /^\/(communities|groups)/], ["Messages", "/my/messages", "messages", /^\/my\/messages/]]],
    ["Roblox", [["Create", "https://create.roblox.com/", "create", /^$/], ["Robux", "/upgrades/robux", "robux", /^\/upgrades/]]],
  ];

  function sidebar() {
    const path = location.pathname.replace(/^\/[a-z]{2}(\/|$)/, "/");
    const item = ([label, href, ic, re]) => h("a", { class: "ms-item" + (re.test(path) ? " on" : ""), href, title: label }, IC[ic](), h("span", {}, label));
    const user = h("div", { class: "ms-user" });
    const side = h("aside", { class: "moony-side", "aria-label": "Moony" },
      h("a", { class: "ms-brand", href: "/home", "aria-label": "Home" },
        h("svg", { viewBox: "0 0 10 10", "shape-rendering": "crispEdges", class: "ms-logo", "aria-hidden": "true" }, h("path", { d: M_PATH, fill: "currentColor" }))),
      h("nav", { class: "ms-nav" }, NAV.map(([g, items]) => h("div", { class: "ms-group" }, h("span", { class: "ms-h" }, g), items.map(item)))),
      h("div", { class: "ms-foot" },
        item(["Settings", "/my/account", "settings", /^\/my\/account/]),
        h("a", { class: "ms-app", href: "https://moonylauncher.xyz", target: "_blank", rel: "noreferrer" },
          h("span", { class: "ms-app-tile" }, h("svg", { viewBox: "-1 -1 12 12", "shape-rendering": "crispEdges", "aria-hidden": "true" }, h("path", { d: M_PATH, fill: "currentColor" }))),
          h("span", { class: "ms-app-text" }, h("b", {}, "Moony app"), h("small", {}, "FPS boost, HUD, more"))),
        user));
    fillUser(user);
    return side;
  }

  // Your Roblox name and face, read from Roblox itself (nothing leaves the browser).
  async function fillUser(box) {
    try {
      const me = await fetch("https://users.roblox.com/v1/users/authenticated", { credentials: "include" }).then((r) => (r.ok ? r.json() : null));
      if (!me?.id) throw 0;
      const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${me.id}&size=48x48&format=Webp`, { credentials: "include" }).then((r) => r.json()).catch(() => null);
      const pic = t?.data?.[0]?.imageUrl;
      box.replaceChildren(h("a", { class: "ms-me", href: `/users/${me.id}/profile` },
        pic ? h("img", { src: pic, alt: "" }) : h("span", { class: "ms-me-pic" }, (me.displayName || me.name || "?")[0]),
        h("span", { class: "ms-me-text" }, h("b", {}, me.displayName || me.name), h("small", {}, "@" + me.name))));
    } catch {
      box.replaceChildren(h("a", { class: "ms-login", href: "/login" }, "Log in"));
    }
  }

  let side = null;
  const sync = () => {
    const on = document.documentElement.classList.contains("moony");
    if (on && !side && document.body) { side = sidebar(); document.body.appendChild(side); }
    if (side) side.hidden = !on;
    document.documentElement.classList.toggle("moony-shell", on);
  };
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("DOMContentLoaded", sync);
})();
