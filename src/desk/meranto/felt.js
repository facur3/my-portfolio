// From Meranto’s own site (site/experience, same author), reused as is so the purse is the real one.
import { Color, DoubleSide, FrontSide, ShaderMaterial, Vector2, Vector3 } from 'three';

/** What every material shares: the wool tile, the scheme (0 day, 1 night), the clock and the studio's light. */
export const shared = {
  uWool: { value: null }, uNight: { value: 0 }, uTime: { value: 0 }, uKey: { value: new Vector3(-.45, .72, .53).normalize() },
  uPointer: { value: new Vector2() },
  // the park's trees bow while the visitor is down in the street, so nothing hides a door
  uDuck: { value: 0 },
};
/** Display colours, used as they are (the light is baked or simple): no conversion on the way in. */
export const tint = hex => { const n = parseInt(hex.slice(1), 16); return new Color().setRGB((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 'srgb-linear'); };

const vertex = /* glsl */`
#ifdef OPENS
attribute vec3 aPos2; attribute vec3 aNrm2; uniform float uOpen;
#endif
#ifdef DAY
attribute vec3 aDay; varying vec3 vDay;
#endif
#ifdef NIGHT
attribute vec3 aNight; varying vec3 vDark;
#endif
#ifdef SHELL
uniform float uLift;
#endif
#ifdef BOWS
uniform float uDuck;
#endif
varying vec3 vN, vW, vO, vNO; varying vec2 vUv;
void main() {
  vec3 p = position, n = normal;
  #ifdef PROJECT
  vUv = vec2(position.x / 6.2 + .5, (position.y - 2.05) / 4.3 + .5);
  #else
  vUv = uv;
  #endif
  #ifdef OPENS
  p = mix(p, aPos2, uOpen); n = normalize(mix(n, aNrm2, uOpen));
  #endif
  #ifdef SHELL
  p += n * uLift;
  #endif
  vO = position; vNO = normal;
  #ifdef DAY
  vDay = aDay;
  #endif
  #ifdef NIGHT
  vDark = aNight;
  #endif
  #ifdef BOWS
  p.y *= 1. - .94 * uDuck * (1. - smoothstep(4.95, 5.0, length(p.xz)));
  #endif
  vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const fragment = /* glsl */`
uniform sampler2D uWool; uniform float uNight, uTime, uScale, uGrain, uFuzz, uAlpha; uniform vec3 uKey, uColor, uNightTint; uniform vec2 uPointer;
#ifdef MAP
uniform sampler2D uMap;
#endif
#ifdef MAPN
uniform sampler2D uMapN;
#endif
#ifdef DAY
varying vec3 vDay;
#endif
#ifdef NIGHT
varying vec3 vDark;
#endif
#ifdef SHELL
uniform float uLift, uLayer;
#endif
varying vec3 vN, vW, vO, vNO; varying vec2 vUv;
float wool(vec3 p, vec3 n) {
  vec3 b = pow(abs(n), vec3(4.)); b /= b.x + b.y + b.z;
  return texture2D(uWool, p.zy).r * b.x + texture2D(uWool, p.xz).r * b.y + texture2D(uWool, p.xy).r * b.z;
}
void main() {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
  #ifdef TWO
  n *= gl_FrontFacing ? 1. : -1.;
  #endif
  float facing = clamp(dot(n, v), 0., 1.);
  vec3 c = uColor;
  #ifdef MAP
  c *= texture2D(uMap, vUv).rgb;
  #endif
  #ifdef DAY
  c *= vDay;
  #endif
  #ifdef MAPN
  c = mix(c, texture2D(uMapN, vUv).rgb, uNight);
  #elif defined(NIGHT)
  c = mix(c, vDark, uNight);
  #else
  c = mix(c, c * uNightTint, uNight);
  #endif
  float w = wool(vO * uScale, normalize(vNO)) - .5;
  #ifdef LIT
  float k = dot(n, uKey) * .5 + .5, sky = n.y * .5 + .5;
  c *= mix(.50, 1.14, k * k) * mix(.80, 1.10, sky);
  #endif
  #ifdef PROJECT
  c *= 1. + .20 * dot(n.xy, uPointer) + .10 * n.y;              // the studio's light leans toward the pointer
  #endif
  c *= 1. + w * uGrain;
  float rim = pow(1. - facing, 3.);
  c += (c * 1.5 + .05) * rim * uFuzz * (.6 + w);                // loose wool catching the light at the edge
  #ifdef SHELL
  float strand = texture2D(uWool, vO.xy * .9 + vO.z * .35 + uLift * 1.6).r;
  float a = smoothstep(.46 + uLayer * .36, .62 + uLayer * .36, strand) * smoothstep(.62, .12, facing);
  if (a < .04) discard;
  gl_FragColor = vec4(c * (1.02 + uLayer * .35), a * .8);
  #else
  gl_FragColor = vec4(c, uAlpha);
  #endif
}`;

/** Pressed wool. `map`/`mapN` baked light by day and night; `day`/`night` the same per vertex; `lit` for what moves. */
export function felt({ color = '#ffffff', map, mapN, day, night, lit, opens, project, shell, bows, scale = .5, grain = .34, fuzz = .35, two, alpha = 1, nightTint = '#8f9cc9' } = {}) {
  const defines = {}, uniforms = { ...shared, uColor: { value: tint(color) }, uScale: { value: scale }, uGrain: { value: grain }, uFuzz: { value: fuzz }, uAlpha: { value: alpha }, uNightTint: { value: tint(nightTint) } };
  const on = (key, use) => { if (use) defines[key] = ''; };
  on('MAP', map); on('MAPN', mapN); on('DAY', day); on('NIGHT', night); on('LIT', lit); on('OPENS', opens); on('PROJECT', project); on('SHELL', shell); on('TWO', two); on('BOWS', bows);
  if (map) uniforms.uMap = { value: map };
  if (mapN) uniforms.uMapN = { value: mapN };
  if (opens) uniforms.uOpen = opens;
  if (shell) { uniforms.uLift = { value: shell.lift }; uniforms.uLayer = { value: shell.layer }; }
  return new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, defines, uniforms, side: two ? DoubleSide : FrontSide, transparent: Boolean(shell) || alpha < 1, depthWrite: !shell });
}

/** Satin brass: the studio's three softboxes, drawn where the reflection finds them. */
export function brass() {
  return new ShaderMaterial({ uniforms: { ...shared }, vertexShader: /* glsl */`varying vec3 vN, vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`uniform float uNight; uniform vec2 uPointer; varying vec3 vN, vW;
    float box(vec3 r, vec3 d, float a, float b) { return smoothstep(a, b, dot(r, normalize(d))); }
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, n);
      float up = r.y * .5 + .5;
      vec3 room = mix(vec3(.34, .19, .06), vec3(.80, .55, .24), smoothstep(.05, .75, up));
      room = mix(room, vec3(.94, .74, .42), smoothstep(.72, 1., up));
      room += vec3(1., .86, .56) * box(r, vec3(-.55 + uPointer.x * .25, .75 + uPointer.y * .2, .6), .80, .985) * .85;
      room += vec3(.9, .72, .45) * box(r, vec3(.8, .35, .5), .86, .99) * .35;
      room *= 1. - .45 * box(r, vec3(0., -.25, 1.), .72, .98);
      float f = pow(1. - max(dot(n, v), 0.), 4.);
      vec3 c = room * mix(.92, 1.1, f) * mix(.72, 1.05, n.y * .5 + .5);
      gl_FragColor = vec4(mix(c, c * vec3(.74, .74, .92), uNight), 1.);
    }` });
}
