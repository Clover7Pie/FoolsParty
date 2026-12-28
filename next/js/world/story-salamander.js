// 繪本風的火蜥蜴（照原圖 手繪繪本/火蜥蜴）：背上一塊一塊的岩石、縫裡是岩漿、紅葉子一樣的鰓、有蹼的腳，半瞇著眼睛、鼻孔冒煙圈。外形在 story-salamander-art.js
// 座標是原圖像素（1024×1536），腳底 y=1145，臉朝右
// 動作：idle（冒煙圈、嘆氣）walk run（panic fly 一樣）attack（shoot 一樣，吸氣再噴火）cast cheer guard happy（鼓起來、鰓張開）hurt shock down（趴平）sit
import { D } from './story-salamander-art.js';
import { faces, parts, FACE_ALT, ss, art, plant } from './story-ink.js';
const F = faces({ L: [684, 742, 70, 36, 0], R: [886, 712, 42, 32, -.18], M: [760, 850, 60, 30, 0], lash: '#2f1a28', lid: '#4e3246' }), INK = '#3a2030', o = { free: true };
// 肚子最下面的線在原圖斷了一小截，補起來
const belly = b => { art(D.body)(b); b.ln('478,1003 510,1016 560,1024 610,1023 650,1015', 8, INK, { ...o, taper: 0 }); };
const head = b => { art(D.face)(b); b.sh('810,764 826,762 842,772 840,784 824,784 812,776', '#2c1622', 1, 0).sh('882,760 896,760 899,772 892,781 882,780 879,770', '#2c1622', 1, 0); };
// 張嘴時嘴裡的紅：上緣是嘴的線，下緣跟著下巴往下
const MOUTH = '566,874 600,884 640,872 700,848 760,833 800,830 850,836 892,825 930,808 956,806 972,820';
const maw = b => b.shape(MOUTH + ' 966,846 930,840 890,856 850,868 800,862 760,866 700,882 640,900 600,906', '#6a2130', { ink: 6, inkC: INK }).sh('660,892 720,874 790,860 850,866 800,866 730,882', '#ee7f72', 1, .1);
const smoke = b => b.shape('8,46 18,26 40,22 52,6 78,6 92,24 108,34 104,58 82,66 60,62 40,74 18,66', '#efe6e2', { ink: 4.4, inkC: '#9a8088' }).sh('16,56 40,62 64,52 92,56 80,64 58,62 40,72 20,66', '#cfc0c4', .8, .2);
const halo = b => b.ln('60,16 92,20 108,36 92,54 60,60 28,54 12,36 28,20 60,16', 13, '#9a8088', { ...o, taper: 0 }).ln('60,16 92,20 108,36 92,54 60,60 28,54 12,36 28,20 60,16', 7, '#f1e8e4', { ...o, taper: 0 });
const put = (d, x, y) => b => { for (const c of [b.a, b.b]) { c.save(); c.translate(x, y); } d(b); b.a.restore(); b.b.restore(); };
export const PARTS = parts(D, [['tail'], ['legBF'], ['legFF'], ['body', { box: D.body.b, draw: belly }], ['legBN'], ['legFN'], ['gF'], ['gN'], ['face', { box: D.face.b, draw: head, s: 1.05 }], ['maw', { box: [550, 794, 984, 914], draw: maw, s: 1.1 }], ['jaw', { s: 1.1 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['FACES'], ['smoke', { box: [896, 706, 1012, 788], draw: put(smoke, 900, 708) }], ['halo', { box: [896, 706, 1020, 780], draw: put(halo, 898, 706) }]], F);
export const HIDE = [...FACE_ALT, 'maw', 'smoke', 'halo'], SCALE = .76, AW = 2048, H = 815, W = 1000, K = .0021, FOOT = [500, 1152], VIEW = [-260, 60, 1330, 1330];
export const BONES = {
  root: [null, 500, 1152], body: ['root', 260, 880], chest: ['body', 440, 860], head: ['chest', 540, 800], jaw: ['head', 560, 860], eyeL: ['head', 684, 726], eyeR: ['head', 886, 700], gF: ['head', 900, 670], gN: ['chest', 500, 780], smoke: ['head', 910, 770], halo: ['head', 910, 770],
  tail1: ['body', 130, 720], tail2: ['tail1', 100, 570], tail3: ['tail2', 170, 440], tail4: ['tail3', 290, 400], legBN: ['body', 180, 880], legBF: ['body', 315, 980], legFN: ['chest', 420, 920], legFF: ['chest', 800, 930],
};
const ok = L => L.filter(q => q[1] > .01), cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2, LEG = ['legBN', 'legBF', 'legFN', 'legFF'];
export const SKIN = {
  tail: { b: ['tail1', 'tail2', 'tail3', 'tail4'], end: [390, 440], k: .8 }, legBF: 'legBF', legFF: 'legFF', body: (x, y) => { const h = ss((x - 500) / 130) * ss((760 - y) / 90), k = ss((x - 250) / 200) * (1 - h); return ok([['head', h], ['chest', k], ['body', 1 - h - k]]); }, legBN: 'legBN', legFN: 'legFN', gF: 'gF', gN: 'gN', face: 'head', maw: 'head', jaw: 'jaw', eyeL: 'eyeL', eyeR: 'eyeR', smoke: 'smoke', halo: 'halo', ...Object.fromEntries(FACE_ALT.map(n => [n, 'head'])),
};
// 嘴裡的下緣跟著下巴（以左邊嘴角為軸往下掉）；鰓像葉子一樣輕輕拍
const drop = (x, ch) => (ch.gape || 0) * (12 + (x - 556) * .24);
export const WARP = {
  maw: (x, y, ch) => { const top = x < 600 ? 878 : x < 700 ? 884 - (x - 600) * .36 : x < 800 ? 848 - (x - 700) * .18 : x < 860 ? 833 : x < 940 ? 836 - (x - 860) * .36 : 808; return [x, y + (y > top + 10 ? drop(x, ch) : 0)]; }, jaw: (x, y, ch) => [x, y + drop(x, ch)],
  gN: (x, y, ch) => { const k = cl((506 - x) / 190), q = ch.wph || 0; return [x - (ch.fan || 0) * k * 16, y + Math.sin(q + y * .012) * k * 9 + (y - 770) * k * (ch.fan || 0) * .22]; }, gF: (x, y, ch) => { const k = cl(Math.hypot(x - 880, y - 690) / 180), q = ch.wph || 0; return [x + Math.sin(q + y * .015) * k * 6 + (ch.fan || 0) * k * 12, y - (ch.fan || 0) * k * 14]; },
};
const sp = (w, wind, max) => ({ w, z: .28, g: .03, v: .00008, vy: .0001, max, wind });
export const SPRING = { tail1: sp(9, .012, .14), tail2: sp(8, .02, .2), tail3: sp(7.5, .03, .24), tail4: sp(7, .05, .3), gN: sp(12, .02, .12), gF: sp(12, .02, .12) };
export const BLEND = { attack: .07, hurt: .05, run: .1, idle: .2, cast: .16, down: .12 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const ground = plant(BONES, [['legBN', 30, 1086], ['legBN', 120, 1108], ['legBN', 232, 1066], ['legBF', 280, 1046], ['legBF', 335, 1050], ['legFN', 340, 1126], ['legFN', 430, 1142], ['legFN', 545, 1100], ['legFF', 730, 1096], ['legFF', 826, 1110], ['legFF', 930, 1066], ['body', 250, 985], ['chest', 560, 1026]], 1136);
export function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 1.9); f.eyes = 'open'; f.sweat = false; let m = 0, glow = .42 + br * .2, wide = 0, puff = 0;
  Object.assign(p, { 'body.sy': 1 + br * .014, 'chest.y': br * 3, 'head.r': Math.sin(clock * 1.1) * .016, 'head.y': br * 2, wph: clock * 2.4, fan: 0 }); for (const n of ['smoke', 'halo']) p[n + '.sx'] = p[n + '.sy'] = .01;
  const puffs = r => { puff = 1; const c = (clock * r) % 1, z = Math.sin(c * Math.PI), c2 = (clock * r + .45) % 1, z2 = Math.sin(c2 * Math.PI); p['smoke.sx'] = p['smoke.sy'] = Math.max(.01, z * .8); p['smoke.x'] = c * 40; p['smoke.y'] = 10 - c * 110; p['halo.sx'] = p['halo.sy'] = Math.max(.01, z2 * (.4 + c2 * .6)); p['halo.x'] = 10 + c2 * 50; p['halo.y'] = 10 - c2 * 210; p['halo.r'] = -.2 + c2 * .5; };
  const rear = k => { w('body.r', -.07 * k); w('chest.r', -.05 * k); w('head.r', -.07 * k); };
  switch (anim) {
    case 'walk': case 'run': case 'panic': case 'fly': { const a = u * TAU, R = anim !== 'walk', O = [0, Math.PI, Math.PI, 0], A = R ? .36 : .22; LEG.forEach((n, i) => { w(n + '.r', -Math.sin(a + O[i]) * A); w(n + '.y', -Math.max(0, Math.cos(a + O[i])) * (R ? 30 : 18)); }); w('body.r', Math.sin(a) * .022); w('chest.r', Math.sin(a + 1) * .02); w('head.r', -Math.sin(a + 1.4) * .04 - .02); w('body.y', -Math.abs(Math.cos(a)) * 12); w('tail1.r', Math.sin(a) * .07); w('tail3.r', Math.sin(a - 1) * .1); glow = .6; if (anim === 'panic') { f.eyes = 'hurt'; m = .5; f.sweat = true; } break; }
    case 'attack': case 'shoot': { // 吸一口氣、往後縮 → 頭抬起來，嘴張大噴火
      const k = seg(u, 0, 0, .3, -.7, .48, 1, .9, 1, 1, .85), g = Math.max(0, k), c = Math.max(0, -k); w('body.x', -c * 40 + g * 30); rear(g * 1.1 + c * .3); w('head.r', c * .12 - g * .05 + (g > .5 ? Math.sin(clock * 38) * .008 : 0)); w('head.x', g * 14 - c * 20); m = g * 1.1 + c * .1; glow = .5 + c * .5 + g * .6; wide = 1; p.fan = Math.abs(k); w('tail4.r', -.24 * c + .18 * g); break; }
    case 'cast': case 'cheer': case 'guard': case 'happy': { // 鼓起來：岩漿越來越亮、鰓張開
      const q = Math.sin(clock * (anim === 'cast' ? 12 : 7)), k = seg(t, 0, 0, .2, 1); rear(.55 * k); w('head.r', q * .016); w('body.y', q * 3); m = (anim === 'guard' ? .06 : .3 + q * .1) * k; glow = .6 + .3 * k + q * .16; p.fan = .8 * k + q * .16; w('tail3.r', q * .06); w('tail4.r', q * .14); if (anim === 'cast') wide = 1; if (anim === 'happy' || anim === 'cheer') f.eyes = 'happy'; puffs(1.2); break; }
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('body.x', -60 * k); w('body.r', -.06 * k); w('head.r', -.1 * k); w('head.x', -14 * k); m = .6 * k; f.eyes = 'hurt'; f.sweat = true; w('legFN.r', -.3 * k); w('legFF.r', -.3 * k); w('tail2.r', .16 * k); p.fan = .6 * k; glow = .25; break; }
    case 'jump': w('root.y', -60); w('body.r', -.08); LEG.forEach((n, i) => w(n + '.r', i < 2 ? .3 : -.3)); break;
    case 'down': case 'fall': case 'prone': case 'sit': case 'rest': case 'kneel': { const k = ss(t / .4), Q = anim === 'sit' || anim === 'rest'; w('body.y', 70 * k); for (const n of LEG) w(n + '.y', -70 * k); if (!Q) { w('head.y', 30 * k); w('head.r', .05 * k); w('tail2.r', -.3 * k); w('tail3.r', -.3 * k); m = .16 * k; } f.eyes = Q ? 'shut' : anim === 'down' ? 'dizzy' : 'hurt'; glow = .1; break; }
    case 'sad': w('head.r', .04); w('head.y', 14); f.eyes = 'shut'; p.fan = -.5; glow = .1; break;
    default: { puffs(.42); const c = clock % 9; if (c > 5.6 && c < 7) { const k = Math.sin((c - 5.6) / 1.4 * Math.PI); w('head.r', -.04 * k); w('head.y', -8 * k); w('tail4.r', .2 * k * Math.sin(c * 9)); } }
  }
  const e = 1 + small * .1; for (const n of ['eyeL', 'eyeR']) { p[n + '.sx'] = e * (1 + wide * .06); p[n + '.sy'] = e * (1 + wide * .2); }
  p.gape = m; f.m = m; f.puff = puff; w('head.r', -m * .03); if (actor) actor.mat.emissiveIntensity = .3 + cl(glow, 0, 1.3) * .22; // 岩漿自己會亮，跟著呼吸一明一暗
  ground(p); if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.maw = f.m > .03 ? 0 : 1; h.smoke = h.halo = f.puff ? 0 : 1; return h; }
