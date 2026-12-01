// Animated GIF banners for the bot: website/bot/<name>.gif. Usage: node render-gifs.cjs [extra "file|Title|Sub|Tag" ...]
const path = require("path"), fs = require("fs"), os = require("os");
const { execFileSync } = require("child_process");
const { chromium } = require(path.join(execFileSync("npm", ["root", "-g"], { shell: true }).toString().trim(), "playwright"));
const OUT = path.join(__dirname, "..", "..", "website", "bot"), FF = "C:/ffmpeg/bin/ffmpeg.exe", FPS = 12, W = 1200, H = 400;
const list = [
  ["update", "Update", "Fresh out of the oven", "New"], ["rules", "Rules", "Short and simple, read them once", ""],
  ["welcome", "Welcome", "Grab the app at moonylauncher.xyz", "Hi"], ["help", "Help", "Every Moony bot command", ""],
  ["announce", "News", "From the Moony team", ""], ["partners", "Partners", "Servers we team up with", ""],
  ["ticket", "Support", "Open a private ticket with the team", ""], ["levels", "Levels", "Chat and your moon fills up", ""],
  ["boost", "Boost", "Thank you for boosting Moony", ""], ["feedback", "Feedback", "What you told the Moony team", ""],
  ["safe", "Is it safe?", "Open source, signed and scanned", ""], ["settings", "Settings", "How the bot is set up here", ""],
  ["giveaway", "Giveaway", "Press the button to join", "Win"], ["giveaway-end", "Winners", "Congrats to everyone who won", "GG"],
  ...process.argv.slice(2).map((x) => x.split("|")),
];
(async () => {
  const b = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA, "ms-playwright", "chromium-1254", "chrome-win64", "chrome.exe") });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const [file, t, s, tag = ""] of list) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mgif-"));
    await p.goto("file:///" + path.join(__dirname, "kit.html").split(path.sep).join("/") + `?anim=1&t=${encodeURIComponent(t)}&s=${encodeURIComponent(s)}&tag=${encodeURIComponent(tag)}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    const loop = await p.evaluate(() => window.LOOP);
    for (let f = 0; f < loop * FPS; f++) { await p.evaluate((t) => window.seek(t), f / FPS); await p.screenshot({ path: path.join(tmp, `f${String(f).padStart(3, "0")}.png`) }); }
    execFileSync(FF, ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", path.join(tmp, "f%03d.png"), "-vf", "scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", "-loop", "0", path.join(OUT, `${file}.gif`)]);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(file, Math.round(fs.statSync(path.join(OUT, `${file}.gif`)).size / 1024) + "KB");
  }
  await b.close();
})();
