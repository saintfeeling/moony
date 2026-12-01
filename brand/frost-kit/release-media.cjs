// Make the bot's per-release media: website/bot/update-<tag>.png and website/bot/intro-<tag>.mp4.
// Usage: node brand/frost-kit/release-media.cjs v4.3.1 "A whole new look"
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const { chromium } = require(path.join(execFileSync("npm", ["root", "-g"], { shell: true }).toString().trim(), "playwright"));
const [tag, sub = "Fresh out of the oven"] = process.argv.slice(2);
if (!/^v\d+\.\d+\.\d+$/.test(tag || "")) { console.error("Give a tag like v4.3.1"); process.exit(1); }
const OUT = path.join(__dirname, "..", "..", "website", "bot");
const FF = "C:/ffmpeg/bin/ffmpeg.exe", FPS = 30, LEN = 4;
const file = (n) => "file:///" + path.join(__dirname, n).replace(/\\/g, "/");

(async () => {
  const b = await chromium.launch({ executablePath: path.join(process.env.LOCALAPPDATA, "ms-playwright", "chromium-1254", "chrome-win64", "chrome.exe") });
  // Banner: the Frost kit banner with "Update v4.3.1" as the title.
  const p = await b.newPage({ viewport: { width: 1200, height: 400 } });
  await p.goto(`${file("kit.html")}?t=${encodeURIComponent("Update " + tag)}&s=${encodeURIComponent(sub)}&tag=New`);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, `update-${tag}.png`) });
  await p.close();

  // Intro: render every frame, then encode an mp4 Discord plays inline.
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "moony-intro-"));
  const v = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await v.goto(`${file("intro.html")}?v=${encodeURIComponent(tag)}&s=${encodeURIComponent(sub)}`);
  await v.evaluate(() => document.fonts.ready); await v.waitForTimeout(300);
  for (let f = 0; f < FPS * LEN; f++) {
    await v.evaluate((t) => window.seek(t), f / FPS);
    await v.screenshot({ path: path.join(tmp, `f${String(f).padStart(4, "0")}.png`) });
  }
  await b.close();
  execFileSync(FF, ["-loglevel", "error", "-y", "-framerate", String(FPS), "-i", path.join(tmp, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart", path.join(OUT, `intro-${tag}.mp4`)]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("made", `update-${tag}.png`, `intro-${tag}.mp4`);
})().catch((e) => { console.error(e); process.exit(1); });
