// Render the Frost kit: app/bot icons and one banner per bot message type.
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const { chromium } = require(path.join(execFileSync("npm", ["root", "-g"], { shell: true }).toString().trim(), "playwright"));
const OUT = path.join(__dirname, "out");
fs.mkdirSync(OUT, { recursive: true });
const kit = "file:///" + path.join(__dirname, "kit.html").replace(/\\/g, "/");
const banners = {
  update: ["Update", "Fresh out of the oven", "New"],
  rules: ["Rules", "Short and simple, read them once", ""],
  welcome: ["Welcome", "Grab the app at moonylauncher.xyz", "Hi"],
  help: ["Help", "Every Moony bot command", ""],
  announce: ["News", "From the Moony team", ""],
  partners: ["Partners", "Servers we team up with", ""],
  ticket: ["Support", "Open a private ticket with the team", ""],
  levels: ["Levels", "Chat and your moon fills up", ""],
  boost: ["Boost", "Thank you for boosting Moony", ""],
  feedback: ["Feedback", "What you told the Moony team", ""],
  safe: ["Is it safe?", "Open source, signed and scanned", ""],
  settings: ["Settings", "How the bot is set up here", ""],
};
(async () => {
  const b = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA, "ms-playwright", "chromium-1254", "chrome-win64", "chrome.exe") });
  const shot = async (url, w, h, file) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, file), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
    await p.close();
  };
  await shot(kit + "?icon=square", 1024, 1024, "icon-1024.png");
  await shot(kit + "?icon=round", 1024, 1024, "avatar-1024.png");
  for (const [k, [t, s, tag]] of Object.entries(banners)) await shot(`${kit}?t=${encodeURIComponent(t)}&s=${encodeURIComponent(s)}&tag=${encodeURIComponent(tag)}`, 1200, 400, `banner-${k}.png`);
  await b.close();
  console.log(fs.readdirSync(OUT).join(" "));
})().catch((e) => { console.error(e); process.exit(1); });
