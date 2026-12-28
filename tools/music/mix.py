# 樂譜語法、伴奏產生、混音、無縫循環、輸出
from engine import *
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7], '7sus4': [0, 5, 7, 10], 'add9': [0, 4, 7, 2], 'madd9': [0, 3, 7, 2], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], 'dim': [0, 3, 6], 'dim7': [0, 3, 6, 9], 'm7b5': [0, 3, 6, 10], 'aug': [0, 4, 8], '9': [0, 4, 7, 10, 2], '7b9': [0, 4, 7, 10, 1], '5': [0, 7], 'maj9': [0, 4, 7, 11, 2], 'm9': [0, 3, 7, 10, 2], 'mmaj7': [0, 3, 7, 11]}
class Chord:
    def __init__(s, t):
        s.t = t; a, _, b = t.partition('/'); m = re.match(r'^([A-G][#b]?)(.*)$', a); r = lambda n: (PC[n[0]] + n.count('#') - n.count('b')) % 12
        s.root = r(m[1]); s.pcs = [(s.root + i) % 12 for i in QUAL[m[2]]]; s.bass = r(b) if b else s.root; s.all = set(s.pcs) | {s.bass}; s.q = m[2]
def near(pc, lo, hi, tgt): c = [m for m in range(lo, hi + 1) if m % 12 == pc % 12]; return min(c, key=lambda m: abs(m - tgt))
class Part:
    def __init__(s, song, name, inst, gain=0, pan=0, rev=.25, eq=(), hum=.007, push=0, art='sus', width=1., vib=None, mono=False, comp=0): s.__dict__.update(locals()); s.s = song; s.notes = []; s.keep = []
    def add(s, text, at=1, vel=.65, oct=0, tr=0, art=None, gate=.97, beat=0, **kw):
        """at：第幾小節（1 起算）。語法：C5:1.5 拍長沿用、| 小節線、r 休止、' 斷奏、> 重音、_ 圓滑接下一個、(D5) 裝飾音、a+b 和音、{.6} 力度"""
        S = s.s; b = (at - 1) * S.bpb + beat; b0 = b; dur = 1.; L = []; toks = text.replace('\n', ' ').split(); lv = None
        for tk in toks:
            if tk == '|':
                rem = (b - (at - 1) * S.bpb) % S.bpb; assert min(rem, S.bpb - rem) < 1e-3, f'{S.name}/{s.name} 小節不對 at {at} beat {b} near "{text[:60]}"'; continue
            if tk[0] == '{': lv = float(tk[1:-1]); continue
            m = re.match(r"^(?:\(([^)]+)\))?([A-Gr][^:'>_]*)(?::([\d./]+))?([\'>_~-]*)$", tk); assert m, (S.name, s.name, tk)
            if m[3]: dur = eval(m[3])
            if m[2] != 'r': L.append(dict(b=b, d=dur, p=[midi(q) + 12 * oct + tr for q in m[2].split('+')], g=[midi(q) + 12 * oct + tr for q in m[1].split()] if m[1] else None, mod=m[4], lv=lv))
            b += dur
        n = len(L); ph = []; k0 = 0 # 分句：遇到休止或每 8 拍換一句，句子裡往最高音推、往句尾收
        for i in range(n):
            if i == n - 1 or L[i + 1]['b'] - L[i]['b'] - L[i]['d'] > .4 or (L[i + 1]['b'] - L[k0]['b'] >= 2 * S.bpb): ph += [(k0, i)] * (i - k0 + 1); k0 = i + 1
        for i, q in enumerate(L):
            v = q['lv'] if q['lv'] is not None else (vel[0] + (vel[1] - vel[0]) * (q['b'] - b0) / max(1e-6, b - b0)) if isinstance(vel, tuple) else vel
            st = "'" in q['mod']; a = art or ('stac' if st and 'stac' in s.inst.arts else s.art)
            a0, z0 = ph[i]; top = [max(z['p']) for z in L[a0:z0 + 1]]; hi_, lo_ = max(top), min(top)
            if z0 > a0 and hi_ > lo_: v += .11 * ((max(q['p']) - lo_) / (hi_ - lo_) - .5) + (.05 * np.sin(np.pi * (q['b'] - L[a0]['b']) / (L[z0]['b'] - L[a0]['b'] + 1e-6)) - .03)
            if '>' in q['mod']: v += .13
            sl = '_' in q['mod']; ps = i > 0 and '_' in L[i - 1]['mod'] and abs(L[i - 1]['b'] + L[i - 1]['d'] - q['b']) < 1e-3
            for p in q['p']: s.put(q['b'], q['d'] * (.45 if st else 1 if sl else gate), p, v, a, leg=ps, lego=sl, grace=q['g'], full=q['d'], tr='~' in q['mod'], **kw)
        return s
    def put(s, b, d, m, v, art=None, **kw): s.notes.append(dict(b=b, d=d, m=m, v=v, art=art or s.art, **kw)); return s
    def drum(s, pats, at=1, step=.5, vel=.6, reps=1):
        """pats：{'鼓名': 'X.x.-.'}，X 重 x 中 - 輕"""
        for r in range(reps):
            for k, p in pats.items():
                p = p.replace(' ', '').replace('|', '')
                for i, c in enumerate(p):
                    if c != '.': s.put((at - 1) * s.s.bpb + (r * len(p) + i) * step, step, k, vel + dict(X=.2, x=0, o=-.12).get(c, -.26))
        return s
class Song:
    def __init__(s, name, bpm, bpb, bars, seed=1, loop=True, tempo=None, tail=3.5, lufs=-18, sr_rev=2.0, wet=0, air=0, cap=0): s.__dict__.update(locals()); s.parts = []; s.ch = []; s.rng = np.random.default_rng(seed); s.beats = bpb * bars; s.scale = {0, 2, 4, 6, 7, 9, 11}
    def part(s, *a, **k): p = Part(s, *a, **k); s.parts.append(p); return p
    def chords(s, text, at=1):
        b = (at - 1) * s.bpb
        for bar in [x for x in text.replace('\n', ' ').split('|') if x.strip()]:
            c = bar.split(); k = 0
            for x in c:
                if ':' in x: x, d = x.split(':'); d = float(d)
                else: d = s.bpb / len(c)
                if x != '%': s.ch.append((b + k, d, Chord(x)))
                else: s.ch.append((b + k, d, s.ch[-1][2]))
                k += d
            assert abs(k - s.bpb) < 1e-3, (s.name, bar); b += s.bpb
        s.ch.sort(key=lambda q: q[0])
    def at(s, b): r = None; [r := c for c in s.ch if c[0] <= b + 1e-6]; return r[2] if r else None
    def span(s, a, z): return [(max(b, (a - 1) * s.bpb), d, c) for b, d, c in s.ch if (a - 1) * s.bpb - 1e-6 <= b < z * s.bpb - 1e-6]
    # ---------- 伴奏 ----------
    def pad(s, parts, a, z, lo=55, hi=76, vel=.45, start=None, art=None, drop=(), rep=False):
        """聲部進行：每個聲部走最近的和弦音。parts 由低到高"""
        n = len(parts); prev = start or list(np.linspace(lo + 3, hi - 5, n)); import itertools
        for b, d, c in s.span(a, z):
            opts = [[m for m in range(lo, hi + 1) if m % 12 in c.pcs] for _ in range(n)]; best = None
            for v in itertools.product(*[[m for m in o if abs(m - p) <= 7] or o for o, p in zip(opts, prev)]):
                if any(v[i] >= v[i + 1] for i in range(n - 1)): continue
                pcs = {m % 12 for m in v}; need = [c.pcs[1 if len(c.pcs) > 1 else 0]] + ([c.pcs[-1]] if c.q in ('7', 'maj7', 'm7', '9', 'm9', '7sus4', 'dim7', 'm7b5', 'add9') else []); cost = sum(abs(x - y) for x, y in zip(v, prev)) + 6 * sum(q not in pcs for q in need) + 1.5 * (n - len(pcs)) + sum(2 for i in range(n - 1) if v[i + 1] - v[i] > 12) + (9 if 'maj7' in c.q and v[0] % 12 == c.pcs[3] else 0)
                if best is None or cost < best[0]: best = (cost, v)
            v = best[1]; prev = list(v); vv = vel if not isinstance(vel, tuple) else vel[0] + (vel[1] - vel[0]) * (b - (a - 1) * s.bpb) / ((z - a + 1) * s.bpb)
            for p, m in zip(parts, v): p.put(b, d * .98, m, vv, art, lego=True, leg=False, pad=True)
    def arp(s, part, a, z, pat, step=.5, lo=48, hi=79, vel=.5, ring=1.6, art=None, acc=0):
        """pat：和弦音往上數第幾個（None 休止、'b' 低音）"""
        for b, d, c in s.span(a, z):
            bs = near(c.bass, lo - 12, lo + 4, lo - 2); L = [m for m in range(max(lo, bs + 1), hi + 1) if m % 12 in c.pcs]
            for i in range(int(round(d / step))):
                pt = pat[int(b // s.bpb) % len(pat)] if isinstance(pat[0], list) else pat; k = pt[(int(round((b % s.bpb) / step)) + i) % len(pt)] # 可以給好幾種彈法，每小節換
                if k is None: continue
                m = bs if k == 'b' else L[min(k, len(L) - 1)]; part.put(b + i * step, step * ring, m, vel + (.08 if k == 'b' else 0) + (acc if i % 2 == 0 else -acc) + s.rng.normal(0, .02), art, acc=True)
    def bass(s, part, a, z, pat, lo=36, hi=52, vel=.6, art=None, gate=.9):
        """pat：[(拍, 長, 'r'|'5'|'8'|'3'|'a'（往下一個和弦的導音）, 力度差)]，以和弦長度為單位"""
        sp = s.span(a, z); prev = lo + 6
        for i, (b, d, c) in enumerate(sp):
            r = near(c.bass, lo, hi, prev if abs(prev - (lo + hi) / 2) < 7 else (lo + hi) / 2); prev = r
            for q in pat:
                if q[0] >= d - 1e-6: continue
                nx = sp[(i + 1) % len(sp)][2].bass; t = near(nx, lo, hi + 3, r)
                fifth = (c.root + QUAL[c.q][2 if len(QUAL[c.q]) > 2 else 1]) % 12
                m = dict(r=r, **{'8': r + 12 if r + 12 <= hi + 5 else r, '5': near(fifth, max(lo, r - 7), r + 12, r + 7 if r + 7 <= hi else r - 5), '3': near(c.pcs[1], r, r + 11, r + 4)}, a=t + (1 if t <= r else -1) if t != r else r, d=(lambda u: next(m for m in ([u + 1, u + 2] if u <= r else [u - 1, u - 2]) if m % 12 in s.scale) if u != r else r)(near(nx, lo, hi + 3, r)))[q[2]]
                part.put(b + q[0], min(q[1], d - q[0]) * gate, m, vel + (q[3] if len(q) > 3 else 0), art, acc=True)
    def strum(s, part, a, z, pat, step=.5, vel=.5, ring=None, spread=.014, frets=5):
        """吉他：照標準調弦排指法。pat 每格：D 下刷、U 上刷、B 只彈低音、数字 = 撥那條和弦音、. 休止"""
        tun = [40, 45, 50, 55, 59, 64]
        pats = pat if isinstance(pat[0], list) else [pat]
        for b, d, c in s.span(a, z):
            pat = pats[int(b // s.bpb) % len(pats)]; sh = []; got = False
            for k, o in enumerate(tun):
                if not got:
                    f = [x for x in range(0, frets) if (o + x) % 12 == c.bass]
                    if f and (k < 3): sh.append(o + f[0]); got = True
                    continue
                f = [x for x in range(0, frets) if (o + x) % 12 in c.pcs]
                if f: sh.append(o + f[0])
            have = {m % 12 for m in sh}
            for i in range(int(round(d / step))):
                q = pat[(int(round((b % s.bpb) / step)) + i) % len(pat)]; t = b + i * step; h = s.rng.normal(0, .025)
                nxt = next((j for j in range(1, 99) if pat[(int(round((b % s.bpb) / step)) + i + j) % len(pat)] in 'DU'), 4); R = min((ring or nxt * step), d - i * step + .05)
                if q in 'DUdu':
                    L = sh if q in 'Dd' else sh[-4:][::-1]
                    for j, m in enumerate(L): part.put(t, R, m, vel + (.06 if q == 'D' else -.06 if q == 'U' else -.12) - j * .012 + h, off=j * spread * (1 if q in 'Dd' else .7), acc=True)
                elif q == 'B': part.put(t, d - i * step, sh[0], vel + .08 + h, acc=True)
                elif q.isdigit(): part.put(t, min(3 * step, d - i * step), sh[max(1, len(sh) - 1 - int(q))], vel + h, acc=True)
    # ---------- 算聲音 ----------
    def sec(s, b):
        if not s.tempo: return b * 60 / s.bpm
        if not hasattr(s, '_tm'):
            g = np.arange(0, s.beats + 1 / 64, 1 / 64); bp = np.interp(g, [t[0] for t in s.tempo], [t[1] for t in s.tempo]); s._tm = (g, np.concatenate([[0], np.cumsum(60 / ((bp[1:] + bp[:-1]) / 2) / 64)]))
        g, c = s._tm; return float(np.interp(b, g, c)) if b <= s.beats else float(c[-1] + (b - s.beats) * 60 / s.tempo[-1][1])
    def events(s, p):
        rng = np.random.default_rng(zlib.crc32((s.name + p.name).encode()) + s.seed); out = []; dr = 0; cnt = {}
        for q in sorted(p.notes, key=lambda n: (n['b'], n['m'] if not isinstance(n['m'], str) else 0)):
            dr = dr * .8 + rng.normal(0, p.hum * .6); t = s.sec(q['b']); d = s.sec(q['b'] + q['d']) - t; t += dr + rng.normal(0, p.hum * .4) + p.push + q.get('off', 0)
            v = q['v'] + rng.normal(0, .022) + (.02 if abs(q['b'] % s.bpb) < .01 else 0); k = (q['m'] if isinstance(q['m'], str) else int(q['m']) // 2, q['art']); cnt[k] = cnt.get(k, -1) + 1
            e = dict(t=t, d=d, m=q['m'], vel=float(np.clip(v, .08, 1)), art=q['art'], leg=q.get('leg', False), lego=q.get('lego', False), rr=cnt[k], shape=q.get('shape'), bend=q.get('bend', 0))
            if q.get('grace'):
                g = q['grace']; w = .07
                for i, m in enumerate(g): out.append(dict(e, t=t - (len(g) - i) * w + .02, d=w, m=m, vel=e['vel'] * .8, lego=True, leg=i > 0)); 
                e['leg'] = True; e['t'] = t + .02; e['d'] -= .02
            if q.get('tr') and e['d'] > .3:
                n = max(4, int(e['d'] / .075)); n += n % 2; w = e['d'] / n
                for i in range(n): out.append(dict(e, t=t + i * w, d=w, m=e['m'] + (2 if i % 2 else 0), leg=i > 0, lego=i < n - 1, vel=e['vel'] * (.85 + .15 * i / n)))
                continue
            out.append(e)
        return out
    PRE = .12
    def stem(s, p):
        L = s.sec(s.beats); N = int((L + s.tail + .3 + s.PRE + (0 if s.loop else 2)) * SR); o = np.zeros((N, 2), np.float32); ev = s.events(p); ev2 = [dict(e, t=e['t'] + s.PRE) for e in ev]
        if s.loop: ev2 += [dict(e, t=e['t'] + L) for e in ev2 if e['t'] + L < N / SR]
        if isinstance(p.inst, Font): p.inst.stem(o, ev2)
        else:
            for e in ev2:
                a = {k: e[k] for k in ('t', 'd', 'm', 'vel', 'rr')} if isinstance(p.inst, Kit) else e
                if isinstance(p.inst, Kit): p.inst.note(o, a['t'], a['d'], a['m'], a['vel'], a['rr'])
                else: p.inst.note(o, e['t'], e['d'], e['m'], e['vel'], e['art'], e['leg'], e['lego'], e['rr'], e['bend'], p.vib, e['shape'])
        return o
    def mix(s, solo=None, verbose=True):
        L = s.sec(s.beats); bus = snd = None; info = []
        for p in s.parts:
            if not p.notes or (solo and p.name not in solo): continue
            x = s.stem(p); x = eq(x, [('hp', 35 if p.name in ('bass', 'timp', 'drum', 'perc', 'tuba') else 90)] + list(p.eq)); g = db(p.gain)
            if p.mono: x[:] = x.mean(1, keepdims=True)
            if p.width != 1: m, q = x.mean(1), (x[:, 0] - x[:, 1]) / 2 * p.width; x = np.stack([m + q, m - q], 1)
            th = (np.clip(p.pan, -1, 1) + 1) * np.pi / 4; x = x * np.array([np.cos(th), np.sin(th)], np.float32) * 1.414 * g
            if bus is None: bus, snd = np.zeros_like(x), np.zeros_like(x)
            bus += x; snd += x * p.rev; act = x[np.abs(x).max(1) > 1e-4]; info.append((p.name, 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-9) if len(act) else -99, len(p.notes)))
        s.info = info
        if verbose: print(s.name, '%.2fs' % L, ' '.join(f'{n}:{r:.0f}dB/{k}' for n, r, k in info), flush=True)
        y = bus + reverb(snd, s.sr_rev, s.seed); return master(eq(y, [('hs', 4500, s.air)]) if s.air else y, s.lufs)
    def render(s, path=None, solo=None, verbose=True):
        y = s.mix(solo, verbose); L = s.sec(s.beats); P = s.PRE
        if s.loop:
            a = int(round((s.tail) * SR)); n = int(round(L * SR)); xf = int(.06 * SR); w = np.linspace(0, 1, xf)[:, None]
            y[a + n - xf:a + n] = y[a + n - xf:a + n] * (1 - w) + y[a - xf:a] * w; y = np.concatenate([y[:a + n], y[a:a + int(.15 * SR)]]); s.loopinfo = (a / SR, (a + n) / SR)
        else:
            e = env(y); k = len(e) - int(np.argmax(e[::-1] > db(-58))); y = y[:min(len(y), k * 441)]; f = int(.25 * SR)
            if s.cap: y = y[:int(s.cap * SR)]; f = min(len(y) // 2, int(1.5 * SR))
            y[-f:] *= np.linspace(1, 0, f)[:, None] ** 2; s.loopinfo = None
        s.y = y
        if path: sf.write(path, y, SR, subtype='PCM_24')
        return y

# ---------------- 處理 ----------------
def biq(kind, f, g=0, q=.707):
    w = 2 * np.pi * f / SR; c, sn = np.cos(w), np.sin(w); A = 10 ** (g / 40); al = sn / (2 * q)
    if kind == 'hp': b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'lp': b, a = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    elif kind == 'pk': b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    elif kind == 'hs': r = 2 * np.sqrt(A) * al; b, a = [A * ((A + 1) + (A - 1) * c + r), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - r)], [(A + 1) - (A - 1) * c + r, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - r]
    elif kind == 'ls': r = 2 * np.sqrt(A) * al; b, a = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)], [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
    return np.r_[np.array(b) / a[0], 1, np.array(a[1:]) / a[0]]
def eq(x, L):
    return ss.sosfilt(np.array([biq(*q) for q in L]), x, axis=0).astype(np.float32) if L else x
_ir = {}
def ir(rt, seed=5):
    """木造音樂廳：早期反射＋依頻段衰減的雜訊尾巴"""
    k = (rt,)
    if k in _ir: return _ir[k]
    r = np.random.default_rng(77); n = int(rt * 1.3 * SR); t = np.arange(n) / SR; h = np.zeros((n, 2))
    for lo, hi, m, g in [(60, 250, 1.12, .9), (250, 900, 1.05, 1), (900, 2800, .92, .9), (2800, 6500, .62, .62), (6500, 14000, .34, .34)]:
        nz = ss.sosfilt(ss.butter(3, [lo, hi], 'band', fs=SR, output='sos'), r.normal(0, 1, (n, 2)), axis=0); nz /= np.sqrt((nz ** 2).mean()); h += nz * (g * np.exp(-6.91 * t / (rt * m)))[:, None]
    on = np.clip((t - .012) / .05, 0, 1) ** 1.5; h *= on[:, None] * .02; pd = int(.022 * SR); h = np.concatenate([np.zeros((pd, 2)), h])
    for i in range(14):
        tt = .009 + .075 * (i / 14) ** 1.3 + r.uniform(0, .004)
        for c in range(2): h[int((tt + r.uniform(0, .003)) * SR), c] += r.choice([-1, 1]) * .32 * np.exp(-tt * 18)
    h = ss.sosfilt(np.array([biq('lp', 9000), biq('hp', 110)]), h, axis=0); h /= np.sqrt((h ** 2).sum(0)).mean(); _ir[k] = h.astype(np.float32); return _ir[k]
def reverb(x, rt=2.0, seed=0): h = ir(rt); return np.stack([ss.fftconvolve(x[:, c], h[:, c])[:len(x)] for c in range(2)], 1).astype(np.float32)
def lufs(y):
    k = ss.sosfilt(np.array([biq('hs', 1500, 4, .707), biq('hp', 38, 0, .5)]), y, axis=0); w = int(.4 * SR); h = int(.1 * SR); p = (k ** 2).sum(1); c = np.concatenate([[0], np.cumsum(p)]); 
    if len(y) <= w: return -.691 + 10 * np.log10(p.mean() + 1e-12)
    z = (c[w::h] - c[:-w:h][:len(c[w::h])]) / w; l = -.691 + 10 * np.log10(z + 1e-12); z = z[l > -70]; 
    if not len(z): return -99
    g = -.691 + 10 * np.log10(z.mean()) - 10; z = z[-.691 + 10 * np.log10(z) > g]; return -.691 + 10 * np.log10(z.mean())
@njit(cache=True)
def _comp(x, th, ratio, at, rl):
    e = 0.; g = np.empty(len(x), np.float32)
    for i in range(len(x)):
        a = max(abs(x[i, 0]), abs(x[i, 1])); a = a * a; e += (a - e) * (at if a > e else rl); l = 10 * np.log10(e + 1e-12); g[i] = 10 ** (-max(0., l - th) * (1 - 1 / ratio) / 20)
    return g
def limiter(y, ceil=.84):
    pk = np.abs(y).max(1); n = 220; from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = np.minimum(1, ceil / (maximum_filter1d(pk, 2 * n + 1) + 1e-9)); g = np.minimum(g, uniform_filter1d(g, 2 * n + 1)); r = np.empty_like(g); return y * uniform_filter1d(g, n)[:, None]
def master(y, target):
    y = y - 0; y = y * db(-20 - lufs(y)); y = y * _comp(y.astype(np.float32), -17., 1.6, .0004, .00006)[:, None]; y = eq(y.astype(np.float32), [('hp', 32), ('ls', 180, -1.0), ('hs', 9000, 1.0)])
    for _ in range(3): y = y * db(target - lufs(y)); y = limiter(y)
    return y.astype(np.float32)
def mp3(y, path, kbps=128, ch=2):
    w = path + '.wav'; sf.write(w, y if ch == 2 else y.mean(1), SR, subtype='PCM_24'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', str(ch), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-map_metadata', '-1', '-id3v2_version', '0', path], check=True); os.remove(w)

# ---------------- 樂譜檢查 ----------------
def lint(S, lead=()):
    out = []; rep = lambda *a: out.append(' '.join(map(str, a))); bars = S.bars; occ = np.zeros(bars, int)
    for p in S.parts:
        r = p.inst.rng
        for q in p.notes:
            occ[min(bars - 1, int(q['b'] // S.bpb))] += 1
            if r and not (midi(r[0]) <= q['m'] <= midi(r[1])): rep(f"音域 {p.name} {name(q['m'])} 小節{int(q['b']//S.bpb)+1}")
            if q['b'] >= S.beats or q['b'] < 0: rep('超出長度', p.name, q['b'])
    if (occ < 2).any(): rep('太空的小節', [i + 1 for i in np.where(occ < 2)[0]])
    tn = [(p.name, q) for p in S.parts if not isinstance(p.inst, Kit) for q in p.notes if not isinstance(q['m'], str) and p.inst.rng]
    for n, q in tn: # 強拍或長音不在和弦裡、又沒有級進解決
        c = S.at(q['b']); full = q.get('full', q['d'])
        if c and full >= 1 and round(q['m']) % 12 not in c.all and not q.get('pad') and not q.get('acc'):
            nx = sorted([z for a, z in tn if a == n and abs(z['b'] - q['b'] - full) < .02], key=lambda z: abs(z['m'] - q['m'])); d = nx[0]['m'] - q['m'] if nx else None
            if d is None or abs(d) > 2 or d == 0: rep(f"和弦外音 {n} {name(q['m'])} 小節{q['b']/S.bpb+1:.2f} 對 {c.t} 長{full} 接{d}")
    tn.sort(key=lambda a: a[1]['b']) # 小二度碰撞
    for i, (n, q) in enumerate(tn):
        for n2, z in tn[i + 1:]:
            if z['b'] >= q['b'] + q['d'] - .05: break
            ov = min(q['b'] + q['d'], z['b'] + z['d']) - z['b']; iv = abs(q['m'] - z['m'])
            if ov >= .9 and iv in (1, 13): c = S.at(z['b']); lo = min(q['m'], z['m']) % 12; hi_ = max(q['m'], z['m']) % 12; rep(f"半音相撞 {n} {name(q['m'])} / {n2} {name(z['m'])} 小節{z['b']/S.bpb+1:.2f} {c.t if c else ''}")
    for ln in lead:
        P = [p for p in S.parts if p.name == ln]
        if not P: continue
        q = sorted(P[0].notes, key=lambda n: n['b']); iv = np.diff([n['m'] for n in q])
        if len(iv): print(f'  旋律 {ln}: {len(q)}音 {name(min(n["m"] for n in q))}-{name(max(n["m"] for n in q))} 級進{np.mean(abs(iv)<=2)*100:.0f}% 三四度{np.mean((abs(iv)>2)&(abs(iv)<=5))*100:.0f}% 大跳{np.mean(abs(iv)>7)*100:.0f}% 同音{np.mean(iv==0)*100:.0f}%')
        b = [p for p in S.parts if p.name == 'bass']
        if b: # 和低音平行五度／八度
            bn = lambda t: next((z['m'] for z in b[0].notes if abs(z['b'] - t) < .01), None); pr = None; hit = 0; ex = []
            for n in q:
                if n['b'] % 1: continue
                w = bn(n['b'])
                if w is None: continue
                iv2 = (n['m'] - w) % 12
                if pr and iv2 == pr[2] and iv2 in (0, 7) and n['m'] != pr[0] and w != pr[1] and (n['m'] - pr[0]) * (w - pr[1]) > 0: hit += 1; ex.append(f"{n['b']/S.bpb+1:.1f}")
                pr = (n['m'], w, iv2)
            if hit: print('  平行五八度', ln, ex[:8])
    print(f'  {S.name} 檢查：{len(out)} 項'); [print('   -', o) for o in out[:40]]; return out
