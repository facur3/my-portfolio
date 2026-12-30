// From Meranto’s own site (site/experience, same author), reused as is so the purse is the real one.
import { BufferAttribute, BufferGeometry, Mesh, Texture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace } from 'three';

/** Reads a mesh pack (blender/pack.py): gzip by the browser, planes and deltas undone here, no decoder library. */
export async function loadPack(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const bytes = await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new DataView(bytes).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)));
  const data = new Uint8Array(bytes, 4 + size), out = {};
  const wide = (at, n, c) => {
    const a = new Uint16Array(n * c);
    for (let k = 0; k < c; k++) { let v = 0; const o = at + k * n * 2; for (let i = 0; i < n; i++) { v = (v + data[o + i] + (data[o + n + i] << 8)) & 65535; a[i * c + k] = v; } }
    return a;
  };
  const narrow = (at, n, c, Kind) => {
    const a = new Kind(n * c);
    for (let k = 0; k < c; k++) { let v = 0; const o = at + k * n; for (let i = 0; i < n; i++) { v = (v + data[o + i]) & 255; a[i * c + k] = v; } }
    return a;
  };
  for (const h of head) {
    const g = new BufferGeometry(), place = at => {
      const q = wide(at, h.n, 3), p = new Float32Array(h.n * 3);
      for (let i = 0; i < p.length; i++) p[i] = q[i] * h.s[i % 3] + h.lo[i % 3];
      return new BufferAttribute(p, 3);
    };
    g.setAttribute('position', place(h.pos));
    g.setAttribute('normal', new BufferAttribute(narrow(h.nrm, h.n, 3, Int8Array), 3, true));
    g.setIndex(new BufferAttribute(wide(h.idx, h.i, 1), 1));
    if ('uv' in h) g.setAttribute('uv', new BufferAttribute(wide(h.uv, h.n, 2), 2, true));
    if ('day' in h) g.setAttribute('aDay', new BufferAttribute(narrow(h.day, h.n, 3, Uint8Array), 3, true));
    if ('night' in h) g.setAttribute('aNight', new BufferAttribute(narrow(h.night, h.n, 3, Uint8Array), 3, true));
    if ('pos2' in h) { g.setAttribute('aPos2', place(h.pos2)); g.setAttribute('aNrm2', new BufferAttribute(narrow(h.nrm2, h.n, 3, Int8Array), 3, true)); }
    const mesh = new Mesh(g); mesh.name = h.name; mesh.position.fromArray(h.t); mesh.quaternion.fromArray(h.r);
    out[h.name] = mesh;
  }
  return out;
}

/** A texture decoded off the main thread. The page works in display values (the light is baked), so nothing is converted. */
export async function loadTexture(url, { repeat = 0, aniso = 4, flip = false } = {}) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  const image = await createImageBitmap(await answer.blob(), { imageOrientation: flip ? 'flipY' : 'from-image', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new Texture(image); t.flipY = false; t.colorSpace = NoColorSpace; t.anisotropy = aniso;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  if (repeat) t.wrapS = t.wrapT = 1000;
  t.needsUpdate = true;
  return t;
}
