// Screenshot check: node scripts/shots.cjs <outDir> [baseUrl]. Needs the dev server (npx vite --port 5199) and a global Playwright.
const path = require("path"), fs = require("fs"), { execSync } = require("child_process");
const { chromium } = require(path.join(execSync("npm root -g").toString().trim(), "playwright"));
const out = process.argv[2], base = process.argv[3] || "http://localhost:5199/";
if (!out) throw new Error("usage: node scripts/shots.cjs <outDir> [baseUrl]");
fs.mkdirSync(out, { recursive: true });
const PAGES = ["home", "discover", "library", "favorites", "friends", "party", "servers", "performance", "network", "hud", "tweaks", "themes", "avatar", "versions", "accounts", "settings"]; // NAV ids
const SIZES = [[1440, 900], [900, 700]];
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [w, h] of SIZES) {
    await p.setViewportSize({ width: w, height: h });
    await p.goto(base); await p.waitForTimeout(1200);
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("orbit:settings") || "{}"); localStorage.setItem("orbit:settings", JSON.stringify({ ...s, tourDone: true })); });
    await p.reload(); await p.waitForTimeout(3500);
    await p.locator(".ib-root .ib-x, [aria-label='Close']").first().click({ timeout: 1500 }).catch(() => {});
    const shot = (n) => p.screenshot({ path: `${out}/${n}-${w}x${h}.png` });
    const open = async (sel, n) => { await p.locator(sel).first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(500); await shot(n); await p.keyboard.press("Escape"); await p.waitForTimeout(300); };
    // Reach a page: top bar tab if visible, else through the More grid.
    for (const id of PAGES) {
      const tab = p.locator(`[data-nav="${id}"]`).first();
      if (!(await tab.isVisible().catch(() => false))) { await p.locator("[data-more-btn]").first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(250); }
      await p.locator(`[data-nav="${id}"]`).first().click({ timeout: 2000 }).catch(() => {});
      await p.waitForTimeout(1800); await shot(id);
    }
    await open("[data-more-btn]", "more"); await open("[data-friends-btn]", "friends-open"); await open("[data-search-btn]", "search-open");
  }
  await b.close();
})();
