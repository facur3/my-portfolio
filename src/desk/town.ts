import { CatmullRomCurve3, CircleGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3, type BufferGeometry, type ShaderMaterial, type Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loadPack } from "./meranto/pack.js";
import { shared } from "./meranto/felt.js";
import { SUN, baked, mat, mix, smoother, span } from "./light";
import { HALF, TALL, boat, plane } from "./fold";
import { DISPLAY, SLIP, kiosk, orders, sheet, slip, sum, type Words } from "./ink";

export const SEAM = 17;
/** The three worlds and the post, in the page's axes (art/blender/town.py, AT). */
const KITCHEN = new Vector3(21.6, 0, -1.5), SEA = new Vector3(29, 0, -1.4), MINE = new Vector3(36.4, 0, -1.3);
interface Context { base: string; words: Words; small: boolean; aniso: number; wool: Texture; tex: (n: string) => Promise<Texture>; shade: () => Mesh; dim: (m: Mesh, a: number, soft?: number) => void; steam: Mesh; still: boolean }

export async function makeTown(c: Context) {
  const s = c.small ? "-s" : "", at = (n: string) => c.tex(`town/${n}`);
  const [pack, propsC, propsD, propsN, deskC, deskD, deskN] = await Promise.all([loadPack(`${c.base}town/desk.bin`), at(`props-color${s}`), at("props-day"), at("props-night"), at(`desk-color${s}`), at("desk-day"), at("desk-night")]) as unknown as [Record<string, Mesh>, ...Texture[]];
  const group = new Group();
  const add = (g: BufferGeometry, m: ShaderMaterial, order = 0) => { const x = new Mesh(g, m); x.renderOrder = order; x.frustumCulled = false; group.add(x); return x; };
  const finish = { matte: baked(propsC, propsD, propsN, "matte"), gloss: baked(propsC, propsD, propsN, "gloss"), metal: baked(propsC, propsD, propsN, "metal") };
  for (const [name, m] of Object.entries(pack)) { const k = name.split(".")[0] as keyof typeof finish; if (finish[k]) add(m.geometry, finish[k]); }
  add(pack.desk.geometry, baked(deskC, deskD, deskN, "matte", SEAM));

  // two small screens that are on: the kitchen's list of orders and the kiosk's menu
  const lit = (map: Texture) => mat({ uMap: { value: map } }, /* glsl */ `uniform sampler2D uMap; uniform float uNight; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * mix(.92, .80, uNight), 1.); }`);
  const swap = new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), stand = new Matrix4().makeRotationX(Math.PI / 2);
  const mount = (map: Texture, w: number, h: number, local: Matrix4, parent = new Matrix4()) => { const m = add(new PlaneGeometry(w, h), lit(map)); m.matrixAutoUpdate = false; m.matrix.copy(swap).multiply(parent).multiply(local).multiply(stand); return m; };
  const T3 = (x: number, y: number, z: number, rx = 0, rz = 0) => new Matrix4().makeRotationFromEuler(new Euler(rx, 0, rz, "ZYX")).setPosition(x, y, z);
  const board = sheet(DISPLAY.w, DISPLAY.h, c.small ? 1 : 1.5, c.aniso, (p) => orders(p, c.words)), menu = sheet(DISPLAY.w, DISPLAY.w * 1.45, c.small ? 1 : 1.5, c.aniso, (p) => kiosk(p, c.words));
  mount(board, .46, .32, new Matrix4().makeTranslation(0, -.0172, .18), T3(KITCHEN.x - 1.62, -KITCHEN.z + .60, .87, -.2, .25));
  mount(menu, .41, .6, new Matrix4().makeTranslation(0, -.0245, .33), T3(KITCHEN.x - 1.95, -KITCHEN.z - 1.75, 0, 0, -.35).multiply(T3(0, 0, .58, -.28)));

  // the sea: sheets of card in the theatre's slots, each with its own swell
  const swell = { value: 0 }, waves = [0, 1, 2, 3].map((i) => add(new PlaneGeometry(4.72, 1, 110, 1).translate(0, .5, 0), mat({ uTime: shared.uTime, uWool: { value: c.wool }, uRow: { value: i }, uSwell: swell }, /* glsl */ `
    uniform sampler2D uWool; uniform float uRow, uNight; varying vec2 vUv; varying float vTop; varying vec3 vP;
    void main() {
      float down = vTop - vP.y; vec3 c = uRow < .5 ? vec3(.045, .10, .36) : uRow < 1.5 ? vec3(.10, .21, .55) : uRow < 2.5 ? vec3(.055, .125, .42) : vec3(.20, .34, .68);
      c = mix(c, vec3(.80, .84, .90), 1. - smoothstep(.028, .036, down)); c = mix(c, c * 1.5 + .02, smoothstep(.075, .07, abs(down - .13) * 6.) * .5);
      c *= (.93 + (texture2D(uWool, vP.xy * .7 + uRow * .3).r - .5) * .35) * mix(1.12, .52, smoothstep(0., .62, down)) * (1. - .10 * uRow);
      c *= mix(1., .80, smoothstep(1.7, 2.35, abs(vP.x))); c *= mix(vec3(1.18, 1.12, 1.04), vec3(.42, .50, .74), uNight);
      gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
    }`, {}, /* glsl */ `uniform float uTime, uRow, uSwell; varying vec2 vUv; varying float vTop; varying vec3 vP;
    void main() { vUv = uv; float a = mix(.050, .115, uSwell), dir = mod(uRow, 2.) < .5 ? 1. : -1., x = position.x + dir * .12 * sin(uTime * .8 + uRow);
      vTop = .50 + uRow * .13 + a * sin(x * 3.1 + uRow * 1.7 + dir * uTime * .9) + a * .35 * sin(x * 7.3 - uTime * 1.3 + uRow); vP = vec3(position.x, mix(.17, vTop, uv.y), 0.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, vP.y, 0., 1.); }`)));
  waves.forEach((w, i) => w.position.set(SEA.x, 0, SEA.z + .95 - .42 * i));
  const tide = (x: number, t: number) => { const a = mix(.050, .115, swell.value), q = x + -1 * .12 * Math.sin(t * .8 + 1); return .63 + a * Math.sin(q * 3.1 + 1.7 - t * .9) + a * .35 * Math.sin(q * 7.3 - t * 1.3 + 1); };

  // its moon and stars, card by day and lit from behind at night: x, height, radius
  const STARS = [[1.064, 2.466, 32], [1.056, 2.58, 39], [-0.151, 2.599, 19], [1.764, 1.852, 32], [-1.115, 2.239, 28], [-2.142, 1.945, 31], [1.832, 2.439, 24], [1.307, 1.875, 22], [-1.643, 1.752, 32], [-1.278, 1.944, 37], [1.639, 2.01, 40], [0.173, 2.36, 39], [1.94, 2.372, 23], [1.732, 2.019, 39], [-1.47, 1.881, 26], [-0.874, 2.293, 19]];
  add(mergeGeometries(STARS.map(([x, y, r]) => new CircleGeometry(r * 0.0013, 12).translate(SEA.x + x, y, -2.525))), mat({}, /* glsl */ `uniform float uNight; varying vec2 vUv; void main() { gl_FragColor = vec4(mix(vec3(.93, .76, .33), vec3(1., .88, .56), uNight), 1.); }`));
  add(new PlaneGeometry(1.8, 1.8).translate(SEA.x + 1.45, 2.28, -2.49), mat({ uWool: { value: c.wool } }, /* glsl */ `uniform sampler2D uWool; uniform float uNight; varying vec2 vUv;
    void main() { vec2 p = (vUv - .5) * 1.8; float r = length(p), disc = 1. - smoothstep(.312, .318, r); float dip = 0.;
      dip += 1. - smoothstep(.055, .062, length(p - vec2(-.09, .10))); dip += 1. - smoothstep(.034, .040, length(p - vec2(.12, .02))); dip += 1. - smoothstep(.043, .050, length(p - vec2(-.02, -.14)));
      vec3 c = mix(vec3(.96, .92, .80), vec3(1., .95, .78), uNight) * (1. - .10 * dip) * (.97 + (texture2D(uWool, vUv * 1.5).r - .5) * .12) * (1. - .10 * smoothstep(.22, .315, r));
      float halo = uNight * .42 * pow(1. - smoothstep(.30, .88, r), 2.); gl_FragColor = vec4(mix(vec3(1., .88, .62), c, disc), max(disc, halo)); }`, { transparent: true, depthWrite: false }), 1);

  // the sheet: an order, a boat, a sum, a plane
  const k = c.small ? 1.3 : 2, order = sheet(SLIP.w, SLIP.h, k, c.aniso, (p) => slip(p, c.words, 24)), rest = [22, 23].map((n) => sheet(SLIP.w, SLIP.h, 1, c.aniso, (p) => slip(p, c.words, n))), count = sheet(SLIP.w, SLIP.h, k, c.aniso, (p) => sum(p, c.words));
  const U = { uOrder: { value: order }, uSum: { value: count }, uWool: { value: c.wool }, uTurn: { value: 0 }, uWrite: { value: 0 }, uStamp: { value: 0 }, uBend: { value: 0 }, uSun: { value: SUN }, uTime: shared.uTime, uShade: { value: 1 } };
  const paper = mat(U, /* glsl */ `uniform sampler2D uOrder, uSum, uWool; uniform float uTurn, uWrite, uStamp, uNight, uShade; uniform vec3 uSun; varying vec2 vUv; varying vec3 vW;
    float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }
    void main() {
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 c = vec3(.90, .88, .81);
      if (gl_FrontFacing) {
        vec4 a = texture2D(uOrder, vUv), b = texture2D(uSum, vUv); float line = floor((1. - vUv.y) * 7.), on = step((line + vUv.x) / 7., uWrite);
        vec3 o = pow(a.rgb, vec3(2.2)), q = mix(c, pow(b.rgb, vec3(2.2)), b.a * on);
        vec2 s = vUv - vec2(.62, .17); s = mat2(.978, -.208, .208, .978) * s; float edge = abs(box(s, vec2(.27, .075)));
        o = mix(o, vec3(.05, .30, .16), uStamp * max(1. - smoothstep(.006, .010, edge), step(box(s, vec2(.27, .075)), 0.) * smoothstep(.92, .80, a.g)) * .85);
        c = mix(o, q, uTurn);
      } else c *= .95;
      c *= 1. + (texture2D(uWool, vUv * 1.4).r - .5) * .06;
      vec3 l = mix(vec3(1.30, 1.22, 1.10), vec3(.74, .58, .44), uNight) * (.60 + .48 * clamp(dot(n, uSun) * .55 + .45, 0., 1.)) * uShade; c *= l;
      c = mix(c, vec3(.72) + .28 * (1. - exp(-(c - .72) / .28)), step(.72, c)); gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.);
    }`, { side: DoubleSide }, /* glsl */ `uniform float uBend, uTime; varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vec3 p = position; p.z += uBend * (.10 * sin(p.y * 2.6 + uTime * 1.5) + .05 * sin(p.x * 3. + uTime)); vec4 q = modelMatrix * vec4(p, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`);
  const sail = boat(), dart = plane(), flat = new PlaneGeometry(2 * HALF, 2 * TALL, 10, 14);
  const hero = new Group(), looks = [flat, sail.mesh, dart.mesh].map((g) => { const m = new Mesh(g, paper); m.frustumCulled = false; m.renderOrder = 2; hero.add(m); return m; });
  group.add(hero);
  const shadow = c.shade();
  // the orders that were already on the rail
  const waiting = [22.05, 22.62].map((x, i) => { const m = new Mesh(new PlaneGeometry(1, 2 * TALL), mat({ uMap: { value: rest[i] } }, /* glsl */ `uniform sampler2D uMap; uniform float uNight; varying vec2 vUv; void main() { vec3 c = pow(texture2D(uMap, vUv).rgb, vec3(2.2)) * mix(vec3(1.02, .97, .88), vec3(.56, .43, .32), uNight); gl_FragColor = vec4(pow(c, vec3(1. / 2.2)), 1.); }`, { side: DoubleSide })); m.scale.setScalar(.5); m.position.set(x, 1.62, -.612 - i * .004); group.add(m); return m; });

  const steam = c.steam.clone(); steam.position.set(KITCHEN.x - .2, 1.75, KITCHEN.z - .8); steam.scale.setScalar(.62); group.add(steam);

  const RAIL = 1.975, S0 = .56, X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
  const out = new CatmullRomCurve3([new Vector3(12, 1.35, -1.5), new Vector3(12.05, 2.75, -1.35), new Vector3(15.2, 2.7, -.2), new Vector3(18.6, 2.5, .1), new Vector3(21.0, RAIL - S0 * TALL, -.60)]);
  const toSea = new CatmullRomCurve3([new Vector3(21.55, RAIL - S0 * TALL, -.60), new Vector3(22.6, 2.2, .7), new Vector3(24.9, 2.5, 1.0), new Vector3(27.0, 1.55, .2), new Vector3(27.75, 1.0, SEA.z + .32)]);
  const toMine = new CatmullRomCurve3([new Vector3(30.1, 1.0, SEA.z + .32), new Vector3(30.9, 1.9, .2), new Vector3(33.6, 2.6, .9), new Vector3(36.9, 1.6, 1.1), new Vector3(38.45, .05, .95)]);
  const away = new CatmullRomCurve3([new Vector3(38.45, .05, .95), new Vector3(38.5, .9, .9), new Vector3(39.3, 1.9, .55), new Vector3(40.7, 2.25, .1), new Vector3(41.7, 1.95, -.55), new Vector3(41.2, 1.9, -1.2), new Vector3(40.2, 1.75, -1.0), new Vector3(39.5, 1.45, .15), new Vector3(40.0, 1.35, .75)]);
  const p = hero.position, q = new Quaternion(), q2 = new Quaternion(), dir = new Vector3(), side = new Vector3(), lift = new Vector3(), basis = new Matrix4();
  const flatOnDesk = new Quaternion().setFromAxisAngle(X, -Math.PI / 2).premultiply(q2.setFromAxisAngle(Y, -.16)).clone();

  /** Story time from the purse to the letter. Everything here is a function of T, so it runs backwards just as well. */
  function pose(T: number, time: number) {
    swell.value = span(T, 5.9, 6.6) * (1 - span(T, 6.8, 7.2));
    hero.visible = T > 4.7;
    c.dim(shadow, 0);
    waiting.forEach((m, i) => { const push = span(T, 5.34, 5.62); m.position.x = [22.05, 22.62][i] + push * (i ? .1 : .16); m.rotation.z = Math.sin(time * .9 + i * 2) * .012 + .05 * Math.sin(Math.PI * push); });
    if (!hero.visible) return;
    let look = 0, bend = 0, size = S0; hero.quaternion.identity(); U.uShade.value = 1;
    U.uTurn.value = span(T, 6.3, 6.4); U.uStamp.value = span(T, 5.56, 5.62); U.uWrite.value = span(T, 7.12, 7.5, (v) => v);
    if (T < 5.7) {
      const f = span(T, 4.7, 5.18, smoother); out.getPoint(f, p); bend = Math.sin(Math.PI * f) * .9;
      hero.quaternion.setFromAxisAngle(X, -.35 * Math.sin(Math.PI * f)).multiply(q.setFromAxisAngle(Z, -.42 * Math.sin(Math.PI * f) + (1 - Math.sin(Math.PI * f)) * Math.sin(time * 1.1) * .012)).multiply(q.setFromAxisAngle(Y, 2 * Math.PI * span(f, .15, .85)));
      p.x += .55 * span(T, 5.3, 5.58); size = mix(.42, S0, span(f, 0, .5));
      hero.quaternion.multiply(q.setFromAxisAngle(Z, .12 * Math.sin(Math.PI * span(T, 5.3, 5.58, (v) => v))));
    } else if (T < 6.72) {
      const f = span(T, 5.7, 6.12, smoother), k = span(T, 5.74, 6.08, (v) => v), x = mix(27.75, 30.1, span(T, 6.12, 6.72)); look = k > 0 ? 1 : 0;
      if (look) sail.fold(k);
      size = mix(S0, 1.12, span(f, .2, 1)); const water = tide(x - SEA.x, time) + .10;
      if (f < 1) toSea.getPoint(f, p); else p.set(x, 0, SEA.z + .32);
      p.y = mix(p.y, water, span(f, .75, 1)); const tilt = (tide(x - SEA.x + .3, time) - tide(x - SEA.x - .3, time)) * 1.1;
      hero.quaternion.setFromAxisAngle(Z, mix(-.35 * Math.sin(Math.PI * f), tilt, span(f, .7, 1))).multiply(q.setFromAxisAngle(Y, -.75 * Math.sin(Math.PI * f) + .10 * Math.sin(time * .7) * f));
      U.uShade.value = mix(1, .92, span(f, .8, 1));
    } else if (T < 7.7) {
      const f = span(T, 6.72, 7.1, smoother), k = 1 - span(T, 6.76, 7.02, (v) => v); look = k > 0 ? 1 : 0;
      if (look) sail.fold(k);
      toMine.getPoint(f, p); if (T < 6.8) p.y = mix(tide(30.1 - SEA.x, time) + .10, p.y, span(T, 6.72, 6.8)); size = mix(1.12, 1.42, f);
      const tilt = (tide(1.4, time) - tide(.8, time)) * 1.1 * (1 - span(f, 0, .3));
      q2.setFromAxisAngle(Z, tilt - .3 * Math.sin(Math.PI * f)).multiply(q.setFromAxisAngle(Y, .10 * Math.sin(time * .7) * (1 - f) + 2 * Math.PI * span(f, .1, .9)));
      hero.quaternion.slerpQuaternions(q2, flatOnDesk, span(f, .55, 1)); bend = look ? 0 : Math.sin(Math.PI * f) * .5 + .02;
      shadow.position.set(p.x + p.y * .8 + .04, .013, p.z + p.y * .45 + .03); shadow.rotation.y = -.16; shadow.scale.set(size * 1.12, 1, size * 1.52); c.dim(shadow, .5 * span(f, .7, 1), .22 + p.y * .4);
    } else {
      const f = span(T, 7.72, 8.95, (v) => 1 - (1 - v) ** 1.7), k = span(T, 7.74, 8.06, (v) => v); look = k > 0 ? 2 : 0;
      if (look) dart.fold(k);
      away.getPoint(f, p); p.y += Math.sin(time * 1.2) * .035 * span(f, .5, 1); size = mix(1.42, 1.05, span(f, 0, .5));
      away.getTangent(Math.max(.02, f), dir); lift.set(-dir.z * .0, 1, 0); const bank = span(f, .45, .75) * (1 - span(f, .92, 1)) * .55;
      side.crossVectors(dir, lift).normalize(); lift.crossVectors(side, dir).normalize(); basis.makeBasis(side, dir, lift); q2.setFromRotationMatrix(basis).multiply(q.setFromAxisAngle(Y, bank + Math.sin(time * .9) * .04 * f));
      hero.quaternion.slerpQuaternions(flatOnDesk, q2, span(T, 7.78, 8.12));
      shadow.position.set(p.x + p.y * .8 + .04, .013, p.z + p.y * .45); shadow.rotation.y = mix(-.16, Math.atan2(-dir.x, -dir.z), span(T, 7.78, 8.12)); shadow.scale.set(size * mix(1.12, .8, k), 1, size * 1.5); c.dim(shadow, mix(.5, .16, span(p.y, 0, 1.6)), mix(.22, .9, span(p.y, 0, 1)));
    }
    U.uBend.value = bend; hero.scale.setScalar(size); looks.forEach((m, i) => (m.visible = i === look));
  }
  return { group, loose: [shadow], pose, reprint() { board.paint(); menu.paint(); order.paint(); rest.forEach((r) => r.paint()); count.paint(); } };
}
export type Town = Awaited<ReturnType<typeof makeTown>>;
