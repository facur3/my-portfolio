/** The arithmetic behind the demos. Pure, so the page is right before any script runs. */

/** A price in cents, split in whole cents. The remainder goes to the first payments. */
export const instalments = (cents: number, parts: number) => Array.from({ length: parts }, (_, i) => Math.floor(cents / parts) + (i < cents % parts ? 1 : 0));
export const money = (cents: number, lang: string) => "$" + (cents / 100).toLocaleString(lang === "es" ? "es-AR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The Prospecting Calculator's formula: at least one find in a pan of √capacity minerals. */
export function odds(oneIn: number, luck: number, capacity: number) {
  const slot = 1 - Math.pow(1 - 1 / oneIn, luck), pan = 1 - Math.pow(1 - slot, Math.sqrt(capacity));
  return { pan, average: 1 / pan, half: Math.ceil(Math.log(0.5) / Math.log(1 - pan)) };
}
export const count = (n: number, lang: string) => Math.round(n).toLocaleString(lang === "es" ? "es-AR" : "en-US", { useGrouping: "always" } as Intl.NumberFormatOptions);
export const percent = (p: number, lang: string) => (p * 100).toLocaleString(lang === "es" ? "es-AR" : "en-US", { maximumSignificantDigits: p < 0.1 ? 2 : 3 }) + " %";
export const curve = (pan: number, reach: number, w: number, h: number) => "M" + Array.from({ length: 61 }, (_, i) => `${((i / 60) * w).toFixed(1)} ${(h - h * (1 - Math.pow(1 - pan, (i / 60) * reach))).toFixed(1)}`).join("L");

/** Streets on a grid. `walls` is seeded so the first map is the same on the server and in the browser. */
export const COLS = 21, ROWS = 13;
export function city(seed: number) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (;;) {
    const walls = Array.from({ length: COLS * ROWS }, () => rnd() < 0.27);
    walls[A] = walls[B] = false;
    if (search(walls, false).path.length) return walls;
  }
}
export const A = COLS * 6 + 2, B = COLS * 3 + 18;
/** Dijkstra, or A* with the Manhattan distance when `aim` is set. Ties go to the entry closest to the goal, then the oldest. */
export function search(walls: boolean[], aim: boolean) {
  const h = (i: number) => (aim ? Math.abs((i % COLS) - (B % COLS)) + Math.abs(Math.floor(i / COLS) - Math.floor(B / COLS)) : 0);
  const cost = new Map([[A, 0]]), from = new Map<number, number>(), done = new Set<number>(), seen: number[] = [], open = [A];
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) {
      const f = cost.get(open[i])! + h(open[i]) - cost.get(open[k])! - h(open[k]);
      if (f < 0 || (f === 0 && h(open[i]) < h(open[k]))) k = i;
    }
    const at = open.splice(k, 1)[0];
    if (done.has(at)) continue;
    done.add(at);
    seen.push(at);
    if (at === B) break;
    const x = at % COLS;
    for (const [n, ok] of [[at - COLS, at >= COLS], [at + 1, x < COLS - 1], [at + COLS, at < COLS * (ROWS - 1)], [at - 1, x > 0]] as [number, boolean][]) {
      if (!ok || walls[n] || done.has(n)) continue;
      const c = cost.get(at)! + 1;
      if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); from.set(n, at); open.push(n); }
    }
  }
  const path: number[] = [];
  if (done.has(B)) for (let i: number | undefined = B; i !== undefined; i = from.get(i)) path.unshift(i);
  return { seen, path };
}
export const NEED = 4;
/** One hour of the ship: what a choice gives and which room is louder. */
export const hour = (fast: boolean, others: number) => ({ work: fast ? 2 : 1, noise: fast ? 3 : 1, caught: (fast ? 3 : 1) > others });
