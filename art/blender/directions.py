"""The two directions that were not built further. python directions.py popup|overhead out.png w h samples font.ttf"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props import *

def popup(font):
    """B · one sheet of white paper, cut and folded into a town of projects."""
    w, bl, sh = M('card', '#F4F3EF', tex='grain', rough=.95), M('card-blue', '#2C4FB0', tex='grain', rough=.95), M('card-sky', '#B9CBEA', tex='grain', rough=.95); rd, yl = M('card-red', '#E0533D', tex='grain'), M('card-yellow', '#F0C04A', tex='grain'); P = []
    mesh('floor', [(-60, -60, -.3), (60, -60, -.3), (60, 60, -.3), (-60, 60, -.3)], [(0, 1, 2, 3)], M('floor', '#DDE5F3', rough=1)); mesh('back', [(-60, 14, -1), (60, 14, -1), (60, 14, 40), (-60, 14, 40)], [(0, 1, 2, 3)], M('floor', '#DDE5F3'))
    for s in (-1, 1):
        for i in range(5): box((7.4 - i * .05, 6.4 - i * .04, .05), w, .008, 1, (s * 3.72, 0, -.28 + i * .055), (0, -s * .012 * i, 0))
    for i in range(9): box((13.6, .018, .004), sh, 0, 1, (0, -2.75 + i * .36, .0))
    up = (math.pi / 2, 0, 0); std = lambda P2, m, x, y, h=.05, rz=0, z=0: place(prism(P2, h, m, .006, 1), (x, y, z), (math.pi / 2, 0, rz))
    f = bpy.data.fonts.load(font)
    for word, x, y, m in (('Facundo', -3.25, -1.7, bl), ('Rossi', 3.1, -1.7, rd)): text(word, 1.12, m, (x, y, .02), up, .09, f, spacing=.98, bevel=.006)
    for k in range(4):                                                                               # the sea, in strips, and the boat
        n = 60; std([(-3.1 + 6.2 * i / n, .42 + .10 * math.sin(i / n * 24 + k * 1.9) + .16 * k) for i in range(n + 1)] + [(3.1, 0), (-3.1, 0)], (bl, sh, bl, sh)[k], -3.8, 1.0 + k * .42)
    place(boat(w, 1.15), (-4.3, 1.62, .55), (.06, -.09, .2))
    for j, (x, h, m) in enumerate(((1.5, 2.5, w), (2.5, 3.5, w))):                                   # the receipt towers
        t = 9; T = [(-.42 + .84 * i / t, h + (.09 if i % 2 else 0)) for i in range(t + 1)]; std([(-.42, 0), (.42, 0)] + T[::-1], m, x - 1.0, 2.0 + j * .25)
        for q in range(int(h / .3) - 1): std([(-.28, 0), (.28 - .2 * (q % 3 == 1), 0), (.28 - .2 * (q % 3 == 1), .055), (-.28, .055)], bl if q == 1 else sh, x - 1.0, 1.95 + j * .25, .02, 0, .3 + q * .3)
    kx = 4.1; std([(-1.05, 0), (1.05, 0), (1.05, 1.9), (-1.05, 1.9)], w, kx, 2.2)                     # the kitchen, awning and tickets on the rail
    for i in range(7): std([(-.17, 0), (.17, 0), (.17, .42), (.0, .50) if 0 else (-.17, .42)], rd if i % 2 else w, kx - 1.02 + i * .34, 1.75, .04, 0, 1.75)
    std([(-.72, 0), (.72, 0), (.72, .78), (-.72, .78)], bl, kx, 2.12, .03, 0, .62)
    for i in range(3): std([(-.16, 0), (.16, 0), (.16, .5), (-.16, .5)], w, kx - .45 + i * .45, 2.05, .02, 0, .82)
    for x, h, y, m in ((5.55, 2.6, 2.75, sh), (6.35, 1.85, 2.45, w), (4.95, 1.4, 1.35, sh)): std([(-1.0, 0), (1.0, 0), (.42, h * .62), (.1, h), (-.35, h * .7)], m, x, y)
    for x, y, h, m in ((5.9, 1.25, .8, yl), (6.2, 1.15, .55, bl), (5.62, 1.12, .5, rd)): std([(-.13, 0), (.13, 0), (.17, h * .7), (0, h), (-.17, h * .7)], m, x, y)
    for x, y, r in ((-5.6, 3.0, 1.0),): std([(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)], yl, x, y, .05, 0, 2.6)
    for x, y, z, s in ((-2.3, 2.9, 3.0, 1), (3.2, 3.1, 3.7, .8)): std([(s * (.42 * c + .75 * math.cos(a)), s * (.42 * math.sin(a) + (.14 if abs(c) < .5 else 0))) for a, c in [(t, math.cos(t * 3) * .25) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]], w, x, y, .04, 0, z)
    V = [(0, 0, 0), (1.3, .5, .05), (1.3, -.5, .05), (1.2, 0, -.22)]; place(mesh('plane', V, [(0, 1, 3), (0, 3, 2), (0, 3, 1)], w, False), (.9, 1.2, 4.0), (.4, .35, 2.75), 1.1)
    world((.86, .91, 1), .62); light('AREA', (-9, -5, 11), (0, 0, 1), 1500, (1, .95, .88), 2.2); light('AREA', (9, -8, 6), (0, 0, 1), 220, (.8, .88, 1), 6); camera((0, -15.5, 7.4), (0, .75, 1.32), 27)

def overhead():
    """C · the desk as an inventory, seen from straight above on papel araña."""
    mesh('ground', [(-12, -8, 0), (12, -8, 0), (12, 8, 0), (-12, 8, 0)], [(0, 1, 2, 3)], M('ground', '#1A3274', rough=.8, tex='web')); add = lambda p, x, y, r=0, s=1: place(p, (x, y, 0), (0, 0, r), s)
    add(notebook() + [page(-1), page(1)], -5.25, -2.45, 0, .98); add(calculator(), -1.5, -2.4, 0, 1.45); add(tray(), 1.75, -1.6, 0, 1.22); add(rule(), 5.55, -4.1, 0, .95)
    add(crystal(), 4.7, -1.45, .3, 1.55); add(mug(), 6.95, -1.6, -.6, 1.3); add(boat(), 1.7, -3.95, 0, 1.3); add(pencil(), 3.45, -4.15, 1.2, .9); add(eraser(), 3.0, -3.1, .25, 1.2)
    world((.8, .87, 1), .5); light('SUN', (0, 0, 0), (5, -4.5, -6), 4.6, (1, .93, .82), math.radians(.8)); camera((0, 0, 30), (0, 0, 0), ortho=10); bpy.context.scene.camera.rotation_euler = (0, 0, 0)

if __name__ == '__main__':
    reset(); a = sys.argv; popup(a[6]) if a[1] == 'popup' else overhead(); render(a[2], int(a[3]), int(a[4]), int(a[5]))
