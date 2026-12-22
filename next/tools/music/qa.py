# 成品體檢：響度、峰值、單聲道損失、接縫、直流、尖銳共振、mp3 解回來的差異
import sys, json; from mix import *
M = json.load(open('out/manifest.json')); O = '/home/claude/foolsparty/next/assets/audio/'
for n in sys.argv[1:] or list(M['music']) + ['st-' + k for k in M['sting']] + ['amb-' + k for k in M['amb']]:
    f = O + n + '.mp3'; w = f'/tmp/qa.wav'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, w]); y, _ = sf.read(w); m = y.mean(1); L = lufs(y); LM = lufs(np.stack([m, m], 1)); r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; g = re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]; lra = re.findall(r'LRA:\s+([\d.]+)', r)[-1]; tp = re.findall(r'Peak:\s+(-?[\d.]+)', r)[-1]
    lp_ = M['music'].get(n) or M['amb'].get(n[4:]); seam = ''
    if lp_:
        a, z = int(lp_[0] * SR), int(lp_[1] * SR); k = int(.08 * SR); A, B = y[a:a + k], y[z:z + k]; seam = '接縫差 %.0fdB 跳點 %.4f/%.4f' % (20 * np.log10(np.sqrt(((A - B) ** 2).mean()) / (np.sqrt((A ** 2).mean()) + 1e-9) + 1e-9), np.abs(y[z - 1] - y[a]).max(), np.abs(np.diff(y[a:a + 4410], axis=0)).max())
    F, P = ss.welch(m, SR, nperseg=16384); q = 10 * np.log10(P + 1e-14); sm = np.convolve(q, np.ones(41) / 41, 'same'); hot = [(int(F[i]), round(float(q[i] - sm[i]), 0)) for i in np.argsort(-(q - sm))[:200] if F[i] > 1800][:2]
    b = lambda lo, hi: 10 * np.log10(P[(F >= lo) & (F < hi)].sum() + 1e-14); bs = [b(40, 200), b(200, 800), b(800, 3000), b(3000, 12000)]; print(f'{n:14s} {len(y)/SR:6.1f}s I {g} LRA {lra} TP {tp} 單聲道 {LM-L-0:+.1f} DC {abs(y.mean()):.5f} 頻帶 {" ".join("%.0f" % (v - max(bs)) for v in bs)} {seam} 尖 {hot}')
