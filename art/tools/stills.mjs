// The stills of the page (first paint, no script, reduced motion), drawn by the page itself. node art/tools/stills.mjs [origin]
// Needs Playwright and ffmpeg. Run it against a preview of the built site after any change to the scene.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const origin = process.argv[2] || "http://localhost:4321", out = new URL("../../public/desk/", import.meta.url).pathname, tmp = mkdtempSync(tmpdir() + "/stills-");
const TIMES = [0, 1.6, 2.44, 3.52, 4.62];
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const one = async (i, night, tall) => {
  const page = await browser.newPage({ viewport: tall ? { width: 430, height: 932 } : { width: 1440, height: 900 }, deviceScaleFactor: tall ? 2 : 1.25, colorScheme: night ? "dark" : "light" });
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = ".bar,.beat{visibility:hidden!important}"; document.head.append(s); }));
  await page.goto(`${origin}/lab/paper/?motion&still=${TIMES[i]}`);
  await page.waitForSelector(".alive", { timeout: 60000 });
  await page.waitForTimeout(900);
  const name = `still-${i}${night ? "-night" : ""}${tall ? "-tall" : ""}`;
  await page.screenshot({ path: `${tmp}/${name}.png` });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${tmp}/${name}.png`, "-c:v", "libwebp", "-quality", "74", "-compression_level", "6", `${out}${name}.webp`]);
  await page.close();
};
for (const tall of [false, true]) for (let i = 0; i < TIMES.length; i++) for (const night of i ? [false] : [false, true]) await one(i, night, tall);
await browser.close();
