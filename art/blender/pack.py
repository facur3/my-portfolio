"""Bakes to what the page downloads. python pack.py bake/ ../../public/desk   (and bake-town/ ../../public/desk/town)
Meshes: quantized, delta-coded and gzipped, read by the browser's own DecompressionStream (format shared with Meranto's site).
Light: irradiance without colour, stored as (L / 4)^(1/2.2) so day and night can cross-fade over the same colour map."""
import sys, os, json, struct, gzip
import numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)

def read(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); data = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; t = CT[a['componentType']]; c = NC[a['type']]; bv = j['bufferViews'][a['bufferView']]; v = np.frombuffer(data, t, a['count'] * c, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
        return v / np.iinfo(t).max if a.get('normalized') else v
    for nd in j['nodes']:
        for p in j['meshes'][nd['mesh']]['primitives']: yield nd['name'], p, acc
def tuck(p):
    """Screws and plugs whose tips came through the outer wall of the tray go back inside it."""
    p = p.copy(); c, k = np.cos(.12), np.sin(.12); x, y = p[:, 0] + 4.45, -p[:, 2] - 1.65; lx, ly = x * c + y * k, y * c - x * k
    m = (p[:, 1] > .02) & (p[:, 1] < .6) & (abs(lx) < 1.65) & (abs(ly) < 1.2) & ((abs(lx) > 1.287) | (abs(ly) > .862)); lx, ly = np.clip(lx, -1.27, 1.27), np.clip(ly, -.845, .845)
    p[m, 0] = (lx * c - ly * k)[m] - 4.45; p[m, 2] = -(lx * k + ly * c)[m] - 1.65; return p
def pack(path, name):
    blob, head = bytearray(), []; parts = {}
    def put(a):
        a = np.ascontiguousarray(a); off = len(blob)
        for k in range(a.shape[1]):
            d = np.diff(a[:, k].astype(np.int64), prepend=0)
            if a.dtype.itemsize == 2: u = (d & 0xffff).astype(np.uint16); blob.extend((u & 255).astype(np.uint8).tobytes()); blob.extend((u >> 8).astype(np.uint8).tobytes())
            else: blob.extend((d & 255).astype(np.uint8).tobytes())
        return off
    for nm, p, acc in read(path):                                   # one part per node, its material primitives merged
        A = p['attributes']; e = parts.setdefault(nm, dict(pos=[], nrm=[], uv=[], day=[], idx=[], n=0)); pos = acc(A['POSITION'])
        e['pos'].append(tuck(pos) if name == 'desk' else pos); e['nrm'].append(acc(A['NORMAL'])); e['idx'].append(acc(p['indices']).ravel().astype(np.int64) + e['n']); e['n'] += len(pos)
        if 'TEXCOORD_0' in A: e['uv'].append(acc(A['TEXCOORD_0']) * (1, -1) + (0, 1))   # glTF counts v from the top
        if '_DAY' in A: e['day'].append(acc(A['_DAY'])[:, :3])
    for nm, e in parts.items():
        idx = np.concatenate(e['idx']); tri = idx.reshape(-1, 3)
        for c, at in enumerate(range(0, len(tri), 20000)):          # pieces that fit 16-bit indices
            ids = tri[at:at + 20000].ravel(); u, first = np.unique(ids, return_index=True); perm = u[np.argsort(first)]; order = np.empty(e['n'], np.int64); order[perm] = np.arange(len(perm)); ii = order[ids]
            pos, nrm = (np.concatenate(e[k])[perm] for k in ('pos', 'nrm')); lo, hi = pos.min(0), pos.max(0); s = np.maximum(hi - lo, 1e-6) / 65535; assert len(perm) < 65536
            h = dict(name=nm if c == 0 else f'{nm}.{c}', n=len(perm), i=len(ii), lo=[round(float(x), 6) for x in lo], s=[float('%.6g' % x) for x in s], t=[0, 0, 0], r=[0, 0, 0, 1])
            h['pos'] = put(np.round((pos - lo) / s).astype(np.uint16)); h['nrm'] = put(np.round(nrm * 127).astype(np.int8)); h['idx'] = put(ii.astype(np.uint16)[:, None])
            if e['uv']: h['uv'] = put(np.round(np.clip(np.concatenate(e['uv'])[perm], 0, 1) * 65535).astype(np.uint16))
            if e['day']: h['day'] = put(np.round(srgb(np.concatenate(e['day'])[perm]) * 255).astype(np.uint8))
            head.append(h)
    hb = json.dumps(head, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); z = gzip.compress(struct.pack('<I', len(hb)) + hb + bytes(blob), 9, mtime=0); open(f'{out}/{name}.bin', 'wb').write(z)
    print(name, [h['name'] for h in head], sum(h['i'] for h in head) // 3, 'tris', len(z) // 1024, 'KB')
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
def fill(a):
    """Colour outside the islands, so mip levels never bleed black."""
    m = cv2.erode((a.sum(-1) > 1e-5).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32); lv = [(a * m[..., None], m)]
    if m.min() > 0: return a
    while min(lv[-1][0].shape[:2]) > 2: x, w = lv[-1]; lv.append((cv2.resize(x, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA), cv2.resize(w, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)))
    x, w = lv[-1]; f = x / np.maximum(w, 1e-4)[..., None]
    for x, w in lv[-2::-1]: up = cv2.resize(f, (x.shape[1], x.shape[0]), interpolation=cv2.INTER_LINEAR); f = x + up * (1 - np.clip(w, 0, 1)[..., None])
    return f
def save(name, a, sizes, q):
    im = Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8))
    for tag, k in sizes: f = f'{out}/{name}{tag}.webp'; im.resize((im.width // k, im.height // k), Image.LANCZOS).save(f, quality=q, method=6); print(f, im.width // k, os.path.getsize(f) // 1024, 'KB')
def calm(a, size=5, by=.10):
    """Fireflies: a texel far from the median of its neighbours takes the median."""
    for _ in range(3): m = np.stack([cv2.medianBlur(a[..., c].copy(), size) for c in range(3)], -1); a = np.where((np.abs(a - m) > by * m + .002).any(-1, keepdims=True), m, a)
    return a
load = lambda n: np.load(f'{src}/{n}.npy').astype(np.float32)
have = lambda n: os.path.exists(f'{src}/{n}')
pack(f'{src}/desk.glb', 'desk')
if have('pencil.glb'): pack(f'{src}/pencil.glb', 'pencil')
for k in ('props', 'desk'): save(f'{k}-color', srgb(fill(load(f'{k}-color'))), (('', 1), ('-s', 2)), 78)
for scheme in ('day', 'night'):
    for k in ('props', 'desk', 'page_l', 'page_r', 'calendar'):
        if not have(f'{k}-{scheme}.npy'): continue
        a = np.clip(fill(load(f'{k}-{scheme}')), 0, 8); a = a if scheme == 'day' else calm(a.astype(np.float32)) if k == 'desk' else calm(a.astype(np.float32), 3, .35); print(k, scheme, 'light p50 %.2f p99 %.2f' % tuple(np.percentile(a, (50, 99)))); e = (a / 4) ** (1 / 2.2)
        e = cv2.bilateralFilter(np.clip(e, 0, 1.2).astype(np.float32), 9, .07, 3.5) if k != 'props' else cv2.bilateralFilter(np.clip(e, 0, 1.2).astype(np.float32), 5, .06, 1.6); save(f'{k}-{scheme}', e, (('', 1),), 82 if k == 'props' else 86)
