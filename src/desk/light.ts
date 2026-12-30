import { ShaderMaterial, Vector3, type Texture } from "three";
import { shared } from "./meranto/felt.js";

/** The light of the room and the arithmetic of time, shared by both ends of the desk. */
export const SUN = new Vector3(-6.2, 5.6, -3.4).normalize();
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const smoother = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** Where `t` stands between a and b, eased. */
export const span = (t: number, a: number, b: number, ease = smooth) => ease(clamp((t - a) / (b - a)));

export const LIGHT = /* glsl */ `
uniform float uNight;
vec3 lit(sampler2D day, sampler2D night, vec2 uv) {
  vec3 d = pow(texture2D(day, uv).rgb, vec3(2.2)) * 4., n = pow(texture2D(night, uv).rgb, vec3(2.2)) * 4. * 1.5;
  return mix(d, n, uNight);
}
vec3 develop(vec3 c) {
  c = mix(c, vec3(.72) + .28 * (1. - exp(-(c - .72) / .28)), step(.72, c));
  return pow(max(c, 0.), vec3(1. / 2.2));
}`;
export const BASIC = /* glsl */ `varying vec2 vUv; varying vec3 vN, vW; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export type U = Record<string, { value: unknown }>;
export const uNight = shared.uNight as { value: number };
export const mat = (uniforms: U, fragmentShader: string, more: object = {}, vertexShader = BASIC) => new ShaderMaterial({ uniforms: { uNight, ...uniforms }, vertexShader, fragmentShader, ...more });

export function baked(color: Texture, day: Texture, night: Texture, finish: "matte" | "gloss" | "metal", seam = 0) {
  return mat({ uMap: { value: color }, uDay: { value: day }, uDark: { value: night }, uSun: { value: SUN } }, /* glsl */ `
  uniform sampler2D uMap, uDay, uDark; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN, vW; ${LIGHT}
  void main() {
    vec3 l = lit(uDay, uDark, vUv), c = pow(texture2D(uMap, vUv).rgb, vec3(2.2));
    ${finish === "matte" ? "" : /* glsl */ `
    vec3 n = normalize(vN), v = normalize(cameraPosition - vW), r = reflect(-v, n); float lum = dot(l, vec3(.3, .6, .1));
    vec3 key = mix(uSun, normalize(vec3(-.5, .7, -.45)), uNight);
    float glint = smoothstep(.86, .985, dot(r, key)), room = smoothstep(-.1, 1., r.y), edge = pow(1. - max(dot(n, v), 0.), 4.);`}
    ${finish === "metal" ? "l *= .35 + 1.5 * room * room + 3. * glint;" : ""}
    ${seam ? /* glsl */ `l = mix(mix(vec3(.50, .47, .46), vec3(.075, .085, .14), uNight), l, smoothstep(.0, 2.2, abs(vW.x - ${seam.toFixed(1)})));` : ""}
    c *= l;
    ${finish === "gloss" ? "c += lum * (.30 * glint + .10 * edge * room);" : ""}
    gl_FragColor = vec4(develop(c), 1.);
  }`);
}
