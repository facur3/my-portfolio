"""Everything on the desk. Each function models one object around the origin and returns its parts."""
from kit import *

PAGE_W, PAGE_H, THICK = 2.25, 3.1, .20
def page_z(x):
    """Height of the open page at x from the gutter: it dives into the binding and swells a little."""
    return .085 + THICK * (1 - math.exp(-x / .11)) + .045 * math.sin(math.pi * min(1, x / PAGE_W)) - .02
def page(side, lift=0):
    n = 48; xs = [PAGE_W * (i / (n - 1)) ** 1.5 for i in range(n)]; V = [(side * x, y, page_z(x) + lift) for y in (-PAGE_H / 2, PAGE_H / 2) for x in xs]
    F = grid(n, 2) if side > 0 else [f[::-1] for f in grid(n, 2)]; o = mesh('page_r' if side > 0 else 'page_l', V, F, M('page', 'page', rough=.9)); uv = o.data.uv_layers.new(name='UVMap')
    for lp in o.data.loops: v = o.data.vertices[lp.vertex_index].co; uv.data[lp.index].uv = ((v.x / PAGE_W) if side > 0 else 1 + v.x / PAGE_W, v.y / PAGE_H + .5)
    return o
def notebook():
    web, edge = M('araña', 'cover', rough=.6, tex='web'), M('edges', 'paper', rough=.9, tex='edges'); out = []
    for s in (-1, 1):
        out.append(box((PAGE_W + .10, PAGE_H + .20, .055), web, .018, 3, (s * (PAGE_W / 2 + .09), 0, .0), corner=.06))
        n = 48; xs = [PAGE_W * (i / (n - 1)) ** 1.5 for i in range(n)]
        for y in (-PAGE_H / 2, PAGE_H / 2): out.append(mesh('skirt', [(s * x, y, z) for x in xs for z in (.05, page_z(x) - .002)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::1 if (y < 0) == (s > 0) else -1] for i in range(n - 1)], edge))
        x = s * PAGE_W; z = page_z(PAGE_W) - .002; out.append(mesh('fore', [(x, -PAGE_H / 2, .05), (x, PAGE_H / 2, .05), (x, PAGE_H / 2, z), (x, -PAGE_H / 2, z)], [(0, 1, 2, 3)[::s]], edge))
    out.append(box((.24, PAGE_H + .2, .05), M('spine', 'navy', rough=.7), .015))
    P = [(.03, 1.45, .13), (.035, -.6, .125), (.05, -1.4, .14), (.10, -1.62, .10), (.18, -1.85, .03), (.30, -2.2, .012), (.36, -2.5, .012)]
    out.append(ribbon(P, .055, M('ribbon', 'red', rough=.6))); return out
def ribbon(P, w, mat):
    P = np.array(P); t = np.linspace(0, len(P) - 1, 40); Q = np.array([[np.interp(k, range(len(P)), P[:, c]) for c in range(3)] for k in t]); return mesh('ribbon', [q + np.array([s * w, 0, 0]) for q in Q for s in (-1, 1)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[::-1] for i in range(39)], mat)

def mug():
    e, nv = M('enamel', 'enamel', 'gloss', .25), M('rim', 'navy', 'gloss', .3); r, h = .43, .88
    body = lathe([(0, .0), (r - .05, .0), (r - .01, .03), (r, .08), (r, h - .03)], e, 64); rim = lathe([(r, h - .035), (r + .018, h - .03), (r + .022, h), (r + .005, h + .016), (r - .02, h + .01), (r - .03, h - .02)], nv, 64)
    inner = lathe([(r - .03, h - .02), (r - .03, h - .2)], e, 64); cof = lathe([(r - .03, h - .19), (r - .06, h - .195), (.0, h - .195)], M('coffee', 'coffee', 'gloss', .1), 64)
    a = np.linspace(-1.25, 1.25, 22); hd = tube([(r - .02 + .30 * math.cos(t) ** .8 if math.cos(t) > 0 else r, 0, h / 2 + .29 * math.sin(t) / math.sin(1.25)) for t in a], .05, nv, 12, 1.5); return [body, rim, inner, cof, hd]

def calculator():
    b, d, k = M('calc', 'plastic', 'gloss', .5, 'grain'), M('calc-dark', 'dark', 'gloss', .35), M('key', 'keys', 'gloss', .45); num = M('legend', 'graphite')
    out = [box((1.36, 2.02, .20), b, .05, 4, corner=.12), box((1.14, .42, .02), d, .008, 2, (0, .70, .198), corner=.05), box((1.02, .30, .006), M('lcd', '#A9B59B', 'gloss', .3), 0, 1, (0, .70, .217)), text('1,260.00', .20, num, (.47, .70, .2245), align='RIGHT')]
    out += [box((.30, .06, .004), M('solar', '#3B2A2A', 'gloss', .2), 0, 1, (-.34, .955, .199))]
    rows = ['C%/÷', '789×', '456−', '123+', '0.±=']
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            x, y = -.42 + i * .28, .30 - j * .265; m = M('key-op', 'navy', 'gloss', .4) if i == 3 else k
            if c == '=': m = M('key-eq', 'red', 'gloss', .4)
            if c == 'C': m = M('key-c', 'yellow', 'gloss', .4)
            out += [box((.215, .195, .075), m, .022, 3, (x, y, .185), corner=.045), text(c, .11, M('legend-w', 'enamel') if i == 3 else num, (x, y, .2615))]
    return out

def laptop(angle=104):
    al, dk = M('alu', 'aluminium', 'gloss', .45), M('kb', 'dark', 'gloss', .5); W, D = 3.5, 2.35; out = [box((W, D, .10), al, .03, 3, corner=.14), box((W - .5, .98, .006), M('well', '#B4B6B8'), 0, 1, (0, .38, .099), corner=.04), box((1.15, .68, .004), M('pad', '#BDBFC1', 'gloss', .4), 0, 1, (0, -.66, .099), corner=.05)]
    for j in range(5):
        w = (W - .56) / 13
        for i in range(13):
            if j == 4 and 3 < i < 9: continue
            out.append(box((w * .86, .155, .022), dk, .007, 2, (-(W - .56) / 2 + w * (i + .5), .76 - j * .19, .10), corner=.02))
    out.append(box((w * 4.86, .155, .022), dk, .007, 2, (-(W - .56) / 2 + w * 6.5, .0, .10), corner=.02))
    lid = [box((W, 2.25, .06), al, .02, 3, (0, 1.125, 0), corner=.12), box((W - .06, 2.17, .008), dk, 0, 1, (0, 1.125, .058), corner=.1)]
    sc = mesh('screen', [(-(W - .24) / 2, .13, .069), ((W - .24) / 2, .13, .069), ((W - .24) / 2, 2.1, .069), (-(W - .24) / 2, 2.1, .069)], [(0, 1, 2, 3)], M('screen', '#DDE4EA', rough=.3, emit=.5)); uv = sc.data.uv_layers.new(name='UVMap')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    place(lid + [sc], (0, D / 2 - .03, .10), (math.radians(180 - angle), 0, 0)); return out + lid, sc

def pencil(L=1.75):
    """Lies along x with its point at the origin; the eraser is worn on one side."""
    y, w = M('pencil', 'yellow', 'gloss', .4), M('cedar', '#D9B384', tex='small-wood'); hexa = lambda r, x: [(x, r * math.cos(a), r * math.sin(a)) for a in [math.radians(60 * k + 30) for k in range(6)]]; r = .057
    V = hexa(r, .22) + hexa(r, L - .22); F = [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)]; b = flat(mesh('b', V, F, y, False)); turn = (0, math.pi / 2, 0)
    cone = lathe([(.002, 0), (.016, .055)], M('lead', 'graphite'), 18, rot=turn); sh = lathe([(.016, .055), (.056, .25)], w, 18, rot=turn)
    fer = lathe([(.056, L - .23), (.060, L - .20), (.054, L - .17), (.060, L - .14), (.054, L - .11), (.058, L - .08)], M('ferrule', 'brass', 'metal', .35), 24, rot=turn); er = lathe([(.054, L - .09), (.054, L - .02), (.040, L + .01), (0, L + .015)], M('eraser', 'rubber'), 24, rot=turn); return [b, cone, sh, fer, er]

def rule():
    """Carpenter's folding rule, half open."""
    y, br, k = M('rule', 'yellow', 'gloss', .5, 'small-wood'), M('pin', 'brass', 'metal', .3), M('tick', 'graphite'); out = []; p, a = np.array([0., 0.]), 0; L = 2.0
    for s, turn in enumerate((0, 158, -150, 152)):
        a += math.radians(turn); d = np.array([math.cos(a), math.sin(a)]); q = p + d * L; c = (p + q) / 2; z = .004 + s * .046; g = [box((L + .16, .17, .042), y, .01, 2, corner=.08)]
        for t in range(1, 40): long = t % 5 == 0; g.append(box((.009, .075 if long else .04, .0015), k, 0, 1, (-L / 2 + t * L / 40, .083 - (.0375 if long else .02), .042)))
        for t in range(1, 8): g.append(text(str(s * 20 + t), .062, k, (-L / 2 + t * L / 8, -.035, .0438)))
        g.append(lathe([(.04, .042), (.036, .056), (0, .058)], br, 16, (L / 2 - .02, 0, 0))); place(g, (c[0], c[1], z), (0, 0, a)); out += g; p = q - d * .04
    return out

def screw(m, L=.34):
    V = [(0, .045), (.03, .045), (.058, .02), (.056, .012), (.02, -.02)]; prof = [(r, z) for r, z in V]; n = 14
    for i in range(n): z = -.03 - i * L / n; r = .023 * (1 - .75 * (i / n) ** 4); prof += [(r, z), (r * .68, z - L / n * .5)]
    return lathe(prof + [(0, -.06 - L)], m, 10)
def nut(m, r=.075):
    out = [(r * math.cos(math.radians(60 * k)), r * math.sin(math.radians(60 * k))) for k in range(6)]; seg = 18; V = []; F = []; ring = [(r * .52 * math.cos(2 * math.pi * k / seg), r * .52 * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    hx = lambda a: r * math.cos(math.radians(30)) / math.cos(math.radians((math.degrees(a) % 60) - 30)); o = [(hx(2 * math.pi * k / seg) * math.cos(2 * math.pi * k / seg), hx(2 * math.pi * k / seg) * math.sin(2 * math.pi * k / seg)) for k in range(seg)]
    for z in (0, .06):
        V += [(x, y, z) for x, y in o] + [(x, y, z) for x, y in ring]
    for k in range(seg): j = (k + 1) % seg; F += [(2 * seg + k, 2 * seg + j, 3 * seg + j, 3 * seg + k), (k, j, 2 * seg + j, 2 * seg + k), (seg + j, seg + k, 3 * seg + k, 3 * seg + j)]
    return flat(mesh('nut', V, F, m))
def plug(m): return lathe([(.042, .0), (.042, .03), (.028, .035)] + [q for i in range(5) for q in ((.034, .06 + i * .045), (.026, .085 + i * .045))] + [(.012, .30), (0, .30)], m, 10)
def tray():
    """The shop's assortment box: screws, nuts and the coloured wall plugs."""
    w = M('box-wood', '#A9764A', tex='small-wood'); W, D, H = 2.5, 1.65, .30; out = [box((W, D, .05), w, .01)]
    for x, y, a, b in ((0, D / 2, W, .07), (0, -D / 2, W, .07), (W / 2, 0, .07, D + .07), (-W / 2, 0, .07, D + .07)): out.append(box((a, b, H), w, .012, 2, (x, y, 0)))
    for x in (-W / 6, W / 6): out.append(box((.035, D, H - .05), w, .006, 2, (x, 0, 0)))
    out.append(box((W, .035, H - .05), w, .006, 2, (0, 0, 0))); st, br = M('steel', 'steel', 'metal', .35), M('brass', 'brass', 'metal', .3); R = random.Random(4)
    fill = [(lambda: screw(st), 22), (lambda: nut(st), 26), (lambda: plug(M('plug-r', 'red')), 24), (lambda: plug(M('plug-g', 'sky')), 24), (lambda: screw(br, .26), 26), (lambda: plug(M('plug-y', '#D8D3C4')), 24)]
    for c, (make, n) in enumerate(fill):
        cx, cy = (c % 3 - 1) * W / 3, (.5 - c // 3) * D / 2
        for i in range(n): lie = c != 1; out.append(place(make(), (cx + R.uniform(-.22, .22), cy + R.uniform(-.2, .2), .07 + .13 * (i / n) + (.02 if lie else 0)), (math.pi / 2 + R.uniform(-.25, .25) if lie else R.uniform(-.5, .5), R.uniform(-.2, .2), R.uniform(0, 6.3))))
    return out

def lamp():
    g, w = M('lamp', 'navy', 'gloss', .35), M('lamp-in', 'enamel', rough=.5, emit=0); br = M('brass', 'brass', 'metal', .3); a, b, c = (0, 0, .1), (-.35, .25, 1.9), (.95, -.55, 2.95)
    out = [lathe([(0, 0), (.62, 0), (.64, .03), (.60, .08), (.12, .12), (0, .13)], g, 56), tube([a, b], .035, br, 12), tube([b, c], .035, br, 12)]
    for p in (b, c): out.append(lathe([(0, -.07), (.07, -.05), (.075, 0), (.07, .05), (0, .07)], g, 20, p, (math.pi / 2, 0, 0)))
    hd = [lathe([(0, .42), (.10, .40), (.13, .28), (.17, .24), (.40, -.02), (.55, -.22), (.56, -.24)], g, 56), lathe([(.555, -.24), (.53, -.21), (.38, -.01), (.15, .2), (0, .22)], w, 56), lathe([(0, -.12), (.09, -.09), (.12, 0), (.08, .1), (.05, .2)], M('bulb', '#FFE9BF', emit=0), 24)]
    place(hd, (c[0] + .12, c[1] - .08, c[2] - .28), (.42, .28, 0)); return out + hd

def papers():
    p = M('sheet', 'paper', tex='grain'); k = M('kraft', 'kraft', tex='grain'); ln = M('line', '#9FB0CF'); out = [sheet(2.1, 2.9, k, .02, (0, 0, .0), .10, seed=2)]
    for i in range(5): out.append(sheet(2.0, 2.75, p, .05, (.05 * (i % 2), .03 * i, .02 + .014 * i), .10 - .03 * i + (.12 if i == 4 else 0), seed=i))
    return out
def sticky(color='yellow', rot=0):
    m = M('sticky-' + color, color, tex='grain'); out = [box((.75, .75, .07), m, .004, 1, rot=(0, 0, rot)), sheet(.75, .75, m, .16, (0, 0, .074), rot, seed=5)]; return out
def spike():
    """The kitchen's order spike with its tickets."""
    st = M('steel', 'steel', 'metal', .35); out = [lathe([(0, 0), (.34, 0), (.35, .03), (.32, .07), (0, .08)], M('spike-base', 'red', 'gloss', .4), 40), tube([(0, 0, .05), (0, 0, 1.15)], [.022, .006], st, 10)]
    for i in range(7): out.append(sheet(.62, .95, M('sheet', 'paper', tex='grain'), .10 + .02 * i, (.02 * (i % 3), .12 - .03 * (i % 2), .12 + i * .045), .5 * math.sin(i * 2.1), seed=20 + i))
    for i in range(3): out.append(box((.36, .022, .002), M('legend', 'graphite'), 0, 1, (0, .30 - i * .13, .475 + .008 * i), (0, 0, .1)))
    return out
def crystal():
    m = M('crystal', 'crystal', 'gloss', .12, 'grain'); m2 = M('crystal2', '#8CC7BC', 'gloss', .12); rock = M('rock', '#7C776F', tex='grain'); R = random.Random(3); out = []
    V = [(math.cos(a) * r * R.uniform(.85, 1.1), math.sin(a) * r * R.uniform(.85, 1.1), z) for z, r in ((0, .46), (.14, .43), (.24, .22)) for a in np.linspace(0, 2 * math.pi, 9, endpoint=False)]; out.append(mesh('rock', V, grid(9, 3, True) + [tuple(range(18, 27))], rock, False))
    for x, y, h, r, tx, ty in ((0, 0, .85, .15, .06, .05), (.17, .06, .58, .11, -.1, .38), (-.18, .03, .62, .12, .05, -.36), (.03, -.18, .48, .10, .42, .05), (-.05, .17, .5, .09, -.4, -.1), (.2, -.14, .34, .07, .4, .5)):
        P = [(r * s * math.cos(a), r * s * math.sin(a), z) for z, s in ((0, .9), (h * .76, 1)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)] + [(r * .12, 0, h)]; out.append(place(mesh('c', P, grid(6, 2, True) + [(6 + k, 6 + (k + 1) % 6, 12) for k in range(6)], m if h > .5 else m2, False), (x, y, .13), (tx, ty, x * 9)))
    return out
def boat(mat=None, s=1):
    """The folded paper boat: hull, inner sail, creases."""
    m = mat or M('sheet', 'paper', tex='grain'); L, B, H = .95, .30, .36
    V = [(-L, 0, H * 1.05), (L, 0, H * 1.05), (0, -B, H * .78), (0, B, H * .78), (-L * .52, 0, 0), (L * .52, 0, 0), (0, 0, H * 1.95), (-L * .5, 0, H * .72), (L * .5, 0, H * .72), (0, -.05, H * .5), (0, .05, H * .5)]
    F = [(4, 5, 2), (0, 4, 2), (5, 1, 2), (5, 4, 3), (4, 0, 3), (1, 5, 3), (7, 9, 6), (9, 8, 6), (8, 10, 6), (10, 7, 6)]; o = mesh('boat', V, F, m, False); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .012; bake_mods(o); return [place(o, s=s)]
def plant():
    c = M('clay', 'clay', tex='grain'); lf = M('leaf', 'leaf', 'gloss', .6, 'grain'); out = [lathe([(0, 0), (.42, 0), (.55, .72), (.62, .72), (.63, .90), (.54, .90), (.52, .78), (0, .78)], c, 48), lathe([(.52, .8), (0, .82)], M('soil', 'soil'), 24)]; R = random.Random(9)
    for i in range(17):
        a = i * 2.4; l = R.uniform(.9, 1.55); up = R.uniform(.55, 1.25); n = 9; V = []
        for j in range(n): t = j / (n - 1); w = .21 * math.sin(math.pi * min(1, t * .93 + .07)) ** .8; r = l * t * math.cos(up * (1 - .55 * t)); z = .8 + l * (t * math.sin(up) - .42 * t * t); V += [(r, -w, z + .06 * w / .2), (r, 0, z - .02), (r, w, z + .06 * w / .2)]
        out.append(place(mesh('leaf', V, grid(3, n), lf), (0, 0, 0), (0, 0, a)))
    return out
def clips():
    st = M('steel', 'steel', 'metal', .35); R = random.Random(1); P = [(0, 0), (.0, .26), (.05, .31), (.10, .26), (.10, -.02), (.05, -.07), (-.03, -.03), (-.03, .20)]; out = []
    for i in range(5): out.append(place(tube([(x, y, .012) for x, y in P], .009, st, 6), (R.uniform(-.4, .4), R.uniform(-.3, .3), .004 * i), (0, 0, R.uniform(0, 6))))
    return out
def eraser(): return [box((.62, .30, .17), M('eraser-w', 'enamel', tex='grain'), .05, 3), box((.36, .306, .176), M('eraser-sleeve', 'navy'), .008, 1, (.10, 0, -.001))]
