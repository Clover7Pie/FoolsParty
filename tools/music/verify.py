# 每種樂器彈一段音階，量實際音高、起音時間、音量，抓走音和不齊
import sys; from orch import *; from engine import Font
def f0(y, m):
    y = y.mean(1) * np.hanning(len(y)); N = 1 << 18; F = np.abs(np.fft.rfft(y, N)); fr = SR / N; c = w = 0
    for k in range(1, 5):
        a, b = int(hz(m) * k * .944 / fr), int(hz(m) * k * 1.06 / fr) + 1
        if b >= len(F): break
        j = a + int(np.argmax(F[a:b])); c += F[j] * 1200 * np.log2(j * fr / k / hz(m)); w += F[j]
    return c / w
for n in sys.argv[1:]:
    I_n = I(n); lo, hi = midi(I_n.rng[0]), midi(I_n.rng[1])
    for art in (I_n.arts or {'sus': 0}):
        for vel in (.4, .8):
            ms = list(range(lo, hi + 1, 3)); o = np.zeros((int((len(ms) + 1) * SR), 2), np.float32); d = .8 if art in ('sus', 'trem') else .4
            if isinstance(I_n, Font): I_n.stem(o, [dict(t=.2 + i, d=d, m=m, vel=vel) for i, m in enumerate(ms)])
            else: [I_n.note(o, .2 + i, d, m, vel, art) for i, m in enumerate(ms)]
            c, on, lv = [], [], []
            for i, m in enumerate(ms):
                s = o[int((i + .0) * SR):int((i + 1.1) * SR)]; e = env(s, 220); pk = e.max(); on.append(int((np.argmax(e > pk * .4) * 5) - 200)); z = s[int(.3 * SR):int((.95 if d > .5 else .6) * SR)]; c.append(int(round(f0(z, m)))); lv.append(int(round(20 * np.log10(np.sqrt((s[int(.2 * SR):int(.6 * SR)] ** 2).mean()) + 1e-9))))
            bad = [f'{name(m)}:{x}' for m, x in zip(ms, c) if abs(x) > 14]
            print(f'{n:10s}{art:5s}{vel} 音分中位{int(np.median(c)):+d} 離譜{bad} 起音ms {min(on)}~{max(on)} 中位{int(np.median(on))} 音量 {min(lv)}~{max(lv)}')
