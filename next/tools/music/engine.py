# 作曲用的小型取樣器＋混音台。真人演奏的取樣（VSCO 2 CE、VCSL，都是 CC0）用 numpy 播放；吉他、手風琴、鋼片琴、合唱用 SoundFont。
import os, re, glob, pickle, zlib, numpy as np, soundfile as sf, scipy.signal as ss, subprocess
from numba import njit
SR = 44100
ROOT = os.environ.get('SMP', '/home/claude/lab/samples'); SFD = os.environ.get('SFD', '/home/claude/lab/sf/node_modules')
CACHE = os.environ.get('SMPCACHE', '/home/claude/lab/music/cache'); os.makedirs(CACHE, exist_ok=True)
V, C = ROOT + '/VSCO-2-CE/', ROOT + '/VCSL/'
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(n):
    m = re.match(r'^([A-G])([#b]*)(-?\d)$', n); assert m, n
    return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
NN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
def name(m): return NN[int(round(m)) % 12] + str(int(round(m)) // 12 - 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
db = lambda x: 10 ** (x / 20)

# ---------------- 取樣分析 ----------------
def env(x, w=441): m = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); n = len(m) // w; return m[:n * w].reshape(n, w).max(1)
def load(f):
    d, sr = sf.read(f, dtype='float32', always_2d=True)
    if d.shape[1] == 1: d = np.repeat(d, 2, 1)
    if sr != SR: g = np.gcd(sr, SR); d = ss.resample_poly(d, SR // g, sr // g, axis=0).astype(np.float32)
    d = d - d.mean(0); return d[:, :2]
def pitch(x, pcname, lo=22, hi=108, only=None, bar=False):
    """x 的實際音高（含音分）。只在檔名的音名附近找，八度由訊號決定"""
    e = env(x); pk = int(np.argmax(e)); a = min(len(x) - 1, pk * 441 + 2200); y = x[a:a + 44100].mean(1)
    if len(y) < 6000: y = x[max(0, pk * 441):pk * 441 + 20000].mean(1)
    y = y - y.mean(); N = 1 << int(np.ceil(np.log2(len(y) * 2))); F = np.abs(np.fft.rfft(y * np.hanning(len(y)), N * 2)); fr = SR / (N * 2)
    F = F / (F.max() + 1e-9); L = F ** .5; best = None; cands = [m for m in range(lo, hi) if m % 12 == pcname % 12] if only is None else [only]
    def peak(f0, w=.035):
        i0, i1 = int(f0 * (1 - w) / fr), int(f0 * (1 + w) / fr) + 2
        return (0, f0) if i1 >= len(L) else (lambda k: (L[k], k * fr))(i0 + int(np.argmax(L[i0:i1])))
    r = []
    for m in cands:
        f = hz(m); h = [peak(f * k)[0] for k in range(1, 7)]; odd = np.mean([h[0], h[2] if len(h) > 2 else 0]); r.append((m, h[0] * 1.0 + sum(h[1:]) * .5, odd))
    mx = max(q[1] for q in r); ok = [q for q in r if q[1] > .62 * mx and q[2] > .12]; m = min(ok or r, key=lambda q: (-q[1] if not ok else -q[0] if False else q[0]))[0]
    # 泛音加權算音分
    c, wt = 0, 0
    for k in range(1, 2 if bar else 5):
        a, f = peak(hz(m) * k)
        if a > .08: c += a * 1200 * np.log2(f / k / hz(m)); wt += a
    return m, (c / wt if wt else 0) / 100
class Smp: pass
def mono_ok(q):
    """左右聲道相位相反的取樣，在手機單喇叭上會互相抵消：翻正、收窄一點，再重算音量"""
    x = q.x; c = float((x[:, 0] * x[:, 1]).sum() / (np.sqrt((x[:, 0] ** 2).sum() * (x[:, 1] ** 2).sum()) + 1e-9)); r0 = np.sqrt((x ** 2).mean())
    if c < -.1: x = x * np.array([1, -1], np.float32)
    m, d = x.mean(1), (x[:, 0] - x[:, 1]) * .5 * (.6 if abs(c) < .4 else .8); q.x = np.stack([m + d, m - d], 1).astype(np.float32); q.rms *= float(np.sqrt((q.x ** 2).mean()) / (r0 + 1e-12))
def analyse(f, pc=None, sus=False, fixed=None, sect=False, only=None, bar=False):
    x = load(f); e = env(x); pk = e.max() + 1e-9; i0 = int(np.argmax(e > pk * .02)); x = x[max(0, i0 * 441 - 220):]; e = env(x)
    last = len(e) - int(np.argmax(e[::-1] > pk * (.05 if sus else .003))); x = x[:last * 441].copy(); e = env(x)
    s = Smp(); s.f = f
    if fixed is not None: s.m = float(fixed)
    elif pc is not None: m, c = pitch(x, pc, only=only, bar=bar); s.m = m + (c if abs(c) < (.75 if sus else .3) else 0)
    else: s.m = 60.
    k = np.convolve(e, np.ones(3) / 3, 'same'); ref = np.percentile(k[:300], 75) * .5 if sus else k[:120].max() * .5; s.on = int(np.argmax(k > ref)) * 441
    if sus: a, b = s.on + 4410, min(len(x), s.on + 44100); s.rms = float(np.sqrt((x[a:b] ** 2).mean())) if b > a + 2000 else float(np.sqrt((x ** 2).mean()))
    else: w = 4410; p = np.convolve((x ** 2).mean(1), np.ones(w) / w, 'valid') if len(x) > w else np.array([(x ** 2).mean()]); s.rms = float(np.sqrt(p.max()))
    s.x = x
    if sus and len(x) > 1.2 * SR: s.x = extend(x, s.on, sect)
    return s
def extend(x, on, sect, want=9.0):
    """長音取樣用交叉淡化接長"""
    n = len(x); b = int(n * .86); a0 = on + int(.35 * SR); xf = int(min(.35, (b - a0) / SR * .3) * SR)
    if b - a0 < .7 * SR or n > want * SR: return x
    y = x[:b].copy()
    while len(y) < want * SR:
        tail = y[-xf:].mean(1); best, bo = -9, a0; R = min(int(.12 * SR), b - xf - a0 - int(.3 * SR))
        seg = x[a0:a0 + R + xf].mean(1); cc = ss.fftconvolve(seg, tail[::-1], 'valid'); en = np.sqrt(np.convolve(seg ** 2, np.ones(xf), 'valid') * (tail ** 2).sum()) + 1e-9; r = cc / en; o = int(np.argmax(r)); rho = float(max(0, r[o])); o += a0
        t = np.linspace(0, 1, xf)[:, None]; u, v = np.cos(t * np.pi / 2), np.sin(t * np.pi / 2); nm = 1 / np.sqrt(u * u + v * v + 2 * rho * u * v)
        ga = np.sqrt((y[-xf:] ** 2).mean() / ((x[o:o + xf] ** 2).mean() + 1e-12)); ga = float(np.clip(ga, .7, 1.4))
        head = (y[-xf:] * u + x[o:o + xf] * v * ga) * nm; rest = x[o + xf:b] * np.linspace(ga, 1, b - o - xf)[:, None]; y = np.concatenate([y[:-xf], head, rest])
    return y.astype(np.float32)

@njit(cache=True, fastmath=True)
def _play(out, x, t0, n, r, start, g, fi, fo, hold, e0, e1, e2, vibd, vibr, vibt):
    """out 加上 x 的重播：r 音高倍率、start 起點、hold 之後放開、e0→e1→e2 音量弧線"""
    L = len(x); p = start; N = len(out)
    for i in range(n):
        if vibd > 0 and i > vibt: d = vibd * min(1., (i - vibt) / 13000.); rr = r * (1 + d * np.sin(6.2831853 * vibr * i / 44100.))
        else: rr = r
        k = int(p)
        if k + 2 >= L: break
        f = p - k; h = i / max(1, hold); s = e0 + (e1 - e0) * h * 2 if h < .5 else e1 + (e2 - e1) * (min(h, 1.) * 2 - 1)
        a = g * s
        if i < fi: q = i / fi; a *= q * q * (3 - 2 * q)
        if i > hold:
            q = (i - hold) / fo
            if q >= 1: break
            a *= (1 - q) ** 2
        j = t0 + i
        if 0 <= j < N:
            for c in range(2):
                y0 = x[k - 1, c] if k > 0 else x[k, c]; y1 = x[k, c]; y2 = x[k + 1, c]; y3 = x[k + 2, c]
                c0 = y1; c1 = .5 * (y2 - y0); c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3; c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2)
                out[j, c] += a * (((c3 * f + c2) * f + c1) * f + c0)
        p += rr

# ---------------- 樂器 ----------------
def vlayer(f):
    b = os.path.basename(f); m = re.search(r'[_\-]v(?:l)?(\d)', b) or re.search(r'_(\d)_\d\.wav$', b)
    if m: return int(m[1])
    m = re.search(r'_(pp|p|mp|mf|f|ff)\d?[._]', b); return dict(pp=0, p=1, mp=2, mf=3, f=4, ff=5)[m[1]] if m else 1
def notename(f):
    b = os.path.basename(f)[:-4]; r = [m for m in re.finditer(r'(?:^|[_\-. ])([A-Ga-g])([#b]?)(-?\d)(?=$|[_\-. ])', b)]
    if not r: return None
    m = r[0]; return PC[m[1].upper()] + (m[2] == '#') - (m[2] == 'b') + 12 * (int(m[3]) + 1)
_mem = {}
class Samp:
    """音階樂器：arts = {'sus': (目錄, 是否長音), 'stac': …}"""
    def __init__(s, key, arts, rng, sect=False, rel=.16, relS=.25, fi=.004, dyn=26, oct=12, bar=False, fixed=None):
        s.key, s.rng, s.sect, s.rel, s.relS, s.fi, s.dyn = key, rng, sect, rel, relS, fi, dyn; s.arts = {}
        pf = f'{CACHE}/{key}.pkl'
        if key in _mem: s.arts = _mem[key]; return
        if os.path.exists(pf): s.arts = pickle.load(open(pf, 'rb'))
        else:
            for a, (d, sus, *o) in arts.items():
                L = []
                for f in sorted(glob.glob(glob.escape(d) + '/*.wav')):
                    pc = notename(f); fx = next((v for k, v in (fixed or {}).items() if k in f), None)
                    if pc is None and fx is None: continue
                    try: q = analyse(f, pc or 0, sus, fixed=fx, sect=sect, only=(pc or 0) + (o[0] if o else oct), bar=bar)
                    except Exception as ex: print('skip', f, ex); continue
                    q.v = vlayer(f); q.sus = sus
                    L.append(q)
                vs = sorted({q.v for q in L}); [setattr(q, 'v', (vs.index(q.v) + .5) / len(vs)) for q in L]; s.arts[a] = L
            assert all(s.arts.values()), (key, '取樣還沒下載')
            pickle.dump(s.arts, open(pf, 'wb'))
        for L in s.arts.values(): [mono_ok(q) for q in L]
        _mem[key] = s.arts
    def pick(s, art, m, vel, rr):
        L = s.arts[art]; ds = min(abs(q.m - m) for q in L); near = [q for q in L if abs(q.m - m) < max(ds + .8, 1.2)]
        vb = min(abs(q.v - vel) for q in near); near = [q for q in near if abs(q.v - vel) < vb + .02]; return near[rr % len(near)]
    def note(s, out, t, d, m, vel, art='sus', leg=False, lego=False, rr=0, bend=0, vib=None, shape=None, rel=None):
        q = s.pick(art, m, vel, rr); r = 2 ** ((m - q.m + bend) / 12); g = db(-s.dyn * (1 - vel)) * .1 / (q.rms + 1e-9)
        if q.sus:
            st = q.on + int(.03 * SR) if leg else max(0, q.on - int(.09 * SR)); pre = 0 if leg else (q.on - st) / r; fi = .045 * SR if leg else max(s.fi, .012) * SR
            sg = q.x[int(st):int(st + min(max(d, .25), 1.5) * SR * r)]; ck = (int(st), len(sg) // 4000)
            if not hasattr(q, 'lv'): q.lv = {}
            if ck not in q.lv: q.lv[ck] = float(np.sqrt((sg ** 2).mean())) # 用真的會播到的那一段來對音量
            g *= float(np.clip(q.rms / (q.lv[ck] + 1e-9), .6, 3.2)); e = shape or ((.82, 1, .8) if d > .9 else (1, 1, .92) if d > .4 else (1, 1, 1)); rl = rel or (.09 if lego else s.relS)
            _play(out, q.x, int(t * SR - pre), int((d + rl) * SR + pre) + 1, r, float(st), g, fi, rl * SR, int(d * SR + pre + (.03 * SR if lego else 0)), *e, *(vib or (0, 5.4, 9000)))
        else:
            pre = q.on / r; rl = rel or s.rel; _play(out, q.x, int(t * SR - pre), int((d + rl) * SR + pre) + 1, r, 0., g, s.fi * SR * .2, rl * SR, int(d * SR + pre), 1, 1, 1, 0, 5, 0)
class Font:
    """SoundFont 樂器：整軌一起算"""
    F = dict(gu='generaluser/GeneralUser.sf2', fl='@librescore/sf3/FluidR3Mono_GM.sf3.wasm', ms='@librescore/sf3/MuseScore_General_Lite.sf3.wasm')
    def __init__(s, font, prog, rng, dyn=26, norm=1., bank=0, rel=0): s.font, s.prog, s.rng, s.dyn, s.norm, s.bank, s.rel = font, prog, rng, dyn, norm, bank, rel; s.arts = {}
    def stem(s, out, notes):
        import tinysoundfont as T
        y = T.Synth(gain=0, samplerate=SR); i = y.sfload(open(f'{SFD}/{s.F[s.font]}', 'rb').read()); y.program_select(0, i, s.bank, s.prog)
        ev = []
        for n in notes: a = int(n['t'] * SR); ev += [(a, 1, n['m'], n['vel']), (max(a + 200, int((n['t'] + n['d']) * SR)), 0, n['m'], 0)]
        ev.sort(key=lambda e: (e[0], e[1])); p = 0; buf = []
        for t, on, m, v in ev + [(len(out), -1, 0, 0)]:
            t = min(max(t, 0), len(out))
            if t > p: buf.append(np.frombuffer(bytes(y.generate(t - p)), np.float32).reshape(-1, 2)); p = t
            if on == 1: y.noteon(0, int(m), int(np.clip(40 + v * 87, 1, 127)))
            elif on == 0: y.noteoff(0, int(m))
        b = np.concatenate(buf); out[:len(b)] += b * s.norm
class Kit:
    """打擊組：名字 → 檔案（可多個輪替、分力度）"""
    def __init__(s, key, m, gain=0): s.gain = gain; s.key, s.map, s.rng, s.arts = key, m, None, {}; s.c = {}
    def get(s, k):
        if k not in s.c:
            fs = sum([sorted(glob.glob(p)) for p in ([s.map[k][0]] if isinstance(s.map[k][0], str) else s.map[k][0])], [])
            if not fs: print('!! 缺取樣', s.key, k)
            L = [analyse(f) for f in fs]; [mono_ok(q) for q in L]
            if len(L) > 1 and s.map[k][1].get('byvol', True): L.sort(key=lambda q: q.rms)
            s.c[k] = L
        return s.c[k]
    def note(s, out, t, d, k, vel, rr=0, **kw):
        L = s.get(k)
        if not L: return
        o = s.map[k][1]; n = len(L); w = max(1, min(4, n)); c = int(np.clip(vel, 0, .999) * max(1, n - w + 1)); q = L[min(n - 1, c + rr % w)]
        r = 2 ** (o.get('tune', 0) / 12); g = db(-24 * (1 - vel) + o.get('g', 0) + s.gain) * .1 / (q.rms + 1e-9); L_ = o.get('len', 0) or len(q.x) / SR / r
        if o.get('hold'): L_ = d
        rl = o.get('rel', .08); _play(out, q.x, int((t) * SR - q.on / r), int((L_ + rl) * SR), r, 0., g, 20, rl * SR, int(L_ * SR), 1, 1, 1, 0, 5, 0)
