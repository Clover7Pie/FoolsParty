# 音效：用物理／模態／顆粒合成做「東西」的聲音（木頭、金屬、布、水、火、人群），少數疊上 CC0 真實錄音
from mix import *
from orch import I, I_, M_, C
R = np.random.default_rng(20)
def T_(d): return np.arange(int(d * SR)) / SR
def fade(x, a=.002, b=.01): n, m = int(a * SR) + 1, int(b * SR) + 1; x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def modal(d, fs, tau, amp, jitter=0, soft=0):
    t = T_(d); y = np.zeros(len(t))
    for f, q, a in zip(fs, tau, amp): f *= 1 + R.normal(0, jitter); y += a * np.exp(-t / q) * np.sin(2 * np.pi * f * t + R.uniform(0, .6))
    n = int(soft * SR)
    if n: y[:n] *= np.sin(np.linspace(0, np.pi / 2, n))
    return y
def tf(d, fn, seed=None, n=1024):
    """雜訊 × 時頻包絡：fn(t, f) 回傳大小"""
    r = np.random.default_rng(seed) if seed is not None else R; L = int(d * SR) + n; h = n // 4; F, t, Z = ss.stft(r.normal(0, 1, L), SR, nperseg=n, noverlap=n - h); G = fn(t[None, :], F[:, None] + 1); _, y = ss.istft(Z * G, SR, nperseg=n, noverlap=n - h); return y[:int(d * SR)]
bell = lambda f, c, w: np.exp(-.5 * (np.log2(f / c) / w) ** 2)
def bp(x, lo, hi, o=2): return ss.sosfilt(ss.butter(o, [lo, min(hi, 21000)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return ss.sosfilt(ss.butter(o, f, fs=SR, output='sos'), x)
def hp(x, f, o=2): return ss.sosfilt(ss.butter(o, f, 'high', fs=SR, output='sos'), x)
def mixat(d, items):
    y = np.zeros(int(d * SR))
    for t, x, g in items: i = int(t * SR); x = x[:max(0, len(y) - i)]; y[i:i + len(x)] += x * g
    return y
def norm(x, g=1.): return x / (np.abs(x).max() + 1e-9) * g
def room(x, rt=.5, wet=.15, d=None):
    h = ir(rt).mean(1); d = d or len(x) / SR + rt * .7; y = np.zeros(int(d * SR)); y[:len(x)] += x[:len(y)]; w = ss.fftconvolve(x, h)[:len(y)]; y[:len(w)] += w * wet; return y
def smp(f, tune=0, g=1): x = load(f).mean(1); e = np.abs(x); x = x[max(0, int(np.argmax(e > e.max() * .02)) - 60):]; x = ss.resample(x, int(len(x) / 2 ** (tune / 12))) if tune else x; return norm(x, g)
def mus(inst, notes, d, art='sus', bend=0):
    o = np.zeros((int(d * SR), 2), np.float32); i = I(inst); L = [dict(t=t + .02, d=q, m=midi(m) if isinstance(m, str) else m, vel=v) for t, q, m, v in notes]
    if isinstance(i, Font): i.stem(o, L)
    else: [i.note(o, n['t'], n['d'], n['m'], n['vel'], art) for n in L]
    return o.mean(1)
def glide(f, d, amp=None, harm=(1,), vib=0, vr=6):
    t = T_(d); k = np.linspace(0, 1, len(t)); fr = np.interp(k, np.linspace(0, 1, len(f)), f) * (1 + vib * np.sin(2 * np.pi * vr * t)); ph = 2 * np.pi * np.cumsum(fr) / SR; y = sum(a * np.sin(ph * (i + 1)) for i, a in enumerate(harm)); return y * (np.interp(k, np.linspace(0, 1, len(amp)), amp) if amp else 1)
S = {}
def snd(name, x, lv=-20, bright=None):
    """lv：短時最大 RMS（dB）"""
    x = np.asarray(x, float); x = hp(x - x.mean(), 40); w = min(len(x), int(.06 * SR)); r = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'valid').max()); x = x * db(lv) / (r + 1e-9); pk = np.abs(x).max()
    if pk > .89: x = np.tanh(x / pk * 1.4) / np.tanh(1.4) * min(.89, pk)
    e = np.abs(x); k = len(e) - int(np.argmax(e[::-1] > 10 ** (-62 / 20))); S[name] = fade(x[:k], .0008, .012)

# ---------- 木、石、金屬 ----------
def wood(f=900, v=1., d=.16, hard=1.): return modal(d, [f, f * 2.57, f * 4.9, f * 7.6], [.022, .013, .008, .004], [1, .55 * hard, .32 * hard, .16 * hard], .02, .0004) + fade(bp(R.normal(0, 1, int(d * SR)), 1500, 9000) * np.exp(-T_(d) / .0025)) * .5 * hard * v
def ivory(f=2100, d=.12, v=1.): return modal(d, [f, f * 1.51, f * 2.31, f * 3.4], [.011, .008, .006, .003], [1, .7 * v, .5 * v, .3 * v], .03, .0002) + bp(R.normal(0, 1, int(d * SR)), 3000, 12000) * np.exp(-T_(d) / .0012) * .55 * v
def thump(f=70, d=.35, drop=1.8, tau=.09): t = T_(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + (drop - 1) * np.exp(-t / .025))) / SR) * np.exp(-t / tau) * np.minimum(1, t / .002)
def crack(d=.1, lo=900, hi=9000, tau=.012): return bp(R.normal(0, 1, int(d * SR)), lo, hi) * np.exp(-T_(d) / tau)
def ping(f, d=.6, tau=.18, br=1.): return modal(d, [f, f * 1.0035, f * 2.71, f * 5.15, f * 8.2], [tau, tau * .9, tau * .5, tau * .25, tau * .12], [1, .6, .5 * br, .32 * br, .18 * br], .002, .0003)
def coin(f=3100, d=.5): return modal(d, [f, f * 1.47, f * 1.93, f * 2.62, f * 3.31], [.11, .09, .07, .045, .03], [1, .85, .6, .45, .3], .012, .0002) + crack(d, 4000, 14000, .0015) * .4
def whoosh(d=.35, c0=500, c1=1800, c2=700, w=.8, pk=.45): return tf(d, lambda t, f: bell(f, np.interp(t / d, [0, pk, 1], [c0, c1, c2]), w) * np.interp(t / d, [0, pk, 1], [0, 1, 0]) ** 1.8 / np.sqrt(f / 500), n=512)

# 介面：小小的木頭＋撥弦，不搶耳朵
snd('ui_move', wood(1500, .5, .07, .6), -33)
snd('ui_ok', mixat(.7, [(0, wood(1150, .8, .1, .8), .55), (.0, mus('harp', [(0, .5, 'D5', .6), (.035, .5, 'A5', .55)], .7), 9)]), -23.5)
snd('ui_ok2', mixat(.7, [(0, wood(1230, .8, .1, .8), .55), (.0, mus('harp', [(0, .5, 'E5', .6), (.035, .5, 'A5', .55)], .7), 9)]), -23.5)
snd('ui_cancel', mixat(.6, [(0, wood(820, .8, .1, .5), .6), (0, mus('harp', [(0, .3, 'A4', .55), (.06, .4, 'E4', .5)], .6), 8)]), -24.5)
def paper(d, seed, up=True):
    r = np.random.default_rng(seed); y = tf(d, lambda t, f: bell(f, 2600 if up else 1900, 1.1) * np.interp(t / d, [0, .25, .6, 1], [0, 1, .55, 0]), seed); n = int(26 * d / .3); g = np.zeros_like(y)
    for _ in range(n): i = int(r.uniform(.05, .85) * len(y)); k = int(r.uniform(.002, .009) * SR); g[i:i + k] += (r.normal(0, 1, k) * np.exp(-np.arange(k) / k * 4) * r.uniform(.2, 1))[:len(g) - i]
    return norm(y) * .6 + norm(hp(g, 1500)) * .5
snd('page', paper(.26, 3), -26.5); snd('page2', paper(.24, 9, False), -26.5)
snd('ui_open', mixat(.5, [(0, whoosh(.26, 600, 1500, 900), .8), (.02, paper(.24, 5), .5), (.15, mus('harp', [(0, .2, 'D5', .5), (.04, .3, 'F#5', .5)], .35), 6)]), -28); snd('ui_close', mixat(.35, [(0, whoosh(.22, 1300, 900, 400), .8), (.13, wood(700, .5, .1, .4), .35)]), -30)
snd('ui_err', mixat(.35, [(0, lp(wood(260, 1, .16, .5), 1800), 1), (.11, lp(wood(225, 1, .2, .5), 1600), .9)]), -25)
# 骰子：木骰碰木桌；大小力、輪替
for i in range(6): f = R.uniform(1700, 2700); snd(f'dice{i+1}', room(mixat(.3, [(0, ivory(f, .12), 1), (.0008, wood(R.uniform(420, 560), 1, .2, .5), .8), (R.uniform(.03, .05), ivory(f * 1.08, .08), .18)]), .35, .12), -21)
def shake(d, n, seed):
    r = np.random.default_rng(seed); L = []
    for k in range(n): t = d * (k + r.uniform(-.25, .25)) / n; b = .55 + .45 * abs(np.sin(np.pi * 5.5 * t)); L.append((max(0, t), ivory(r.uniform(1500, 2900), .06), b * r.uniform(.4, 1))); L.append((max(0, t), wood(r.uniform(500, 800), .5, .08, .4), b * .35))
    return mixat(d + .12, L)
snd('dice_shake', room(shake(.62, 22, 4), .3, .1), -25); snd('dice_throw', mixat(.5, [(0, whoosh(.3, 500, 1700, 900), 1), (.02, shake(.18, 6, 8), .35)]), -27)
snd('dice_settle', room(mixat(.4, [(0, ivory(1900, .08), .5), (.055, ivory(2100, .08), .4), (.095, ivory(1950, .07), .3), (.125, ivory(2050, .06), .2), (.15, wood(480, .5, .1, .3), .2)]), .3, .1), -26)
# 腳步
for i in range(4):
    r = np.random.default_rng(50 + i); snd(f'grass{i+1}', mixat(.24, [(0, tf(.16, lambda t, f: bell(f, 2300, 1.1) * np.interp(t, [0, .02, .06, .16], [0, 1, .45, 0]), 60 + i), .5), (0, lp(thump(95, .1, 1.4, .02), 400), .5), (.045, tf(.11, lambda t, f: bell(f, 3600, .9) * np.interp(t, [0, .03, .11], [0, .7, 0]), 70 + i), .3)]), -31)
    snd(f'stone{i+1}', room(mixat(.2, [(0, modal(.08, [r.uniform(600, 780), 1650, 3100], [.01, .006, .004], [1, .6, .4]), .7), (0, crack(.08, 700, 6000, .008), .5), (.03, crack(.08, 1500, 8000, .012), .22)]), .3, .1), -30)
for i in range(2): snd(f'plank{i+1}', room(mixat(.24, [(0, wood(210 + i * 26, .7, .2, .35), 1), (0, thump(120, .12, 1.3, .03), .5)]), .3, .1), -28)
snd('run', mixat(.6, [(k * .11, S[f'grass{k%4+1}'], .8 + .2 * (k % 2)) for k in range(5)]), -28)
# 商店鈴、門
def shopbell(): L = []; [L.append((t, ping(f, 1.1, .3, .7), g)) for t, f, g in [(0, 2093, 1), (.09, 2349, .7), (.19, 2093, .55), (.31, 2349, .4), (.45, 2093, .25)]]; return mixat(1.6, L)
def creak(d, f0, f1, seed, rough=.4):
    r = np.random.default_rng(seed); t = 0; y = np.zeros(int(d * SR) + 4000)
    while t < d: f = np.interp(t / d, [0, .5, 1], [f0, f1, f0 * 1.1]) * (1 + r.normal(0, rough * .15)); i = int(t * SR); n = 900; y[i:i + n] += np.exp(-np.arange(n) / 90) * r.uniform(.6, 1) * np.sin(np.arange(n) * .13); t += 1 / f
    y = y[:int(d * SR)]; y = sum(bp(y, c * .9, c * 1.12) * a for c, a in [(480, 1), (940, .9), (1500, .7), (2600, .4)]); k = np.linspace(0, 1, len(y)); return norm(y * np.interp(k, [0, .1, .8, 1], [0, 1, .8, 0]))
snd('door', room(mixat(1.9, [(0, creak(.42, 55, 120, 3), .35), (.3, shopbell(), .8), (.36, wood(180, 1, .2, .3), .5)]), .5, .15), -24)
snd('bell', room(shopbell(), .6, .15), -26)
# 錢、寶物、藥水
for i in range(3): f = [2950, 3240, 3480][i]; snd(f'coin{i+1}', mixat(.6, [(0, coin(f), 1), (.075, coin(f * 1.26), .8)]), -25)
snd('coins', mixat(.95, [(t, coin(R.uniform(2700, 4300), .35), g) for t, g in zip(np.sort(R.uniform(0, .5, 15)), R.uniform(.35, 1, 15))]), -24)
snd('item', room(mixat(1.6, [(0, mus('harp', [(k * .055, .8, m, .6 + k * .03) for k, m in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6'])], 1.5), 1), (.24, mus('glock', [(0, 1, 'A6', .6), (.07, 1, 'D7', .62)], 1.3), .6)]), 1., .2), -24)
def glug(n=4): L = [(k * .13, glide([260 + k * 30, 620 + k * 60], .085, [0, 1, 0]), 1 - k * .1) for k in range(n)]; return mixat(n * .13 + .1, L)
snd('potion', room(mixat(1.2, [(0, thump(420, .06, 1.8, .012), .9), (.0, crack(.05, 800, 5000, .006), .5), (.17, glug(4), .55), (.17, tf(.55, lambda t, f: bell(f, 1700, .8) * .5 * (1 + np.sin(2 * np.pi * 7.6 * t)) * np.interp(t, [0, .05, .5, .55], [0, 1, .6, 0]), 5), .1), (.72, mus('glock', [(0, .5, 'E6', .4), (.05, .5, 'B6', .4)], .5), 2)]), .5, .1), -25)
snd('chest', room(mixat(1.0, [(0, creak(.3, 70, 150, 8), .4), (.26, wood(230, 1, .2, .5), .9), (.3, tf(.6, lambda t, f: bell(f, 5000, .6) * np.exp(-t / .09), 6), .03), (.32, mus('harp', [(0, .6, 'D6', .5), (.05, .6, 'A6', .5)], .65), 4)]), .6, .15), -25)
# 揮、砍、打
for i in range(3): snd(f'whoosh{i+1}', whoosh([.3, .36, .26][i], 400, [1500, 1150, 2000][i], 600), -28)
snd('whoosh_big', whoosh(.6, 200, 900, 300, 1.), -25); snd('dash', mixat(.4, [(0, whoosh(.32, 900, 2600, 700, .7, .25), 1), (0, S['grass2'], 1.6)]), -27)
def blade(d=.5, f=3300): return modal(d, [f, f * 1.34, f * 1.83, f * 2.44], [.16, .12, .08, .05], [1, .8, .7, .5], .01, .004)
for i in range(3): snd(f'slash{i+1}', mixat(.6, [(0, whoosh(.2, 900, [3200, 3800, 2700][i], 1400, .7, .5), 1), (.075, blade(.4, [3300, 3700, 2900][i]), .05), (.08, crack(.08, 2500, 12000, .01), .35)]), -23)
SL = sorted(glob.glob(I_ + 'Slapstick/*.wav'))
def body(i, big): return mixat(.8 if big else .4, [(0, thump(62 if big else 95, .5 if big else .25, 2.4, .13 if big else .05), 1.3 if big else .9), (0, crack(.12, 500, 5000, .02 if big else .012), .7), (.001, wood(190 + i * 30, 1, .16, .3), .4), (.0, smp(SL[i % len(SL)], -3 - i), .35 if big else .2), (.02, tf(.3, lambda t, f: bell(f, 700, 1.2) * np.exp(-t / .06), 40 + i), .1)])
for i in range(3): snd(f'hit{i+1}', body(i, False), -20); snd(f'heavy{i+1}', room(body(i, True), .5, .14), -16)
snd('thud', room(mixat(.4, [(0, thump(75, .3, 1.7, .06), 1), (0, tf(.25, lambda t, f: bell(f, 900, 1.2) * np.exp(-t / .05), 12), .2), (.09, thump(85, .15, 1.4, .03), .35)]), .3, .08), -21)
snd('arrow_shot', mixat(.5, [(0, modal(.3, [196, 392, 611, 1240], [.05, .035, .02, .01], [1, .6, .4, .3]), .8), (0, crack(.05, 1500, 8000, .004), .5), (.012, whoosh(.26, 2200, 3600, 1800, .5, .2), .7)]), -24)
snd('arrow_hit', mixat(.45, [(0, wood(330, 1, .16, .6), 1), (0, thump(130, .1, 1.6, .025), .7), (.012, modal(.35, [92, 184, 277], [.09, .06, .04], [1, .7, .4]) * (1 + .5 * np.sin(2 * np.pi * 31 * T_(.35))), .35)]), -22)
snd('dodge', mixat(.35, [(0, whoosh(.2, 700, 2300, 1200, .7, .35), 1), (.13, S['grass1'], 1.4)]), -27)
# 魔法
def shimmer(d, lo, hi, n, seed, rise=True):
    r = np.random.default_rng(seed); L = []; sc = [0, 2, 4, 7, 9]
    for k in range(n): u = k / n; m = lo + (hi - lo) * (u if rise else 1 - u) + r.uniform(-4, 4); o = int(m // 12) * 12 + min(sc, key=lambda q: abs(q - m % 12)) + 2; L.append((u * d * .8, ping(hz(o), .5, .13, .4), r.uniform(.3, 1) * (.4 + .6 * u)))
    return mixat(d + .4, L)
snd('charge', room(mixat(1.3, [(0, shimmer(.85, 74, 98, 26, 4), 1), (0, tf(.95, lambda t, f: bell(f, 600 * 2 ** (t * 2.4), .5) * (t / .95) ** 1.5, 5), .22), (0, glide([110, 220], .95, [0, .4, 1, 0], (1, .4, .2)), .5)]), .8, .2), -26)
snd('burst', room(mixat(1.3, [(0, thump(58, .7, 2.6, .17), 1.2), (0, tf(.8, lambda t, f: bell(f, 1500 * np.exp(-t * 3) + 250, 1.2) * np.exp(-t / .13), 9), .5), (.02, shimmer(.45, 100, 80, 18, 8, False), .35)]), .8, .2), -17)
snd('holy', room(mixat(1.9, [(0, mus('choir', [(0, .9, m, .6) for m in ('D4', 'A4', 'D5', 'F#5')], 1.8), 3), (0, ping(hz(86), 1.4, .5, .5), .13), (.05, ping(hz(93), 1.3, .45, .5), .1), (.02, shimmer(.6, 84, 100, 14, 14), .12), (0, tf(1.1, lambda t, f: bell(f, 4500, .8) * np.interp(t, [0, .1, 1.1], [0, 1, 0]) ** 2, 13), .04)]), 1.4, .3), -21)
def crackle(d, rate, seed, amp=1.): r = np.random.default_rng(seed); L = [(t, crack(.03, r.uniform(900, 2500), r.uniform(5000, 11000), r.uniform(.0008, .004)), r.uniform(.15, 1) ** 2 * amp) for t in np.sort(r.uniform(0, d, int(d * rate)))]; return mixat(d + .05, L)
snd('fire', mixat(1.1, [(0, tf(1.05, lambda t, f: (bell(f, 420, 1.1) + .35 * bell(f, 1800, 1)) * np.interp(t, [0, .08, .55, 1.05], [0, 1, .7, 0]) * (1 + .35 * np.sin(2 * np.pi * 13 * t)), 16), 1), (.05, crackle(.8, 40, 17), .35)]), -18)
snd('smoke', tf(.55, lambda t, f: bell(f, 800 * np.exp(-t * 2) + 250, 1.1) * np.interp(t, [0, .02, .1, .55], [0, 1, .5, 0]), 18), -25)
def drops(d, n, seed, lo=500, hi=1900): r = np.random.default_rng(seed); L = []; [L.append((t, glide([f, f * r.uniform(1.25, 1.9)], q, [0, 1, .3, 0]), r.uniform(.2, 1))) for t, f, q in zip(np.sort(r.beta(1.2, 2.4, n) * d), r.uniform(lo, hi, n), r.uniform(.018, .05, n))]; return mixat(d + .06, L)
snd('splash', room(mixat(1.1, [(0, thump(90, .2, 1.6, .05), .6), (0, tf(.8, lambda t, f: (bell(f, 1100, 1.1) + .5 * bell(f, 4200, .9)) * np.interp(t, [0, .015, .12, .8], [0, 1, .45, 0]) ** 1.4, 21), .7), (.06, drops(.8, 34, 22), .4)]), .4, .1), -18)
snd('drip', drops(.22, 4, 25, 700, 1500), -28)
# 角色、喜劇
snd('pop', mixat(.2, [(0, glide([340, 900], .06, [0, 1, .2, 0], (1, .25)), 1), (0, crack(.03, 1200, 6000, .003), .3)]), -24)
snd('ex', mixat(.55, [(0, mus('violins', [(0, .12, 'E5', .9), (0, .12, 'B5', .9)], .4, 'pizz'), 6), (0, wood(1300, 1, .1, 1), .5), (.045, mus('glock', [(0, .3, 'B6', .5)], .4), 2)]), -24)
FL = {os.path.basename(f): f for f in glob.glob(I_ + 'Flexatone/*.wav')}
snd('boing', mixat(.6, [(0, glide([190, 330, 210, 280, 225, 240], .5, [0, 1, .7, .4, .15, 0], (1, .55, .35, .2)), 1), (0, wood(400, .5, .08, .3), .3)]), -24)
for i in range(2): snd(f'hop{i+1}', mixat(.24, [(0, glide([240 + 40 * i, 520 + 60 * i], .1, [0, 1, .4, 0], (1, .3)), .6), (.0, S['grass1'], 1.2), (.13, S[f'grass{i+2}'], 1.3)]), -29)
snd('slide_down', glide([1250, 1180, 700, 330], .62, [0, 1, .9, 0], (1, .12, .05), .012, 7) + .05 * tf(.62, lambda t, f: bell(f, 1200, .7) * np.interp(t, [0, .1, .62], [0, 1, 0]), 30)[:len(T_(.62))], -26)
snd('slide_up', glide([380, 700, 1350, 1900], .42, [0, 1, .9, 0], (1, .12, .05), .01, 7), -27)
snd('fly', mixat(.9, [(0, glide([420, 900, 1500, 1250], .7, [0, .8, 1, 0], (1, .1), .01), .35), (0, whoosh(.55, 400, 1500, 500, .9, .3), 1)]), -24)
snd('stars', room(mixat(1.2, [(k * .13, ping(hz(m), .5, .14, .5), g) for k, (m, g) in enumerate([(93, 1), (90, .8), (95, .85), (91, .65), (96, .6), (92, .4)])]), .6, .15), -29)
snd('faint', room(mixat(1.3, [(0, S['slide_down'], 1), (.5, S['thud'], 1.1), (.62, S['stars'], .9)]), .4, .08), -23)
snd('sparkle', room(shimmer(.4, 88, 104, 10, 33), .8, .2), -29)
snd('sigh', bp(tf(.6, lambda t, f: bell(f, 700 - 380 * t, .45) * np.interp(t, [0, .12, .6], [0, 1, 0]), 34), 200, 3000), -31)
def formant(src, F): return sum(bp(src, c / 2 ** (w / 2), c * 2 ** (w / 2)) * a for c, w, a in F)
def saw(f, d, amp, vib=.01, vr=5.5, seed=0): t = T_(d); k = np.linspace(0, 1, len(t)); fr = np.interp(k, np.linspace(0, 1, len(f)), f) * (1 + vib * np.sin(2 * np.pi * vr * t + seed)); p = np.cumsum(fr) / SR % 1; return (p * 2 - 1) * np.interp(k, np.linspace(0, 1, len(amp)), amp)
gh = glide([330, 470, 440, 300, 270], 1.25, [0, .8, 1, .6, 0], (1, .3, .12), .02, 5.2); snd('ghost', room(gh + formant(saw([165, 235, 220, 150, 135], 1.25, [0, .8, 1, .6, 0], .02, 5.2), [(500, .4, .5), (900, .4, .3)]) * .4 + .05 * tf(1.25, lambda t, f: bell(f, 900, .8) * np.interp(t, [0, .4, 1.25], [0, 1, 0]), 35)[:len(gh)], 1.8, .5), -25)
def snort(seed, d=.24): return formant(tf(d, lambda t, f: np.interp(t, [0, .02, .1, d], [0, 1, .7, 0]) * (1 + .8 * np.sin(2 * np.pi * 42 * t)), seed) * 1. + saw([95, 80, 62], d, [0, 1, .6, 0], .06, 30) * .8, [(380, .5, 1), (900, .5, .7), (2300, .6, .3)])
snd('snort', lp(mixat(.75, [(0, snort(36), 1), (.33, snort(37, .3), .85)]), 3600), -21); snd('growl', formant(saw([90, 120, 82, 66], .9, [0, 1, .8, 0], .08, 27) + .5 * R.normal(0, 1, len(T_(.9))) * np.interp(T_(.9), [0, .1, .9], [0, 1, 0]), [(420, .5, 1), (1000, .5, .5)]), -20)
snd('gallop', room(mixat(.95, [(k * .092 + (.02 if k % 3 == 2 else 0), thump(78 + 8 * (k % 3), .12, 1.5, .03) + np.pad(crack(.06, 400, 3000, .01), (0, len(T_(.12)) - len(T_(.06)))) * .4, .5 + .5 * np.sin(np.pi * (k + 1) / 11)) for k in range(10)]), .3, .1), -19)
snd('rumble', lp(tf(1.2, lambda t, f: bell(f, 70, .9) * np.interp(t, [0, .15, .7, 1.2], [0, 1, .7, 0]) * (1 + .5 * np.sin(2 * np.pi * 9 * t)), 38), 300) + .06 * crackle(1.15, 22, 39), -18)
snd('slime', mixat(.5, [(0, formant(tf(.35, lambda t, f: np.interp(t, [0, .04, .35], [0, 1, 0]), 41), [(420, .5, 1), (1300, .4, .5)]), 1), (.02, glide([180, 420, 150], .22, [0, 1, 0], (1, .4)), 1), (.17, drops(.2, 6, 42, 300, 900), .5)]), -23)
snd('rope', creak(.75, 24, 46, 43, 1.), -26); snd('grunt_rope', mixat(.6, [(0, creak(.5, 40, 90, 45, 1.), 1), (.3, S['thud'], .4)]), -24)
def crowd(d, n, seed, yay=True):
    r = np.random.default_rng(seed); y = np.zeros(int(d * SR))
    for k in range(n):
        f = r.uniform(130, 420); q = d * r.uniform(.5, .82); s = r.uniform(0, d - q) * .6; up = r.uniform(1.1, 1.6); src = saw([f, f * up, f * up * 1.03, f * r.uniform(.85, 1)], q, [0, r.uniform(.6, 1), .8, 0], .018, r.uniform(4, 7), k); sh = 1.0 if f < 230 else 1.18
        v = formant(src, [(760 * sh, .35, 1), (1220 * sh, .3, .7), (2700 * sh, .3, .32)]); i = int(s * SR); y[i:i + len(v)] += v[:len(y) - i] * r.uniform(.4, 1)
    cl = crackle(d - .1, 55, seed + 1) if yay else np.zeros(1); y = norm(y); y[:len(cl)] += norm(bp(cl, 700, 4500)) * .22; y += .1 * norm(tf(d, lambda t, f: bell(f, 1300, .9) * np.interp(t / d, [0, .3, .7, 1], [0, 1, .6, 0]), seed + 2)); return y
CP = sorted(glob.glob(I_ + 'Claps/Clap_rr*.wav')); r = np.random.default_rng(3)
def claps(d, n, seed): r = np.random.default_rng(seed); return mixat(d, [(t, smp(CP[int(r.integers(len(CP)))], r.uniform(-3, 3)), r.uniform(.2, .7)) for t in np.sort(r.uniform(.1, d - .4, n))])
snd('cheer', room(mixat(1.9, [(0, crowd(1.6, 26, 50), 1), (.1, claps(1.7, 26, 5), .5)]), .8, .2), -22); snd('cheer_small', room(crowd(.8, 9, 60), .5, .15), -25); snd('aww', room(formant(sum(saw([f, f * .95, f * .7], 1., [0, 1, .7, 0], .015, 5, i) for i, f in enumerate([180, 215, 262, 330, 145, 390])), [(620, .4, 1), (1050, .35, .6), (2500, .3, .2)]), .6, .2), -26)
# 回合、倒數、樂器小句
snd('turn', room(mixat(1.3, [(0, mus('glock', [(0, .8, 'D6', .55), (.11, 1, 'A6', .6)], 1.2), 1), (0, mus('harp', [(0, .8, 'D5', .55), (.11, .9, 'A5', .58)], 1.2), 1)]), .8, .18), -25)
snd('tick', room(wood(1000, 1, .12, .8), .3, .1), -25); snd('go', room(mixat(.9, [(0, wood(1330, 1, .12, .9), .5), (0, mus('glock', [(0, .7, 'E7', .6), (0, .7, 'B6', .5)], .8), 2)]), .5, .15), -24)
snd('good', room(mixat(1.0, [(0, mus('harp', [(k * .06, .5, m, .62) for k, m in enumerate(['G5', 'B5', 'D6'])], .9), 1), (.12, mus('glock', [(0, .6, 'G6', .5)], .7), .7)]), .7, .15), -25)
snd('great', room(mixat(1.6, [(0, mus('harp', [(k * .05, .8, m, .66) for k, m in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'])], 1.5), 1), (.2, mus('glock', [(0, 1, 'A6', .6), (.08, 1, 'D7', .62)], 1.2), .7), (.18, mus('trumpet', [(0, .1, 'A4', .6), (.1, .1, 'A4', .6), (.2, .5, 'D5', .72)], 1.2, 'stac'), .8)]), 1., .2), -22)
snd('bad', room(mixat(.9, [(0, mus('bassoon', [(0, .16, 'E3', .7), (.17, .4, 'Bb2', .74)], .8, 'stac'), 1.), (0, mus('celli', [(0, .1, 'E3', .7), (.17, .3, 'Bb2', .7)], .7, 'pizz'), 1)]), .5, .12), -23)
snd('awful', room(mixat(1.0, [(0, thump(60, .5, 2., .13), .8), (0, mus('tuba', [(0, .5, 'E2', .8)], .9), 2.2), (0, mus('trombone', [(0, .5, 'Bb2', .8)], .9), 1.6), (.02, S['growl'], .7)]), .6, .16), -20)
snd('note', mus('recorder', [(0, .14, 'A5', .5), (.15, .2, 'D6', .55)], .5, 'stac'), -28)
def write_sprite(names, path, kbps=96):
    """拼成一張大圖那樣的音檔：開頭放一個定位尖刺，播放時量它在哪裡，就知道解碼多了多少延遲"""
    y = [np.zeros(int(.1 * SR))]; mk = np.zeros(int(.1 * SR)); k = np.arange(200); mk[:200] = np.hanning(200) * np.sin(k / 200 * np.pi * 8) * .8; y.append(mk); t = .2; m = {}
    for n in names: x = S[n]; m[n] = [round(t, 4), round(len(x) / SR, 4)]; pad = np.zeros(int(round((len(x) / SR + .06) * SR)) - len(x)); y += [x, pad]; t += (len(x) + len(pad)) / SR
    y.append(np.zeros(int(.1 * SR))); mp3(np.concatenate(y)[:, None].repeat(2, 1), path, kbps, 1); return m
if __name__ == '__main__':
    import json; tot = sum(len(x) for x in S.values()) / SR; print(len(S), '個', '%.1fs' % tot); pickle.dump(S, open('out/sfx.pkl', 'wb'))
    for n, x in S.items(): F = np.abs(np.fft.rfft(x, 1 << 16)); fr = np.fft.rfftfreq(1 << 16, 1 / SR); print(f"{n:12s} {len(x)/SR:.2f}s 峰{np.abs(x).max():.2f} 起音{int(np.argmax(np.abs(x)>np.abs(x).max()*.3)/44.1)}ms 重心{int((F*fr).sum()/F.sum())}Hz")
