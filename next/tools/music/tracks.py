# 笨蛋冒險團 原創配樂。主題（傻瓜主題）：3. 2 1 5 | 6 — 5 | 4. 3 2 5 | 3 —：每次都是「小步往下走，再突然跳上去」。
from mix import *; from orch import I, K
T = {}
def track(f): T[f.__name__] = f; return f
def strings(S, g=0, rev=.34, n=''):
    return (S.part('vn' + n, I('violins'), g, -.45, rev, eq=[('hs', 7000, -2)]), S.part('va' + n, I('violas'), g - 1, .12, rev), S.part('vc' + n, I('celli'), g, .42, rev))

# ---------- 標題：D 大調，豎琴＋長笛 → 雙簧管 → 弦樂全體 ----------
TH_A = "F#5:1.5_ E5:.5_ D5:1_ A5:1 | B5:3_ A5:1 | G5:1.5_ F#5:.5_ E5:1_ A5:1 | F#5:3 D5:.5_ E5:.5_ | F#5:1.5_ E5:.5_ D5:1_ D6:1_ | C#6:1.5_ B5:.5_ A5:1_ F#5:1 | "
TH_1 = TH_A + "G5:1.5_ A5:.5_ B5:1_ E5:1 | A5:3 r:1"
TH_2 = TH_A + "G5:1.5_ F#5:.5_ E5:1_ C#5:1 | D5:3 r:1"
TH_B = "r:.5 D5:.5_ G5:.5_ A5:.5_ B5:1.5_ A5:.5 | A5:1_ G5:.5_ A5:.5_ E5:2 | r:.5 C#5:.5_ E5:.5_ F#5:.5_ A5:1.5_ G5:.5 | F#5:1_ E5:.5_ F#5:.5_ D5:2 | r:.5 D5:.5_ G5:.5_ A5:.5_ B5:1_ D6:1 | D6:1_ Bb5:1_ A5:.5_ G5:.5_ E5:1 | F#5:1.5_ G5:.5_ A5:1_ D5:1 | D5:.5_ F5:.5_ Bb5:1_ E5:.5_ G5:.5_ C6:1"
@track
def title():
    S = Song('title', 84, 4, 32, tempo=[(0, 76), (8, 83), (38, 85), (70, 87), (71.5, 80), (72, 84), (100, 84), (106, 78), (116, 76), (124, 72), (127.9, 66)], sr_rev=2.5)
    S.chords("D | Gmaj7/D | D | G | A7/C# | Bm | G | D/F# | Em7 | Asus4 A | G | A/G | F#m7 | Bm | G | Gm6 | D/A | Bb C | D | G | A7/C# | Bm | G | D/F# Bm | Em7 A7 | Bb | C | D | D | Gm6/D | D | A7sus4")
    fl = S.part('flute', I('flute'), 2, -.12, .42, vib=(.0028, 5.2, 14000)); ob = S.part('oboe', I('oboe'), 1.5, .16, .4, eq=[('pk', 3000, -2.5, 1)]); cl = S.part('clarinet', I('clarinet'), -3, .25, .4)
    hp = S.part('harp', I('harp'), -.5, -.28, .4); vn, va, vc = strings(S, 0, .42); hn = S.part('horn', I('horn'), -3, .3, .5); bs = S.part('bass', I('contra'), 0, .2, .25); gl = S.part('glock', I('glock'), 0, -.35, .5); cy = S.part('cym', K('cym'), -7, 0, .4); tp = S.part('timp', I('timp'), 2, .05, .4)
    S.arp(hp, 1, 2, ['b', 0, 2, 3, 4, 5, 4, 3], .5, 50, 81, .72, 2.4); S.pad([vc, va], 1, 2, 50, 69, (.3, .36)); S.arp(hp, 3, 10, [['b', 0, 2, 3, 4, 3, 2, 1], ['b', 1, 2, 4, 5, 4, 3, 2], ['b', 0, 1, 3, 4, 2, 3, 1], ['b', 0, 2, 4, 3, 5, 4, 2]], .5, 50, 78, .47, 2); S.arp(hp, 11, 17, [['b', 1, 2, 3, 4, 3, 2, 3], ['b', 0, 2, 3, 5, 3, 4, 2]], .5, 50, 78, .5, 2)
    hp.add("D3:.25 F3 Bb3 D4 F4 Bb4 D5 F5 E3 G3 C4 E4 G4 C5 E5 G5 |", 18, .55, gate=3); S.arp(hp, 19, 25, [['b', 0, 2, 3, 4, 5, 4, 2], ['b', 1, 3, 5, 6, 5, 4, 3]], .5, 50, 83, .56, 1.8); S.arp(hp, 26, 32, ['b', 0, 2, 3, 4, 5, 4, 3], .5, 50, 81, .58, 2.4)
    # A：長笛獨奏，後四小節雙簧管接手（長笛改吹上方和聲）
    fl.add("F#5:1.5_ E5:.5_ D5:1_ A5:1 | B5:3_ A5:1 | G5:1.5_ F#5:.5_ E5:1_ A5:1 | F#5:3 r:1", 3, .66); ob.add("D5:.5_ E5:.5_ | F#5:1.5_ E5:.5_ D5:1_ D6:1_ | C#6:1.5_ B5:.5_ A5:1_ F#5:1 | G5:1.5_ A5:.5_ B5:1_ E5:1 | A5:3 r:1", 6, .68, beat=3)
    fl.add("r:2 G5:1_ B5:1 | A5:2_ F#5:2 | E5:2_ G5:2 | A4:1 D5:1_ C#5:2", 7, .42); cl.add("D4:4 | D4:2_ F#4:2 | E4:2_ B3:2 | D4:2_ E4:2", 7, .4)
    S.pad([vc, va], 7, 10, 50, 69, (.22, .36)); S.bass(bs, 7, 10, [(0, 4, 'r')], 36, 50, .45)
    # B：小提琴＋單簧管低八度，旋律往上推，降 VI–降 VII 推進高潮
    vn.add(TH_B, 11, (.62, .8)); cl.add(TH_B, 11, (.42, .55), oct=-1); S.pad([vc, va], 11, 18, 52, 70, (.44, .62)); S.bass(bs, 11, 18, [(0, 4, 'r')], 36, 50, (.5))
    hn.add("r:4 | r:4 | r:4 | r:2 B3:1_ D4:1 | G4:2_ D4:2 | E4:2_ D4:1_ Bb3:1 | A3:2_ F#4:2 | F4:2_ G4:2", 11, (.45, .62)); fl.add("r:4 | r:2 r:.5 C#6:.5_ E6:.5_ C#6:.5 | A5:4 | r:2 r:.5 F#5:.5_ B5:.5_ C#6:.5 | D6:2_ B5:2 | Bb5:2_ G5:2 | F#5:2 r:2 | r:4", 11, .5)
    cy.put(17 * 4, 4, 'c', .5); tp.add("C3:.25 C3 C3 C3 C3:.125 C3 C3 C3 C3 C3 C3 C3 |", 18, (.25, .7), beat=2)
    # A''：全體
    vn.add(TH_2, 19, .85); va.add(TH_2, 19, .72, oct=-1); vn.keep.append(1)
    v2 = S.part('vn2', I('violins'), -4, -.3, .42); S.pad([vc, v2], 19, 25, 50, 69, .58); S.bass(bs, 19, 25, [(0, 2, 'r'), (2, 2, 'r', -.08)], 36, 50, .7)
    hn.add("D4:2_ F#4:1_ A4:1 | B4:1.5_ A4:.5_ G4:1_ D4:1 | E4:2_ C#4:1_ E4:1 | F#4:1.5_ E4:.5_ D4:1_ F#4:1 | G4:2_ B4:2 | A4:1_ F#4:1_ D4:1_ F#4:1 | G4:2_ E4:1_ G4:1 | F4:2_ D4:2 | E4:2_ G4:2 | F#4:4", 19, .66)
    fl.add("r:4 | r:1 r:.5 D6:.5_ E6:.5_ D6:.5_ B5:1 | r:4 | r:1 A5:.5_ B5:.5_ D6:.5_ E6:.5_ F#6:1 | D6:3_ B5:1 | A5:2_ D6:2 | B5:2_ G5:2", 19, .62); gl.add("A6:1 r D6 r | B6 r G6 r | E6 r A6 r | F#6 r B5 r | D6 r B6 r | C#6 r A6 r | G6 r C#6 r", 19, .4)
    tp.add("D3:3 A2:1 | G2:4 | A2:4 | r:3 D3:1 | G2:4 | F#2:2 r:2 | E2:2 A2:2 | Bb2:3 Bb2:1 | C3:3 C3:.5 C3:.5 | D3:4", 19, .5); cy.put(18 * 4, 3, 's', .55); cy.put(25 * 4, 3, 'p', .5); cy.put(26 * 4, 4, 'c', .3); cy.put(27 * 4, 3, 'p', .5)
    # 尾奏：降 VI–降 VII–I，靜下來回到開頭
    vn.add("D5:3_ F5:1 | G5:2_ E5:1_ G5:1 | F#5:4", 26, (.8, .55)); va.add("F4:4 | G4:4 | A4:4", 26, (.6, .45)); S.pad([vc], 26, 28, 48, 60, (.55, .4)); S.bass(bs, 26, 28, [(0, 4, 'r')], 36, 50, .58)
    ob.add("r:2 A4:1_ D5:1 | F#5:1.5_ E5:.5_ D5:1_ A5:1 | Bb5:3_ A5:1 | F#5:4 | r:4", 28, .6); fl.add("r:4 | r:4 | r:4 | r:2 A5:2 | B5:1.5_ A5:.5_ E5:2", 28, .42); S.pad([vc, va], 29, 32, 50, 69, (.26, .18)); S.bass(bs, 29, 32, [(0, 4, 'r')], 36, 50, .4)
    return S, ('flute', 'oboe', 'vn')

# ---------- 村子：G 大調 6/8，木吉他指彈、直笛、提琴 ----------
VL_1 = "G5:2_ D5:1 E5:2_ D5:1 | B4:4 A4:1_ B4:1 | C5:2_ B4:1 C5:2_ E5:1 | D5:5 D5:1 | G5:2_ D5:1 E5:2_ G5:1 | A5:3_ G5:2_ E5:1 | C5:2_ D5:1 E5:2_ G5:1 | F#5:3_ D5:2 r:1"
VL_2 = "G5:2_ D5:1 E5:2_ D5:1 | B4:4 A4:1_ B4:1 | C5:2_ B4:1 C5:2_ E5:1 | D5:5 D5:1 | G5:2_ F#5:1 G5:2_ B5:1 | A5:3_ G5:2_ E5:1 | G5:2_ E5:1 F#5:2_ A5:1 | G5:5 r:1"
VL_B = "E5:2_ G5:1_ C6:3 | B5:2_ A5:1_ G5:3 | A5:2_ G5:1 E5:2_ G5:1 | D5:5 B4:1 | E5:2_ G5:1_ C6:2_ B5:1 | A5:2_ F#5:1 D5:2_ A5:1 | C6:2_ A5:1 F5:2_ A5:1 | G5:3_ F#5:3"
VL_T = "B4:2_ A4:1_ G4:2_ D5:1 | E5:5 D5:1 | C5:2_ B4:1_ A4:2_ D5:1 | B4:4 G4:1_ A4:1 | B4:2_ A4:1_ G4:2_ G5:1 | F#5:2_ E5:1_ D5:2_ B4:1 | C5:2_ D5:1_ E5:2_ A4:1 | D5:5 r:1"
@track
def village():
    S = Song('village', 200, 6, 56, sr_rev=1.7, lufs=-18.7, air=1)
    A1, A2 = "G | G/B | C | D | Em | C | Am7 | D", "G | G/B | C | D | Em | C | Am7 D7 | G"; B = "C | G/B | Am7 | G | C | D/C | F | D7sus4 D7"; TT = "G | C | D/F# | Em | C | G/B | Am7 | D7"
    S.chords(f"G | C/G | G | D7sus4 | {A1} | {A2} | {B} | {A2} | {TT} | {A2} | G | C/G | G | D7sus4")
    gt = S.part('guitar', I('guitar'), 2.5, -.35, .16, eq=[('pk', 250, -2, 1), ('hs', 5000, 2)], width=1); g2 = S.part('guitar2', I('steel'), -7, .5, .16, eq=[('hp', 200)])
    rc = S.part('recorder', I('recorder'), -1, .1, .32, eq=[('pk', 2500, -2, 1)]); fd = S.part('fiddle', I('fiddle'), -2, .35, .3, eq=[('pk', 3200, -3, 1), ('hs', 8000, -2)]); ob = S.part('oboe', I('oboe'), -3, -.1, .34, eq=[('pk', 3000, -2.5, 1)]); cl = S.part('clarinet', I('clarinet'), -5, -.3, .34)
    va = S.part('va', I('violas'), -7, .2, .38); vc = S.part('vc', I('celli'), -6, .4, .38); bs = S.part('bass', I('contra'), 1, .05, .14, art='pizz'); dr = S.part('drum', K('drum'), -5, .1, .2); pc = S.part('perc', K('perc'), -10, -.45, .2); gl = S.part('glock', I('glock'), 2, -.5, .4)
    P = [['B', '2', '1', '0', '1', '2'], ['B', '1', '2', '0', '2', '1'], ['B', '2', '0', '1', '0', '2'], ['B', '1', '0', '2', '1', '0']]; Q = [['B', '.', '1', '0', '.', '1'], ['B', '.', '2', '1', '0', '.']]; S.strum(gt, 1, 20, P, 1, .52); S.strum(gt, 21, 28, [['B', '1', 'U', 'D', '.', 'U'], ['B', '0', '1', 'D', '.', 'U']], 1, .5); S.strum(gt, 29, 36, P, 1, .52); S.strum(gt, 37, 44, Q, 1, .52); S.strum(gt, 45, 56, P, 1, .54); S.strum(g2, 13, 20, ['.', '.', 'U', 'D', '.', 'U'], 1, .4); S.strum(g2, 21, 28, ['D', '.', 'U', 'D', '.', 'U'], 1, .46); S.strum(g2, 29, 36, ['.', '.', 'U', 'D', '.', 'U'], 1, .42); S.strum(g2, 45, 52, ['D', '.', 'U', 'D', '.', 'U'], 1, .46)
    bp = [(0, 2.6, 'r'), (3, 2, '5', -.12), (5, 1, 'd', -.2)]; S.bass(bs, 5, 52, bp, 33, 50, .62); S.bass(bs, 3, 4, [(0, 3, 'r')], 33, 50, .5); S.bass(bs, 53, 56, [(0, 3, 'r')], 33, 50, .5)
    rc.add("r:6 | r:3 G5:1_ E5:1_ C5:1 | D5:5 r:1 | r:5 D5:1", 1, .5); rc.add(VL_1, 5, .66); rc.add(VL_2, 13, .7)
    fd.add("r:6 | r:6 | r:6 | r:3 F#4:1_ G4:1_ A4:1 | B4:3_ G4:3 | C5:3_ E5:3 | G4:2_ A4:1_ C5:2_ C5:1 | B4:5 r:1", 13, .5); cl.add("D4:6 | D4:6 | E4:3_ G4:3 | F#4:5 r:1 | G4:6 | E4:6 | E4:3_ F#4:3 | D4:5 r:1", 13, .5)
    fd.add(VL_B, 21, (.68, .78)); ob.add("G4:6 | D5:6 | C5:6 | B4:5 r:1 | G4:3_ E5:3 | D5:3_ F#4:3 | A4:6 | C5:6", 21, .5); S.pad([vc, va], 21, 28, 50, 69, .42); rc.add("r:6 | r:6 | r:6 | r:3 G5:1' A5:1' B5:1' | r:6 | r:6 | r:6 | r:3 D5:1' E5:1' F#5:1'", 21, .55)
    rc.add(VL_2, 29, .72); fd.add("B4:3_ C5:3 | G4:4 F#4:1_ G4:1 | E4:3_ G4:3 | F#4:3_ A4:2 r:1 | B4:3_ B4:2_ G5:1 | E5:3_ E5:2_ C5:1 | E5:2_ C5:1 A4:2_ C5:1 | B4:5 r:1", 29, .55); cl.add("D4:6 | D4:6 | E4:3_ G4:3 | F#4:5 r:1 | G4:6 | E4:6 | E4:3_ F#4:3 | D4:5 r:1", 29, .48)
    ob.add(VL_T, 37, .7); S.pad([vc, va], 37, 44, 50, 68, (.42, .5)); rc.add("r:6 | r:2 G5:1' A5:1' G5:2 | r:6 | r:2 G5:1' F#5:1' E5:2 | r:6 | r:6 | r:6 | r:3 D5:1' E5:1' F#5:1'", 37, .5); fd.add("r:3 D4:3 | G4:4 r:2 | r:6 | G4:4 r:2 | r:6 | B4:3_ G4:3 | A4:3_ C5:3 | A4:2_ C5:1_ B4:1_ A4:1 r:1", 37, .45, art='sus') if False else None
    fd.add(VL_2, 45, .72, oct=0); rc.add("r:3 G5:1' F#5:1' E5:1' | D5:2 r:4 | r:3 E5:1' F#5:1' G5:1' | A5:3 r:3 | r:3 B5:3_ | C6:3_ B5:2_ G5:1 | B5:2_ G5:1 A5:2_ C6:1 | B5:5 r:1", 45, .5); ob.add("D5:6 | D5:4 r:2 | G4:3_ C5:3 | A4:5 r:1 | B4:6 | C5:6 | C5:3_ C5:3 | B4:5 r:1", 45, .4); S.pad([vc, va], 45, 52, 50, 68, .42)
    rc.add("r:6 | r:3 G5:1_ E5:1_ C5:1 | D5:5 r:1 | r:6", 53, .48)
    D1 = dict(L='x.....', T='..-o.-'); D2 = dict(L='x..o..', T='..o.-o'); dr.drum(D1, 5, 1, .5, 7); dr.drum(D2, 13, 1, .52, 7); dr.drum(dict(L='x..x.x', T='.oo.oo'), 12, 1, .5, 1); dr.drum(dict(L='X..x.x', T='.xx.xx', S='.....o'), 20, 1, .52, 1); dr.drum(dict(L='X..x.o', T='..o.-o'), 21, 1, .54, 8); dr.drum(D2, 29, 1, .52, 8); dr.drum(D1, 37, 1, .46, 8); dr.drum(dict(L='X..x.o', T='..o.-o'), 45, 1, .54, 8)
    pc.drum(dict(k='o..o..', u='.-o.-o'), 13, 1, .5, 8); pc.drum(dict(k='o..o..', u='.-o.-o', t='...x..'), 21, 1, .5, 8); pc.drum(dict(k='o..o..', u='.-o.-o'), 29, 1, .5, 8); pc.drum(dict(k='o..o..', u='.-o.-o', t='...x..'), 45, 1, .5, 8)
    gl.add("G6:6 | r | E6:6 | r | D6:6 | r | r:3 C6:3 | r:6".replace('| r |', '| r:6 |').replace('| r |', '| r:6 |'), 37, .4)
    return S, ('recorder', 'fiddle', 'oboe')

# ---------- 事件：A 小調多利安，好奇地探頭探腦 ----------
@track
def event():
    S = Song('event', 104, 4, 20, sr_rev=1.5, air=3, lufs=-19.5)
    S.chords("Am | D/A | Am | D/A | Am | D/A | F | C/E | Dm | E7 | F | G/F | Em7 | Am | Dm7 | E7 | Am | D/A | Fmaj7 | E7")
    pz = S.part('pizz', I('violas'), 0, -.25, .22, art='pizz'); vp = S.part('vpizz', I('violins'), -3, -.5, .25, art='pizz'); bs = S.part('bass', I('contra'), 1, .15, .16, art='pizz'); cl = S.part('clarinet', I('clarinet'), 0, .2, .28); bn = S.part('bassoon', I('bassoon'), -2, .4, .26); ce = S.part('celesta', I('celesta'), -3, -.4, .4); fl = S.part('flute', I('flute'), -2, -.1, .36); va = S.part('va', I('celli'), -7, .4, .4); pc = S.part('perc', K('perc'), -14, -.3, .22)
    S.bass(bs, 1, 10, [(0, .5, 'r'), (2, .5, '5', -.08), (3.5, .5, 'r', -.18)], 33, 50, .6); S.bass(bs, 11, 16, [(0, 1, 'r'), (2, .8, '5', -.1), (3, .8, 'a', -.12)], 33, 50, .58); S.bass(bs, 17, 20, [(0, .5, 'r'), (2, .5, '5', -.08), (3.5, .5, 'r', -.18)], 33, 50, .56)
    S.arp(pz, 1, 10, [None, 0, None, 1, None, 0, 2, 1], .5, 55, 72, .46, .9); S.arp(pz, 11, 16, [0, 1, 2, 1, 0, 1, 2, 1], .5, 55, 74, .42, .9); S.arp(pz, 17, 20, [None, 0, None, 1, None, 0, 2, 1], .5, 55, 72, .44, .9)
    cl.add("E4:.5' A4' B4' C5' E5:1_ D#5:.5' r | D5' C5' A4' F#4' A4:1.5 r:.5 | E4' A4' B4' C5' E5:1_ G5:.5' r | F#5:1_ E5:.5_ D5:.5' C5:.5' B4:.5' r:1 | A4:1.5_ C5:.5_ F5:1_ E5:1 | E5:1_ D5:.5' C5:.5' G4:1.5 r:.5 | F4' A4' D5' F5' A5:1_ G#5:.5' r | E5:1' B4' G#4' r", 3, .62)
    ce.add("r:4 | r:2 E6:.5 A6 B6 C7 | r:4 | r:2 r:.5 A6 F#6 D6 | r:4 | r:2.5 A6:.5 F#6 D6 | r:4 | r:2.5 G6:.5 E6 C6 | r:4 | r:1 E6:.5 G#6 B6 D7 r:1", 1, .4, gate=2)
    fl.add("A5:1.5_ G5:.5_ F5:1_ C6:1 | B5:1.5_ A5:.5_ G5:1_ D6:1 | G5:1.5_ A5:.5_ B5:1_ E5:1 | C6:1_ A5:1_ E5:2 | F5:1.5_ E5:.5_ D5:1_ A5:1 | G#5:3 r:1", 11, .6); ce.add("A6:1.5 G6:.5 F6:1 C7:1 | B6:1.5 A6:.5 G6:1 D7:1 | G6:1.5 A6:.5 B6:1 E6:1 | C7:1 A6:1 E6:2 | r:4 | r:1 B5:.5 E6 G#6 B6 r:1", 11, .38, gate=1.5)
    S.pad([va], 11, 16, 50, 64, .4); cl.add("F4:4_ | F4:4 | G4:4 | A4:2_ C5:2 | A4:4 | B4:2 G#4:1' r:1", 11, .42)
    bn.add("A2:.5' r C3' E3' D3:1_ C3:.5' r | F#3:.5' r D3' F#3' A3:1.5 r:.5 | F3:.5' r A3' C4' B3:1_ A3:.5' r | G#3' E3' F#3' G#3' B3:1' r", 17, .6); vp.add("r:3 E5:.5 E5 | r:4 | r:3 E5:.5 E5 | r:2 r:.5 B4 G#4 r", 17, .5)
    pc.drum(dict(w='....x...', W='......o.'), 1, .5, .42, 10); pc.drum(dict(r='o.......'), 11, .5, .4, 6); pc.drum(dict(w='....x...', W='......o.'), 17, .5, .42, 4)
    return S, ('clarinet', 'flute')

# ---------- 鬧鬼：C 小調，低音管踮腳走，木琴當骨頭，鐘琴怪怪地唱主題 ----------
@track
def spooky():
    S = Song('spooky', 118, 4, 20, sr_rev=2.2, air=2.5, lufs=-18.5)
    S.chords("Cm | Cm | Cm | G7/B | Fm | Cm | Ab | Db | G7 | Cm | Cm | Ab | G7/B | Cm | Fm | Db | D7 | G7 | Cm | G7")
    bn = S.part('bassoon', I('bassoon'), 1, .25, .3); bs = S.part('bass', I('contra'), 1, .1, .2, art='pizz'); xy = S.part('xylo', I('xylo'), -3, -.35, .3); cl = S.part('clarinet', I('clarinet'), -2, -.15, .32); gl = S.part('celesta', I('celesta'), 4, -.4, .5); tr = S.part('trem', I('violins'), -8, -.5, .5, art='trem'); vt = S.part('vatrem', I('violas'), -8, .4, .5, art='trem'); pz = S.part('pizz', I('violas'), -2, .45, .25, art='pizz'); pc = S.part('perc', K('perc'), -13, .3, .35); ch = S.part('choir', I('choir'), -10, 0, .6)
    S.bass(bs, 1, 20, [(0, .5, 'r'), (1, .5, '5', -.12), (2, .5, 'r', -.05), (3, .5, '5', -.12)], 31, 48, .6)
    S.arp(pz, 1, 10, [None, None, 1, None, None, None, 2, None], .5, 53, 70, .42, .8); S.arp(pz, 11, 18, [None, 1, None, 2, None, 1, None, 2], .5, 53, 70, .42, .8)
    M = "C3:.5' Eb3' G3' Ab3' G3:1_ F#3:.5' r | G3' F3' D3' B2' D3:1' r | F3:.5' Ab3' C4' Db4' C4:1_ B3:.5' r | C4' B3' Bb3' G3' Eb3:1' r | C4:1.5_ Bb3:.5_ Ab3:1' Eb4:1' | F4:1.5_ Eb4:.5' Db4:1' r | D4:.5' B3' G3' F3' D3:1' B2:1' | C3:1' G2' C2' r"
    bn.add(M, 3, .7); xy.add(M.replace("'", '').replace('_', ''), 7, .5, oct=2) if False else None
    xy.add("r:3 C6:.5 G5 | r:3 D6:.5 B5 | r:3 C6:.5 Ab5 | r:2 r:.5 G5:.5 Eb5 C5 | r:4 | r:3 Ab5:.5 F5 | r:4 | r:1 G5:.25 F#5 F5 E5 Eb5:.5 r:1.5", 3, .55); cl.add("r:4 | r:2 Eb5:1_ D5:.5' r | r:4 | r:4 | r:4 | r:3 G4:.5' Ab4' | r:4 | r:4 | Eb4:4_ | Eb4:4 | F4:4 | Eb4:4", 1, .34)
    gl.add("Eb6:1.5 D6:.5 C6:1 G6:1 | Ab6:3 G6:1 | F6:1.5 Eb6:.5 D6:1 G6:1 | Eb6:3 C6:.5 D6 | Eb6:1.5 C6:.5 Ab5:1 C6 | F6:2 Ab6:1 F6 | F#6:1.5 A6:.5 C7:1 A6:1 | G6:3 r:1", 11, .5, gate=1.6); gl.add("r:3 G6:.5 F#6 | G6:1 r:3", 1, .35)
    S.pad([vt, tr], 11, 18, 58, 77, (.3, .6)); S.pad([ch], 11, 18, 60, 72, (.4, .6)); cl.add("r:2 G4:.5_ F#4_ F4_ E4 | Eb4:3 r:1 | r:2 B3:.5_ C4_ C#4_ D4 | C4:3 r:1 | Ab4:.5' C5' F5' Ab5' C5:1' r | Ab4:.5' Db5' F5' Ab5' F5:1' r | A4:.5' C5' F#5' A5' F#5:1' r | G5:.25_ F#5_ F5_ E5_ Eb5_ D5_ Db5_ C5_ B4:1' r", 11, .5)
    bn.add("C3:.5' r Eb3' G3' r C3' r:1 | F2:.5 r B2' D3' G2:1' r", 19, .65) if False else bn.add("C3:.5' r Eb3' G3' F#3:1_ G3:.5' r | G2:.5' B2' D3' F3' Ab3:1_ G3:.5' r", 19, .65); xy.add("r:2 r:.5 G5 F#5 G5 | r:2 Ab5:.25 G5 F5 D5 B4:.5 r", 19, .55)
    pc.drum(dict(w='..o...o.'), 1, .5, .4, 10); pc.drum(dict(w='..o...o.', c='.......-'), 11, .5, .4, 10); pc.put(9.5 * 4, 2, 'v', .45); pc.put(1 * 4 + 2, 2, 'F', .3); pc.put(17 * 4 + 3, 1, 'a', .4); pc.put(19 * 4 + 3, 2, 'f', .4)
    return S, ('bassoon', 'celesta')

# ---------- 戰鬥：D 小調 → E 小調，弦樂固定音型、銅管、大鼓 ----------
BT_A = "F5:1.5_ E5:.5_ D5:1 A5:1 | Bb5:2.5_ A5:.5_ G5:.5_ F5:.5 | G5:1.5_ F5:.5_ E5:1 G5:1 | A5:3 r:1 | F5:1.5_ E5:.5_ D5:1 D6:1 | C6:1.5_ Bb5:.5_ A5:1 G5:1 | "
BT_1 = BT_A + "F5:1_ G5:.5_ A5:.5_ Bb5:1 G5:1 | A5:1.5_ G5:.5_ E5:1 C#5:1"
BT_2 = BT_A + "Bb5:1_ A5:.5_ G5:.5_ F5:1 E5:1 | D5:3 r:1"
BT_B = "r:.5 D5_ F5_ Bb5_ D6:1.5_ C6:.5 | C6:1_ Bb5:.5_ C6:.5_ G5:2 | r:.5 C5_ E5_ A5_ C6:1.5_ B5:.5 | A5:1_ G5:.5_ A5:.5_ F5:2 | r:.5 D5_ G5_ Bb5_ D6:1_ F6:1 | E6:1.5_ D6:.5_ C6:1_ G5:1 | G5:1_ Bb5:1_ Eb6:1_ D6:1 | C#6:2_ E6:1_ A5:1"
@track
def battle():
    S = Song('battle', 154, 4, 52, sr_rev=1.6, lufs=-17)
    A1 = "Dm | Bb | C | A/C# | Bb | F/A | Gm | A7"; A2 = "Dm | Bb | C | A/C# | Bb | F/A | Gm A7 | Dm"
    S.chords(f"Dm | Dm | Bb | A7 | {A1} | {A2} | Bb | C | Am | Dm | Gm7 | C | Eb | A7 | Dm | Dm | Eb/D | Eb/D | Gm/D | Gm/D | B7/D# | B7 | Em | C | D | B/D# | C | G/B | Am B7 | Em | C | D | Em | G | F | G | A | A7")
    v1 = S.part('vn', I('violins'), 1, -.4, .28); v2 = S.part('vnspic', I('violins'), -3, -.5, .2, art='stac'); va = S.part('vaspic', I('violas'), -1, .15, .2, art='stac'); vc = S.part('vcspic', I('celli'), 1, .45, .18, art='stac'); bs = S.part('bass', I('contra'), 1, .2, .15, art='stac')
    tp = S.part('trumpet', I('trumpet'), 0, .12, .34, eq=[('pk', 3500, -2, .8)]); hn = S.part('horn', I('horn'), -1, -.2, .42); tb = S.part('trombone', I('trombone'), -3, .35, .34); tu = S.part('tuba', I('tuba'), -5, .3, .25); fl = S.part('picc', I('flute'), -6, -.15, .36)
    dr = S.part('drum', K('drum'), -4, 0, .22); sn = S.part('snare', K('snare'), -10, -.1, .25); cy = S.part('cym', K('cym'), -8, .3, .3); ti = S.part('timp', I('timp'), 3, 0, .3)
    # 固定音型：八分音符推進（根、根、三、根、五、根、三、根）
    def ost(a, z, vel): S.arp(va, a, z, [0, 0, 1, 0, 2, 0, 1, 0], .5, 50, 68, vel, .8, acc=.05); S.arp(vc, a, z, ['b', 'b', 0, 'b', 1, 'b', 0, 'b'], .5, 48, 62, vel + .03, .8, acc=.05)
    def ost16(a, z, vel): S.arp(v2, a, z, [2, 1, 2, 3, 2, 1, 2, 3], .25, 57, 77, vel, .9, acc=.04)
    ost(1, 26, .62); ost(27, 28, .68); ost(35, 52, .66); ost16(5, 20, .4); ost16(21, 28, .46); ost16(35, 46, .46); ost16(47, 52, .5)
    S.bass(bs, 1, 28, [(0, .5, 'r'), (1, .5, 'r', -.1), (1.5, .5, 'r', -.08), (2, .5, '5', -.04), (3, .5, 'r', -.1), (3.5, .5, 'a', -.08)], 28, 45, .7); S.bass(bs, 35, 52, [(0, .5, 'r'), (1, .5, 'r', -.1), (1.5, .5, 'r', -.08), (2, .5, '5', -.04), (3, .5, 'r', -.1), (3.5, .5, 'a', -.08)], 28, 45, .74)
    ch = "D4+F4+A4:.5'> r r D4+F4+A4' r D4+F4+A4' r:1 "
    hn.add("D4:.5'> r r D4' r D4' F4:1> | D4:.5'> r r D4' r D4' A4:1> | D4:.5'> r r D4' r D4' F4:1> | E4:2>_ G4:2", 1, .72); tb.add("D3+A3:.5'> r:3.5 | D3+A3:.5'> r:3.5 | Bb2+F3:.5'> r:3.5 | A2+E3:2> A2+E3:.5' A2+E3' A2+E3:1'", 1, .72)
    # A：小號領奏，第二次小提琴高八度疊上
    tp.add(BT_1, 5, .74, oct=-1); hn.add("A3:4 | D4:4 | C4:4 | C#4:2_ E4:2 | F4:4 | F4:4 | D4:4 | C#4:4", 5, .5); tb.add("r:4 | r:3 D3+F3:.5' D3+F3' | r:4 | A2+E3:.5' r A2+E3' r A2+E3:1' r | r:4 | r:3 F3+A3:.5' F3+A3' | r:4 | E3+A3:.5' r E3+A3' r E3+G3:1 r", 5, .6)
    v1.add(BT_2, 13, .82); tp.add(BT_2, 13, .74, oct=-1); hn.add("A3:2_ D4:2 | F4:2_ D4:2 | E4:2_ C4:2 | E4:2_ C#4:2 | D4:2_ F4:2 | C4:2_ F4:2 | D4:2_ C#4:2 | A3:3 r:1", 13, .62); tb.add("D3+A3:3' r:1 | Bb2+F3:3 r:1 | C3+G3:3 r:1 | A2+E3:3 r:1 | Bb2+F3:3 r:1 | A2+F3:3 r:1 | G2+D3:2 A2+E3:2 | D3+A3:3 r:1", 13, .55); fl.add("r:4 | r:2 D6:.25_ E6_ F6_ G6_ A6:1' | r:4 | r:2 E6:.25_ F6_ G6_ A6_ C#7:1' | r:4 | r:2 C6:.25_ D6_ E6_ F6_ A6:1' | r:4 | r:4", 13, .6)
    # B：降六級的英雄主題，弦樂唱、法國號對句
    v1.add(BT_B, 21, (.8, .9)); hn.add("F4:3_ D4:1 | E4:3_ C4:1 | E4:3_ A3:1 | D4:3_ F4:1 | G4:3_ F4:1 | E4:2_ G4:2 | G4:2_ Bb4:2 | A4:2_ C#4:2", 21, (.6, .75)); S.pad([tb, tp], 21, 28, 50, 67, (.42, .6)); tp.notes[-2:] = []; tp.add("A4:.5'> A4' A4' A4' C#5:1' E5:1'", 28, .78); S.bass(tu, 21, 28, [(0, 3.5, 'r')], 29, 44, .5)
    # C：全部抽掉，只剩鼓和低音偷偷靠近，主題被切碎
    S.arp(vc, 29, 34, ['b', None, 'b', 'b', None, 'b', 'b', None], .5, 48, 62, .52, .8); S.bass(bs, 29, 34, [(0, .5, 'r'), (1.5, .5, 'r', -.1), (3, .5, 'r', -.1)], 28, 45, .62)
    hn.add("F4:1.5_ E4:.5_ D4:.5' r:1.5 | r:3 D4:.5' D4' | G4:1.5_ F4:.5_ Eb4:.5' r:1.5 | r:3 Eb4:.5' Eb4' | Bb4:1.5_ A4:.5_ G4:.5' r:1.5 | r:2 G4:.5' G4' Bb4' Bb4' | B4:4 | B4:2 D#5:2", 29, (.6, .85)); fl.add("r:4 | A5:.5' D6' F6:1' r:2 | r:4 | Bb5:.5' Eb6' G6:1' r:2 | r:4 | D6:.5' G6' Bb6:1' r:2 | r:4 | r:4", 29, .55)
    ost(33, 34, .66); ost16(35, 36, .4) if False else None; S.pad([tb], 33, 36, 48, 60, (.5, .72)); v1.add("r:4 | r:4 | A4:2_ B4:2 | D#5:1_ F#5:1_ A5:1_ B5:1", 33, (.55, .85)); S.parts[0].notes = [q for q in v1.notes]
    # A''：升全音
    v1.add(BT_2, 37, .9, tr=2); tp.add(BT_2, 37, .84, oct=-1, tr=2); hn.add("B3:2_ E4:2 | G4:2_ E4:2 | F#4:2_ D4:2 | F#4:2_ D#4:2 | E4:2_ G4:2 | D4:2_ G4:2 | E4:2_ D#4:2 | B3:3 r:1", 37, .72); tb.add("E3+B3:3 r:1 | C3+G3:3 r:1 | D3+A3:3 r:1 | B2+F#3:3 r:1 | C3+G3:3 r:1 | B2+G3:3 r:1 | A2+E3:2 B2+F#3:2 | E3+B3:3 r:1", 37, .66); S.bass(tu, 37, 52, [(0, 3.5, 'r')], 29, 44, .55)
    # 收束：上行銅管，轉回 D 小調
    v1.add("G5:3_ E5:1 | F#5:3_ D5:1 | G5:1.5_ F#5:.5_ E5:1_ B5:1 | D6:3_ B5:1 | C6:3_ A5:1 | B5:3_ G5:1 | A5:1.5_ B5:.5_ C#6:1_ E6:1 | G6:2_ E6:1_ C#6:1", 45, (.78, .94)); tp.add("E4:3 G4:1 | D4:3 F#4:1 | r:1 E4:.5' G4' B4:2 | r:1 G4:.5' B4' D5:2 | r:1 F4:.5' A4' C5:2 | r:1 G4:.5' B4' D5:2 | A4:.5'> A4' A4' A4' C#5:2 | E5:2 G5:1' E5:1'", 45, .78); hn.add("G4:4 | A4:4 | B4:4 | G4:2_ B4:2 | A4:4 | B4:4 | C#5:4 | C#5:2 E5:2", 45, (.66, .84)); S.pad([tb], 45, 52, 48, 60, (.5, .72))
    G = 'X..x..x.x..x..x.'; H = 'X..x..X.X..xx.xx'
    dr.drum(dict(G='X...x.x.X...x.xx', B='X.......X.......'), 1, .25, .62, 4); dr.drum(dict(G=G, H='..x...x...x..x..'), 5, .25, .6, 16); dr.drum(dict(G=H, B='X.......X.......', H='..x...x...x..x..'), 21, .25, .62, 8); dr.drum(dict(G='X.....x...x.....', B='X...............'), 29, .25, .52, 5); dr.drum(dict(G='x.x.x.x.xxxxxxxx'), 34, .25, .5, 1); dr.drum(dict(G='X.x.X.x.XxxxXxxx', B='X...X...X...X...'), 35, .25, .6, 2); dr.drum(dict(G=H, B='X.......X.......', H='..x...x...x..x..'), 37, .25, .66, 16)
    sn.drum(dict(s='....x..-....x.--'), 5, .25, .5, 16); sn.drum(dict(s='....X..-....X.--'), 21, .25, .54, 8); sn.drum(dict(s='-.-.-.-.oooooooo'), 34, .25, .5, 1); sn.drum(dict(s='xooxooxooxooxoxo'), 35, .25, .5, 2); sn.drum(dict(s='....X..-....X.--'), 37, .25, .58, 16)
    for b, k, v in [(1, 's', .55), (5, 's', .6), (13, 's', .6), (21, 's', .7), (25, 'p', .6), (29, 'p', .5), (37, 's', .8), (41, 'p', .6), (45, 's', .7), (49, 'p', .6)]: cy.put((b - 1) * 4, 4, k, v)
    cy.put(35 * 4, 4, 'c', .6); cy.put(51 * 4, 4, 'c', .5); cy.put(19 * 4, 4, 'c', .4)
    for q in (12, 20, 28, 44, 52): dr.drum(dict(G='........x.x.xxxX', S='........xxxxXXXX'), q, .25, .6, 1); sn.drum(dict(s='........oxoxxxXX'), q, .25, .55, 1)
    for b, d, c in S.ch:
        m = near(c.bass, 40, 53, 46); q = int(b // 4) + 1
        if q < 29 or q > 36: ti.put(b, 1, m, .55); (ti.put(b + 3, .5, m, .4), ti.put(b + 3.5, .5, m, .45)) if d == 4 and q % 2 == 0 else None
        elif q >= 34: [ti.put(b + k * .5, .5, m, .3 + .04 * k + (.1 if q == 36 else 0)) for k in range(8)]
    return S, ('trumpet', 'vn')

# ---------- 商店：F 大調圓舞曲，手風琴、鋼片琴、撥弦 ----------
SH_1 = "C5:1' F5' A5' | A5:1_ G5:.5_ A5:.5_ E5:1 | F5:1.5_ E5:.5_ D5:1 | C5:3 | D5:1' F5' Bb5' | A5:1_ G5:.5_ F5:.5_ C5:1 | F5:1.5_ E5:.5_ D5:1 | E5:2 r:1"
SH_2 = "C5:1' F5' A5' | A5:1_ G5:.5_ A5:.5_ E5:1 | F5:1.5_ E5:.5_ D5:1 | C5:3 | D5:1' F5' D6' | C6:1_ A5:.5_ F5:.5_ C5:1 | Bb5:1_ A5:.5_ G5:.5_ E5:1 | F5:2 r:1"
SH_B = "F5:1.5_ E5:.5_ D5:1 | A5:3 | Bb5:2_ A5:1 | F5:3 | G5:1.5_ F5:.5_ D5:1 | C6:2_ A5:1 | Bb5:1_ A5:.5_ G5:.5_ D5:1 | E5:1' G5' C6'"
@track
def shop():
    S = Song('shop', 128, 3, 32, sr_rev=1.3, lufs=-19, air=1); S.scale = {5, 7, 9, 10, 0, 2, 4}
    S.chords("F | Am/E | Dm | F/C | Bb | F/A | G7 | C7 | F | Am/E | Dm | F/C | Bb | F/A | Gm7:2 C7:1 | F | Dm | F/A | Bb | F | Gm | D7/F# | Gm7 | C7 | F | Am/E | Dm | F/C | Bb | F/A | Gm7:2 C7:1 | F")
    ac = S.part('accordion', I('accordion'), 0, .12, .24, eq=[('hp', 160), ('pk', 2800, -2, 1), ('hs', 7000, -2)]); ce = S.part('celesta', I('celesta'), 2, -.35, .35); cl = S.part('clarinet', I('clarinet'), -2, -.12, .28); gt = S.part('guitar', I('guitar'), 1, .4, .16); bs = S.part('bass', I('contra'), 1, .05, .14, art='pizz'); fd = S.part('fiddle', I('fiddle'), -4, .3, .3, eq=[('pk', 3200, -3, 1)]); pz = S.part('pizz', I('violas'), 2, -.45, .2, art='pizz'); pc = S.part('perc', K('perc'), -12, -.2, .22); gl = S.part('glock', I('glock'), -12, -.5, .4)
    S.bass(bs, 1, 32, [(0, .9, 'r')], 33, 50, .64)
    for a, z in ((1, 32),): S.strum(gt, a, z, ['.', '.', 'U', '.', 'U', '.'], .5, .44, ring=.45)
    S.arp(pz, 9, 32, [None, None, 1, None, 2, None], .5, 53, 70, .4, .8)
    ac.add(SH_1, 1, .6); ac.add(SH_2, 9, .66); cl.add("A4:3 | C5:3 | A4:3_ | A4:2 r:1 | F4:3 | C5:3_ | B4:3 | Bb4:2 r:1 | r:1 C5:.5' A4' F4:1' | r:1 E4:.5' A4' C5:1' | D5:3 | A4:3 | Bb4:2_ F4:1 | F4:2_ A4:1 | D5:2_ Bb4:1 | A4:2 r:1", 1, (.4, .52))
    ce.add(SH_B, 17, .84, oct=0, gate=1.6); fd.add("D5:3 | C5:3 | D5:2_ F5:1 | C5:2_ A4:1 | Bb4:3 | D5:2_ C5:1 | D5:3 | C5:3", 17, .5); cl.add("A4:3 | F4:3 | F4:3 | A4:3 | G4:2_ Bb4:1 | A4:2_ F#4:1 | G4:3 | G4:2_ E4:1", 17, .36)
    ac.add(SH_2, 25, .7); fd.add("A4:3 | C5:3 | A4:2_ D5:1 | A4:3 | F5:3 | F5:3 | D5:2_ C5:1 | C5:2 r:1", 25, .52); ce.add("r:1 C7:.5 A6 F6:1 | r:1 C7:.5 A6 E6:1 | r:1 A6:.5 F6 D6:1 | r:1 A6:.5 F6 C6:1 | r:1 Bb6:.5 F6 D6:1 | r:1 C7:.5 A6 F6:1 | r:1 Bb6:.5 G6 E6:1 | F6:.5 A6 C7 F7 r:1", 25, .42, gate=1.4); cl.add("r:1 F4:1' A4' | r:1 A4:1' C5' | r:1 F4:1' A4' | r:1 F4:1' A4' | r:1 F4:1' Bb4' | r:1 A4:1' C5' | r:1 G4:1' Bb4' | A4:1' F4' r", 25, .42)
    ce.add("r:3 | r:3 | r:3 | r:1 F6:.5 A6 C7:1 | r:3 | r:3 | r:3 | r:1 E6:.5 G6 Bb6:1 | r:3 | r:3 | r:3 | r:1 F6:.5 A6 C7:1", 1, .32, gate=1.4)
    pc.drum(dict(k='..o.o.'), 9, .5, .44, 8); pc.drum(dict(r='o.....'), 17, .5, .42, 8); pc.drum(dict(k='..o.o.', t='....-.'), 25, .5, .46, 8)
    return S, ('accordion', 'celesta')

# ---------- 旅行地圖：主題的行進曲，G 大調 ----------
def up5(t, n): return t
MP_A = "B4:1.5 A4:.5' G4:1' D5:1' | E5:2.5 D5:.5' E5:.5' D5:.5' | C5:1.5 B4:.5' A4:1' D5:1' | B4:2 r:1 G4:.5' A4:.5' | B4:1.5 A4:.5' G4:1' G5:1 | F#5:1.5 E5:.5' D5:1' B4:1' | "
MP_1 = MP_A + "C5:1.5 D5:.5' E5:1' A4:1' | D5:3 r:1"; MP_2 = MP_A + "C5:1.5 B4:.5' A4:1' F#4:1' | G4:3 r:1"
MP_B = "r:.5 G4:.5_ C5:.5_ D5:.5_ E5:1.5_ D5:.5 | D5:1_ C5:.5_ D5:.5_ A4:2 | r:.5 F#4_ A4_ B4_ D5:1.5_ C5:.5 | B4:1_ A4:.5_ B4:.5_ G4:2 | r:.5 G4_ C5_ D5_ E5:1_ G5:1 | G5:1_ Eb5:1_ D5:.5_ C5:.5_ A4:1 | B4:1.5_ C5:.5_ D5:1_ G4:1 | G4:.5_ Bb4:.5_ Eb5:1_ A4:.5_ C5:.5_ F5:1"
@track
def map():
    S = Song('map', 116, 4, 28, sr_rev=1.8)
    S.chords("G | C/G | G | D7 | G | C | D7/F# | Em | C | G/B | Am7 | Dsus4 D | C | D/C | Bm7 | Em | C | Cm6 | G/D | Eb F | G | C | D7/F# | Em | C | G/B Em | Am7 D7 | G")
    tp = S.part('trumpet', I('trumpet'), 1.5, .1, .34, eq=[('pk', 3300, -3, .8)]); vn = S.part('vn', I('violins'), -1, -.45, .32); va = S.part('va', I('violas'), -5, .1, .32); vc = S.part('vc', I('celli'), -5, .45, .32); hn = S.part('horn', I('horn'), -3, -.2, .42); fl = S.part('flute', I('flute'), -1, -.3, .34); pi = S.part('recorder', I('recorder'), -1, .3, .3); gt = S.part('guitar', I('steel'), -6, .45, .14, eq=[('hp', 150)])
    bs = S.part('bass', I('contra'), 1, .1, .14, art='pizz'); bn = S.part('bassoon', I('bassoon'), -4, .3, .24); sn = S.part('snare', K('snare'), -13, -.05, .28); dr = S.part('drum', K('drum'), -6, .1, .24); pc = S.part('perc', K('perc'), -13, -.4, .22); cy = S.part('cym', K('cym'), -10, .2, .3); ti = S.part('timp', I('timp'), 0, 0, .32); gl = S.part('glock', I('glock'), -3, -.5, .36)
    hn.add("D4:1.5 G4:.5' G4:1' B4' | C5:1.5 B4:.5' G4:1' E4' | D4:1.5 G4:.5' B4:1' D5' | C5:3 r:1", 1, .7); S.bass(bs, 1, 28, [(0, 1, 'r'), (1, .8, '5', -.1), (2, 1, 'r', -.04), (3, .8, 'd', -.1)], 33, 50, .62); S.strum(gt, 1, 28, ['.', '.', 'D', '.', '.', '.', 'D', 'U'], .5, .46, ring=.8)
    bn.add("G2:1' D3' G2' D3' | G2' E3' G2' E3' | G2' D3' G2' B2' | D3' A2' D3' F#2'", 1, .5); S.arp(va, 1, 4, [None, 1, None, 1, None, 1, 2, 1], .5, 55, 71, .42, .5, art='stac')
    tp.add(MP_1, 5, .68); fl.add(MP_1, 5, .5, oct=1); pi.add("r:4 | r:2 G5:.5' A5' B5' C6' | r:4 | r:2 E5:.5' F#5' G5:1' | r:4 | r:2 D5:.5' E5' F#5:1' | r:4 | r:1 A5:.5' B5' C6' B5' A5' F#5'", 5, .55); S.pad([vc, va], 5, 12, 50, 68, .42); hn.add("r:4 | G4:2_ E4:2 | r:4 | E4:2_ B3:2 | r:4 | D4:2_ G4:2 | E4:2_ C4:2 | G4:2_ F#4:2", 5, .5)
    vn.add(MP_B, 13, (.72, .86), oct=1); vc.add(MP_B, 13, (.6, .7), oct=0) if False else None; hn.add("E4:3_ G4:1 | F#4:3_ A4:1 | F#4:3_ D4:1 | G4:2_ B4:2 | E4:3_ G4:1 | Eb4:3_ G4:1 | D4:2_ B4:2 | Bb4:2_ A4:2", 13, (.52, .7)); S.pad([vc, va], 13, 20, 50, 69, (.44, .58)); fl.add("r:4 | r:2 r:.5 A5' D6' F#6' | r:4 | r:2 r:.5 G5' B5' E6' | r:4 | r:2 r:.5 C6' Eb6' G6' | r:4 | G5:.25_ Bb5_ Eb6_ G6_ r:1 A5:.25_ C6_ F6_ A6_ r:1", 13, .52)
    tp.add(MP_2, 21, .76); vn.add(MP_2, 21, .84, oct=1); hn.add("D4:2_ G4:2 | G4:1.5_ F#4:.5_ E4:1_ C4:1 | A4:2_ F#4:2 | G4:1.5_ F#4:.5_ E4:1_ B3:1 | E4:2_ G4:2 | D4:2_ G4:2 | E4:2_ F#4:2 | G4:2_ D4:1 r", 21, .64); fl.add("r:4 | r:1 r:.5 G5'_ C6_ B5' C6' E6' | r:4 | r:1 r:.5 B5_ E6_ D6' E6' G6' | r:4 | r:1 r:.5 D6_ F#6_ E6' D6' B5' | C6:2_ A5:2 | B5:3 r:1".replace("G5'_", "G5_"), 21, .56); S.pad([vc, va], 21, 28, 50, 68, .54)
    gl.add("B6:1 r:3 | E6:1 G6 r:2 | C7:1 r:3 | B6:1 G6 r:2 | G6:1 r:3 | F#6:1 D6 r:2 | E6:1 r A6 r | G6:1 r:3", 21, .42)
    M = 'X..xx.x.X..xx.xx'; sn.drum(dict(s='o..-o.-.o..-o.oo'), 1, .25, .42, 4); sn.drum(dict(s=M), 5, .25, .42, 8); sn.drum(dict(s='o...x...o...x.--'), 13, .25, .42, 7); sn.drum(dict(s='xoxoxoxoxxxxXXXX'), 20, .25, .46, 1); sn.drum(dict(s=M), 21, .25, .48, 7); sn.drum(dict(s='X..xx.x.xxxxXXXX'), 28, .25, .48, 1)
    dr.drum(dict(B='x...o...', T='..o...o.'), 1, .5, .5, 4); dr.drum(dict(B='x...o...', T='..o...oo'), 5, .5, .54, 8); dr.drum(dict(B='x.......', L='..o..o..'), 13, .5, .5, 7); dr.drum(dict(B='X...x...', T='..o...oo'), 21, .5, .58, 8); pc.drum(dict(t='..x...x.'), 5, .5, .42, 8); pc.drum(dict(k='o-o-o-o-'), 13, .5, .44, 8); pc.drum(dict(t='..x...x.'), 21, .5, .48, 8)
    ti.add("D3:1 r A2 r", 4, .5); ti.add("Eb3:1 r F2:.5 F2 F2 F2 | G2:2 r:1 D3:1 | C3:2 r:2 | F#2:2 r:2 | E2:2 r:1 B2:1 | C3:2 r:2 | B2:1 r E2 r | A2:1 r D3 D3 | G2:1 D3 G2 r", 20, (.5, .62)); cy.put(19 * 4, 4, 'c', .5); cy.put(20 * 4, 4, 's', .6); cy.put(4 * 4, 3, 'p', .5); cy.put(12 * 4, 3, 'p', .5)
    return S, ('trumpet', 'vn')

# ---------- 旅途：A 小調多利安，其他地點先共用 ----------
JN_1 = "A4:1_ E5:2_ D5:.5_ C5:.5 | D5:1.5_ C5:.5_ B4:1_ G4:1 | A4:1_ C5:2_ B4:.5_ A4:.5 | B4:3 r:1 | A4:1_ E5:2_ F#5:.5_ G5:.5 | A5:1.5_ G5:.5_ F#5:1_ D5:1 | A5:1_ G5:.5_ F5:.5_ G5:1_ D5:1 | E5:3 r:1"
JN_2 = "A4:1_ E5:2_ D5:.5_ C5:.5 | D5:1.5_ C5:.5_ B4:1_ G4:1 | A4:1_ C5:2_ B4:.5_ A4:.5 | B4:3 r:1 | A4:1_ E5:2_ F#5:.5_ G5:.5 | A5:1.5_ G5:.5_ F#5:1_ D5:1 | F5:1_ E5:.5_ C5:.5_ D5:1_ B4:1 | A4:3 r:1"
JN_T = "E5:1.5_ D5:.5_ C5:1_ G5:1 | A5:3_ G5:1 | F5:1.5_ E5:.5_ D5:1_ G5:1 | E5:3 C5:.5_ D5:.5_ | E5:1.5_ D5:.5_ C5:1_ C6:1_ | B5:1.5_ A5:.5_ G5:1_ E5:1 | F5:1.5_ G5:.5_ A5:1_ D5:1 | E5:2_ G#5:2"
@track
def journey():
    S = Song('journey', 100, 4, 38, sr_rev=2.0, air=1); S.scale = {9, 11, 0, 2, 4, 5, 7}
    A = "Am | G | Fmaj7 | Em | Am | D/F# | F G | Am"; S.chords(f"Am | Am | Fmaj7 | Em7 | {A} | {A} | C | F | G/B | Am | F | C/E | Dm7 | E7 | {A} | Am | Fmaj7 Em7")
    gt = S.part('guitar', I('guitar'), 3, -.4, .2, eq=[('hs', 5000, 2)]); hp = S.part('harp', I('harp'), 1, .4, .34); ob = S.part('oboe', I('oboe'), 3, .08, .36, eq=[('pk', 3000, -2.5, 1)]); vn = S.part('vn', I('violins'), -1, -.45, .36); va = S.part('va', I('violas'), -4, .15, .36); vc = S.part('vc', I('celli'), -1.5, .4, .34); fl = S.part('flute', I('flute'), 0, -.15, .38); hn = S.part('horn', I('horn'), -3, .3, .46); bs = S.part('bass', I('contra'), 4, .1, .18, art='pizz'); dr = S.part('drum', K('drum'), -4, 0, .26); pc = S.part('perc', K('perc'), -12, .45, .24); cy = S.part('cym', K('cym'), -10, -.1, .36)
    S.arp(gt, 1, 38, [['b', 1, 2, 3, 2, 3, 1, 2], ['b', 2, 1, 3, 'b', 2, 3, 1], ['b', 1, 3, 2, 4, 2, 3, 1], ['b', 2, 3, 4, 3, 2, 1, 2]], .5, 48, 69, .54, 2.2); S.arp(hp, 13, 36, ['b', None, 3, None, 4, None, 5, None], .5, 52, 79, .42, 2.4)
    S.bass(bs, 3, 38, [(0, 2.4, 'r'), (2.5, 1, '5', -.14)], 33, 50, .56)
    fl.add("r:2 E5:2 | B4:.5_ C5:.5_ E5:3 | C5:2_ A4:2 | B4:3 r:1", 1, .44); ob.add(JN_1, 5, .66); S.pad([vc, va], 5, 12, 50, 67, (.36, .44))
    vn.add(JN_2, 13, .76); vc.add("C4:2_ E4:2 | D4:3_ B3:1 | C4:2_ A3:2 | G3:2_ B3:2 | C4:2_ E4:2 | F#4:3_ D4:1 | F4:2_ D4:2 | C4:3 r:1", 13, .64); S.pad([va], 13, 20, 55, 67, .44); ob.add("r:4 | r:2 G5:.5_ F#5_ G5_ D5 | r:4 | r:1 G5:.5_ F#5_ E5:2 | r:4 | r:2 A5:1_ F#5:1 | r:4 | r:1 C5:.5_ D5_ E5:2", 13, .48)
    vn.add(JN_T, 21, (.78, .88)); hn.add("G3:2_ C4:2 | C4:2_ F4:2 | D4:3_ B3:1 | C4:3_ E4:1 | A4:2_ F4:2 | G4:3_ E4:1 | F4:2_ A4:2 | G#4:2_ B4:2", 21, (.55, .7)); S.pad([vc, va], 21, 28, 48, 67, (.46, .58)); fl.add("r:4 | r:2 C6:1_ A5:1 | r:4 | r:1 A5:.5_ B5_ C6:1_ E6:1 | r:4 | r:2 G5:.5_ C6_ E6:1 | D6:2_ C6:2 | B5:4", 21, .52)
    ob.add(JN_2, 29, .66); vn.add("r:1 C5:3 | B4:3 r:1 | r:1 E5:3_ | E5:3 r:1 | r:1 C5:3 | D5:3 r:1 | C5:2_ G4:2 | E5:3 r:1".replace('E5:3_ |', 'E5:3 |'), 29, .44); S.pad([vc, va], 29, 36, 50, 67, (.46, .38)); fl.add("E5:2_ A5:2 | G5:2_ E5:2", 37, .42); S.pad([vc, va], 37, 38, 50, 67, .3)
    dr.drum(dict(L='x..o..x.', T='..-..-.o'), 5, .5, .42, 8); dr.drum(dict(L='x..x..x.', T='..o..o.o', B='o.......'), 13, .5, .46, 8); dr.drum(dict(L='x..x..x.', T='..o..o.o', B='x.......'), 21, .5, .5, 8); dr.drum(dict(L='x..o..x.', T='..-..-.o'), 29, .5, .42, 8); pc.drum(dict(k='o-o-o-o-'), 13, .5, .42, 16)
    cy.put(19.5 * 4, 4, 'c', .42); cy.put(20 * 4, 4, 'p', .55); cy.put(28 * 4, 4, 'p', .4)
    return S, ('oboe', 'vn')

# ---------- 開場喜劇：F 大調，低音管笨手笨腳地走主題 ----------
ST_1 = "A3:1' G3:.5' r F3:1' C4:1' | D4:1.5_ C4:.5' r:2 | Bb3:1' A3:.5' r G3:1' C4:1' | A3:1.5_ F3:.5' r:1 F3:.5' G3' | A3:1' G3:.5' r F3:1' F4:1' | E4:1' D4:.5' r C4:1' A3:1' | B3:.5' D4' F4' D4' G4:1' r"
@track
def story():
    S = Song('story', 116, 4, 24, sr_rev=1.3, air=2.5, lufs=-19)
    S.chords("F | F/C | F | Bb | C7/E | Dm | Bb | F/A | G7 | C7 | F | Bb | C7/E | Dm | Bb | F/A | Gm7 C7 | F | Dm | A7/C# | Dm | G7/B | C7 | C7")
    bn = S.part('bassoon', I('bassoon'), 1, .2, .22); cl = S.part('clarinet', I('clarinet'), 0, -.2, .24); fl = S.part('flute', I('flute'), -2, -.35, .28); vp = S.part('vpizz', I('violins'), -1, -.45, .2, art='pizz'); ap = S.part('vapizz', I('violas'), -1, .2, .2, art='pizz'); bs = S.part('bass', I('contra'), 1, .3, .14, art='pizz'); xy = S.part('xylo', I('xylo'), -3, -.3, .24); tu = S.part('tuba', I('tuba'), -4, .35, .22); mt = S.part('mute', I('mute'), -5, .4, .28); pc = S.part('perc', K('perc'), -14, .1, .24); vn = S.part('vn', I('violins'), -5, -.4, .3); gl = S.part('glock', I('glock'), -4, .45, .3)
    bs.add("F2:1 r C2 r | F2:1 r C2 r", 1, .66); S.bass(bs, 3, 9, [(0, .7, 'r'), (2, .7, '5', -.06)], 28, 46, .66); bs.add("C2:1 r:3", 10, .72); S.bass(bs, 11, 17, [(0, .7, 'r'), (2, .7, '5', -.06)], 28, 46, .66); bs.add("F2:1 C2 F1 r", 18, .7); S.bass(bs, 19, 22, [(0, .5, 'r'), (1, .5, '5', -.12), (2, .5, 'r', -.04), (3, .5, 'a', -.1)], 28, 46, .56); bs.add("C2:1 r:3 | r:4", 23, .7)
    for a, z in ((1, 9), (11, 17)): S.arp(ap, a, z, [None, None, 1, None, None, None, 1, 2], .5, 55, 70, .48, .7); S.arp(vp, a, z, [None, None, 2, None, None, None, 2, 3], .5, 60, 76, .44, .7)
    cl.add("r:4 | r:2 C5:.25_ D5_ C5_ B4_ C5:.5' A4'", 1, .6); bn.add(ST_1, 3, .74); cl.add("r:4 | r:2 F5:.5' D5' Bb4:1' | r:4 | r:2.5 A4:.5' D5:1' | r:4 | r:4 | r:3 B4:.25_ C5_ D5_ B4_", 3, .55); fl.add("r:4 | r:3 F5:.25 G5 A5 Bb5 | r:4 | r:4 | r:4 | r:4 | r:4", 3, .5)
    # 突然停下來：咚！……（敲木頭等一下）……噗
    vp.add("Bb4+E5:.5'> r:3.5", 10, .75); ap.add("C4+G4:.5'> r:3.5", 10, .75); tu.add("C2:.5'> r:3.5", 10, .7); pc.put(37.5, .5, 'w', .45); pc.put(38.5, .5, 'W', .45); pc.put(39.3, 1, 'f', .5); bn.add("r:3 C3:.25_ D3_ E3_ C3", 10, .6)
    cl.add("A4:1' G4:.5' r F4:1' C5:1' | D5:1.5_ C5:.5' r:2 | Bb4:1' A4:.5' r G4:1' C5:1' | A4:1.5_ F4:.5' r:1 F4:.5' G4' | A4:1' G4:.5' r F4:1' F5:1' | E5:1' D5:.5' r C5:1' A4:1' | Bb4:.5' A4' G4' Bb4' E4' G4' C5:1' | F4:1' C5' F4' r", 11, .7); fl.add("r:4 | r:1 r:.5 F5' Bb5:.25_ C6_ Bb5_ A5_ Bb5:1' | r:4 | r:1 r:.5 D5' A5:.25_ Bb5_ A5_ G#5_ A5:1' | r:4 | r:2 r:.5 C6' A5' F5' | r:4 | F5:.5' A5' C6' F6' A5:1' r", 11, .6); xy.add("A5:1 G5:.5 r F5:1 C6 | D6 r:3 | Bb5:1 A5:.5 r G5:1 C6 | A5 r:3 | A5:1 G5:.5 r F5:1 F6 | E6 D6:.5 r C6:1 A5 | r:4 | r:4", 11, .48)
    bn.add("r:4 | F3:1' D3' Bb2' r | r:4 | D3:1' F3' A3' r | r:4 | F3:1' C3' A2' r | G3:.5' r Bb3' r C3' r E3' r | F3:1' C3' F2' r", 11, .58); vn.add("r:4 | r:4 | r:4 | r:4 | D5:2_ F5:2 | C5:2_ F5:2 | D5:2_ C5:2 | C5:1' r:3", 11, .5)
    # 踮腳偷看 → 靜場 → 弱音小號「哇——」
    bn.add("D3:.5' E3' F3' A3' D4:1_ C#4:.5' r | A3:.5' G3' E3' C#3' E3:1' r | D3:.5' E3' F3' A3' D4:1_ E4:.5' r | F4:.5' D4' B3' G3' F3:1' r | E3:1' r:3", 19, .62); cl.add("r:4 | r:3 E5:.5' C#5' | r:4 | r:3 F5:.5' D5' | Bb4:1' r:3", 19, .5); S.arp(ap, 19, 22, [None, 1, None, 2, None, 1, None, 2], .5, 55, 70, .4, .6); vp.add("Bb4+E5:.5'> r:3.5", 23, .72); ap.add("C4+G4:.5'> r:3.5", 23, .72); tu.add("C2:.5'> r:3.5 | r:3 C2:.5' r", 23, .66); mt.add("r:1 E5:.75_ Eb5:.75_ D5:.5_ C5:1 | r:4", 23, .7); pc.put(22 * 4 + 1, 1, 'F', .3) if False else None; pc.put(23 * 4 + 1, 1, 'w', .45); pc.put(23 * 4 + 2, 1, 'W', .45); xy.add("r:3 C6:.25 D6 E6 G6", 24, .45); gl.add("r:3 r:.5 C7:.5", 24, .4)
    pc.drum(dict(w='....o...'), 3, .5, .36, 7); pc.drum(dict(w='....o..-', t='..o...o.'), 11, .5, .38, 7)
    return S, ('bassoon', 'clarinet')

# ---------- 短曲（不循環）：都從主題長出來 ----------
ST = {}
def sting(f): ST[f.__name__] = f; T[f.__name__] = f; return f
@sting
def bigSuccess(): # 三連音號角 → 主題 → 降VI 降VII I
    S = Song('bigSuccess', 138, 4, 3, loop=False, sr_rev=2.0, lufs=-15, cap=5.4); S.chords("D | Bb C | D")
    tp = S.part('trumpet', I('trumpet'), 0, .1, .36); hn = S.part('horn', I('horn'), -1, -.2, .42); tb = S.part('trombone', I('trombone'), -2, .35, .36); vn = S.part('vn', I('violins'), 0, -.45, .36); vc = S.part('vc', I('celli'), -2, .45, .34); tu = S.part('tuba', I('tuba'), -4, .2, .3); ti = S.part('timp', I('timp'), 3, 0, .32); cy = S.part('cym', K('cym'), -8, .2, .3); gl = S.part('glock', I('glock'), -2, -.4, .4); hp = S.part('harp', I('harp'), -2, -.3, .4); sn = S.part('snare', K('snare'), -12, 0, .3)
    tp.add("A4:1/3'> A4' A4' F#5:1.5_ E5:.5_ D5:.5' A5:.5'> | Bb5:1.5_ F5:.5 G5:1_ C6:1 | A5:3 r:1", 1, .84); vn.add("r:1 F#5:1.5_ E5:.5_ D5:.5 A5:.5 | D6:1.5_ Bb5:.5 E6:1_ G6:1 | F#6:3 r:1", 1, .85); hn.add("r:1 A4:1.5_ G4:.5_ F#4:1 | F4:2 G4:2 | F#4:3 r:1", 1, .76); tb.add("D3+A3:1/3'> D3+A3' D3+A3' D3+F#3:3 | Bb2+F3:2 C3+G3:2 | D3+A3:3 r:1", 1, .74); vc.add("r:1 D3:3 | Bb2:2 C3:2 | D3:3 r:1", 1, .74); tu.add("r:1 D2:3 | Bb1:2 C2:2 | D2:3 r:1", 1, .7)
    ti.add("D3:1/3 D3 D3 D3:1 r:2 | Bb2:2 C3:1 C3:.25 C3 C3 C3 | D3:3 r:1", 1, .7); cy.put(1, 3, 's', .7); cy.put(8, 4, 'x', .7); sn.drum(dict(s='xxxX........'), 1, 1/3, .55); gl.add("r:4 | r:4 | F#6:.25 A6 D7 F#7 r:3", 1, .55); hp.add("r:4 | D4:.25 F4 Bb4 D5 F5 Bb5 D6 F6 E4 G4 C5 E5 G5 C6 E6 G6 | D4+A4+D5+F#5+A5:3 r:1", 1, .6)
    return S, ('trumpet',)
@sting
def success():
    S = Song('success', 126, 4, 2, loop=False, sr_rev=1.6, lufs=-16, cap=3.8); S.chords("G:2 C:1 D:1 | G")
    fl = S.part('flute', I('flute'), 0, -.1, .34); rc = S.part('recorder', I('recorder'), -2, .2, .3); gt = S.part('guitar', I('guitar'), 4, -.35, .18); hp = S.part('harp', I('harp'), 0, .35, .36); gl = S.part('glock', I('glock'), -2, -.4, .4); bs = S.part('bass', I('contra'), 1, 0, .15, art='pizz'); vn = S.part('vn', I('violins'), -3, -.4, .36); pc = S.part('perc', K('perc'), -14, .3, .25)
    fl.add("B5:.75_ A5:.25_ G5:.5' D6:.5' E6:.75_ G6:.25 F#6:.5' A6:.5' | G6:2.5 r", 1, .74); rc.add("G5:.75_ F#5:.25_ D5:.5' B5:.5' C6:.75_ C6:.25 A5:.5' C6:.5' | B5:2.5 r", 1, .6) ; gt.add("G2+D3+G3+B3+D4+G4:2 C3+G3+C4+E4:1 D3+A3+D4+F#4:1 | G2+D3+G3+B3+D4+G4:3", 1, .62); hp.add("r:4 | G4:.125 B4 D5 G5 B5 D6 G6 r:3", 1, .55); gl.add("r:4 | r:.75 G6:.25 B6 D7 r:2", 1, .5) if False else gl.add("r:4 | G6:.5 D7:.5 r:3", 1, .5); bs.add("G2:1 r C3:1 D3:1 | G2:1 r:3", 1, .66); vn.add("G4+B4:2 G4+C5:1 F#4+A4:1 | G4+B4:2.5 r", 1, .5); pc.put(0, 1, 't', .5); pc.put(4, 1, 't', .6)
    return S, ('flute',)
@sting
def fail(): # 低音管往下絆一跤，撥弦收尾
    S = Song('fail', 112, 4, 2, loop=False, sr_rev=1.1, lufs=-17, cap=3.8); S.chords("Gm:2 Eb:1 D7:1 | Gm")
    bn = S.part('bassoon', I('bassoon'), 1, .2, .24); cl = S.part('clarinet', I('clarinet'), -1, -.2, .24); vp = S.part('vpizz', I('violins'), 0, -.4, .22, art='pizz'); vc = S.part('vcpizz', I('celli'), 1, .35, .2, art='pizz'); tu = S.part('tuba', I('tuba'), -4, .3, .24); pc = S.part('perc', K('perc'), -14, 0, .24)
    bn.add("Bb3:.75_ A3:.25_ G3:.5' D4:.5' Eb4:.5_ Db4:.25_ C4:.25_ B3:.5_ F#3:.5 | G3:.5' r D3' G2:.5' r:2", 1, .76); cl.add("Bb4:.75_ A4:.25_ G4:.5' D5:.5' Eb5:.5_ Db5:.25_ C5:.25_ B4:.5_ F#4:.5 | r:4", 1, .56); vp.add("D4+G4:.5 r D4+Bb4 r G4+Bb4 r F#4+C5 r | D4+Bb4:.5 r F#4 G4 r:2", 1, .62); vc.add("G2:1 D3 Eb3 D3 | G2:.5 r D2 G2 r:2", 1, .66); tu.add("r:4 | r:1.5 G1:.5'> r:2", 1, .6); pc.put(5.5, 1, 'w', .5)
    return S, ('bassoon',)
@sting
def bigFail(): # 弱音小號「哇、哇、哇——」半音往下，最後長號滑下去、噗通
    S = Song('bigFail', 116, 4, 3, loop=False, sr_rev=1.4, lufs=-16, cap=5.2); S.chords("Gm:1 F#m:1 Fm:1 Fdim:1 | Fdim:2.5 G5:1.5 | Gm")
    mt = S.part('mute', I('mute'), 1, -.1, .28); tb = S.part('trombone', I('trombone'), 0, .25, .28); bn = S.part('bassoon', I('bassoon'), -1, .4, .24); vc = S.part('vcpizz', I('celli'), 0, .4, .2, art='pizz'); tu = S.part('tuba', I('tuba'), -1, .2, .26); ti = S.part('timp', I('timp'), 3, 0, .3); cy = S.part('cym', K('cym'), -9, .2, .3); vn = S.part('trem', I('violins'), -6, -.45, .36, art='trem')
    wah = (.55, 1.05, .6)
    for k, (m, m2, d) in enumerate([('D5', 'Bb3', .85), ('C#5', 'A3', .85), ('C5', 'Ab3', .85), ('B4', 'Ab3', 2.7)]): sh = wah if d < 1 else (.5, 1.1, .35); mt.put(k, d, midi(m), .82, shape=sh); tb.put(k, d, midi(m2), .74, shape=sh)
    bn.add("G2:1 F#2:1 F2:1 F2:1_ | F2:1.6 r:2.4 | r:4", 1, .7); vc.add("G2:1 F#2 F2 r | r:4", 1, .6); vn.add("G4:1 F#4:1 F4:1 D4:1_ | D4:1.6 r:2.4", 1, .5)
    tu.add("r:4 | r:2.5 D2:.5' G1:1> | r:4", 1, .84); ti.add("r:4 | r:2.5 D2:.5 G2:1 | r:4".replace('D2', 'D3'), 1, .8); cy.put(7, 3, 's', .5); vc.add("r:4 | r:2.5 D3:.5 G2:1", 1, .8)
    return S, ('mute',)
@sting
def levelup():
    S = Song('levelup', 144, 4, 3, loop=False, sr_rev=1.8, lufs=-16, cap=5); S.chords("G:2 A:2 | Bb:2 C:2 | D")
    vn = S.part('vn', I('violins'), 0, -.4, .36); hn = S.part('horn', I('horn'), 0, .25, .42); hp = S.part('harp', I('harp'), 0, -.2, .38); gl = S.part('glock', I('glock'), -1, .4, .4); vc = S.part('vc', I('celli'), -1, .4, .34); fl = S.part('flute', I('flute'), -2, -.1, .36); ti = S.part('timp', I('timp'), 2, 0, .3); cy = S.part('cym', K('cym'), -10, .1, .3)
    vn.add("B4:.5' D5' G5:1_ C#5:.5' E5' A5:1_ | D5:.5' F5' Bb5:1_ E5:.5' G5' C6:1_ | F#6:3 r:1", 1, (.6, .86)); hn.add("D4:2_ E4:2 | F4:2_ G4:2 | A4:3 r:1", 1, (.55, .74)); vc.add("G2:2 A2:2 | Bb2:2 C3:2 | D3:3 r:1", 1, .66); hp.add("G4:.25 B4 D5 G5 B5 G5 D5 B4 A4 C#5 E5 A5 C#6 A5 E5 C#5 | Bb4 D5 F5 Bb5 D6 Bb5 F5 D5 C5 E5 G5 C6 E6 C6 G5 E5 | D5:.125 F#5 A5 D6 F#6 A6 D7 r:3.125", 1, .58); fl.add("r:4 | r:4 | A6:3 r:1", 1, .55); gl.add("r:4 | r:4 | D7:.25 A6 D7 F#7 r:3", 1, .56); ti.add("r:4 | r:2 C3:.5 C3 C3 C3 | D3:3 r:1", 1, .6); cy.put(8, 3, 's', .5)
    return S, ('vn',)
@sting
def arrive(): # 到了新地方：法國號吹主題，豎琴鋪開
    S = Song('arrive', 112, 4, 3, loop=False, sr_rev=2.4, lufs=-17, cap=6); S.chords("G | Eb F | G")
    hn = S.part('horn', I('horn'), 1, .1, .46); fl = S.part('flute', I('flute'), -2, -.25, .4); hp = S.part('harp', I('harp'), 1, -.35, .4); vn = S.part('vn', I('violins'), -3, -.45, .42); va = S.part('va', I('violas'), -3, .1, .4); vc = S.part('vc', I('celli'), -1, .45, .38); gl = S.part('glock', I('glock'), -1, .4, .45); cy = S.part('cym', K('cym'), -9, 0, .4)
    hn.add("B3:1.5_ A3:.5_ G3:1_ D4:1 | G4:1.5_ F4:.5_ Eb4:1_ A4:1 | B4:3 r:1", 1, .74); S.arp(hp, 1, 2, [0, 1, 2, 3, 4, 5, 6, 7], .25, 55, 88, .5, 3); hp.add("G4:.125 B4 D5 G5 B5 D6 G6 r:3.125", 3, .5); vn.add("G4+D5:4 | G4+Bb4:2 A4+C5:2 | B4+D5:3 r:1", 1, .46); vc.add("G2:4 | Eb3:2 F3:2 | G2:3 r:1", 1, .56); va.add("B3:4 | Bb3:2 C4:2 | D4:3 r:1", 1, .46); fl.add("r:4 | r:2 r:.5 F5:.5_ A5_ C6_ | D6:3 r:1", 1, .56); gl.add("r:4 | r:4 | r:.5 D7:.5 G7:1 r:2", 1, .4); cy.put(4, 4, 'c', .35)
    return S, ('horn',)
@sting
def stopclear():
    S = Song('stopclear', 132, 4, 3, loop=False, sr_rev=1.9, lufs=-15.5, cap=5.8); S.chords("G C | Am7:1 D7:1 Eb:1 F:1 | G")
    tp = S.part('trumpet', I('trumpet'), 0, .1, .34); vn = S.part('vn', I('violins'), 0, -.45, .34); hn = S.part('horn', I('horn'), -1, -.15, .42); tb = S.part('trombone', I('trombone'), -3, .35, .34); vc = S.part('vc', I('celli'), -1, .45, .32); bs = S.part('bass', I('contra'), 1, .1, .16, art='pizz'); fl = S.part('flute', I('flute'), -3, -.3, .34); gt = S.part('guitar', I('steel'), -5, .4, .15); sn = S.part('snare', K('snare'), -13, 0, .26); ti = S.part('timp', I('timp'), 3, 0, .3); cy = S.part('cym', K('cym'), -9, .2, .3); pc = S.part('perc', K('perc'), -14, -.4, .24); gl = S.part('glock', I('glock'), -2, -.4, .4)
    M = "B4:.75 A4:.25' G4:.5' D5:.5' E5:1.5 D5:.5' | C5:.5' E5' D5' F#5' G5:.5' Bb5' A5' C6'> | B5:3 r:1"
    tp.add(M, 1, .82); vn.add(M.replace('B5:3', 'G5:3'), 1, .8, oct=1); hn.add("D4:2 G4:2 | E4:1 F#4 G4 A4 | G4:3 r:1", 1, .7); tb.add("G2+D3:2 C3+G3:2 | A2+E3:1 D3+A3 Eb3+Bb3 F3+C4 | G2+D3+G3:3 r:1", 1, .64); S.bass(bs, 1, 2, [(0, .9, 'r'), (1, .9, '5', -.1)], 33, 50, .7); bs.add("G2:2 r:2", 3, .75); vc.add("G2:2 C3 | A2:1 D3 Eb3 F3 | G2:3 r:1", 1, .66); fl.add("r:4 | r:2 G5:.25_ Bb5_ Eb6_ G6_ A5:.25_ C6_ F6_ A6_ | G6:3 r:1", 1, .6)
    S.strum(gt, 1, 3, ['D', '.', 'D', 'U'], .5, .5); sn.drum(dict(s='X..xx.x.X..xx.xx'), 1, .25, .5, 1); sn.drum(dict(s='xxxxxxxxXXXXXXXX'), 2, .25, .5, 1); sn.put(8, 1, 's', .8); ti.add("G2:1 r C3 r | A2:1 D3 Eb3 F3 | G2:.5 G2:.5 G2:2 r:1", 1, .66); cy.put(0, 3, 's', .5); cy.put(8, 4, 'x', .7); pc.drum(dict(t='..x...x.'), 1, .5, .5, 2); gl.add("r:4 | r:4 | G6:.25 B6 D7 G7 r:3", 1, .5)
    return S, ('trumpet',)
@sting
def vote(): # 接下來去哪裡呢？懸著的和弦
    S = Song('vote', 108, 4, 2, loop=False, sr_rev=1.5, lufs=-17.5, cap=3.6); S.chords("C:2 Am7:2 | D7sus4")
    cl = S.part('clarinet', I('clarinet'), 0, .15, .28); vp = S.part('vpizz', I('violins'), 0, -.4, .24, art='pizz'); ap = S.part('vapizz', I('violas'), 0, .3, .22, art='pizz'); bs = S.part('bass', I('contra'), 0, 0, .15, art='pizz'); ce = S.part('celesta', I('celesta'), 0, -.3, .36); hp = S.part('harp', I('harp'), -3, .4, .36); pc = S.part('perc', K('perc'), -14, .2, .24)
    cl.add("E5:.75_ D5:.25_ C5:.5' G5:.5' A5:1_ G5:.5' E5:.5' | G5:1.6 r:2.4", 1, .66); vp.add("G4+C5:.5 r E4+G4 r G4+C5:.5 r E4+A4 r | G4+C5:.5 r:3.5", 1, .56); ap.add("r:.5 E4 r E4 r E4 r E4 | A3+D4:.5 r:3.5", 1, .5); bs.add("C3:1 G2 A2 E2 | D2:1 r:3", 1, .62); ce.add("r:4 | r:.5 D6:.25 G6 A6 D7 r:2.5", 1, .5); hp.add("r:4 | D4:.125 G4 A4 C5 D5 G5 r:3.25", 1, .44); pc.put(5.5, .5, 'w', .45); pc.put(6, .5, 'W', .4)
    return S, ('clarinet',)
