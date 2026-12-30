"""Materials, primitives and light shared by every scene. Blender as a module: pip install bpy==5.3.1 (Python 3.13).
One unit is 10 cm. x right, y away from the reader, z up; the desk top is z = 0."""
import math, random
import bpy, numpy as np
from mathutils import Vector, Matrix, Euler

HEX = dict(paper='#F1EDE2', page='#F6F2E6', ink='#1E2F6E', cover='#1D3A7E', web='#5F7FC4', wood='#A97F58', wood2='#7C573A', enamel='#F2F0E9', navy='#1B2C62', steel='#A9ADB0',
           brass='#C9973F', yellow='#E9B93A', red='#C8402F', green='#5E8052', leaf='#54754A', graphite='#3A3B3F', plastic='#D9D4C6', keys='#F0ECE0', dark='#2A2C33', coffee='#2C1709',
           clay='#B9694A', soil='#3A2A20', crystal='#5FA8A0', kraft='#C9A878', rubber='#D98A84', aluminium='#C9CBCC', orange='#DE7A34', sky='#7FA6D6', wall='#DAD6CA')

def lin(h):
    h = HEX.get(h, h).lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'Standard'; random.seed(7); MATS.clear(); return s

MATS = {}
class Nodes:
    """A few lines of node plumbing."""
    def __init__(s, m): s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']
    def add(s, kind, **k):
        n = s.t.nodes.new('ShaderNode' + kind)
        for a, v in k.items():
            if a in n.inputs: n.inputs[a].default_value = v
            else: setattr(n, a, v)
        return n
    def to(s, a, b): s.t.links.new(a, b)
    def mix(s, f, a, b):
        n = s.add('Mix'); n.data_type = 'RGBA'
        for i, v in ((0, f), (6, a), (7, b)):
            if hasattr(v, 'is_linked'): s.to(v, n.inputs[i])
            else: n.inputs[i].default_value = v if i == 0 else (*v, 1)
        return n.outputs[2]
    def ramp(s, v, lo, hi):
        n = s.add('MapRange'); n.inputs[1].default_value = lo; n.inputs[2].default_value = hi; s.to(v, n.inputs[0]); return n.outputs[0]
    def coord(s, scale=(1, 1, 1)):
        c = s.add('TexCoord'); m = s.add('Mapping'); m.inputs['Scale'].default_value = scale; s.to(c.outputs['Object'], m.inputs[0]); return m.outputs[0]
    def noise(s, scale, detail=5, vec=None, dist=0):
        n = s.add('TexNoise', Scale=scale, Detail=detail, Distortion=dist); s.to(vec or s.coord(), n.inputs['Vector']); return n.outputs[0]

def material(name, color=None, kind='matte', rough=.7, tex=None, emit=0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = Nodes(m); c = lin(color); m['kind'] = kind
    n.b.inputs['Base Color'].default_value = (*c, 1); n.b.inputs['Roughness'].default_value = rough
    n.b.inputs['Metallic'].default_value = 1 if kind == 'metal' else 0
    if emit: n.b.inputs['Emission Color'].default_value = (*c, 1); n.b.inputs['Emission Strength'].default_value = emit
    if tex == 'grain':                                    # card, plaster, anything pressed: two scales of mottle
        a = n.mix(n.ramp(n.noise(3), .3, .7), [x * .93 for x in c], [min(1, x * 1.05) for x in c]); n.to(n.mix(n.ramp(n.noise(60), .3, .8), [x * .95 for x in c], a), n.b.inputs['Base Color'])
    if tex == 'web':                                      # papel araña: the blue web-printed paper that covers Argentine school notebooks
        w = n.noise(2.2, 3); sep = n.add('VectorMath', operation='MULTIPLY_ADD'); sep.inputs[1].default_value = (.35,) * 3; n.to(w, sep.inputs[0]); n.to(n.coord(), sep.inputs[2]); mask = None
        col = [x * 1.0 for x in c]; last = None
        for sc, wd in ((5.5, .035), (12, .03)):
            v = n.add('TexVoronoi', Scale=sc); v.feature = 'DISTANCE_TO_EDGE'; n.to(sep.outputs[0], v.inputs['Vector']); f = n.ramp(v.outputs[0], wd, 0)
            last = n.mix(f, last if last else col, lin('web') if sc < 6 else [x * .55 + y * .45 for x, y in zip(c, lin('web'))])
        n.to(last, n.b.inputs['Base Color'])
    if tex == 'wood':                                     # planks along x, each with its own tone and drift, plus years of use
        v = n.coord(); br = n.add('TexBrick', Scale=1); br.offset = .37; br.inputs['Brick Width'].default_value = 40; br.inputs['Row Height'].default_value = 2.3; br.inputs['Mortar Size'].default_value = .012; br.inputs['Mortar'].default_value = (.04, .02, .01, 1)
        br.inputs['Color1'].default_value = (.35, .35, .35, 1); br.inputs['Color2'].default_value = (.75, .75, .75, 1); n.to(v, br.inputs['Vector'])
        st = n.coord((.16, 3.2, 1)); add = n.add('VectorMath', operation='ADD'); n.to(st, add.inputs[0]); mul = n.add('VectorMath', operation='SCALE'); mul.inputs['Scale'].default_value = 13; n.to(br.outputs[0], mul.inputs[0]); n.to(mul.outputs[0], add.inputs[1])
        g = n.noise(1.6, 7, add.outputs[0], 1.1); fine = n.noise(9, 4, n.coord((.12, 6, 1)), .3); d = lin('wood2')
        a = n.mix(n.ramp(g, .36, .66), d, c); a = n.mix(n.ramp(fine, .42, .62), [x * .72 for x in c], a); mm = n.add('Mix'); mm.data_type = 'RGBA'; mm.blend_type = 'MULTIPLY'; mm.inputs[0].default_value = .55; n.to(a, mm.inputs[6])
        tone = n.mix(n.ramp(br.outputs[0], .2, .8), (.62, .60, .58), (1.12, 1.1, 1.06)); n.to(tone, mm.inputs[7]); out = mm.outputs[2]
        out = n.mix(br.outputs[1], out, (.07, .035, .018)); n.to(n.mix(n.ramp(n.noise(.55, 3), .56, .74), out, [x * .60 for x in d]), n.b.inputs['Base Color'])
    if tex == 'small-wood':
        g = n.noise(3, 5, n.coord((.5, 5, 5)), .6); n.to(n.mix(n.ramp(g, .35, .65), [x * .72 for x in c], c), n.b.inputs['Base Color'])
    if tex == 'edges':                                    # the fore edge of a block of pages
        w = n.add('TexWave', Scale=11); w.bands_direction = 'Z'; w.inputs['Distortion'].default_value = 1.5; n.to(n.coord(), w.inputs['Vector']); n.to(n.mix(w.outputs[1], [x * .70 for x in c], c), n.b.inputs['Base Color'])
    MATS[name] = m; return m
M = material

def obj(name, me, mat=None):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def mesh(name, V, F, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update(); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); return obj(name, me, mat)
def grid(nu, nv, wrap=False): return [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu if wrap else nu - 1)]
def bake_mods(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def place(o, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    m = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((s, s, s) if not hasattr(s, '__len__') else s))
    for x in (o if isinstance(o, (list, tuple)) else [o]): x.data.transform(m)
    return o
def box(size, mat, r=.02, seg=3, loc=(0, 0, 0), rot=(0, 0, 0), corner=0):
    """A box standing on z=0. `corner` rounds its plan, `r` every edge."""
    w, d, h = size; k = min(corner, w / 2 - 1e-3, d / 2 - 1e-3)
    if k > 0: P = [(cx * (w / 2 - k) + k * math.cos(a), cy * (d / 2 - k) + k * math.sin(a)) for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + t * 90 / 6) for t in range(7)]]
    else: P = [(w / 2, d / 2), (-w / 2, d / 2), (-w / 2, -d / 2), (w / 2, -d / 2)]
    return prism(P, h, mat, r, seg, loc, rot)
def prism(P, h, mat, r=0, seg=2, loc=(0, 0, 0), rot=(0, 0, 0)):
    n = len(P); V = [(x, y, 0) for x, y in P] + [(x, y, h) for x, y in P]; F = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh('prism', V, F, mat, False)
    if r: b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40); bake_mods(o)
    flat(o); return place(o, loc, rot)
def flat(o, angle=35):
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.set_sharp_from_angle(angle=math.radians(angle)); return o
def lathe(prof, mat, seg=48, loc=(0, 0, 0), rot=(0, 0, 0)):
    V = [(r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z) for r, z in prof for k in range(seg)]
    return place(flat(mesh('lathe', V, grid(seg, len(prof), True), mat), 50), loc, rot)
def tube(path, radius, mat, seg=10, flatk=1, closed=False):
    p = np.asarray(path, float); n = len(p); r = np.broadcast_to(np.asarray(radius, float), (n,)); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9
    nr = np.cross(t[0], (0, 0, 1.) if abs(t[0][2]) < .9 else (0, 1., 0)); nr /= np.linalg.norm(nr); V = []
    for i in range(n):
        nr = nr - t[i] * nr.dot(t[i]); nr /= np.linalg.norm(nr) + 1e-9; b = np.cross(t[i], nr); V += [p[i] + r[i] * (math.cos(a) * nr + math.sin(a) * flatk * b) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    return flat(mesh('tube', V, grid(seg, n, True) + [tuple(range(seg))[::-1], tuple((n - 1) * seg + k for k in range(seg))], mat), 60)
def sheet(w, h, mat, curl=.05, loc=(0, 0, 0), rot=0, n=10, seed=0):
    """A loose piece of paper with a little life in it."""
    rng = np.random.default_rng(seed); a, b, c = rng.uniform(-1, 1, 3); V = []
    for j in range(n):
        for i in range(n): x, y = i / (n - 1) - .5, j / (n - 1) - .5; V.append((x * w, y * h, max(.004, curl * ((x * a + y * b) ** 2 * 2.4 + .4 * abs(x * y * c)))))
    return place(mesh('sheet', V, grid(n, n), mat), loc, (0, 0, rot))
def text(s, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), depth=0, font=None, align='CENTER', spacing=1, bevel=0):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER' if not depth else 'BOTTOM_BASELINE'; cu.extrude = depth; cu.space_character = spacing; cu.bevel_depth = bevel; cu.resolution_u = 6
    if font: cu.font = font
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); return place(flat(obj('text', me, mat)), loc, rot)
def join(objs, name):
    objs = [o for o in objs if o]; bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name; return o

def aim(o, loc, target): o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def light(kind, loc, target, power, color=(1, 1, 1), size=1, name='l'):
    l = bpy.data.lights.new(name, kind); l.energy = power; l.color = color
    if kind == 'AREA': l.shape = 'DISK'; l.size = size
    if kind == 'SUN': l.angle = size
    if kind == 'SPOT': l.spot_size = size; l.spot_blend = .8; l.shadow_soft_size = .35
    if kind == 'POINT': l.shadow_soft_size = size
    o = bpy.data.objects.new(name, l); bpy.context.scene.collection.objects.link(o); return aim(o, loc, target)
def world(color, k):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*color, 1); b.inputs[1].default_value = k
def camera(loc, target, fov=30, ortho=0):
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov)
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); aim(o, loc, target); bpy.context.scene.camera = o; return o
def render(path, w, h, samples=48):
    s = bpy.context.scene; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.samples = samples; s.render.filepath = path; s.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)
