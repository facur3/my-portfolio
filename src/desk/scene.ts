import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Group, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Texture, Vector2, Vector3, WebGLRenderer } from "three";
import { loadPack, loadTexture } from "./meranto/pack.js";
import { makePurse } from "./meranto/purse.js";
import { shared } from "./meranto/felt.js";
import { makeTown, type Town } from "./town";
import { LIGHT, SUN, baked, clamp, mat, mix, smooth, smoother, span, uNight } from "./light";
import { CAL, NOTE, SPREAD, calendar, note, receipt, ruled, sheet, stockLeft, stockRight, table, tableRows, transcribe, type Words } from "./ink";

const PAGE_W = 2.25, PAGE_H = 3.1, THICK = 0.2, PX = PAGE_W / SPREAD.page;
const pageY = (x: number) => 0.065 + THICK * (1 - Math.exp(-x / 0.11)) + 0.045 * Math.sin(Math.PI * Math.min(1, x / PAGE_W));
/** Paper: ruled stock, ink that is written as `uInk` grows, light from the page underneath. */
const PAPER = /* glsl */ `
uniform sampler2D uRuled, uInkMap, uWool; uniform float uInk, uRows;
vec3 paper(vec2 uv, float side) {
  vec3 c = pow(texture2D(uRuled, uv).rgb, vec3(2.2)) * .93;
  vec4 i = texture2D(uInkMap, uv); float y = (1. - uv.y) * 15. - .92, row = floor(y);
  float written = uRows > 0. ? step(row + uv.x * .98, uInk * (uRows + 1.)) : 1.;
  if (i.a > 0.) c = mix(c, pow(i.rgb, vec3(2.2)), i.a * written * .99);
  return c * (1. + (texture2D(uWool, uv * vec2(1.3, 1.8)).r - .5) * .05);
}`;

/** Camera keys: story time, where it stands, what it looks at, where the subject sits in the frame (fractions, wide and tall). */
const KEYS: { t: number; at: number[]; to: number[]; wide: number[]; tall: number[]; fov?: number }[] = [
  { t: 0, at: [0.40, 8.9, 5.3], to: [0.24, 0, -0.42], wide: [0, 0.0], tall: [0, 0] },
  { t: 0.2, at: [0.38, 8.8, 5.3], to: [0.22, 0, -0.42], wide: [0, 0], tall: [0, 0] },
  { t: 1.0, at: [-0.7, 6.0, 7.4], to: [-0.5, 0.35, -1.55], wide: [0.16, 0.05], tall: [0, -0.17] },
  { t: 1.6, at: [0.1, 5.8, 7.0], to: [-0.3, 0.32, -1.45], wide: [0.16, 0.05], tall: [0, -0.17] },
  { t: 2.08, at: [1.9, 4.6, 4.9], to: [1.35, 0.25, 0.35], wide: [-0.17, 0], tall: [0, -0.2] },
  { t: 2.48, at: [2.5, 4.3, 4.7], to: [1.6, 0.5, 0.3], wide: [-0.15, 0], tall: [0, -0.18] },
  { t: 2.78, at: [5.6, 4.5, 5.9], to: [5.0, 1.0, 0.1], wide: [0.02, 0], tall: [0, -0.16] },
  { t: 3.08, at: [9.9, 4.7, 6.0], to: [10.0, 0.75, 0.6], wide: [0.18, 0], tall: [0, -0.2] },
  { t: 3.6, at: [10.3, 5.2, 5.6], to: [10.05, 0.2, 0.75], wide: [0.18, 0], tall: [0, -0.2] },
  { t: 4.06, at: [11.2, 3.5, 6.2], to: [11.6, 0.95, -0.9], wide: [-0.16, 0], tall: [0, -0.2] },
  { t: 4.64, at: [11.6, 2.7, 5.9], to: [11.9, 0.95, -1.3], wide: [-0.18, 0], tall: [0, -0.2] },
  { t: 4.92, at: [15.6, 4.2, 7.4], to: [16.1, 1.3, -1.0], wide: [0, 0], tall: [0, -0.16] },
  { t: 5.2, at: [20.7, 3.7, 5.5], to: [21.5, 1.2, -1.4], wide: [0.17, 0.02], tall: [0, -0.19] },
  { t: 5.66, at: [21.6, 3.1, 4.7], to: [21.8, 1.25, -1.3], wide: [0.17, 0.02], tall: [0, -0.19] },
  { t: 5.93, at: [25.3, 4.2, 7.2], to: [25.5, 1.4, -1.0], wide: [0, 0], tall: [0, -0.18] },
  { t: 6.2, at: [28.3, 3.0, 7.0], to: [29.0, 1.5, -1.4], wide: [-0.17, 0.03], tall: [0, -0.2] },
  { t: 6.68, at: [29.5, 2.6, 6.2], to: [29.2, 1.45, -1.4], wide: [-0.17, 0.03], tall: [0, -0.2] },
  { t: 6.93, at: [33.0, 4.4, 7.4], to: [33.3, 1.2, -0.7], wide: [0, 0], tall: [0, -0.18] },
  { t: 7.2, at: [36.8, 5.2, 7.0], to: [37.6, 0.6, -0.3], wide: [0.15, 0.02], tall: [0, -0.2] },
  { t: 7.66, at: [37.4, 5.6, 6.0], to: [38.0, 0.45, 0.0], wide: [0.15, 0.02], tall: [0, -0.2] },
  { t: 8.1, at: [40.2, 4.9, 6.8], to: [40.4, 0.9, -0.4], wide: [-0.1, 0], tall: [0, -0.18] },
  { t: 8.55, at: [41.0, 4.6, 6.6], to: [41.3, 1.0, -0.5], wide: [-0.17, 0], tall: [0, -0.2] },
  { t: 9, at: [41.0, 4.3, 6.8], to: [41.2, 1.2, -0.7], wide: [-0.17, 0], tall: [0, -0.2] },
];
const PURSE = new Vector3(12.0, 0, -1.55);

export interface Options { canvas: HTMLCanvasElement; spread: HTMLElement; words: Words; time: () => number; night: () => boolean; base: string; still?: boolean; onReady: () => void; onLost: () => void; onAll?: () => void }

/** The near edge of both desks. */
const FRONT = 5.2;

export async function mount(o: Options) {
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: o.still });
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const small = Math.max(innerWidth, innerHeight) * devicePixelRatio < 1700 || renderer.capabilities.maxTextureSize < 4096;
  const tex = (n: string, more = {}) => loadTexture(`${o.base}${n}.webp`, { aniso, flip: true, ...more });
  const s = small ? "-s" : "";
  await document.fonts.ready;
  const [mesh, pen, purseParts, skin, wool, propsC, propsD, propsN, deskC, deskD, deskN, plD, plN, prD, prN, caD, caN] = await Promise.all([
    loadPack(`${o.base}desk.bin`), loadPack(`${o.base}pencil.bin`), loadPack(`${o.base}meranto/purse.bin`), tex("meranto/skin"), tex("meranto/wool", { repeat: 1 }),
    tex(`props-color${s}`), tex("props-day"), tex("props-night"), tex(`desk-color${s}`), tex("desk-day"), tex("desk-night"), tex("page_l-day"), tex("page_l-night"), tex("page_r-day"), tex("page_r-night"), tex("calendar-day"), tex("calendar-night"),
    ...["800 40px 'Besley Variable'", "400 40px 'Playwrite AR Variable'", "600 40px 'Schibsted Grotesk Variable'"].map((f) => document.fonts.load(f)),
  ] as Promise<any>[]);
  shared.uWool.value = wool;
  const scene = new Scene(), camera = new PerspectiveCamera(31, 1, 0.1, 60);
  const near = new Group();                                                       // this end of the desk
  scene.add(near);
  const add = (g: BufferGeometry, m: ShaderMaterial, order = 0) => { const x = new Mesh(g, m); x.renderOrder = order; x.frustumCulled = false; near.add(x); return x; };

  // what never moves
  const finish = { matte: baked(propsC, propsD, propsN, "matte"), gloss: baked(propsC, propsD, propsN, "gloss"), metal: baked(propsC, propsD, propsN, "metal") };
  for (const [name, m] of Object.entries(mesh) as [string, Mesh][]) { const k = name.split(".")[0] as keyof typeof finish; if (finish[k]) add(m.geometry, finish[k]); }
  add(mesh.desk.geometry, baked(deskC, deskD, deskN, "matte", 17));

  // the corner of the room, with the window's light falling on it
  const wall = (g: BufferGeometry) => add(g, mat({ uWool: { value: wool } }, /* glsl */ `uniform sampler2D uWool; uniform float uNight; varying vec3 vN, vW;
  float bar(float v, float a, float b, float s) { return smoothstep(a - s, a + s, v) * (1. - smoothstep(b - s, b + s, v)); }
  void main() {
    bool side = abs(vN.x) > .5; float along = side ? 17. - vW.z * .9 : vW.x > 22. ? mod(vW.x - 22., 13.) + 7.5 : vW.x, up = vW.y; float fall = up + (along - 9.) * .42;
    float w = bar(along, 9.6, 12.2, .22) + bar(along, 12.7, 15.4, .22); w *= bar(fall, 1.3, 3.5, .22) + bar(fall, 3.9, 6.3, .22);
    vec3 day = mix(vec3(.50, .47, .43), vec3(.61, .60, .58), smoothstep(0., 6., up)) * (side ? .86 : 1.) + vec3(.46, .36, .22) * w;
    vec3 dark = vec3(.030, .036, .075) + vec3(.34, .20, .09) * exp(-length(vec2((along - 12.8) * .30, (up - 2.6) * .55))) * (side ? .3 : 1.);
    vec3 c = mix(day, dark, uNight) * mix(.62, 1., smoothstep(0., .9, up)) * (1. + (texture2D(uWool, vec2(along, up) * .35).r - .5) * .07);
    gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
  }`));
  const room = new Group(), wallIn = (g: BufferGeometry) => room.add(wall(g)); scene.add(room);
  wallIn(new PlaneGeometry(100, 14).translate(5, 7, -7.8)); wallIn(new PlaneGeometry(40, 14).rotateY(-Math.PI / 2).translate(45, 7, 12.2)); const corner = wall(new PlaneGeometry(40, 14).rotateY(-Math.PI / 2).translate(17, 7, 12.2)); wall(new PlaneGeometry(40, 14).rotateY(Math.PI / 2).translate(-9, 7, 12.2));

  // the notebook
  const scale = small ? 1.4 : 2, W = SPREAD.page, H = SPREAD.h;
  const blank = sheet(W, H, scale, aniso, ruled);
  const heroL = sheet(W, H, scale, aniso, (p) => transcribe(p, o.spread, 0)), heroR = sheet(W, H, scale, aniso, (p) => transcribe(p, o.spread, W));
  const inkL = sheet(W, H, scale, aniso, stockLeft), inkR = sheet(W, H, scale, aniso, stockRight), noteInk = sheet(W, H, scale, aniso, note);
  const ink = { value: 0 }, wrote = { value: 0 }, hole = { value: 0 }, trace = { value: 0 };
  const rect = { value: [NOTE.x / W, 1 - (NOTE.y + NOTE.h) / H, (NOTE.x + NOTE.w) / W, 1 - NOTE.y / H] };
  const paperU = (map: Texture, rows = 0) => ({ uRuled: { value: blank }, uInkMap: { value: map }, uWool: { value: wool }, uInk: ink, uRows: { value: rows } });
  add(mesh.page_l.geometry, mat({ ...paperU(heroL), uDay: { value: plD }, uDark: { value: plN } }, /* glsl */ `uniform sampler2D uDay, uDark; varying vec2 vUv; ${LIGHT} ${PAPER} void main() { gl_FragColor = vec4(develop(paper(vUv, 0.) * lit(uDay, uDark, vUv)), 1.); }`));
  const NOTED = /* glsl */ `uniform sampler2D uNote; uniform float uWrote, uTrace; uniform vec4 uRect;
  vec3 noted(vec3 c, vec2 uv) {
    vec2 q = (uv - uRect.xy) / (uRect.zw - uRect.xy); if (q.x < -.05 || q.x > 1.05 || q.y < -.05 || q.y > 1.05) return c;
    vec4 i = texture2D(uNote, uv); float line = floor((1. - q.y) * 3.), on = step((line + q.x) / 3., uWrote);
    if (i.a > 0.) c = mix(c, pow(i.rgb, vec3(2.2)), i.a * on * .99);
    // the pencil's outline, once round, dashed like a coupon
    vec2 size = vec2(${NOTE.w}., ${NOTE.h}.), p = q * size; float d = min(min(p.x, size.x - p.x), min(p.y, size.y - p.y));
    float a = abs(p.x) < 4. || abs(p.x - size.x) < 4. ? p.y : p.x, turn;
    if (d == size.y - p.y) turn = q.x; else if (d == size.x - p.x) turn = 1. + (1. - q.y); else if (d == p.y) turn = 2. + (1. - q.x); else turn = 3. + q.y;
    float dash = smoothstep(-.1, .1, sin(a * .42)) * (1. - smoothstep(1.1, 2.3, abs(d - 1.5))) * step(turn / 4., uTrace);
    return mix(c, vec3(.05, .055, .07), dash * .75);
  }`;
  const noteU = { uNote: { value: noteInk }, uWrote: wrote, uTrace: trace, uRect: rect };
  add(mesh.page_r.geometry, mat({ ...paperU(inkR), ...noteU, uHole: hole, uDay: { value: prD }, uDark: { value: prN } }, /* glsl */ `uniform sampler2D uDay, uDark; uniform float uHole; varying vec2 vUv; ${LIGHT} ${PAPER} ${NOTED}
  void main() {
    vec3 c = noted(paper(vUv, 1.), vUv), l = lit(uDay, uDark, vUv); float rag = (texture2D(uWool, vUv * 3.).r - .5) * .010;
    vec2 a = vUv - uRect.xy + rag, b = uRect.zw - vUv + rag; float inside = min(min(a.x, a.y * 1.38), min(b.x, b.y * 1.38));
    if (uHole > 0. && inside > 0.) { c = pow(texture2D(uRuled, vUv).rgb, vec3(2.2)) * .80; l *= mix(1., smoothstep(-.012, .03, min(a.x, b.y * 1.38)) * .35 + .65, uHole); }
    else if (uHole > 0.) c = mix(c, vec3(.97), (1. - smoothstep(.0, .008, -inside)) * .8);
    gl_FragColor = vec4(develop(c * l), 1.);
  }`));

  // the page that turns
  const NU = 56, NVV = 14, leaf = new PlaneGeometry(1, 1, NU, NVV), leafPos = leaf.attributes.position as BufferAttribute;
  const leafMesh = add(leaf, mat({ ...paperU(heroR), uBack: { value: inkL }, uDayL: { value: plD }, uDarkL: { value: plN }, uDayR: { value: prD }, uDarkR: { value: prN }, uSun: { value: SUN }, uLift: { value: 0 } }, /* glsl */ `
  uniform sampler2D uBack, uDayL, uDarkL, uDayR, uDarkR; uniform vec3 uSun; uniform float uLift; varying vec2 vUv; varying vec3 vN, vW; ${LIGHT} ${PAPER}
  void main() {
    vec2 at = vec2(vW.x / ${PAGE_W}, .5 - vW.z / ${PAGE_H}); vec3 l = vW.x > 0. ? lit(uDayR, uDarkR, clamp(at, .01, .99)) : lit(uDayL, uDarkL, clamp(vec2(1. + at.x, at.y), .01, .99));
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); l = mix(l, mix(vec3(1.32, 1.24, 1.12), vec3(.5, .38, .27), uNight) * (.52 + .62 * max(dot(n, uSun), 0.)), uLift);
    vec3 c;
    if (gl_FrontFacing) c = paper(vUv, 1.);
    else { vec2 u = vec2(1. - vUv.x, vUv.y); c = pow(texture2D(uRuled, u).rgb, vec3(2.2)) * .93; vec4 i = texture2D(uBack, u); float row = floor((1. - u.y) * 15. - .92); if (i.a > 0.) c = mix(c, pow(i.rgb, vec3(2.2)), i.a * .99 * step(row + u.x * .98, uInk * 11.)); }
    gl_FragColor = vec4(develop(c * l), 1.);
  }`, { side: DoubleSide }));
  let leafAt = -1;
  function turn(t: number) {
    if (t === leafAt) return;
    leafAt = t;
    for (let j = 0; j <= NVV; j++) {
      const v = j / NVV, k = clamp(t + 0.10 * (v - 0.5) * Math.sin(Math.PI * t));        // the near corner leads
      let x = 0, y = 0;
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, a = Math.PI * smooth(clamp(k * 1.42 - 0.42 * (1 - u) ** 1.4)), at = j * (NU + 1) + i;
        leafPos.setXYZ(at, x, y + pageY(Math.abs(x)) + 0.006, (v - 0.5) * PAGE_H);
        x += (Math.cos(a) * PAGE_W) / NU; y += (Math.sin(a) * PAGE_W) / NU;
      }
    }
    leafPos.needsUpdate = true;
    leaf.computeVertexNormals();
    ((leafMesh.material as ShaderMaterial).uniforms.uLift as { value: number }).value = Math.sin(Math.PI * t) ** 0.6;
  }

  // the laptop repeats the list as data
  const board = sheet(1040, 640, 1, aniso, (p) => table(p, o.words)), data = sheet(1040, 640, 1, aniso, tableRows);
  add(mesh.screen.geometry, mat({ uMap: { value: board }, uRowsMap: { value: data }, uInk: ink }, /* glsl */ `uniform sampler2D uMap, uRowsMap; uniform float uInk, uNight; varying vec2 vUv;
  void main() { vec3 c = texture2D(uMap, vUv).rgb; vec4 r = texture2D(uRowsMap, vUv); float row = floor((1. - vUv.y - .1) / .09), k = clamp(uInk * 11. - row - .55, 0., 1.); if (r.a > 0.) c = mix(c, r.rgb, r.a * smoothstep(0., .5, k) * step(vUv.x, k * 1.8 + .05)); gl_FragColor = vec4(c * mix(.94, .78, uNight), 1.); }`));
  const months = sheet(CAL.w, CAL.h, small ? 1 : 1.6, aniso, (p) => calendar(p, o.words));
  add(mesh.calendar.geometry, mat({ uMap: { value: months }, uDay: { value: caD }, uDark: { value: caN } }, /* glsl */ `uniform sampler2D uMap, uDay, uDark; varying vec2 vUv; ${LIGHT} void main() { gl_FragColor = vec4(develop(pow(texture2D(uMap, vUv).rgb, vec3(2.2)) * .93 * lit(uDay, uDark, vUv)), 1.); }`));

  // shadows of what does move: soft ellipses, stretched away from the window
  const shade = () => { const m = add(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat({ uAlpha: { value: 0 }, uSoft: { value: 0.5 } }, /* glsl */ `uniform float uAlpha, uSoft, uNight; varying vec2 vUv; void main() { vec2 p = abs(vUv * 2. - 1.); float d = length(max(p - (1. - uSoft), 0.)) / uSoft; gl_FragColor = vec4(.10, .055, .035, uAlpha * mix(1., .75, uNight) * (1. - smoothstep(0., 1., d))); }`, { transparent: true, depthWrite: false }), 1); return m; };
  const dim = (m: Mesh, a: number, soft = 0.6) => { const u = (m.material as ShaderMaterial).uniforms; u.uAlpha.value = a; u.uSoft.value = soft; m.visible = a > 0.005; };

  // the pencil
  const pencil = new Mesh(pen.pencil.geometry, mat({ uSun: { value: SUN } }, /* glsl */ `uniform vec3 uSun; uniform float uNight; varying vec3 vC, vN, vW; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vW); vec3 c = pow(vC, vec3(2.2)) * mix(vec3(1.5, 1.38, 1.2), vec3(.72, .5, .33), uNight) * (.42 + .75 * max(dot(n, uSun), 0.)); c += .22 * smoothstep(.8, 1., dot(reflect(-v, n), uSun)); gl_FragColor = vec4(pow(min(c, 1.), vec3(1. / 2.2)), 1.); }`, {}, /* glsl */ `attribute vec3 aDay; varying vec3 vC, vN, vW; void main() { vC = aDay; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`));
  pencil.frustumCulled = false; near.add(pencil);
  const pencilShade = shade();

  // the note that becomes a receipt: three strips that travel as one until the months ask for them
  const TW = NOTE.w * PX, TH = NOTE.h * PX, printed = sheet(NOTE.w, NOTE.h, small ? 1.6 : 2.4, aniso, (p) => receipt(p, o.words)), trip = new Group();
  const strips = [0, 1, 2].map((i) => {
    const g = new PlaneGeometry(TW, TH / 3, 14, 8);
    const m = new Mesh(g, mat({ ...paperU(inkR, 0), ...noteU, uPrint: { value: printed }, uPart: { value: i }, uAir: { value: 0 }, uTorn: { value: 0 }, uBend: { value: 0 }, uDay: { value: prD }, uDark: { value: prN }, uSun: { value: SUN }, uTime: shared.uTime }, /* glsl */ `
    uniform sampler2D uPrint, uDay, uDark; uniform float uPart, uAir, uTorn; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN, vW; ${LIGHT} ${PAPER} ${NOTED}
    void main() {
      float v = 1. - (uPart + 1. - vUv.y) / 3., rag = texture2D(uWool, vec2(vUv.x * .9, uPart * .31)).r * .05, a = 1.; vec2 page = mix(uRect.xy, uRect.zw, vec2(vUv.x, v));
      if (uPart > .5) a *= mix(1., step(rag, 1. - vUv.y), uTorn); if (uPart < 1.5) a *= mix(1., step(rag, vUv.y), uTorn);
      vec2 e = min(vec2(vUv.x, v), 1. - vec2(vUv.x, v)); a *= step((texture2D(uWool, vUv * 1.7 + uPart * .3).r - .35) * .018 * uAir, min(e.x, e.y));
      if (a < .5) discard;
      vec3 c = gl_FrontFacing ? noted(paper(page, 1.), page) : pow(texture2D(uPrint, vec2(1. - vUv.x, v)).rgb, vec3(2.2)) * .93;
      vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
      vec3 air = mix(vec3(1.36, 1.27, 1.14), vec3(.60, .44, .30), uNight) * (.62 + .46 * clamp(dot(n, uSun) * .6 + .4, 0., 1.));
      gl_FragColor = vec4(develop(c * mix(lit(uDay, uDark, page), air, uAir)), 1.);
    }`, { side: DoubleSide }, /* glsl */ `uniform float uBend, uTime, uPart; varying vec2 vUv; varying vec3 vN, vW;
    void main() { vUv = uv; vec3 p = position; float h = (1. - uPart) * ${(TH / 3).toFixed(4)} + p.y, w = 1.9;
      p.z += uBend * (.16 * sin(h * w + uTime * 1.6) + .10 * h * h + .05 * sin(p.x * 3. + uTime)); vec3 n = normalize(vec3(-uBend * .15 * cos(p.x * 3. + uTime), -uBend * (.30 * cos(h * w + uTime * 1.6) + .2 * h), 1.));
      vec4 q = modelMatrix * vec4(p, 1.); vW = q.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * q; }`));
    m.frustumCulled = false; m.renderOrder = 2; trip.add(m);
    return m;
  });
  near.add(trip);
  const stripShade = strips.map(shade);

  // Meranto's purse, the real one
  const purse = makePurse(purseParts, skin, { shells: small ? 6 : 9 }), PS = 0.44;
  purse.root.scale.setScalar(PS); purse.root.position.copy(PURSE); purse.root.rotation.y = -0.12; near.add(purse.root);
  const purseShade = [shade(), shade()];
  purseShade[0].position.set(PURSE.x + 0.05, 0.012, PURSE.z + 0.05); purseShade[0].scale.set(2.95, 1, 2.1); dim(purseShade[0], 0.72, 0.8);
  purseShade[1].position.set(PURSE.x + 0.95, 0.011, PURSE.z + 0.55); purseShade[1].scale.set(3.6, 1, 2.0); purseShade[1].rotation.y = -0.5; dim(purseShade[1], 0.4, 1);

  // steam over the mug
  const steam = add(new PlaneGeometry(0.75, 1.5, 1, 1), mat({ uTime: shared.uTime, uWool: { value: wool } }, /* glsl */ `uniform sampler2D uWool; uniform float uTime, uNight; varying vec2 vUv; void main() { vec2 p = vUv; float drift = sin(p.y * 5. - uTime * .7) * .10 * p.y; float a = texture2D(uWool, vec2(p.x * .22 + drift * .4, p.y * .16 - uTime * .035)).r; float body = smoothstep(.5, .0, abs(p.x - .5 + drift)) * smoothstep(0., .25, p.y) * smoothstep(1., .35, p.y); gl_FragColor = vec4(vec3(1., .98, .95), smoothstep(.42, .75, a) * body * mix(.34, .16, uNight)); }`, { transparent: true, depthWrite: false }), 4);
  steam.position.set(3.35, 1.62, -1.65);

  // the front of the desk, for the tall windows that see past its edge
  room.add(new Mesh(new PlaneGeometry(60, 9).translate(18, -4.5, FRONT), mat({}, /* glsl */ `uniform float uNight; varying vec3 vW; void main() { float g = smoothstep(-.05, -.09, vW.y); vec3 c = mix(vec3(.42, .27, .16), vec3(.17, .10, .055) * mix(1., .35, smoothstep(-.1, -5., vW.y)), g); c *= mix(vec3(1.), vec3(.30, .27, .34), uNight); gl_FragColor = vec4(pow(c * .62, vec3(1. / 2.2)), 1.); }`)));

  // the far end arrives once the near one is drawn; until then the room ends at the corner
  let town: Town | null = null;
  const loadTown = () => makeTown({ base: o.base, words: o.words, small, aniso, wool, tex, steam, still: !!o.still, dim, shade: () => { const m = shade(); near.remove(m); return m; } }).then((t) => { town = t; scene.add(t.group); for (const m of t.loose) t.group.add(m); corner.visible = false; dirty = true; o.onAll?.(); }).catch((e) => console.warn("The far end of the desk did not load:", e));

  // the camera's path
  // cubic through every key in story time, so speed carries across keys instead of stopping at each one
  const track = (T: number, get: (k: (typeof KEYS)[number]) => number[], out: number[]) => {
    let i = 0;
    while (i < KEYS.length - 2 && T > KEYS[i + 1].t) i++;
    const K = (n: number) => KEYS[clamp(n, 0, KEYS.length - 1)], a = K(i), b = K(i + 1), h = b.t - a.t, k = clamp((T - a.t) / h), k2 = k * k, k3 = k2 * k;
    const p0 = get(K(i - 1)), p1 = get(a), p2 = get(b), p3 = get(K(i + 2));
    for (let c = 0; c < p1.length; c++) {
      const m1 = i < 1 ? 0 : (p2[c] - p0[c]) / (b.t - K(i - 1).t), m2 = i > KEYS.length - 3 ? 0 : (p3[c] - p1[c]) / (K(i + 2).t - a.t);
      out[c] = (2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * h * m1 + (3 * k2 - 2 * k3) * p2[c] + (k3 - k2) * h * m2;
    }
    return out;
  };
  const pAt = [0, 0, 0], pTo = [0, 0, 0], pOff = [0, 0];
  // free roaming: the camera leaves the story, looks down on the desk and goes where it is dragged
  let exploring = false, roam = 0, step = 0; const place = new Vector2(0.4, -0.6), goalAt = new Vector2(0.4, -0.6);
  const go = (x: number, z: number) => goalAt.set(clamp(x, -4.5, 42.5), clamp(z, -2.6, tall ? 0.7 : 1.3));
  const look = new Vector3(), eye = new Vector3(), away = new Vector3(), px = new Vector2(), pointer = new Vector2();
  let vw = 1, vh = 1, tall = false;
  const M = new Matrix4(), VP = new Matrix4(), PL = new Matrix4();
  PL.set(PX, 0, 0, -PAGE_W, 0, 0, 0, 0.285, 0, PX, 0, -PAGE_H / 2, 0, 0, 0, 1);
  function frame(T: number) {
    eye.fromArray(track(T, (k) => k.at, pAt)); look.fromArray(track(T, (k) => k.to, pTo));
    // while the note is in the air the camera travels with it
    const chase = span(T, 2.5, 2.66) * (1 - span(T, 2.94, 3.08));
    if (chase) { fly.getPoint(span(T, 2.47, 3.06, smoother), away); const dx = (away.x - (tall ? 0 : 0.35) - look.x) * chase; look.x += dx; eye.x += dx; }
    let [ox, oy] = track(T, (k) => (tall ? k.tall : k.wide), pOff);
    // the opening frames the whole spread on a wide screen and the right-hand page on a tall one
    roam = o.still ? +exploring : Math.abs(+exploring - roam) < 0.001 ? +exploring : mix(roam, +exploring, 1 - Math.exp(-step * 4.5));
    const aspect = vw / vh, open = 1 - span(T, 0.2, 1);
    let dist = 1;
    if (tall) { dist = mix(mix(1.3, 1.12, span(T, 1.8, 2.2)), Math.max(0.6, 0.84 * (0.4615 / aspect)), open); look.x += 0.93 * open; look.z += 0.18 * open; eye.x += 0.86 * open; eye.z += 0.18 * open; if (T > 2.9) dist = mix(dist, 1.42, span(T, 2.7, 3.1)); if (T > 8) look.x -= 0.95 * span(T, 8.2, 8.7), eye.x -= 0.95 * span(T, 8.2, 8.7); if (T > 3.8) dist = mix(dist, 1.42, span(T, 3.8, 4.2)); if (T > 4.7) dist = mix(mix(1.42, 1.95, span(T, 4.8, 5.2)), 1.72, span(T, 6.9, 7.2)) * Math.max(0.72, Math.min(1.1, 0.48 / aspect)); }
    else dist = mix(Math.max(1, 1.45 / aspect), Math.max(0.76, 1.23 / aspect), open);
    away.copy(eye).sub(look).multiplyScalar(dist); eye.copy(look).add(away);
    if (roam > 0) { const k = smooth(roam), far = tall ? 1.35 : 1; place.lerp(goalAt, 1 - Math.exp(-step * 9)); look.lerp(v1.set(place.x, mix(0.1, 0.85, span(place.x, 4, 12)), place.y), k); eye.lerp(v1.set(place.x, mix(7.0, 4.6, span(place.x, 4, 12)) * far, place.y + mix(6.6, 7.9, span(place.x, 4, 12)) * far), k); ox *= 1 - k; oy *= 1 - k; }
    const sway = o.still ? 0 : 1;
    eye.x += px.x * 0.16 * sway; eye.y += px.y * 0.10 * sway;
    camera.position.copy(eye); camera.lookAt(look);
    camera.aspect = aspect; camera.setViewOffset(vw, vh, -ox * vw, -oy * vh, vw, vh); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  /** Lays the live HTML exactly over the drawn page: the same matrices, handed to CSS. */
  function register(T: number) {
    const on = T < 0.24 && roam < 0.02;
    o.spread.style.visibility = T < 0.24 ? "" : "hidden";
    o.spread.style.pointerEvents = on ? "" : "none";
    if (!on) return;
    VP.set(vw / 2, 0, 0, vw / 2, 0, -vh / 2, 0, vh / 2, 0, 0, 1, 0, 0, 0, 0, 1);
    M.multiplyMatrices(VP, camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(PL);
    const e = M.elements; e[2] = e[6] = e[14] = 0; e[10] = 1;
    const w = e[15]; o.spread.style.transform = `matrix3d(${Array.from(e, (v) => (v / w).toFixed(8)).join()})`;
  }

  const q1 = new Quaternion(), q2 = new Quaternion(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), v1 = new Vector3(), v2 = new Vector3(), tip = new Vector3(), qa = new Quaternion(), qb = new Quaternion();
  const facing = (pitch: number, flip: number, roll: number, out: Quaternion) => out.setFromAxisAngle(X, pitch).multiply(q1.setFromAxisAngle(Z, roll)).multiply(q2.setFromAxisAngle(Y, flip));
  const onPage = (x: number, y: number, out: Vector3) => out.set(x * PX, pageY(x * PX), y * PX - PAGE_H / 2);
  const START = onPage(NOTE.x + NOTE.w / 2, NOTE.y + NOTE.h / 2, new Vector3()); START.y += 0.012;
  const fly = new CatmullRomCurve3([START, new Vector3(2.1, 1.35, 0.6), new Vector3(5.4, 2.0, 0.35), new Vector3(8.6, 1.75, 0.3), new Vector3(10.0, 1.32, 0.55)]);
  const cell = (i: number, out: Vector3) => out.set(8.8 + 1.2 * i, 0.10, 1.25);
  /** While roaming, the sheet keeps the visitor company: an order by the kitchen, a boat at sea, a sum at the mine. */
  const STOPS = [[12, 4.6], [21.6, 5.64], [29, 6.42], [36.8, 7.62], [41.5, 9]];
  const strolled = (x: number) => { let i = 0; while (i < STOPS.length - 2 && x > STOPS[i + 1][0]) i++; const [a, b] = [STOPS[i], STOPS[i + 1]]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
  let poke = 0;
  const lay = new Quaternion(), purseLook = new Vector2();

  function pose(T: number, time: number, dt: number) {
    near.visible = T < 5.8 || roam > 0; if (town) { town.group.visible = T > 3.4 || roam > 0; if (town.group.visible) town.pose(roam > 0.5 ? strolled(place.x) : T, time); }
    if (!near.visible) return;
    turn(span(T, 0.26, 0.98, (k) => k));
    ink.value = span(T, 1.02, 1.64, (k) => k);
    wrote.value = span(T, 2.0, 2.24, (k) => k); trace.value = span(T, 2.26, 2.44, (k) => k);
    hole.value = T > 2.47 ? 1 : 0;

    // pencil: rests on the page, then writes wherever the ink is
    const rest = tip.set(0.62, pageY(0.62) + 0.055, 1.40), writing = span(T, 0.98, 1.06) * (1 - span(T, 1.68, 1.84)) + span(T, 1.93, 2.0) * (1 - span(T, 2.44, 2.5));
    const p = v1, w = ink.value * 11;
    if (T < 1.9) { const row = clamp(Math.floor(w - 0.001) - 1, 0, 9), f = clamp(w - 1 - row); onPage(74 + f * 602, SPREAD.rule * (5 + row * 2) - 12, p); p.x -= PAGE_W; p.y = pageY(-p.x) + 0.01; }
    else if (T < 2.25) { const n = clamp(wrote.value * 3, 0, 2.999), l = Math.floor(n); onPage(NOTE.x + 60 + (n - l) * 260, NOTE.y + [108, 246, 354][l], p); }
    else { const n = trace.value * 4, l = Math.min(3, Math.floor(n)), f = n - l; const c = [[f, 0], [1, f], [1 - f, 1], [0, 1 - f]][l]; onPage(NOTE.x + c[0] * NOTE.w, NOTE.y + c[1] * NOTE.h, p); }
    const lift = Math.sin(Math.PI * writing) * 0.5, wob = writing > 0.98 && !o.still ? Math.sin(w * 47) * 0.02 : 0;
    const away2 = span(T, 0.1, 0.4) * (1 - span(T, 0.98, 1.06));                                  // out of the turning page's way
    v2.copy(rest); v2.x += away2 * 2.0; v2.y = mix(v2.y, 0.062, away2) + Math.sin(Math.PI * away2) * 0.6; v2.z += away2 * 0.65;
    const after = span(T, 2.44, 2.56); if (after > 0) v2.set(3.0, 0.062, 1.75);
    pencil.position.lerpVectors(v2, p, writing); pencil.position.y += lift + Math.abs(wob);
    facing(0, 0.42, 0, qa); qa.setFromAxisAngle(Y, 0.24); qb.setFromAxisAngle(Y, 0.78).multiply(q1.setFromAxisAngle(Z, 0.92 + wob)); pencil.quaternion.slerpQuaternions(qa, qb, writing);
    const h = pencil.position.y; pencilShade.position.set(pencil.position.x + 0.78 * mix(1, 0.75, writing) + 0.1, (v2.y > 0.2 || writing > 0.4 ? pageY(1.2) : 0) + 0.014, pencil.position.z - 0.28 + 0.12); pencilShade.rotation.y = mix(0.24, 0.62, writing); pencilShade.scale.set(1.7, 1, 0.24 + writing * 0.2); dim(pencilShade, 0.42 * (1 - lift) * (1 - writing * 0.55) * (h < 1 ? 1 : 0), 0.9);

    // the note: torn, turned over in the air, read as a receipt, shared among the months, kept
    const out = T > 2.47, f = span(T, 2.47, 3.06, smoother), air = span(T, 2.47, 2.58), split = span(T, 3.16, 3.30), dive = span(T, 4.12, 4.28, (k) => k * k);
    trip.visible = out && dive < 1;
    stripShade.forEach((m) => (m.visible = false));
    if (trip.visible) {
      fly.getPoint(f, v1); v1.y += Math.sin(time * 1.3) * 0.02 * air * (1 - split);
      const pitch = mix(-Math.PI / 2, -0.78, span(f, 0.05, 0.6)), flip = Math.PI * span(T, 2.56, 2.92, smoother), roll = Math.sin(Math.PI * f) * -0.35 + 0.03 * air;
      facing(pitch, flip, roll, qa); lay.setFromAxisAngle(X, -Math.PI / 2).multiply(q1.setFromAxisAngle(Y, Math.PI));
      strips.forEach((m, i) => {
        const k = span(T, 3.19 + i * 0.05, 3.42 + i * 0.05), un = m.material.uniforms as Record<string, { value: number }>;
        v2.set(0, (1 - i) * (TH / 3) * (1 + 0.16 * split * (1 - k)), 0).applyQuaternion(qa).add(v1);
        const land = cell(i, tip); m.position.lerpVectors(v2, land, k); m.position.y += Math.sin(Math.PI * k) * 0.55;
        m.quaternion.slerpQuaternions(qa, lay, k); let size = mix(1, 0.97, k);
        const mouth = v2.set(PURSE.x + (i - 1) * 0.07, 2.35 + i * 0.05, PURSE.z + 0.10 + i * 0.05), g = span(T, 3.86 + i * 0.05, 4.1 + i * 0.03);
        if (g > 0) { m.position.lerp(mouth, g); m.position.y += Math.sin(Math.PI * g) * 0.5 - dive * 1.75; m.quaternion.slerp(qb.setFromAxisAngle(X, -0.12).multiply(q1.setFromAxisAngle(Y, Math.PI)), g); size *= mix(1, 0.8, g); }
        m.scale.setScalar(size);
        un.uAir.value = air; un.uTorn.value = split; un.uBend.value = air * (1 - k) + g * 0.35;
        const hgt = m.position.y, sh = stripShade[i], ground = m.position.x < PAGE_W + 0.1 ? pageY(1.5) + 0.01 : m.position.x > 8.1 && m.position.x < 11.9 && m.position.z > 0.1 ? 0.069 : 0.014;
        sh.position.set(m.position.x + (hgt - ground) * 0.75, ground, m.position.z + (hgt - ground) * 0.42); sh.scale.set(TW * (1.02 + hgt * 0.22), 1, (TH / 3) * mix(1.05, 0.95, k) * (1 + hgt * 0.5)); dim(sh, (0.62 / (1 + hgt * 1.3)) * air * (1 - g), clamp(0.12 + hgt * 0.5));
      });
    }
    const opening = span(T, 3.72, 4.0) * (1 - span(T, 4.3, 4.44)) + span(T, 4.62, 4.7) * (1 - span(T, 4.84, 4.94)), happy = Math.max(span(T, 4.44, 4.5), poke > 0 ? 1 : 0); poke = Math.max(0, poke - dt);
    purseLook.set(clamp((strips[1].position.x - PURSE.x) * 0.6, -1, 1), clamp((strips[1].position.y - 1) * 0.8, -1, 1));
    if (T > 2.4 || roam > 0) purse.live(time, dt, { opening, wants: trip.visible ? purseLook : null, happy: happy * (1 - span(T, 4.6, 4.64)), squash: Math.sin(Math.PI * span(T, 4.3, 4.5, (k) => k)) + (poke > 0 ? Math.sin(poke * 14) * poke : 0) });
  }

  function resize() {
    vw = o.canvas.clientWidth; vh = o.canvas.clientHeight; tall = vw / vh < 0.9; ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);
    renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false); dirty = true;
  }
  function reprint() { const t = o.spread.style.transform; o.spread.style.transform = "none"; heroL.paint(); heroR.paint(); o.spread.style.transform = t; dirty = true; }
  let ratio = 1, dirty = true, T = o.time(), last = performance.now(), slow = 0, running = true, handle = 0, clock = 0, drawn = 0;
  const wide = matchMedia("(max-aspect-ratio: 9/10)");
  wide.addEventListener("change", reprint);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); }, { passive: true });
  new ResizeObserver(resize).observe(o.canvas);
  o.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); running = false; o.onLost(); });

  function draw(now: number, force = false) {
    const dt = Math.min(0.1, (now - last) / 1000), goal = o.time(), lamp = o.night() ? 1 : 0;
    last = now;
    T = force ? goal : Math.abs(goal - T) < 0.0004 ? goal : mix(T, goal, 1 - Math.exp(-dt * 9));
    px.lerp(pointer, 1 - Math.exp(-dt * 4)); shared.uPointer.value.copy(px);
    uNight.value = force ? lamp : Math.abs(lamp - uNight.value) < 0.002 ? lamp : mix(uNight.value, lamp, 1 - Math.exp(-dt * 7));
    // moving: every frame. At rest only the steam, the breath and the paper move, and half the frames are enough.
    step = dt;
    const moving = roam !== +exploring || place.distanceToSquared(goalAt) > 1e-5 || T !== goal || uNight.value !== lamp || px.distanceToSquared(pointer) > 1e-5 || dirty || force;
    clock += dt;
    if (!moving && now - drawn < 30) return;
    if (moving && now - drawn > 0 && !force) { slow = mix(slow, now - drawn, 0.06); if (slow > 30 && ratio > 1) { ratio = Math.max(1, ratio - 0.25); renderer.setPixelRatio(ratio); slow = 0; } }
    drawn = now; dirty = false; shared.uTime.value = o.still ? 1.5 : clock;
    frame(T); pose(T, shared.uTime.value as number, dt); register(T); steam.quaternion.setFromAxisAngle(Y, 0.1);
    renderer.render(scene, camera);
  }
  const loop = (now: number) => { if (!running) return; handle = requestAnimationFrame(loop); draw(now); };
  resize(); reprint(); if (o.still && o.time() > 3.4) await loadTown();
  draw(performance.now(), true); o.onReady(); if (!o.still) loadTown(); if (!o.still) handle = requestAnimationFrame(loop);
  return {
    /** Stops drawing altogether while the story is off screen. */
    rest(off: boolean) { if (off === !running) return; running = !off; cancelAnimationFrame(handle); if (running) { last = performance.now(); handle = requestAnimationFrame(loop); } },
    /** One frame of a given length, for recordings that do not depend on how fast the machine is. */
    step(ms: number) { drawn = last + ms - 16; dirty = true; draw(last + ms); },
    draw: () => draw(performance.now(), true), info: () => ({ ...renderer.info.render, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, ratio, T }), reprint,
    /** Roaming. `go` sends the camera, `at` says where a point of the desk stands on the screen. */
    explore(on: boolean) { exploring = on; if (on) { go(eye.x, look.z); place.copy(goalAt); } dirty = true; },
    go, move: (dx: number, dy: number) => { const k = (2 * Math.tan(0.27) * 9.9 * (tall ? 1.35 : 1)) / vh; go(goalAt.x - dx * k, goalAt.y - dy * k * 1.2); },
    at(x: number, y: number, z: number) { v1.set(x, y, z).project(camera); return [((v1.x + 1) / 2) * vw, ((1 - v1.y) / 2) * vh, v1.z] as const; },
    poke: () => { poke = 0.9; }, ready: () => !!town, where: () => goalAt.x,
  };
}
