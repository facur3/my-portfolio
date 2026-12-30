// The scroll, frame by frame, always the same film: node art/tools/record.mjs out.mp4 [origin] [width] [height] [dpr]
// Every frame gets its own scroll position and exactly 1/30 s of scene time, so a slow machine only takes longer.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const [out, origin = "http://localhost:4321", w = 1280, h = 800, dpr = 1] = process.argv.slice(2);
const FPS = 30, WORKERS = 4, dir = mkdtempSync(tmpdir() + "/film-");
// [seconds, story time at the end of them]: read, scroll, read, and at the end all the way back at once
const CUT = [[1.5, 0], [3.2, 1.35], [0.9, 1.78], [2.4, 2.44], [2.8, 3.1], [1.8, 3.6], [2.4, 4.32], [0.7, 4.6], [2.6, 5.22], [1.4, 5.64], [2.8, 6.2], [1.6, 6.68], [2.4, 7.12], [1.8, 7.6], [3.4, 8.9], [0.8, 9], [2.6, 0], [0.8, 0]];
const ease = (k) => k * k * (3 - 2 * k), total = Math.round(CUT.reduce((s, c) => s + c[0], 0) * FPS);
const at = (f) => { let t = f / FPS, from = 0; for (const [d, to] of CUT) { if (t <= d) return from + (to - from) * ease(t / d); t -= d; from = to; } return from; };
await Promise.all([...Array(WORKERS)].map(async (_, k) => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });   // one each: pages of one browser share a single GPU process
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, colorScheme: "light" });
  await page.goto(`${origin}/?motion`);
  await page.waitForFunction(() => window.desk?.ready(), null, { timeout: 60000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => window.desk.rest(true));
  const step = (T) => page.evaluate((T) => {
    const y = [...document.querySelectorAll("[data-beat]")].map((b) => b.getBoundingClientRect().top + scrollY), s = document.querySelector(".story");
    y[0] = 0; y.push(s.offsetHeight - innerHeight);
    const i = Math.min(y.length - 2, Math.floor(T)); scrollTo({ top: y[i] + (y[i + 1] - y[i]) * (T - i), behavior: "instant" });
    window.desk.rest(true); window.desk.step(1000 / 30);
  }, T);
  const a = Math.floor((total * k) / WORKERS), b = Math.floor((total * (k + 1)) / WORKERS);
  for (let f = a - 30; f < a; f++) await step(at(Math.max(0, f)));          // run-up, so the easing joins at the seams
  for (let f = a; f < b; f++) { await step(at(f)); await page.screenshot({ path: `${dir}/${String(f).padStart(4, "0")}.jpg`, type: "jpeg", quality: 93 }); }
  await browser.close();
}));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%04d.jpg`, "-c:v", "libx264", "-crf", "21", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]);
console.log(out, total, "frames");
