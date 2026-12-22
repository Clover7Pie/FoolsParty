# 每 4 小節看一次：哪個聲部最大聲、主旋律有沒有被蓋住
import sys; from tracks import *
for n in sys.argv[1:]:
    S, lead = T[n](); L = S.sec(S.beats); st = {}
    for p in S.parts:
        if not p.notes: continue
        x = S.stem(p); x = eq(x, [('hp', 35 if p.name in ('bass', 'timp', 'drum', 'perc', 'tuba') else 90)] + list(p.eq)) * db(p.gain); st[p.name] = x + reverb(x, S.sr_rev) * p.rev
    tot = lufs(sum(st.values())); print('==', n, '總', round(tot, 1))
    for b in range(0, S.bars, 4):
        a, z = int((S.sec(b * S.bpb) + S.PRE) * SR), int((S.sec(min(S.beats, (b + 4) * S.bpb)) + S.PRE) * SR); q = sorted([(lufs(x[a:z]) - tot, k) for k, x in st.items()], reverse=True); al = lufs(sum(x[a:z] for x in st.values())) - tot
        print(f'{b+1:3d} 合{al:+5.1f} | ' + ' '.join(f'{k}{v:.0f}' for v, k in q[:9] if v > -40))
