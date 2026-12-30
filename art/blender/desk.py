"""The desk of «From paper to products». python desk.py preview out.png [w h samples] | bake out/ | geometry out/"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *

DESK = (-9, -5.2, 17, 7.8)                            # x0 y0 x1 y1 of the top; its UV is this rectangle
def build():
    x0, y0, x1, y1 = DESK; d = mesh('desk', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], M('wood', 'wood', rough=.55, tex='wood')); uv = d.data.uv_layers.new(name='UVMap')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    P = []; add = lambda parts, loc, rot=0, s=1: P.extend(place(parts, loc, (0, 0, rot), s))
    add(notebook(), (0, 0, 0)); pl, pr = page(-1), page(1)
    add(mug(), (3.35, 1.65, 0), -.7, 1.12); add(calculator(), (3.55, -.55, 0), -.16)
    lp, sc = laptop(); place(lp + [sc], (-.35, 3.75, 0), (0, 0, .07)); P += lp
    add(rule(), (-4.75, -1.55, 0), 1.25); add(tray(), (-4.45, 1.65, 0), .12); add(lamp(), (-3.55, 4.35, 0), -.15, 1.15)
    add(papers(), (5.55, 2.55, 0), -.25); add(crystal(), (5.75, 2.75, .10), .4, .95); add(spike(), (4.55, 4.0, 0), .3, 1.1); add(boat(), (2.55, 3.05, 0), .55, .72)
    add(plant(), (7.3, 5.0, 0), 0, 1.15); add(sticky(), (-2.95, -2.35, 0), .22); add(eraser(), (2.75, -2.0, 0), .6); add(clips(), (-3.35, .05, 0))
    P.append(box((3.75, 1.75, .06), M('cal-board', 'kraft', tex='grain'), .012, 2, (10.0, -1.0, 0), corner=.05)); cal = mesh('calendar', [(8.2, -1.8, .064), (11.8, -1.8, .064), (11.8, -.2, .064), (8.2, -.2, .064)], [(0, 1, 2, 3)], M('page', 'page', rough=.9)); uv = cal.data.uv_layers.new(name='UVMap')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    return dict(calendar=cal, desk=d, page_l=pl, page_r=pr, screen=sc, props=P)
def day():
    world((.80, .87, 1.0), .42); light('SUN', (0, 0, 0), (6.2, -3.4, -5.6), 5.6, (1, .86, .66), math.radians(1.6), 'sun'); light('AREA', (-9, 6, 7), (0, 0, 0), 520, (.86, .92, 1), 6, 'sky'); fr = M('frame', 'enamel'); hide = []
    # the windows: bars, walls and the leaves outside, laid out in desk coordinates and lifted 7 units along the sun, so their shadows land as drawn
    m = Matrix.Translation(Vector((-6.2, 3.4, 5.6)) * 1.25) @ Matrix.Rotation(math.radians(-27), 4, 'Z'); bar = lambda u0, u1, v0=-14, v1=14: hide.append(box((u1 - u0, v1 - v0, .04), fr, 0, 1, ((u0 + u1) / 2, (v0 + v1) / 2, 0)))
    for u in ((-40, -5.7), (-2.1, -1.76), (1.75, 2.09), (5.3, 6.5), (9.7, 10.04), (13.9, 40)): bar(*u)
    for v in (-4.9, -1.75, 1.4, 4.55, 7.7): bar(-6, 14, v, v + .27)
    R = random.Random(12)
    for i in range(60):
        a = R.uniform(0, 6.3); x, y = (3.4 if i % 3 else 11.6) + R.gauss(0, 1.3), 2.9 + R.gauss(0, 1.5); hide.append(place(mesh('l', [(0, 0, 0), (.22, .32, 0), (0, 1.0, 0), (-.22, .32, 0)], [(0, 1, 2, 3)], fr), (x, y, -.6), (0, 0, a), R.uniform(.5, .95)))
    for o in hide: o.matrix_world = m; o.visible_camera = o.visible_glossy = False; o.visible_diffuse = False
    return hide
def night():
    world((.20, .28, .58), .17); light('SPOT', (-2.42, 3.55, 2.95), (.7, .2, 0), 1500, (1, .69, .36), math.radians(118), 'bulb'); light('AREA', (-9, 6, 7), (0, 0, 0), 110, (.45, .6, 1), 6, 'moon'); light('SPOT', (12.8, 4.2, 5.2), (10.9, .1, 0), 900, (1, .74, .45), math.radians(76), 'far'); light('AREA', (-.4, 4.2, 1.3), (0, 0, .2), 14, (.7, .83, 1), 1.6, 'laptop'); return []
HERO = dict(loc=(.9, -8.3, 9.6), target=(.45, .42, 0), fov=31)

def image(name, w, h):
    im = bpy.data.images.new(name, w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; return im
def shoot(o, im, passes, samples):
    """Cycles writes one pass of `o` in its UV space."""
    for sl in o.material_slots:
        t = sl.material.node_tree; n = t.nodes.get('bake') or t.nodes.new('ShaderNodeTexImage'); n.name = 'bake'; n.image = im; t.nodes.active = n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.context.scene.cycles.samples = samples
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=6, use_clear=True)
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].copy()
def unwrap(o):
    """Drops what faces the table, then gives every remaining face its own place in the atlas."""
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.z < -.95 and f.calc_center_median().z < .1], context='FACES'); b.to_mesh(o.data); b.free()
    for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)
    o.data.uv_layers.new(name='UVMap'); bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0006, area_weight=.2); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0006); bpy.ops.object.mode_set(mode='OBJECT')
def paint(o):
    """Flat colour per corner for what moves (it is lit in the page)."""
    a = o.data.color_attributes.new('_DAY', 'FLOAT_COLOR', 'CORNER'); c = [tuple(m.material.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value) for m in o.material_slots]
    for p in o.data.polygons:
        for i in p.loop_indices: a.data[i].color = c[p.material_index]
def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_materials='PLACEHOLDER', export_attributes=True, export_apply=False)

def bake_all(O, out, q, size, day, night, keep):
    """Colour once, light by day and by night, then one mesh per finish, all on the same atlas."""
    os.makedirs(out, exist_ok=True); props = join(O['props'], 'props'); unwrap(props); O['props'] = props
    for m in bpy.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0
    for k in ('props', 'desk'): w, h = size[k]; np.save(f'{out}/{k}-color.npy', shoot(O[k], image(k + 'c', int(w * 2 * q), int(h * 2 * q)), {'COLOR'}, 4).astype(np.float16)); print('color', k, flush=True)
    for scheme, setup in (('day', day), ('night', night)):
        for o in list(bpy.data.objects):
            if o.type == 'LIGHT' or o.visible_diffuse is False: bpy.data.objects.remove(o)
        setup()
        for k, (w, h) in size.items(): np.save(f'{out}/{k}-{scheme}.npy', shoot(O[k], image(k + scheme, int(w * q), int(h * q)), {'DIRECT', 'INDIRECT'}, max(27, int(64 * q))).astype(np.float16)); print(scheme, k, flush=True)
    kinds = {}; bpy.ops.object.select_all(action='DESELECT'); props.select_set(True); bpy.context.view_layer.objects.active = props; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT')
    for o in list(bpy.context.selected_objects): kinds.setdefault(o.material_slots[o.data.polygons[0].material_index].material['kind'], []).append(o)
    done = [join(v, k) for k, v in kinds.items()]; export(f'{out}/desk.glb', done + [O[k] for k in keep]); print('done', flush=True)

if __name__ == '__main__':
    mode, out = sys.argv[1], sys.argv[2]; s = reset(); O = build()
    if mode in ('preview', 'preview-night'):
        w, h, n = [int(v) for v in sys.argv[3:6]] if len(sys.argv) > 5 else (960, 600, 24); (night if 'night' in mode else day)(); place(pencil(), (.35, -1.15, .36), (0, 0, .5)); camera(**HERO) if 'far' not in sys.argv else camera((11, -7, 8.5), (11, .3, 0), 34); render(out, w, h, n)
    if mode == 'bake':
        bake_all(O, out, float(sys.argv[3]) if len(sys.argv) > 3 else 1, dict(props=(2048, 2048), desk=(2048, 1024), page_l=(384, 512), page_r=(384, 512), calendar=(256, 128)), day, night, ('desk', 'page_l', 'page_r', 'screen', 'calendar'))
        pn = join(pencil(), 'pencil'); paint(pn); export(f'{out}/pencil.glb', [pn])
