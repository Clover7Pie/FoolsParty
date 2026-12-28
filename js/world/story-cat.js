// 繪本風的村貓（照牠自己的圖 手繪繪本/貓）：灰紫色虎斑、半瞇的琥珀色眼睛、右邊耳朵缺一小角、紅項圈鈴鐺、白襪子。外形在 story-cat-art.js
// 座標是原圖像素（1024×1536），腳底 y=1330，臉朝右。站著：尾巴慢慢擺，偶爾抬起前腳舔一舔、抖抖耳朵；走、跑：四隻腳輪流
import { D } from './story-cat-art.js';
import { faces, parts, FACE_ALT, ss, art, plant, patch } from './story-ink.js';
const F = faces({ L: [702, 612, 74, 34, .04], R: [884, 576, 32, 34, -.16], M: [842, 676, 50, 42, -.22], lash: '#33211f', lid: '#6a525b' });
// 右邊伸到臉外面的鬍鬚
const whisk = b => b.ln(['930,592 962,582 1002,577', '932,626 970,616 1012,620', '934,640 976,648 1006,672'], 4.6, '#4a3436', { free: true, taper: 1.6 });
export const PARTS = parts(D, [['tail'], ['legHF'], ['legFF'], ['body', { box: D.body.b, draw: patch(art(D.body), '436,1046 484,1046 484,1086 440,1086', '#dfc2b8') }], ['legHN'], ['collar', { s: 1.1 }], ['whisk', { box: [920, 566, 1022, 684], draw: whisk }], ['face', { s: 1.1 }], ['legFN'], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES']], F);
export const HIDE = FACE_ALT, SCALE = .62, AW = 2048, H = 1020, W = 940, K = .8 / H, FOOT = [500, 1330], VIEW = [-320, 20, 1220, 1480];
export const BONES = {
  root: [null, 500, 1330], body: ['root', 480, 950], head: ['body', 640, 770], earN: ['head', 560, 540], earF: ['head', 835, 470], eyeL: ['head', 702, 612], eyeR: ['head', 884, 576], mouth: ['head', 842, 676], collar: ['body', 720, 800], bell: ['collar', 790, 826],
  t1: ['body', 200, 790], t2: ['t1', 100, 640], t3: ['t2', 235, 430], hn1: ['body', 205, 940], hn2: ['hn1', 110, 1120], hf1: ['body', 350, 1020], hf2: ['hf1', 320, 1140], fn1: ['body', 550, 980], fn2: ['fn1', 545, 1180], ff1: ['body', 780, 1010], ff2: ['ff1', 800, 1120],
};
const ok = L => L.filter(q => q[1] > .01), two = (n, a, b, body) => (x, y) => { const k = body ? ss((y - a) / 130) : 1, q = ss((y - b) / 100); return ok([['body', 1 - k], [n + '1', k * (1 - q)], [n + '2', k * q]]); };
export const SKIN = {
  tail: { b: ['t1', 't2', 't3'], end: [110, 300], k: .9 }, body: 'body', legHN: two('hn', 850, 1080, 1), legFN: two('fn', 930, 1130, 1), legHF: two('hf', 0, 1100), legFF: (x, y) => { const q = ss((x + (y - 1100) * .35 - 770) / 100); return ok([['ff1', 1 - q], ['ff2', q]]); },
  collar: (x, y) => { const q = ss((y - 850) / 30) * ss((x - 742) / 14); return ok([['collar', 1 - q], ['bell', q]]); }, whisk: 'head',
  face: (x, y) => { const a = x < 680 ? ss((560 - y) / 130) * ss((650 - x) / 60) : 0, b = x > 735 ? ss((470 - y) / 80) : 0; return ok([['head', 1 - a - b], ['earN', a], ['earF', b]]); },
  eyeL: 'eyeL', eyeR: 'eyeR', mouth: 'mouth', ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'head'])),
};
export const WARP = {}, SPRING = { t2: { w: 10, z: .25, g: 0, v: .00016, vy: .0003, max: .6 }, t3: { w: 9, z: .2, g: 0, v: .0002, vy: .0004, max: .8 }, earN: { w: 18, z: .2, g: 0, v: -.0001, max: .3 }, earF: { w: 18, z: .2, g: 0, v: -.0001, max: .3 }, bell: { w: 13, z: .16, g: .7, v: .0002, max: .5 } };
export const BLEND = { run: .08, walk: .08, idle: .16, hurt: .05 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const ground = plant(BONES, [['hn2', 45, 1290], ['hn2', 100, 1298], ['hn2', 172, 1270], ['hf2', 330, 1270], ['hf2', 450, 1255], ['hf2', 380, 1262], ['ff2', 850, 1180], ['fn2', 530, 1320], ['fn2', 600, 1333], ['fn2', 684, 1295], ['ff2', 890, 1235], ['ff2', 945, 1260], ['ff2', 980, 1210], ['body', 300, 1098], ['body', 640, 1108]], 1316);
const R0 = { hn: -.2, hf: .06, fn: .1, ff: .5 }; // 原圖四隻腳各自踏在不同的地方：轉多少才是站直
export function pose(p, f, { anim, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.4), e = 1 + small * .12, legs = (hn, hf, fn, ff, k = [0, 0, 0, 0]) => { [hn, hf, fn, ff].forEach((v, i) => { const n = ['hn', 'hf', 'fn', 'ff'][i]; w(n + '1.r', v); w(n + '2.r', k[i]); }); };
  f.eyes = 'open'; f.mouth = 'rest'; f.sweat = false; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  Object.assign(p, { 't1.r': Math.sin(clock * 1.5) * .08, 't2.r': Math.sin(clock * 1.5 - .8) * .16, 't3.r': Math.sin(clock * 1.5 - 1.6) * .34 });
  if (/^(walk|run|panic|jump|fly|attack)$/.test(anim)) {
    const W = anim === 'walk', a = t * (W ? 9 : 17), q = W ? .5 : 1, s = Math.sin(a), L = (n, ph, k) => { const v = Math.sin(a + ph); w(n + '1.r', R0[n] - v * k * q); w(n + '2.r', (Math.max(0, Math.cos(a + ph)) * .95 - .04) * (W ? .62 : 1) * (n[0] === 'h' ? .8 : 1)); };
    L('hn', 0, W ? .74 : .92); L('hf', W ? 3.1 : .5, W ? .7 : .9); L('fn', W ? 1.6 : 2.7, W ? .72 : .86); L('ff', W ? 4.7 : 3.2, W ? .72 : .8);
    if (!W) w('root.y', -Math.max(0, Math.sin(a + .5)) * 90); w('body.r', s * (W ? .015 : .07)); w('head.r', -s * (W ? .02 : .06) + (W ? 0 : .06)); w('head.y', Math.sin(a * 2) * (W ? 5 : 4)); w('t1.r', (W ? 0 : -.35) + s * .06); w('t2.r', (W ? 0 : -.3) + Math.sin(a - .8) * .14); w('t3.r', Math.sin(a - 1.6) * .24); w('earN.r', -.3 * q); w('earF.r', -.2 * q); ground(p);
    if (/panic|fly/.test(anim)) { f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = true; } return;
  }
  w('body.y', br * 2.5); w('head.y', br * 2.5); const st = () => legs(-.1, .04, .04, .5, [0, 0, 0, -.12]);
  switch (anim) {
    case 'hurt': case 'shock': { const z = Math.sin(clock * 30) * .02; st(); w('root.y', -20); p['body.sy'] = 1.04; w('head.y', -8); w('head.r', -.1 + z); w('t1.r', .3); w('t2.r', -.3); w('t3.r', -.4); w('earN.r', -.4); w('earF.r', .3); f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = true; break; }
    case 'cheer': case 'happy': case 'sing': { const b = Math.abs(Math.sin(clock * 6)); st(); w('root.y', -b * 44); w('ff1.r', -.35 * b); w('fn1.r', -.12 * b); w('head.r', Math.sin(clock * 6) * .07); f.eyes = 'happy'; break; }
    case 'down': case 'prone': case 'fall': case 'sit': case 'rest': case 'kneel': case 'sad': { const D = /down|prone|fall/.test(anim), k = ss(Math.min(1, t / .3)); w('root.y', 205 * k); legs(-.2 + .95 * k, .5 * k, -1.35 * k, -.62 * k, [-1.55 * k, -1.9 * k, 1.05 * k * 0, .2 * k]); w('head.r', (D ? .16 : .04) * k); w('head.y', (D ? 60 : 10) * k); w('t1.r', -.55 * k); w('t2.r', -.4 * k); if (D) { f.eyes = 'hurt'; f.mouth = 'hurt'; w('earN.r', -.4 * k); w('earF.r', .3 * k); } else f.eyes = 'shut'; break; }
    default: { // 站著：抖耳朵 → 抬起前腳舔一舔 → 放下
      const c = anim === 'lick' ? 5 : clock % 9, k = seg(c, 0, 0, 3.4, 0, 3.9, 1, 6.2, 1, 6.7, 0, 9, 0), z = Math.sin(clock * 7); legs(-.1, .04, .04 - 1.42 * k, .5, [0, 0, -(1.3 + z * .12) * k, -.12]); w('head.r', (.2 + z * .05) * k); w('head.y', (34 + z * 8) * k); w('head.x', -20 * k); if (k > .7) { f.eyes = 'shut'; f.mouth = z > 0 ? 'talk' : 'rest'; }
      if (c < .25) w('earN.r', -Math.sin(c / .25 * Math.PI) * .4); if (c > 1.4 && c < 1.65) w('earF.r', Math.sin((c - 1.4) / .25 * Math.PI) * .35); if (k === 0) w('head.r', Math.sin(clock * .8) * .04);
    }
  }
  ground(p); if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; return h; }
