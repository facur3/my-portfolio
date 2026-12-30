import { BufferAttribute, BufferGeometry } from "three";
import { mix } from "./light";

/** The sheet that crosses the desk, in its own units: 1 wide, √2 tall, centred. Printed on the side that faces +z. */
export const HALF = 0.5, TALL = Math.SQRT2 / 2;
type P = [number, number, number];

const build = (corners: P[], faces: number[][]) => {
  const g = new BufferGeometry(), uv = new Float32Array(faces.length * 6);
  faces.flat().forEach((c, i) => uv.set([corners[c][0] + HALF, (corners[c][1] + TALL) / (2 * TALL)], i * 2));
  g.setAttribute("position", new BufferAttribute(new Float32Array(faces.length * 9), 3));
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  const at = g.attributes.position as BufferAttribute, order = faces.flat();
  return { g, set(points: P[]) { order.forEach((c, i) => at.setXYZ(i, ...points[c])); at.needsUpdate = true; } };
};
const stage = (k: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The paper boat, by its real creases: in half, corners down, brim up, and pulled open. */
export function boat() {
  const a = HALF, h = TALL, half: [number, number][] = [[0, 0], [-a, 0], [-a, a], [0, a], [a, a], [a, 0], [-a, h], [0, h], [a, h]];
  const F = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5], [2, 6, 7], [2, 7, 3], [3, 7, 8], [3, 8, 4]];
  const corners: P[] = [...half.map(([x, d]): P => [x, -d, 0]), ...half.map(([x, d]): P => [x, d, 0])];
  const m = build(corners, [...F, ...F.map((f) => f.map((i) => i + 9).reverse())]);
  /** Where each corner ends once the boat is open, for the side facing the reader. */
  const open: P[] = [[0, .36, 0], [-.02, -.18, .03], [-.31, -.21, .0], [0, -.21, .05], [.31, -.21, .0], [.02, -.18, .03], [-.56, .07, .0], [0, .0, .17], [.56, .07, .0]];
  return { mesh: m.g, fold(k: number) {
    const th = Math.PI * stage(k, 0, .32), ph = Math.PI * .985 * stage(k, .26, .52), ps = Math.PI * .97 * stage(k, .48, .70), up = stage(k, .68, 1), points: P[] = [];
    for (const back of [false, true]) half.forEach(([x, d], i) => {
      let X = x, D = d, N = 0;
      if (i === 1 || i === 5) { const s = i === 1 ? -1 : 1, c = Math.cos(ph); X = s * (a / 2) * (1 + c); D = (a / 2) * (1 - c); N = Math.sin(ph) * a * Math.SQRT1_2 + .004 * stage(k, .3, .5); }
      if (i > 5) { D = a + (h - a) * Math.cos(ps); N = (h - a) * Math.sin(ps) + .006 * stage(k, .5, .7); }
      const p: P = back ? [X, D * Math.cos(th) + N * Math.sin(th), -D * Math.sin(th) + N * Math.cos(th)] : [X, -D, N], o = open[i];
      points.push([mix(p[0], o[0], up), mix(p[1], o[1], up), mix(p[2], back ? -o[2] : o[2], up)]);
    });
    m.set(points);
  } };
}

/** The paper plane: corners to the middle, then the keel down and the wings out. Its nose is +y. */
export function plane() {
  const a = HALF, h = TALL, w = .15;
  const side = (s: number): P[] => [[s * a, h, 0], [s * a, h - a, 0], [s * a, -h, 0], [s * w, -h, 0]];
  const corners: P[] = [[0, h, 0], [0, -h, 0], ...side(1), ...side(-1)], R = [[0, 3, 2], [0, 5, 4], [0, 4, 3], [0, 1, 5]];
  const m = build(corners, [...R, ...R.map((f) => f.map((i) => (i > 1 ? i + 4 : i)).reverse())]);
  return { mesh: m.g, fold(k: number) {
    const ph = Math.PI * .985 * stage(k, 0, .5), shut = stage(k, .42, 1), points: P[] = [[0, h, 0], [0, -h, mix(0, -.17, shut)]];
    for (const s of [1, -1]) {
      const c = Math.cos(ph), K: P = [s * (a / 2) * (1 + c), h - (a / 2) * (1 - c), Math.sin(ph) * a * Math.SQRT1_2 + .004 * shut];
      const to: P[] = [[s * .03, h - a, .012], [s * .135, h - a, .012], [s * .38, -h * .92, .05], [s * .022, -h, .0]];
      [K, [s * a, h - a, 0] as P, [s * a, -h, 0] as P, [s * w, -h, 0] as P].forEach((p, i) => points.push([mix(p[0], to[i][0], shut), mix(p[1], to[i][1], shut), mix(p[2], to[i][2], shut)]));
    }
    m.set(points);
  } };
}
