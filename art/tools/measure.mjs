// First-load figures and a keyboard and semantics check: node art/tools/measure.mjs [origin]
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)("playwright");
const origin = process.argv[2] || "http://localhost:4321";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
for (const [name, path, vp] of [["desktop", "/lab/paper/", { width: 1440, height: 900 }], ["phone", "/lab/paper/", { width: 390, height: 844 }], ["current home, desktop", "/", { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable"); await cdp.send("Performance.enable");
  // a middling 4G line
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 80, downloadThroughput: 10e6 / 8, uploadThroughput: 4e6 / 8 });
  let bytes = 0; cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.addInitScript(() => { window.m = { cls: 0, lcp: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) m.cls += e.value; })).observe({ type: "layout-shift", buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { m.lcp = e.startTime; m.what = e.element?.tagName + "." + (e.element?.className || "") + " " + (e.url || ""); })).observe({ type: "largest-contentful-paint", buffered: true }); });
  const t = Date.now(); await page.goto(origin + path); let alive = null;
  if (path !== "/") { await page.waitForSelector(".alive", { timeout: 60000 }); alive = Date.now() - t; }
  await page.waitForTimeout(1500);
  const first = Math.round(bytes / 1024);
  for (let i = 0; i < 25; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(60); }
  const m = await page.evaluate(() => ({ ...m, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
  const heap = (await cdp.send("Performance.getMetrics")).metrics.find((x) => x.name === "JSHeapUsedSize").value;
  console.log(name, JSON.stringify({ fcp: Math.round(m.fcp), lcp: Math.round(m.lcp), what: m.what, cls: +m.cls.toFixed(4), liveMs: alive, firstKB: first, heapMB: Math.round(heap / 1048576) }));
  if (name === "desktop") {
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(800);
    const seen = []; for (let i = 0; i < 20; i++) { await page.keyboard.press("Tab"); seen.push(await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return (e.innerText || e.getAttribute("aria-label") || e.tagName).replace(/\s+/g, " ").trim() + (r.bottom < 0 || r.top > innerHeight ? " [OFF SCREEN]" : "") + (r.height < 24 ? ` [${Math.round(r.height)}px]` : ""); })); }
    console.log("tab order:", seen.join(" > "));
    console.log("headings:", await page.evaluate(() => [...document.querySelectorAll("h1,h2,h3")].map((h) => h.tagName + " " + h.innerText.replace(/\s+/g, " ")).join(" | ")));
  }
  await ctx.close();
}
await browser.close();
