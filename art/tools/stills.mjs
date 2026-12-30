// The stills of the page (first paint, no script, reduced motion), drawn by the page itself. node art/tools/stills.mjs [origin]
// Needs Playwright and ffmpeg. Run it against a preview of the built site after any change to the scene.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const origin = process.argv[2] || "http://localhost:4321", out = new URL("../../public/desk/", import.meta.url).pathname, tmp = mkdtempSync(tmpdir() + "/stills-");
const TIMES = [0, 1.6, 2.44, 3.52, 4.62, 5.64, 6.4, 7.64, 9];
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
mkdirSync(out + "es", { recursive: true });
const one = async (i, night, tall, es) => {
  const page = await browser.newPage({ viewport: tall ? { width: 430, height: 932 } : { width: 1440, height: 900 }, deviceScaleFactor: tall ? 2 : 1.25, colorScheme: night ? "dark" : "light" });
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".bar,.beat{visibility:hidden!important}"; document.head.append(s); }));
  await page.goto(`${origin}/${es ? "es/" : ""}?motion&still=${TIMES[i]}`);
  await page.waitForFunction(() => window.desk, null, { timeout: 60000 });
  await page.waitForTimeout(900);
  const name = `still-${i}${night ? "-night" : ""}${tall ? "-tall" : ""}`;
  await page.screenshot({ path: `${tmp}/${es}-${name}.png` });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${tmp}/${es}-${name}.png`, "-c:v", "libwebp", "-quality", "74", "-compression_level", "6", `${out}${es ? "es/" : ""}${name}.webp`]);
  await page.close();
};
// a third argument, en or es, draws one language only
const jobs = ["en", "es"].filter((l) => !process.argv[3] || l === process.argv[3]).flatMap((l) => [false, true].flatMap((tall) => TIMES.flatMap((_, i) => (i ? [false] : [false, true]).map((night) => [i, night, tall, l === "es"]))));
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await one(...jobs.shift()); }));
// the opening camera, as Home.astro lays the words over the still before the desk is live
for (const [name, width, height] of [["wide", 1440, 900], ["tall", 430, 932]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`${origin}/?motion&still=0`);
  await page.waitForFunction(() => window.desk);
  console.log(name, await page.evaluate(() => document.querySelector("#spread").style.transform));
}
// the picture that links to the page carry
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".bar,.beat{visibility:hidden!important}"; document.head.append(s); }));
  await page.goto(`${origin}/?motion&still=0`);
  await page.waitForSelector(".alive");
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}../og.jpg`, type: "jpeg", quality: 84 });
}
await browser.close();
