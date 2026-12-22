# 樂器表：名字 → 取樣與音域
from engine import *
S_, B_, W_ = V + 'Strings/', V + 'Brass/', V + 'Woodwinds/'; A_ = C + 'Aerophones/Edge-blown Aerophones/'; I_ = C + 'Idiophones/Struck Idiophones/'; M_ = C + 'Membranophones/Struck Membranophones/'; H_ = C + 'Chordophones/Composite Chordophones/'
_l = {}
DEF = dict(
    violins=lambda: Samp('violins', dict(sus=(S_ + 'Violin Section/susVib', True), stac=(S_ + 'Violin Section/Spic', False), pizz=(S_ + 'Violin Section/Pizz', False), trem=(S_ + 'Violin Section/Trem', True)), ('G3', 'E7'), sect=True, relS=.32),
    violas=lambda: Samp('violas', dict(sus=(S_ + 'Viola Section/susvib', True), stac=(S_ + 'Viola Section/spic', False), pizz=(S_ + 'Viola Section/pizz', False), trem=(S_ + 'Viola Section/trem', True)), ('C3', 'A5'), sect=True, relS=.32),
    celli=lambda: Samp('celli', dict(sus=(S_ + 'Cello Section/susvib', True), stac=(S_ + 'Cello Section/spic', False), pizz=(S_ + 'Cello Section/pizzT', False), trem=(S_ + 'Cello Section/trem', True)), ('C2', 'D5'), sect=True, relS=.32),
    contra=lambda: Samp('contra', dict(sus=(S_ + 'Solo Contrabass/SusVib', True), stac=(S_ + 'Solo Contrabass/Spic', False), pizz=(S_ + 'Solo Contrabass/Pizz', False)), ('E1', 'G3'), relS=.25),
    fiddle=lambda: Samp('fiddle', dict(sus=(S_ + 'Solo Violin/Arco Vib', True, 0), stac=(S_ + 'Solo Violin/spic', False), pizz=(S_ + 'Solo Violin/Pizz', False, 0)), ('G3', 'E7')),
    harp=lambda: Samp('harp', dict(sus=(H_ + 'Concert Harp', False)), ('C1', 'G7'), rel=.7, oct=0),
    flute=lambda: Samp('flute', dict(sus=(W_ + 'Flute/susvib', True), stac=(W_ + 'Flute/stac', False)), ('C4', 'D7'), relS=.18),
    oboe=lambda: Samp('oboe', dict(sus=(W_ + 'Oboe/Vib', True), stac=(W_ + 'Oboe/Stacc', False)), ('Bb3', 'G6'), relS=.15),
    clarinet=lambda: Samp('clarinet', dict(sus=(W_ + 'Clarinet/susLong', True), stac=(W_ + 'Clarinet/stac', False)), ('D3', 'E6'), relS=.15),
    bassoon=lambda: Samp('bassoon', dict(sus=(W_ + 'Bassoon/vib', True), stac=(W_ + 'Bassoon/stac', False)), ('Bb1', 'C5'), relS=.14),
    piccolo=lambda: Samp('piccolo', dict(sus=(W_ + 'Piccolo/Sus', True), stac=(W_ + 'Piccolo/Stac', False)), ('D5', 'C8'), relS=.12),
    horn=lambda: Samp('horn', dict(sus=(B_ + 'F Horn/sus', True), stac=(B_ + 'F Horn/stac', False)), ('A1', 'F5'), relS=.25),
    trumpet=lambda: Samp('trumpet', dict(sus=(B_ + 'Trumpet/susvib', True), stac=(B_ + 'Trumpet/stac', False)), ('F3', 'C6'), relS=.16),
    trombone=lambda: Samp('trombone', dict(sus=(B_ + 'Tenor Trombone/sus', True), stac=(B_ + 'Tenor Trombone/stac', False)), ('E2', 'Bb4'), relS=.2),
    tuba=lambda: Samp('tuba', dict(sus=(B_ + 'Tuba/sus', True), stac=(B_ + 'Tuba/stac', False)), ('E1', 'D4'), relS=.2),
    mute=lambda: Samp('mute', dict(sus=(B_ + 'Trumpet/harmonM-sus', True)), ('F3', 'C6'), relS=.12),
    recorder=lambda: Samp('recorder', dict(sus=(A_ + 'Baroque Alto Recorder/SusVib', True), stac=(A_ + 'Baroque Alto Recorder/Staccato', False)), ('F4', 'G6'), relS=.12),
    sopranino=lambda: Samp('sopranino', dict(sus=(A_ + 'Baroque Soprano Recorder/Sustain', True), stac=(A_ + 'Baroque Soprano Recorder/Staccato', False)), ('C5', 'D7'), relS=.12),
    glock=lambda: Samp('glock', dict(sus=(I_ + 'Glockenspiel', False)), ('F5', 'C8'), rel=.9, bar=True),
    xylo=lambda: Samp('xylo', dict(sus=(I_ + 'Xylophone/Medium Mallets', False)), ('F4', 'C8'), rel=.3, bar=True),
    marimba=lambda: Samp('marimba', dict(sus=(I_ + 'Marimba', False)), ('C2', 'C7'), rel=.4, bar=True),
    timp=lambda: Samp('timp', dict(sus=(M_ + 'Timpani 1/Hit', False)), ('C2', 'C4'), rel=.8, fixed=dict(Timpani1_=41.56, Timpani2_=46.83, Timpani3_=49.53, Timpani4_=52.45, Timpani5_=54.6)),
    guitar=lambda: Font('fl', 24, ('E2', 'B5'), norm=.35), steel=lambda: Font('fl', 25, ('E2', 'B5')), accordion=lambda: Font('ms', 21, ('F3', 'A6')), celesta=lambda: Font('fl', 8, ('C4', 'C8'), norm=.5), choir=lambda: Font('ms', 52, ('C3', 'A5'), norm=.5),
)
def I(n):
    if n not in _l: _l[n] = DEF[n]()
    return _l[n]
P_ = V + 'Percussion/'; O_ = V + 'VSCO 1 Percussion/drums/other/ethnic/giant/'
def g(*p): return [q for q in p]
KIT = dict(
    drum=dict(L=(g(M_ + 'Frame Drum/HDrumL_Hit_v*'), {}), M=(g(M_ + 'Frame Drum/HDrumL_HitMuted_v*'), {}), S=(g(M_ + 'Frame Drum/HDrumS_Hit_v*'), {}), T=(g(M_ + 'Frame Drum/HDrumS_HitMuted_v*'), {}),
              B=(g(M_ + 'Bass Drum 1/BDrumNew_hit_v*'), dict(g=2)), G=(g(O_ + 'mallet/*.wav', O_ + 'sticks/*.wav'), dict(g=2)), H=(g(O_ + 'hand/*.wav'), {})),
    perc=dict(k=(g(I_ + 'Shaker, Small/Mid_ShakerDouble_Down_rr*'), dict(g=-3)), u=(g(I_ + 'Shaker, Small/Mid_ShakerHighFaster_Down_rr*'), dict(g=-6)), t=(g(I_ + 'Tambourine 1/Tamb1_Hit_v*'), dict(g=-4)), r=(g(I_ + 'Triangles/Triangle1_Hit_v*'), dict(g=-8)), m=(g(I_ + 'Triangles/Triangle1_HitM_v*'), dict(g=-8)),
              w=(g(I_ + 'Woodblock/wood_click_*'), dict(g=-4)), W=(g(I_ + 'Woodblock/wood_click3_*'), dict(g=-4)), c=(g(I_ + 'Claves/Claves1*'), dict(g=-6)), j=(g(I_ + 'Sleigh Bells/Sleighbells_Hit*'), dict(g=-6)), f=(g(I_ + 'Flexatone/flexatone_slap*'), {}), F=(g(I_ + 'Flexatone/flexatone_fast.wav'), {}), v=(g(I_ + 'Vibraslap/Legacy/*.wav'), {}), a=(g(I_ + 'Ratchet/Ratchet1_Crank_rr*'), dict(g=-3)), p=(g(I_ + 'Slapstick/slapstick_*'), {}), g=(g(I_ + 'Guiro/Guiro*'), dict(g=-3))),
    snare=dict(s=(g(M_ + 'Snare Drum, Rope Tension/Low/RopeSnare_low_sn_Main_vl*'), {}), h=(g(M_ + 'Snare Drum, Rope Tension/Hi/RopeSnare_hi_sn_Main_vl*'), {}), i=(g(M_ + 'Snare Drum, Rope Tension/RopeSnare_sidestick_Main_vl*'), {})),
    cym=dict(c=(g(I_ + 'Suspended Cymbal 1/susCymb1_cresc_4s.wav'), dict(g=-2)), s=(g(I_ + 'Suspended Cymbal 1/susCymb1_hit_mf*', I_ + 'Suspended Cymbal 1/susCymb1_hit_f*'), dict(g=0)), p=(g(I_ + 'Suspended Cymbal 1/susCymb1_hit_p*'), dict(g=-3)), x=(g(I_ + 'Clash Cymbals 1/*f*.wav'), {}), b=(g(I_ + 'Bell Tree/Stroke/BellTree_Stroke_*'), dict(g=-6))),
    timp=dict(),
)
def K(n):
    k = 'K' + n
    if k not in _l: _l[k] = Kit(n, KIT[n], dict(perc=12, snare=11, cym=10, drum=6).get(n, 0))
    return _l[k]
