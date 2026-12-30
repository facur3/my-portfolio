// From Meranto’s own site (site/experience, same author), reused as is so the purse is the real one.
import { Group, Mesh, ShaderMaterial, Vector2 } from 'three';
import { brass, felt, shared, tint } from './felt.js';

const FRONT = 52 * Math.PI / 180, BACK = 13 * Math.PI / 180;     // blender/purse.py's OPEN_FRONT and OPEN_BACK

/** The eyes are drawn, not modelled: a cream oval, the navy pupil that fills it at rest, the light in it, the lids, the happy arc. */
const eyes = open => new ShaderMaterial({ transparent: true, uniforms: { ...shared, uOpen: open, uLook: { value: new Vector2() }, uLid: { value: 0 }, uHappy: { value: 0 }, uNavy: { value: tint('#141f4b') }, uCream: { value: tint('#f6ead2') } },
  vertexShader: /* glsl */`attribute vec3 aPos2; uniform float uOpen; varying vec2 vUv; varying vec3 vO; void main() { vUv = vec2(uv.x * 2. - 1., 1. - uv.y * 2.); vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(position, aPos2, uOpen), 1.); }`,
  fragmentShader: /* glsl */`uniform sampler2D uWool; uniform vec2 uLook; uniform float uLid, uHappy, uNight; uniform vec3 uNavy, uCream; varying vec2 vUv; varying vec3 vO;
  float oval(vec2 p, vec2 c, vec2 r) { return (length((p - c) / r) - 1.) * min(r.x, r.y); }
  float cover(float d) { float w = fwidth(d) * .8; return 1. - smoothstep(-w, w, d); }
  void main() {
    vec2 p = vUv; float squash = mix(1., 14., uLid); vec2 q = vec2(p.x, (p.y + uLid * .22) * squash);
    float grain = texture2D(uWool, vO.xy * 1.1).r - .5;
    float eye = cover(oval(q, vec2(0.), vec2(.72, .90)));
    vec3 c = uCream * .94;
    c = mix(c, uNavy, cover(oval(q, uLook * vec2(.42, .40), vec2(.76, .94) * (1. - .16 * min(1., length(uLook))))));
    c = mix(c, uCream, cover(oval(q, vec2(.16, .34) + uLook * vec2(.24, .16), vec2(.23, .24))));
    float arc = cover(abs(length((p - vec2(0., -.42)) / vec2(1., .94)) - .74) - .085) * smoothstep(-.22, -.12, p.y);
    c = mix(c, uNavy, uHappy); float a = mix(eye, arc, uHappy);
    c *= 1. + grain * .5; c = mix(c, c * vec3(.68, .72, .9), uNight);
    if (a < .01) discard;
    gl_FragColor = vec4(c, a);
  }` });

/** Meranto's character. `set` places it on its story, `live` keeps it alive between scrolls. */
export function makePurse(parts, skin, { shells = 9 } = {}) {
  const root = new Group(), body = new Group(), open = { value: 0 };
  root.add(body);
  const add = (name, material, order = 0) => { const m = new Mesh(parts[name].geometry, material); m.position.copy(parts[name].position); m.renderOrder = order; body.add(m); return m; };
  const night = '#7f8fc4';
  add('body', felt({ map: skin, opens: open, project: true, grain: .1, fuzz: .5, scale: .5, nightTint: night }));
  add('lining', felt({ color: '#a9794a', opens: open, lit: true, two: true, scale: .6, grain: .5, fuzz: 0, nightTint: night }));
  add('seams', felt({ color: '#b7c6ee', opens: open, lit: true, scale: 1.4, grain: .4, fuzz: .2, nightTint: night }));
  add('mouth', felt({ color: '#5a3823', opens: open, lit: true, scale: 1.4, nightTint: night }));
  const gold = brass(), front = add('frame_front', gold), back = add('frame_back', gold);
  for (let i = 1; i <= shells; i++) add('body', felt({ map: skin, opens: open, project: true, shell: { lift: .105 * (i / shells) ** 1.15, layer: i / shells }, grain: 0, fuzz: .2, nightTint: night }), 2);
  const face = eyes(open); add('eye_l', face, 1); add('eye_r', face, 1);
  let nextBlink = 2.2, blinkAt = -9, twice = false;
  const look = new Vector2(), aim = new Vector2();
  return { root, body, face,
    /** open 0…1; `wants` where the story looks (or null: the pointer); `happy` 0…1; `squash` the click's little give. */
    live(time, dt, { opening, wants, happy, squash = 0 }) {
      open.value = opening; front.rotation.x = FRONT * opening; back.rotation.x = -BACK * opening;
      aim.copy(wants ?? shared.uPointer.value); if (aim.length() > 1) aim.normalize();
      look.lerp(aim, 1 - Math.exp(-dt * 7)); face.uniforms.uLook.value.copy(look);
      if (time > nextBlink) { blinkAt = time; twice = !twice && Math.random() < .3; nextBlink = time + (twice ? .28 : 2.4 + Math.random() * 3.6); }
      const b = (time - blinkAt) / .17; face.uniforms.uLid.value = b < 1 ? Math.sin(Math.PI * b) ** .7 : 0;
      face.uniforms.uHappy.value = happy;
      const breath = Math.sin(time * 1.55) * .0065;
      body.scale.set(1 - breath * .5 + squash * .05, 1 + breath - squash * .07, 1 - breath * .4 + squash * .05);
      body.rotation.set(-look.y * .018, look.x * .055, 0);
    } };
}
