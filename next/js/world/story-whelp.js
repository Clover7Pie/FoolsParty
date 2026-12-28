// 繪本風的守寶幼龍（照原圖 手繪繪本/幼龍）：淡紫色鱗片、奶油色的鬃毛、鹿角、小翅膀、長鬍鬚，坐著抱緊補丁兔子玩偶，兇巴巴地快哭出來。外形在 story-whelp-art.js
// 座標是原圖像素（1024×1536），腳底 y=1384，臉朝右
// 動作：idle（抱緊兔子、抖翅膀）walk run panic fly jump（拍翅膀飛著走）attack（shoot 一樣，吸氣再噴出來）cast cheer guard happy angry（氣得一上一下）hurt shock down（往後倒）sit sad
import { D } from './story-whelp-art.js';
import { faces, parts, FACE_ALT, ss, art, plant } from './story-ink.js';
const F = faces({ L: [652, 544, 66, 36, .06], R: [818, 520, 26, 34, -.2], M: [800, 648, 52, 34, -.1], lash: '#3f2a35', lid: '#7d73b4' });
// 翅膀拍起來時，後面的尾巴要有鱗片和輪廓
const tail = b => { art(D.tail)(b); const o = { free: true }; for (const [x, y] of [[78, 868], [104, 872], [62, 912], [92, 916], [118, 922], [76, 958], [106, 962], [90, 1000], [122, 1000]]) b.ln(`${x - 16},${y - 8} ${x - 9},${y + 11} ${x + 2},${y + 15} ${x + 13},${y + 8} ${x + 16},${y - 10}`, 3.4, '#6c62a6', o); b.ln('104,822 110,850 118,890 134,945 158,996', 8, '#40303c', { ...o, taper: 0 }); };
export const PARTS = parts(D, [['wingF', { use: 'wing' }], ['tail', { box: D.tail.b, draw: tail }], ['body'], ['legF'], ['legN'], ['wing'], ['face', { s: 1.05 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES'], ['tearL', { s: 1.3 }], ['tearR', { s: 1.3 }], ['hug', { s: 1.05 }]], F);
export const HIDE = [...FACE_ALT, 'wingF'], SCALE = .76, AW = 2048, H = 1232, W = 1000, K = .00144, FOOT = [560, 1388], VIEW = [-300, -160, 1330, 1540];
export const BONES = {
  root: [null, 560, 1388], body: ['root', 560, 1300], chest: ['body', 560, 960], head: ['chest', 590, 740], eyeL: ['head', 652, 544], eyeR: ['head', 818, 520], mouth: ['head', 800, 636], tearL: ['head', 640, 576], tearR: ['head', 838, 552], earN: ['head', 470, 520], earF: ['head', 820, 440], hug: ['chest', 640, 960],
  wing: ['chest', 420, 830], wingF: ['chest', 420, 830], tail1: ['body', 280, 1240], tail2: ['tail1', 100, 1080], tail3: ['tail2', 70, 860], legN: ['body', 420, 1200], legF: ['body', 780, 1220],
};
const ok = L => L.filter(q => q[1] > .01), cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const SKIN = {
  wingF: 'wingF', wing: 'wing', tail: { b: ['tail1', 'tail2', 'tail3'], end: [110, 420], k: .8 }, body: (x, y) => { const k = ss((1180 - y) / 240), h = ss((820 - y) / 90) * ss((520 - x) / 40 + .4) * .7; return ok([['head', h], ['chest', k * (1 - h)], ['body', 1 - k]]); }, legF: 'legF', legN: 'legN',
  face: (x, y) => { const n = ss((478 - x) / 90) * ss((y - 440) / 30) * ss((612 - y) / 30), f = ss((x - 800) / 50) * ss((510 - y) / 60) * (y > 345 ? 1 : 0); return ok([['earN', n], ['earF', f], ['head', 1 - n - f]]); }, eyeL: 'eyeL', eyeR: 'eyeR', mouth: 'mouth', tearL: 'tearL', tearR: 'tearR', hug: 'hug', ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'head'])),
};
// 鬍鬚飄；頭頂的捲毛晃；吸氣時臉頰鼓起來
export const WARP = { face: (x, y, ch) => { const q = ch.wph || 0, k = x < 560 && y > 612 ? cl((560 - x) / 190) * cl((y - 612) / 40) : 0, m = x > 925 && y > 550 ? cl((x - 925) / 90) : 0, g = y < 330 && x > 480 && x < 690 ? cl((330 - y) / 90) : 0, c = (ch.cheek || 0) * cl(1 - Math.hypot((x - 740) / 230, (y - 660) / 120)); return [x + Math.sin(q + y * .01) * (k * 7 + g * 7) + m * Math.sin(q) * 4 + c * (x - 740) * .3, y + Math.sin(q * 1.2 + x * .012) * (k + m) * 12 + c * (y - 640) * .3]; } };
const sp = (w, wind, max) => ({ w, z: .24, g: .03, v: .0001, vy: .0001, max, wind });
export const SPRING = { tail1: sp(9, .01, .12), tail2: sp(8, .025, .2), tail3: sp(7.5, .05, .3), earN: { w: 14, z: .22, g: 0, v: .0001, vy: -.0002, max: .16, wind: .01 }, earF: { w: 14, z: .22, g: 0, v: .0001, vy: .0002, max: .14, wind: .01 } };
export const BLEND = { attack: .07, hurt: .05, run: .1, idle: .2, fly: .14, down: .12 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const ground = plant(BONES, [['legN', 410, 1352], ['legN', 470, 1380], ['legN', 540, 1330], ['legF', 850, 1368], ['legF', 930, 1310], ['body', 330, 1336], ['body', 620, 1332], ['tail1', 220, 1312], ['tail1', 120, 1240], ['tail2', 40, 1080], ['tail2', 12, 880], ['tail3', 60, 420], ['tail3', 20, 600], ['earN', 230, 480], ['head', 262, 320], ['head', 330, 170], ['wing', 100, 1040], ['chest', 230, 1100]], 1382);
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.3); f.eyes = 'open'; f.mouth = 'rest'; f.fly = false; f.tears = true;
  Object.assign(p, { 'chest.sy': 1 + br * .01, 'chest.y': -br * 2, 'head.r': Math.sin(clock * 1.2) * .02, 'head.y': br * 2, 'wing.r': br * .03, 'wingF.sx': -1, 'wingF.x': 330, wph: clock * 2.2, cheek: br * .12 }); const e = 1 + small * .1; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  { const c = (clock * .5) % 1; for (const [i, n] of ['tearL', 'tearR'].entries()) { const z = (c + i * .5) % 1; p[n + '.sx'] = p[n + '.sy'] = .92 + z * .16; p[n + '.y'] = z * 4; } } // 眼淚在眼角打轉
  const flap = (s, a) => { const q = Math.sin(clock * s); f.fly = true; p['wing.r'] = .5 + q * a; p['wing.sx'] = p['wing.sy'] = 1.25; p['wingF.r'] = -(.44 + q * a); p['wingF.sx'] = -1.16; p['wingF.sy'] = 1.16; return q; }, hug = k => { w('hug.r', -.03 * k); p['hug.sx'] = 1 - .02 * k; w('hug.y', -5 * k); };
  switch (anim) {
    case 'walk': case 'run': case 'panic': case 'fly': case 'jump': { const q = flap(anim === 'walk' ? 11 : 15, .5); w('root.y', -46 + q * 16); w('body.r', .07); w('head.r', -.05 + q * .015); w('legN.r', .1 + q * .05); w('legF.r', -.06 - q * .05); w('tail1.r', -.1 + q * .05); if (anim !== 'walk') f.mouth = 'shout'; if (anim === 'panic') f.eyes = 'hurt'; break; }
    case 'attack': case 'shoot': { // 吸氣鼓成一顆球 → 眼睛一閉噴出來
      const k = seg(u, 0, 0, .3, -1, .46, 1, .92, 1, 1, .8), g = Math.max(0, k), c = Math.max(0, -k); w('chest.r', -c * .07 + g * .08); w('chest.x', -c * 12 + g * 16); w('head.r', -c * .1 + g * .06 + (g > .5 ? Math.sin(clock * 40) * .012 : 0)); w('head.x', g * 14); p.cheek = c * 1.2; f.mouth = g > .1 ? 'shout' : 'rest'; f.eyes = g > .3 ? 'hurt' : 'open'; p['mouth.sx'] = p['mouth.sy'] = e * (1 + g * .35); w('wing.r', .3 * c + .6 * g); p['wing.sx'] = p['wing.sy'] = 1 + .2 * g; hug(g * 2 - c); w('tail3.r', .3 * g); break; }
    case 'cast': case 'cheer': case 'guard': case 'happy': case 'angry': { const q = Math.sin(clock * 9), z = anim === 'guard' ? .4 : 1; w('root.y', -Math.abs(q) * 20 * z); w('head.r', q * .035 * z); w('wing.r', .4 * z + Math.sin(clock * 18) * .22 * z); p['wing.sx'] = p['wing.sy'] = 1 + .14 * z; w('legF.r', q * .06 * z); w('legN.r', -q * .05 * z); f.mouth = z === 1 && q > 0 ? 'shout' : 'rest'; hug(1 + q * .6); if (anim === 'happy' || anim === 'cheer') { f.eyes = 'happy'; } w('tail3.r', q * .2); p.cheek = .4; break; }
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('body.x', -40 * k); w('body.r', -.09 * k); w('head.r', -.1 * k); f.eyes = 'hurt'; f.mouth = 'shout'; w('wing.r', .6 * k); w('legF.r', -.16 * k); hug(2 * k); w('earN.r', .2 * k); break; }
    case 'down': case 'fall': case 'prone': case 'sit': case 'rest': case 'kneel': { const Q = anim !== 'sit' && anim !== 'rest', k = ss(t / .4); if (Q) { w('root.r', -.62 * k); w('head.r', -.06 * k); w('legN.r', .1 * k); w('legF.r', .14 * k); w('tail1.r', .5 * k); w('tail2.r', .2 * k); } else w('head.r', .06 * k); f.eyes = Q ? 'dizzy' : 'shut'; f.mouth = Q ? 'hurt' : 'rest'; w('wing.r', -.1 * k); break; }
    case 'sad': w('head.r', .09); w('head.y', 12); f.eyes = 'shut'; f.mouth = 'hurt'; w('earN.r', -.2); hug(1.5); break;
    default: { const c = clock % 8; if (c > 3 && c < 3.7) hug(Math.sin((c - 3) / .7 * Math.PI) * 2); if (c > 5.4 && c < 6.6) { const k = Math.sin((c - 5.4) / 1.2 * Math.PI); w('wing.r', k * (.3 + Math.sin(clock * 20) * .16)); w('head.r', -.03 * k); p.cheek = .7 * k; } }
  }
  ground(p); if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; h.wingF = f.fly ? 0 : 1; return h; }
