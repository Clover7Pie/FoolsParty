# 環境音循環：村子（風、小河、鳥）、夜晚（蟲、風）、商店（爐火）。整段用環狀拼接，頭尾本來就接得起來
from sfx import *
def ring(d, items, st=True):
    n = int(d * SR); y = np.zeros((n, 2))
    for t, x, g, p in items:
        i = (int(t * SR) + np.arange(len(x))) % n; a = (p + 1) * np.pi / 4; np.add.at(y[:, 0], i, x * g * np.cos(a) * 1.41); np.add.at(y[:, 1], i, x * g * np.sin(a) * 1.41)
    return y
def loopnoise(d, fn, seed, xf=2.):
    """連續的雜訊：多算一段再交叉淡化成環"""
    out = []
    for c in range(2): x = tf(d + xf, fn, seed + c); n, k = int(d * SR), int(xf * SR); w = np.sqrt(np.linspace(0, 1, k)); y = x[:n].copy(); y[:k] = y[:k] * w + x[n:n + k] * np.sqrt(1 - w ** 2); out.append(y)
    return np.stack(out, 1)
def lfo(t, d, s, a=.5): return 1 - a + a * (.5 + .25 * np.sin(2 * np.pi * (2 * t / d) + s) + .25 * np.sin(2 * np.pi * (3 * t / d) + 2.1 * s))
def bird(kind, r):
    if kind == 0: # 山雀：兩音「滴—答」
        f = r.uniform(3900, 4400); return mixat(.9, [(k * .28, mixat(.25, [(0, glide([f * 1.18, f * 1.16], .1, [0, 1, .8, 0]), 1), (.12, glide([f, f * .99], .1, [0, 1, .7, 0]), .8)]), 1) for k in range(int(r.integers(2, 4)))])
    if kind == 1: # 鶯：滑音加快速顫音
        f = r.uniform(2500, 3000); return mixat(1.1, [(0, glide([f, f * 1.02], .32, [0, .5, 1, .5], (1, .06)), 1), (.36, glide([f * 1.5, f * 1.9, f * 1.25], .16, [0, 1, .8, 0]), .9), (.54, glide([f * 1.25, f * 1.45], .1, [0, 1, 0]), .6)])
    f = r.uniform(4600, 5600); return mixat(.8, [(k * .055, glide([f * r.uniform(.95, 1.1), f * .8], .035, [0, 1, 0]), .5 + .5 * np.sin(k / 10 * np.pi)) for k in range(int(r.integers(5, 11)))])
def village_amb(d=26):
    r = np.random.default_rng(11); y = loopnoise(d, lambda t, f: bell(f, 420, 1.3) * lfo(t, d, 1), 1) * .5 + loopnoise(d, lambda t, f: bell(f, 2600, .8) * lfo(t, d, 3, .8), 3) * .1
    y += loopnoise(d, lambda t, f: bell(f, 1300, .8) * .6 + bell(f, 620, .6), 5) * .13; L = [(r.uniform(0, d), glide([f, f * r.uniform(1.2, 1.7)], q, [0, 1, .3, 0]), r.uniform(.05, .3), .45 + r.normal(0, .15)) for f, q in zip(r.uniform(450, 1600, 420), r.uniform(.02, .06, 420))]; y += ring(d, L) * .35
    B = []; t = .8
    while t < d - 1.2: B.append((t, room(bird(int(r.integers(3)), r), 1.4, .5), r.uniform(.12, .4), r.uniform(-.8, .8))); t += r.uniform(1.1, 3.4)
    return y / np.sqrt((y ** 2).mean()) * .02 + ring(d, B) * .06
def night_amb(d=20):
    r = np.random.default_rng(12); y = loopnoise(d, lambda t, f: bell(f, 330, 1.2) * lfo(t, d, 2), 21); y = y / np.sqrt((y ** 2).mean()) * .014; L = []
    for f, p, per, n in [(4300, -.6, 1.25, 3), (4750, .5, 1.0, 2), (3900, .1, 2.0, 4)]:
        for k in range(int(d / per)): L.append((k * per + r.normal(0, .02), mixat(.35, [(j * .055, glide([f, f * .985], .04, [0, 1, .6, 0]), .8) for j in range(n)]), r.uniform(.2, .32), p))
    L += [(t, room(glide([410, 370], .5, [0, 1, .8, 0], (1, .15)), 1.6, .5), .5, .7) for t in (5.2, 5.95, 14.1, 14.85)]; return y + ring(d, L) * .035
def shop_amb(d=16):
    r = np.random.default_rng(13); y = loopnoise(d, lambda t, f: bell(f, 170, 1.) + .25 * bell(f, 700, 1.2) * lfo(t, d, 1, .6), 31); y = y / np.sqrt((y ** 2).mean()) * .02
    L = [(t, crack(.03, r.uniform(800, 2200), r.uniform(4000, 9000), r.uniform(.001, .006)), r.uniform(.1, 1) ** 2.2, r.uniform(-.5, .2)) for t in r.uniform(0, d, int(d * 8))]; return y + ring(d, L) * .22
AMB = dict(village=(village_amb, 26), night=(night_amb, 20), shop=(shop_amb, 16))
