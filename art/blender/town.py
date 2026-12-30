"""The far end of the desk: a kitchen, a sea and a mine, three small worlds a sheet of paper passes through.
python town.py preview|preview-night out.png w h samples kitchen|sea|mine|end|far   ·   python town.py bake out/ [quality]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import desk as home
from props import *

DESK = (17, -5.2, 45, 7.8)
up = (math.pi / 2, 0, 0)
def slab(P, m, d=.05, r=.006): return place(prism(P, d, m, r, 1), (0, 0, 0), up)          # a cut-out standing up, facing the reader
def rect(w, h, m, d=.05, r=.006, x=0, z=0): return place(slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], m, d, r), (x, 0, z))

def kitchen():
    """A restaurant with the front wall taken off: the pass and its rail in front, stove, hood and shelves behind."""
    wall, tile, wd, st, br = M('k-wall', '#EFE6D2', tex='grain'), M('k-tile', '#F4F1E8', 'gloss', .3), M('box-wood', '#A9764A', tex='small-wood'), M('steel', 'steel', 'metal', .35), M('brass', 'brass', 'metal', .3); nv, rd, dk = M('rim', 'navy', 'gloss', .3), M('spike-base', 'red', 'gloss', .4), M('calc-dark', 'dark', 'gloss', .35); out = []
    out.append(box((4.3, 2.7, .12), wd, .03, 3, corner=.12)); out.append(box((4.1, .10, 2.35), wall, .015, 2, (0, 1.22, .12))); out.append(box((.10, 2.3, 2.35), wall, .015, 2, (-2.0, .12, .12)))
    for i in range(11):                                                                                    # floor, in a checkerboard
        for j in range(6): out.append(box((.36, .38, .02), nv if (i + j) % 2 else tile, .004, 1, (-1.80 + i * .366, -.86 + j * .385, .115)))
    for i in range(16):
        for j in range(4): out.append(box((.235, .025, .175), tile, .008, 1, (-1.83 + i * .244, 1.165, .92 + j * .184)))
    for x0, w in ((-1.22, 1.25), (1.32, 1.15)):                                                             # cupboards under the worktop
        out.append(box((w, .62, .68), M('k-blue', '#7FA6D6', tex='grain'), .015, 2, (x0, .82, .13)))
        for k in (-1, 1): out += [box((w / 2 - .07, .02, .5), M('k-door', '#8FB4DF', tex='grain'), .01, 1, (x0 + k * w / 4, .50, .22)), lathe([(0, .03), (.022, .025), (.012, 0)], br, 12, (x0 + k * .07, .49, .5), up)]
    out.append(box((3.95, .70, .05), wd, .012, 2, (0, .80, .81)))
    out += [box((1.02, .70, .74), M('k-stove', 'enamel', 'gloss', .35), .025, 2, (.05, .78, .13)), box((.74, .02, .38), dk, .01, 1, (.05, .425, .26)), tube([(-.28, .395, .70), (.38, .395, .70)], .018, st, 8), box((1.04, .72, .04), dk, .01, 1, (.05, .79, .865))]
    for k in range(4): out.append(lathe([(0, .04), (.03, .035), (.035, 0)], rd, 14, (-.25 + k * .2, .43, .785), up))
    for x in (-.2, .30): out.append(lathe([(.13, .0), (.17, .0), (.17, .02), (.13, .02)], st, 24, (x, .78, .905)))
    pot = [lathe([(0, 0), (.20, 0), (.22, .02), (.22, .30), (.235, .31), (.235, .33), (.205, .33), (.20, .05)], rd, 40), lathe([(.20, .27), (0, .275)], M('broth', '#D98B3A', 'gloss', .2), 32)] + [tube([(s * .22, -.05, .24), (s * .30, -.04, .25), (s * .30, .04, .25), (s * .22, .05, .24)], .014, rd, 8) for s in (-1, 1)]; out += place(pot, (-.20, .80, .925))
    pan = [lathe([(0, 0), (.17, 0), (.21, .07), (.20, .07), (.165, .015), (0, .012)], dk, 36), tube([(.20, 0, .05), (.52, -.10, .10)], .02, wd, 8)]; out += place(pan, (.32, .78, .925), (0, 0, -.9))
    hood = mesh('hood', [(-.62, -.42, 0), (.62, -.42, 0), (.62, .38, 0), (-.62, .38, 0), (-.25, .02, .45), (.25, .02, .45), (.25, .38, .45), (-.25, .38, .45)], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], M('k-hood', '#C9C6BE', 'gloss', .4), False); out += [place(hood, (.05, .80, 1.78)), box((1.26, .82, .06), st, .01, 1, (.05, .78, 1.73)), box((.5, .36, .3), M('k-hood'), .01, 1, (.05, 1.0, 2.2))] if False else [place(hood, (.05, .80, 1.78)), box((1.26, .82, .06), st, .01, 1, (.05, .78, 1.73))]
    for z in (1.72, 2.02):                                                                                  # shelves: plates, jars
        out.append(box((1.05, .26, .035), wd, .008, 1, (1.33, 1.02, z)))
    for i in range(4): out.append(lathe([(0, 0), (.09, .0), (.15, .03), (.15, .036), (.09, .012), (0, .01)], M('enamel', 'enamel', 'gloss', .25), 28, (1.08, 1.02, 1.757 + i * .028)))
    for i, (c, h) in enumerate((('#C8402F', .17), ('#E9B93A', .15), ('#5E8052', .19), ('#B9694A', .16))): out += [lathe([(0, 0), (.055, 0), (.06, .02), (.06, h - .03), (.045, h)], M('jar%d' % i, c, 'gloss', .25), 20, (1.0 + i * .21, 1.0, 2.056)), lathe([(.05, h), (.05, h + .03), (0, h + .032)], br, 16, (1.0 + i * .21, 1.0, 2.056))]
    for i, c in enumerate((nv, rd, nv)): out += [lathe([(0, 0), (.055, 0), (.065, .10), (.058, .10), (.05, .02)], c, 20, (1.38 + i * .16, 1.0, 1.757))]
    out.append(tube([(-1.75, 1.10, 1.92), (-.75, 1.10, 1.92)], .014, br, 8))                                 # the pan rail
    for i, (r, L) in enumerate(((.13, .3), (.10, .26), (.15, .32))): x = -1.60 + i * .34; out += [lathe([(0, 0), (r, 0), (r * 1.15, .05), (r * 1.1, .05), (r * .95, .01), (0, .01)], dk if i % 2 else st, 28, (x, 1.13, 1.88 - L - r), up), tube([(x, 1.10, 1.91), (x, 1.10, 1.88 - L)], .012, st, 6)]
    # the pass: counter, two posts, the ticket rail between them
    out += [box((3.0, .52, .80), M('k-red', '#C8402F', tex='grain'), .02, 2, (.35, -1.02, .12)), box((3.2, .66, .06), wd, .015, 2, (.35, -1.04, .92))]
    for i in range(9): out.append(box((.03, .012, .66), M('k-red2', '#A93224'), .004, 1, (-.98 + i * .333, -1.285, .18)))
    for x in (-1.15, 1.85): out.append(tube([(x, -.84, .97), (x, -.84, 2.12)], .028, br, 12))
    out += [tube([(-1.22, -.84, 2.10), (1.92, -.84, 2.10)], .028, br, 12), box((2.9, .035, .07), st, .008, 1, (.35, -.875, 1.99))]
    out += [lathe([(0, .13), (.02, .13), (.025, .11), (.09, .10), (.13, .05), (.14, .02), (.15, .015), (.15, 0), (0, 0)], br, 32, (1.45, -1.06, .98))]    # the bell
    for x in (-.55,): out += [lathe([(0, 0), (.20, .0), (.32, .05), (.32, .062), (.2, .02), (0, .018)], M('enamel', 'enamel', 'gloss', .25), 40, (x, -1.06, .98))] + [emp((x + dx, -1.06 + dy, 1.005 + dz), a) for dx, dy, dz, a in ((-.10, .03, 0, .3), (.11, .04, 0, 2.6), (.0, -.10, .0, 1.5), (.01, .02, .06, .9))]
    out += [box((.50, .03, .36), dk, .012, 2, (-1.62, .60, .87), (-.2, 0, .25))]                             # the kitchen display
    # the kiosk by the door
    out += place([box((.34, .28, .05), dk, .012, 2), tube([(0, 0, .04), (0, .02, .62)], .035, st, 10), place(box((.46, .045, .66), M('k-kiosk', 'enamel', 'gloss', .4), .015, 2), (0, 0, .58), (-.28, 0, 0))], (-1.95, -1.75, .0), (0, 0, -.35)); return out
def emp(loc, a):
    """An empanada: a half moon with a crimped edge."""
    m = M('pastry', '#D9A35A', tex='grain'); V = []; n = 15
    for j, (s, z) in enumerate(((1, .0), (1, .022), (.82, .035), (.6, .085), (.25, .10))):
        for i in range(n): t = math.pi * i / (n - 1); k = 1 + (.06 * math.cos(i * math.pi) if j < 2 else 0); V.append((.15 * s * k * math.cos(t), .125 * s * k * math.sin(t) - .04 + (1 - s) * .05, z))
    return place(mesh('emp', V, grid(n, 5) + [tuple(range(n))[::-1], tuple((n * 4 + i) for i in range(n))] + [(j * n, (j + 1) * n, (j + 1) * n + n - 1, j * n + n - 1) for j in range(4)], m), loc, (0, 0, a))

def theatre():
    """A toy theatre: a box with slots for the waves, wings and a proscenium. The sea itself moves, so the page draws it."""
    wd, cr, nv, rd, br = M('box-wood', '#A9764A', tex='small-wood'), M('card', '#F1ECDD', tex='grain'), M('t-navy', '#1B2C62', tex='grain'), M('t-red', '#B5362A', tex='grain'), M('brass', 'brass', 'metal', .3); out = [box((5.2, 2.7, .14), wd, .03, 3, corner=.1), box((4.9, .06, 2.7), M('t-sky', '#27407E', tex='grain'), .01, 1, (0, 1.18, .14))]
    for i in range(5): out.append(box((4.7, .05, .10), wd, .008, 1, (0, -.95 + i * .42, .14)))
    for s in (-1, 1):
        out.append(box((.08, 2.4, 2.7), wd, .012, 2, (s * 2.52, .02, .14)))
        for k in range(5):                                                                                  # the curtain, gathered
            out.append(tube([(s * (2.42 - k * .11), -1.10 - .03 * (k % 2), z) for z in (.16, .8, 1.3, 2.2, 2.7)] if k < 2 else [(s * (2.46 - k * .02), -1.12, .9), (s * (2.40 - k * .06), -1.12, 1.3), (s * (2.42 - k * .14), -1.11, 2.1), (s * (2.38 - k * .16), -1.10, 2.72)], [.085] * (5 if k < 2 else 4), rd, 10))
        out.append(tube([(s * 2.52, -1.17, 1.02), (s * 2.24, -1.24, 1.0), (s * 2.18, -1.12, 1.06)], .022, br, 8))
        out.append(box((.30, .10, 2.95), nv, .02, 2, (s * 2.62, -1.24, .12)))
    P = [(-2.77, 0), (-2.77, .45)] + [(2.77 * t, .45 + .34 * (1 - abs(t) ** 2.2)) for t in np.linspace(-.8, .8, 21)] + [(2.77, .45), (2.77, 0)] + [(2.45 - 4.9 * i / 48, -.0 - .13 * abs(math.sin(i * math.pi / 8))) for i in range(49)]
    out.append(place(slab(P, nv, .10, .012), (0, -1.19, 2.95))); out.append(place(slab([(.17 * (1 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), .17 * (1 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)][::-1], br, .04, .006), (0, -1.29, 3.42)))
    R = random.Random(5)
    for i in range(16): r = R.uniform(.018, .04); out.append(lathe([(r, 0), (r, .01), (0, .012)], M('star', '#F0C04A'), 8, (R.uniform(-2.2, 2.2), 1.145, R.uniform(1.75, 2.65)), up))
    out.append(lathe([(.31, 0), (.30, .028), (0, .03)], cr, 40, (1.45, 1.14, 2.28), up)); out.append(tube([(1.45, 1.13, 2.58), (1.45, 1.13, 2.86)], .008, br, 6))
    # the liner, a silhouette in card, going down by the bow behind the last wave
    hull = slab([(-1.15, .30), (-1.0, 0), (.95, 0), (1.28, .42), (.6, .32), (-.8, .30)], M('t-hull', '#16224C', tex='grain'), .05); decks = [rect(1.45, .17, cr, .05, .006, -.12, .31), rect(1.1, .15, cr, .05, .006, -.16, .48)]
    fun = [place(rect(.17, .34, rd, .05), (-.52 + i * .36, 0, .62), (0, -.12, 0)) for i in range(3)]; win = [place(rect(.045, .05, M('t-lit', '#F6C861'), .02, 0), (-.74 + i * .115, -.045, .37)) for i in range(12)] + [place(rect(.045, .045, M('t-lit'), .02, 0), (-.60 + i * .115, -.045, .53)) for i in range(8)]
    out += place([hull] + decks + fun + win, (-1.0, .92, .52), (0, -.13, 0)); return out

def rockpile(P, seed, m):
    R = random.Random(seed); out = []
    for x, y, z, r in P:
        n = 9; V = []; L = ((0, .92), (.42, 1), (.80, .72), (1.0, .34)); j0 = R.uniform(0, 1)
        for h, s in L:
            for k in range(n): a = 2 * math.pi * (k + j0) / n; q = r * s * R.uniform(.80, 1.14); V.append((x + q * math.cos(a), y + q * math.sin(a) * .85, z + r * 1.15 * h * R.uniform(.93, 1.05)))
        out.append(mesh('rock', V, grid(n, 4, True) + [tuple(range(3 * n, 4 * n))], m, False))
    return out
def gems(c, tilt=0, s=1, m='crystal'):
    R = random.Random(int(c[0] * 77)); g = M(m, m, 'gloss', .12, 'grain') if m in HEX else M(m, '#E3B341', 'gloss', .15); out = []
    for i in range(5):
        h, r = R.uniform(.28, .62) * s, R.uniform(.07, .12) * s; P = [(r * q * math.cos(a), r * q * math.sin(a), z) for z, q in ((-.05, .9), (h * .74, 1)) for a in np.linspace(0, 2 * math.pi, 6, endpoint=False)] + [(r * .15, 0, h)]
        out.append(place(mesh('c', P, grid(6, 2, True) + [(6 + k, 6 + (k + 1) % 6, 12) for k in range(6)], g, False), (c[0] + R.uniform(-.14, .14) * s, c[1] + R.uniform(-.1, .1) * s, c[2]), (R.uniform(-.5, .5) + tilt, R.uniform(-.5, .5), i)))
    return out
def mine():
    """The mouth of a mine in a hill of rock, its rails, a cart with ore and a lantern."""
    rk, rk2, wd, st, dk = M('rock', '#7C776F', tex='grain'), M('rock2', '#928B7F', tex='grain'), M('box-wood', '#A9764A', tex='small-wood'), M('steel', 'steel', 'metal', .35), M('hole', '#17130F'); br = M('brass', 'brass', 'metal', .3)
    out = rockpile([(-1.55, .8, 0, 1.0), (1.55, .85, 0, 1.05), (-.75, 1.35, 0, 1.45), (.8, 1.4, 0, 1.5), (0, 1.5, .75, 1.15), (-2.15, .15, 0, .55), (2.2, .2, 0, .6)], 4, rk) + rockpile([(-1.05, .35, 0, .5), (1.1, .38, 0, .52), (-1.75, -.45, 0, .28), (2.0, -.55, 0, .32), (2.35, -.2, 0, .2), (-2.2, -.6, 0, .17)], 9, rk2)
    out.append(place(slab([(-.60, 0), (.60, 0), (.60, .95), (.35, 1.22), (-.35, 1.22), (-.60, .95)], dk, .9), (0, .95, 0)))
    for s in (-1, 1): out.append(place(box((.17, .17, 1.22), wd, .02, 2), (s * .62, -.02, 0), (0, s * -.05, 0)))
    out += [box((1.62, .2, .19), wd, .02, 2, (0, -.03, 1.20), (0, .02, 0)), box((.17, .16, .16), wd, .02, 2, (0, -.05, 1.38))]
    for s in (-1, 1): out.append(tube([(s * .27, .6, .075), (s * .27, -1.0, .075), (s * .27 + .05, -1.9, .075), (s * .25 + .22, -2.5, .075)], .022, st, 8))
    for i in range(10): y = .35 - i * .30; out.append(box((.86, .13, .05), wd, .01, 1, (max(0, -y - 1.0) ** 1.6 * .13, y, .008), (0, 0, .09 if i > 6 else .02 * (-1) ** i)))
    cart = [mesh('tub', [(-.24, -.34, .0), (.24, -.34, .0), (.24, .34, .0), (-.24, .34, .0), (-.36, -.46, .44), (.36, -.46, .44), (.36, .46, .44), (-.36, .46, .44)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0)], M('cart', '#1B2C62', 'gloss', .4), False), box((.78, .06, .05), st, .01, 1, (0, -.47, .42)), box((.78, .06, .05), st, .01, 1, (0, .47, .42)), box((.06, .98, .05), st, .01, 1, (-.37, 0, .42)), box((.06, .98, .05), st, .01, 1, (.37, 0, .42))] + rockpile([(-.14, -.22, .24, .2), (.14, .06, .24, .23), (-.08, .26, .22, .2), (.12, -.28, .22, .17)], 2, rk) + gems((.05, -.05, .45), 0, .62) + gems((-.12, .16, .43), 0, .5, 'gold')
    for x in (-.27, .27):
        for y in (-.24, .24): cart.append(lathe([(0, .04), (.10, .035), (.13, .02), (.13, 0), (.105, 0), (.105, -.03), (0, -.03)], st, 20, (x + (.03 if x > 0 else -.03), y, -.05), (0, math.pi / 2, 0)))
    out += place(cart, (.02, -1.10, .20), (0, 0, .03))
    lan = [lathe([(0, 0), (.13, 0), (.14, .03), (.11, .07), (0, .07)], br, 24), lathe([(.085, .07), (.115, .14), (.115, .22), (.08, .29)], M('glow', '#FFE2A0', emit=0), 24), lathe([(.09, .29), (.12, .30), (.05, .39), (0, .40)], br, 24), tube([(.10 * math.cos(a), 0, .36 + .14 * math.sin(a)) for a in np.linspace(0, math.pi, 12)], .009, st, 6)] + [tube([(.12 * math.cos(a), .12 * math.sin(a), .05), (.12 * math.cos(a), .12 * math.sin(a), .30)], .007, st, 6) for a in (0, 1.57, 3.14, 4.71)]; out += place(lan, (1.35, -1.15, 0), s=1.35)
    pick = [tube([(0, 0, 0), (0, 0, 1.15)], .035, wd, 10), tube([(-.42, 0, .93), (-.2, 0, 1.06), (0, 0, 1.10), (.2, 0, 1.06), (.42, 0, .93)], [.008, .035, .05, .035, .008], st, 8)]; out += place(pick, (-1.28, -.42, .02), (-.33, .12, .5))
    out += gems((-1.72, -.12, .30), .25, 1.1) + gems((1.72, -.05, .45), .3, 1.2) + gems((.95, .12, 1.05), .5, .8, 'gold') + gems((-.95, .15, .95), .45, .85) + gems((2.3, -.85, .0), 0, .7, 'gold'); return out

def post():
    """What a letter needs: envelopes with an airmail edge, stamps, a pen tray."""
    out = []; pa, rd, nv = M('sheet', 'paper', tex='grain'), M('t-red', '#B5362A', tex='grain'), M('t-navy', '#1B2C62', tex='grain')
    def env(loc, rot):
        W, H = 2.3, 1.45; g = [box((W, H, .03), pa, .006, 1, corner=.03)]; n = 26
        for k in range(n):
            x = -W / 2 + W * (k + .5) / n; m = (rd, pa, nv, pa)[k % 4]
            if m is not pa: g += [prism([(x - .045, y), (x + .02, y), (x + .055, y + .07), (x - .01, y + .07)], .002, m, 0, 1, (0, 0, .0305)) for y in (-H / 2 + .015, H / 2 - .085)]
        g += [prism([(-W / 2 + .05, H / 2 - .11), (0, -.12), (W / 2 - .05, H / 2 - .11), (W / 2 - .07, H / 2 - .11), (0, -.095), (-W / 2 + .07, H / 2 - .11)][::-1], .0015, M('crease', '#CFC8B6'), 0, 1, (0, 0, .031))]; return place(g, loc, (0, 0, rot))
    out += env((0, 0, 0), .16) + env((.18, .10, .034), -.05)
    out += [box((.42, .52, .012), M('stamp', '#5F7FC4', tex='grain'), .002, 1, (-1.75, -.35, 0), (0, 0, .3)), box((.32, .42, .004), M('stamp2', '#F1ECDD'), 0, 1, (-1.75, -.35, .012), (0, 0, .3)), box((.42, .52, .012), M('stamp3', '#C8402F', tex='grain'), .002, 1, (-1.42, -.72, 0), (0, 0, -.2)), box((.32, .42, .004), M('stamp2'), 0, 1, (-1.42, -.72, .012), (0, 0, -.2))]; return out

AT = dict(kitchen=(21.6, 1.5), sea=(29.0, 1.4), mine=(36.4, 1.3), end=(41.9, .5))
def build():
    x0, y0, x1, y1 = DESK; d = mesh('desk', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], M('wood', 'wood', rough=.55, tex='wood')); uv = d.data.uv_layers.new(name='UVMap')
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    P = []; add = lambda parts, loc, rot=0, s=1: P.extend(place(parts, loc, (0, 0, rot), s))
    add(kitchen(), (*AT['kitchen'], 0)); add(theatre(), (*AT['sea'], 0)); add(mine(), (*AT['mine'], 0)); add(post(), (*AT['end'], 0), .12)
    add(plant(), (25.1, 4.6, 0), 1, 1.05); add(sticky('sky'), (24.9, -1.2, 0), -.2); add(clips(), (32.6, -1.4, 0)); add(papers(), (33.0, 4.2, 0), .3); add(mug(), (40.6, 3.4, 0), .5, 1.1); add(eraser(), (39.4, -1.3, 0), .4)
    return dict(desk=d, props=P)
def day():
    sx, sy = AT['sea']; light('AREA', (sx - .3, sy - .75, 2.8), (sx, sy + .7, .9), 85, (1, .93, .82), 2.2, 'footlight')
    for x in (21, 29, 37): light('AREA', (x - 3, -9, 6.5), (x, 1.2, .8), 330, (1, .95, .88), 5, 'fill')
    hide = home.day(); fr = M('frame', 'enamel'); m = Matrix.Translation(Vector((-6.2, 3.4, 5.6)) * 1.25) @ Matrix.Rotation(math.radians(-27), 4, 'Z')
    for o in hide: bpy.data.objects.remove(o)
    hide = []; bar = lambda u0, u1, v0=-26, v1=20: hide.append(box((u1 - u0, v1 - v0, .04), fr, 0, 1, ((u0 + u1) / 2, (v0 + v1) / 2, 0)))
    for u in ((-40, 12.2), (15.9, 16.2), (20.2, 20.5), (24.6, 24.9), (29.0, 29.3), (33.4, 33.7), (37.8, 38.1), (42.0, 42.3), (45, 90)): bar(*u)
    for v in (14.6, 18.2, 21.8, 11.0, 7.4): bar(10, 46, v, v + .27)
    for o in hide: o.matrix_world = m; o.visible_camera = o.visible_glossy = False; o.visible_diffuse = False
    return hide
def night():
    world((.20, .28, .58), .17)
    for (x, y), p in zip(AT.values(), (1000, 760, 700, 620)): light('SPOT', (x + 1.6, y - 2.6, 5.4), (x, y + .1, .5), p, (1, .74, .45), math.radians(74), 'far')
    kx, ky = AT['kitchen']; light('POINT', (kx + .05, ky + .5, 1.66), (0, 0, 0), 26, (1, .72, .4), .12, 'hood'); mx, my = AT['mine']; light('POINT', (mx + 1.35, my - 1.15, .28), (0, 0, 0), 26, (1, .62, .26), .10, 'lantern'); light('POINT', (mx, my + .7, .7), (0, 0, 0), 10, (1, .6, .3), .2, 'inside'); sx, sy = AT['sea']; light('AREA', (sx, sy - .7, 2.75), (sx, sy + .5, .8), 40, (.62, .74, 1), 1.6, 'moon'); return []
VIEW = dict(kitchen=((-1.2, -8.2, 4.6), (0, .1, .95)), sea=((-.8, -9.0, 4.0), (0, 0, 1.35)), mine=((-1.2, -8.4, 4.6), (0, 0, .8)), end=((0, -7.5, 5.6), (0, 0, .2)))

if __name__ == '__main__':
    mode, out = sys.argv[1], sys.argv[2]; s = reset(); O = build()
    if mode.startswith('preview'):
        w, h, n = [int(v) for v in sys.argv[3:6]]; (night if 'night' in mode else day)(); k = sys.argv[6]
        if k == 'far': camera((31, -26, 20), (31, .5, 0), 34)
        else: (x, y), (e, t) = AT[k], VIEW[k]; camera((x + e[0], y + e[1], e[2]), (x + t[0], y + t[1], t[2]), 30)
        render(out, w, h, n)
    if mode == 'bake': home.bake_all(O, out, float(sys.argv[3]) if len(sys.argv) > 3 else 1, dict(props=(2048, 2048), desk=(2048, 1024)), day, night, ('desk',))
