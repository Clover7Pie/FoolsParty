// 繪本風的「會說話的蘑菇」（照原圖 手繪繪本/蘑菇）：愛講八卦的老太太香菇。大紅點點菇傘（插著一朵藍花、住著一隻蝸牛）、金框眼鏡、蕾絲領別著瓢蟲、苔蘚毛線披肩，手上一片葉子當扇子；身邊跟著三個小菇孩子。外形在 story-shroom-art.js
// 座標是原圖像素（1024×1536），腳底 y=1325，臉朝右
// 動作：idle（搖扇子、東張西望）talk（說個不停；sing 一樣）whisper（葉子遮著嘴講悄悄話；point 一樣）laugh（笑到傘在抖；cheer happy 一樣）gasp（倒抽一口氣；shock hurt 一樣）sad give（把東西遞出來）walk run（扭著走）jump down sit
import { D } from './story-shroom-art.js';
import { faces, parts, FACE_ALT, ss } from './story-ink.js';
import { hash } from './story-paint.js';
const F = faces({ L: [534, 616, 50, 34, .04], R: [650, 590, 34, 32, -.16], M: [620, 712, 44, 36, -.1], lash: '#2b1d1c', lid: '#c98f62' });
const ring = (x, y, r) => Array.from({ length: 21 }, (_, i) => `${(x + Math.cos(i / 20 * 6.2832) * r).toFixed(1)},${(y + Math.sin(i / 20 * 6.2832) * r).toFixed(1)}`).join(' ');
// 眼鏡和鼻子蓋在眼睛前面（眼睛會換成笑的、閉的）
const glasses = b => { const L = [ring(577, 657, 32), ring(690, 621, 32), '609,636 618,618 632,612 646,616']; b.ln(L, 12.5, '#4a2c12', { free: true, taper: 0 }).ln(L, 7, '#f0bb24', { free: true, taper: 0 }).ln(['552,642 562,630 576,626', '665,606 676,594 690,590'], 2.6, '#fff2b0', { free: true }); b.shape('610,644 614,626 630,618 650,618 668,628 674,644 666,660 648,669 628,667 614,658', '#f7a088', { ink: 4.6, inkC: '#4a2a1c' }).sh('612,650 630,662 650,664 672,650 666,664 640,672 618,664', '#e8836c', .8, 0).sh('630,630 640,625 650,629 642,634', '#ffd8c8', .95, 0); };
const tears = b => { for (const [x, y] of [[508, 668], [716, 640]]) b.shape(`${x},${y} ${x + 10},${y + 20} ${x + 7},${y + 34} ${x - 3},${y + 38} ${x - 11},${y + 30} ${x - 9},${y + 16}`, '#a8d8f4', { ink: 3, inkC: '#3e5f86' }); };
export const PARTS = parts(D, [['body'], ['armN', { s: 1.05 }], ['leaf'], ['armF', { s: 1.05 }], ['cap'], ['snail', { s: 1.1 }], ['flower', { s: 1.05 }], ['hairR'], ['shawl', { s: 1.05 }], ['collar', { s: 1.05 }], ['face', { s: 1.1 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES'], ['browL', { s: 1.3 }], ['browR', { s: 1.3 }], ['glasses', { box: [536, 580, 730, 698], draw: glasses, s: 1.3 }], ['tears', { box: [490, 634, 734, 712], draw: tears }], ['hairL', { s: 1.05 }], ['k1', { s: 1.1 }], ['k2', { s: 1.1 }], ['k3', { s: 1.1 }]], F);
export const HIDE = [...FACE_ALT, 'tears'], SCALE = .78, AW = 2048, H = 1110, W = 980, K = .00145, FOOT = [512, 1350], VIEW = [-300, -120, 1330, 1500];
const KID = { k1: [112, 1328, 1232], k2: [312, 1340, 1262], k3: [902, 1330, 1236] };
export const BONES = {
  root: [null, 540, 1270], body: ['root', 540, 1262], head: ['body', 560, 790], cap: ['head', 540, 560], face: ['head', 610, 680], eyeL: ['face', 534, 616], eyeR: ['face', 650, 590], browL: ['face', 520, 550], browR: ['face', 620, 520], mouth: ['face', 620, 700], glasses: ['face', 636, 640], hairL: ['head', 440, 580], hairR: ['head', 690, 560],
  armN: ['body', 350, 890], haN: ['armN', 254, 900], armF: ['body', 756, 890], leaf: ['armF', 816, 850], snail: ['cap', 740, 330], flower: ['cap', 266, 442],
  ...Object.fromEntries(Object.entries(KID).flatMap(([n, [x, y, h]]) => [[n, ['root', x, y]], [n + 'h', [n, x, h]]])),
};
const ok = L => L.filter(q => q[1] > .01), kid = n => (x, y) => { const k = ss((KID[n][2] + 18 - y) / 40); return ok([[n, 1 - k], [n + 'h', k]]); };
export const SKIN = {
  body: 'body', armN: { b: ['armN', 'haN'], end: [130, 915], k: .5 }, leaf: 'leaf', armF: 'armF', cap: 'cap', snail: 'snail', flower: 'flower', hairR: 'hairR', hairL: 'hairL', shawl: 'body', collar: 'body', face: 'head', eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', glasses: 'glasses', tears: 'face',
  ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'face'])), k1: kid('k1'), k2: kid('k2'), k3: kid('k3'),
};
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2;
// 傘緣軟軟地上下拍；披肩下擺跟著晃；笑的時候肚子一鼓一鼓
export const WARP = {
  cap: (x, y, ch) => { const k = cl(Math.abs(x - 520) / 440, 0, 1) ** 2, z = (ch.flap || 0) + Math.sin((ch.wph || 0) + x * .006) * .12; return [x, y - k * z * 36]; },
  body: (x, y, ch) => { const k = cl((y - 960) / 200, 0, 1) * cl((1240 - y) / 80, 0, 1); return [x + (x - 535) * k * (ch.squ || 0), y]; }, shawl: (x, y, ch) => { const k = cl((y - 900) / 150, 0, 1); return [x + Math.sin((ch.wph || 0) * 1.2 + x * .01) * k * 5, y]; },
};
const kh = (vy, w) => ({ w, z: .16, g: .2, v: -.0002, vy, max: .26, wind: .03 });
export const SPRING = { cap: { w: 13, z: .2, g: .12, v: -.00005, vy: .00004, max: .1 }, hairL: { w: 11, z: .2, g: .1, v: .0001, vy: 0, max: .05, wind: .008 }, hairR: { w: 12, z: .2, g: .1, v: .0001, vy: 0, max: .05, wind: .008 }, flower: { w: 14, z: .14, g: 0, v: .0004, vy: .0004, max: .4, wind: .03 }, snail: { w: 9, z: .4, g: 0, v: .0001, vy: .0001, max: .1 }, k1h: kh(.0002, 14), k2h: kh(-.0002, 15), k3h: kh(.0002, 16) };
export const BLEND = { idle: .2, hurt: .06, gasp: .06, shock: .06, laugh: .14, whisper: .2 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.1), KS = ['k1', 'k2', 'k3']; f.eyes = 'open'; f.mouth = 'rest'; f.tears = false; f.sweat = false;
  Object.assign(p, { 'body.sy': 1 + br * .01, 'body.sx': 1 - br * .007, 'head.r': Math.sin(clock * 1.1) * .02, wph: clock * 1.8, flap: br * .1 });
  const e = 1 + small * .12; for (const n of ['eyeL', 'eyeR', 'mouth', 'glasses']) p[n + '.sx'] = p[n + '.sy'] = e;
  KS.forEach((n, i) => { const z = clock * (2.4 + i * .5) + i * 2; p[n + '.r'] = Math.sin(z) * .05; p[n + '.y'] = 0; p[n + '.sy'] = 1 + Math.sin(z * 2) * .015; p[n + '.sx'] = 1 - Math.sin(z * 2) * .012; });
  const hop = (k, sp) => KS.forEach((n, i) => { const z = Math.abs(Math.sin(clock * sp + i * 1.1)); p[n + '.y'] = -z * 40 * k; p[n + '.sy'] = 1 + (z - .5) * .12 * k; p[n + '.sx'] = 1 - (z - .5) * .1 * k; });
  const talk = () => { const r = hash(Math.floor(clock * 8), 77); f.mouth = r < .3 ? 'smile' : r < .58 ? 'talk' : r < .74 ? 'faint' : 'rest'; };
  const fan = (a, s = 6, k = .14) => { w('armF.r', a + Math.sin(clock * s) * k * .3); w('leaf.r', Math.sin(clock * s) * k); }, brow = v => { w('browL.y', v); w('browR.y', v); };
  switch (anim) {
    case 'talk': case 'sing': case 'attack': case 'cast': { talk(); const z = Math.sin(clock * 4.2), c = clock % 5; w('head.r', z * .04); w('body.r', Math.sin(clock * 2.1) * .02); w('head.y', -Math.abs(z) * 6); p.flap = z * .28; w('armN.r', .14 + Math.sin(clock * 5) * .16); w('haN.r', Math.sin(clock * 5 + .8) * .24); fan(-.06 + z * .06, 8, .1); brow(-4 - Math.abs(z) * 7); if (c > 3.4) f.eyes = 'happy'; break; }
    case 'whisper': case 'point': { const k = seg(t, 0, 0, .3, 1), z = Math.sin(clock * 9); f.mouth = z > -.2 ? 'talk' : 'smile'; w('body.r', .06 * k); w('head.r', .06 * k + z * .01); w('head.x', 14 * k); w('armF.r', -.42 * k); w('armF.x', -34 * k); w('leaf.r', -.1 * k + z * .02); w('browL.y', -3); w('browR.y', -10); w('armN.r', .2 * k); KS.forEach((n, i) => { p[n + '.r'] = (i === 2 ? -.13 : .13) * k; }); break; }
    case 'laugh': case 'cheer': case 'happy': case 'jump': { const z = Math.abs(Math.sin(clock * 11)); f.eyes = 'happy'; f.mouth = z > .3 ? 'shout' : 'rest'; w('head.r', -.09 + z * .04); w('head.y', -z * 12); w('body.r', -.03); p['body.sy'] += z * .03; p.squ = .06 * z; p.flap = z * .5 - .2; w('armN.r', .5 + z * .12); w('haN.r', .2 + z * .2); fan(-.2, 12, .16); brow(-10); hop(1, 7); break; }
    case 'gasp': case 'shock': case 'hurt': case 'panic': { const k = seg(t, 0, 0, .08, 1.2, .2, 1); f.mouth = anim === 'hurt' || anim === 'panic' ? 'shout' : 'faint'; if (anim === 'hurt' || anim === 'panic') f.eyes = 'hurt'; f.sweat = true; w('head.y', -16 * k); w('body.r', -.05 * k); w('cap.y', -22 * k); p.flap = .9 * k; brow(-14 * k); w('armN.r', .62 * k); w('haN.r', .3 * k); w('armF.r', -.26 * k); w('leaf.r', .24 * k + Math.sin(clock * 20) * .05); p['eyeL.sx'] = p['eyeL.sy'] = p['eyeR.sx'] = p['eyeR.sy'] = e * 1.06; hop(.5 * Math.exp(-t * 2), 12); break; }
    case 'sad': { f.eyes = 'shut'; f.mouth = 'hurt'; f.tears = true; w('head.r', .07); w('head.y', 10); p.flap = -.7; w('browL.r', -.2); w('browR.r', .2); fan(.12, 1, .04); w('armN.r', -.35); w('haN.r', -.3); break; }
    case 'give': { const k = seg(t, 0, 0, .3, 1); f.eyes = 'happy'; w('armF.r', .1 * k); w('armF.x', 14 * k); w('leaf.r', .3 * k); w('body.r', .05 * k); w('armN.r', .2); hop(.5, 6); break; }
    case 'walk': case 'run': { const a = u * TAU, z = Math.sin(a); w('body.r', z * .07); w('body.y', -Math.abs(z) * 16); w('head.r', -z * .06); w('armN.r', .16 + z * .1); fan(-.06, 8); hop(1, anim === 'run' ? 11 : 7); break; }
    case 'down': case 'fall': case 'prone': case 'sit': case 'rest': { const Q = anim !== 'sit' && anim !== 'rest', k = ss(t / .3); f.eyes = Q ? 'dizzy' : 'shut'; f.mouth = Q ? 'faint' : 'rest'; p['body.sy'] = 1 - (Q ? .12 : .06) * k; p.squ = .1 * k; w('cap.y', 22 * k); w('cap.r', Q ? .1 * k : 0); p.flap = -.5 * k; w('armN.r', -.3 * k); break; }
    default: { const c = clock % 9; fan(-.04 + br * .03, 4.4, .12); w('armN.r', br * .04); w('haN.r', br * .08); if (c > 3 && c < 5.2) w('head.r', -.05 * Math.sin((c - 3) / 2.2 * Math.PI)); if (c > 6.4 && c < 7.6) { f.eyes = 'happy'; w('head.y', -Math.abs(Math.sin((c - 6.4) * 9)) * 8); hop(.6, 7); } }
  }
  if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; h.tears = f.tears ? 0 : 1; return h; }
