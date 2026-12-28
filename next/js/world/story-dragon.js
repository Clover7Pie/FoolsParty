// 繪本風的老龍（照原圖 手繪繪本/巨龍）：躺在財寶堆上，金色大鱗片、酒紅色翅膀、白鬃毛白眉毛白鬍子，小皇冠歪在頭上，一副「全都是我的」的樣子。外形在 story-dragon-art.js
// 幾乎不動：頭、鬃毛、鬍子、翅膀、尾巴尖會動。座標是原圖像素（1536×1024），金幣底 y=970，臉朝右
// 動作：idle（抬下巴哼一聲、甩尾巴尖、噴煙圈）attack（shoot 一樣，吸氣再噴火）cheer happy cast sing（哈哈大笑）guard hurt shock down sit rest sad kneel（低頭睡覺）
import { D } from './story-dragon-art.js';
import { faces, parts, FACE_ALT, ss } from './story-ink.js';
const F = faces({ L: [1122, 224, 58, 20, -.12], R: [1224, 202, 24, 15, -.2], M: [1212, 292, 50, 26, 0], lash: '#3d241b', lid: '#b9782a' });
const smoke = b => b.shape('1330,262 1342,240 1366,236 1380,218 1410,220 1424,242 1442,254 1436,282 1410,290 1386,286 1364,298 1340,288', '#fbf4ec', { ink: 5, inkC: '#a88a7a' }).sh('1340,274 1366,280 1392,270 1424,274 1410,284 1386,280 1366,292 1344,284', '#dccfc8', .8, .2);
export const PARTS = parts(D, [['wingF'], ['body', { s: 1.05 }], ['tip'], ['wing'], ['face', { s: 1.1 }], ['crown', { s: 1.2 }], ['eyeL', { s: 1.5 }], ['eyeR', { s: 1.5 }], ['mouth', { s: 1.4 }], ['FACES'], ['browL', { s: 1.2 }], ['smoke', { box: [1322, 210, 1450, 304], draw: smoke }]], F);
export const HIDE = [...FACE_ALT, 'smoke'], SCALE = .84, AW = 2048, K = .0028, FOOT = [760, 1000], H = 1000, W = 1500, VIEW = [-60, -160, 1660, 1220];
export const BONES = {
  root: [null, 760, 978], body: ['root', 760, 900], head: ['body', 1010, 500], earN: ['head', 990, 270], eyeL: ['head', 1122, 224], eyeR: ['head', 1224, 202], browL: ['head', 1070, 170], mouth: ['head', 1212, 284], crown: ['head', 1040, 110], smoke: ['head', 1340, 262], beard: ['head', 1210, 330], wing: ['body', 800, 530], wingF: ['body', 1260, 440], tip: ['root', 420, 928],
};
const ok = L => L.filter(q => q[1] > .01), cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2;
export const SKIN = {
  wingF: 'wingF', body: (x, y) => { const h = ss((560 - y) / 240) * ss((x - 930) / 40) * ss((1200 - x) / 40), k = ss((900 - y) / 200) * (1 - h); return ok([['head', h * .8], ['body', k + h * .2], ['root', 1 - k - h]]); }, tip: 'tip', wing: 'wing', crown: 'crown',
  face: (x, y) => { const m = x < 1040 ? ss((660 - y) / 300) : 1, b = ss((x - 1120) / 30) * ss((y - 330) / 60) * ss((1300 - x) / 20), e = ss((985 - x) / 60) * ss((y - 200) / 20) * ss((x - 800) / 20) * ss((370 - y) / 60) * (y < 330 - (x - 880) * -.4 ? 1 : 0) * .8; return ok([['beard', b], ['earN', e * m * (1 - b)], ['head', (m - e * m) * (1 - b)], ['body', (1 - m) * (1 - b)]]); },
  eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', mouth: 'mouth', smoke: 'smoke', ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'head'])),
};
// 鬃毛、鬍子慢慢飄；嘴張開時下巴和鬍子往下
export const WARP = { face: (x, y, ch) => { const q = ch.wph || 0, m = cl((960 - x) / 260) * cl((y - 60) / 120), b = x > 1130 && x < 1300 ? cl((y - 340) / 280) : 0, s = x > 1315 ? cl((x - 1315) / 100) : 0, g = (ch.gape || 0) * (x > 1060 && x < 1300 ? cl((y - 286) / 26) * cl((x - 1060) / 90) : 0) * (y > 640 ? .4 : 1); return [x + Math.sin(q + y * .012) * (m * 6 + b * b * 14 + s * 5), y + Math.cos(q * 1.1 + x * .01) * (m * 5 + s * 8) + g * 44]; }, body: (x, y, ch) => { const k = cl((620 - y) / 120) * (x < 720 ? 1 : 0); return [x, y + Math.sin((ch.wph || 0) + x * .014) * k * 3]; } };
const sp = (w, wind, max) => ({ w, z: .26, g: .02, v: .00006, vy: .00006, max, wind });
export const SPRING = { beard: sp(8, .02, .14), earN: sp(12, .01, .1), crown: { w: 13, z: .16, g: .1, v: .00004, vy: .00006, max: .1 }, wing: sp(7, .004, .05), tip: sp(7, 0, .1) };
export const BLEND = { attack: .12, hurt: .08, idle: .3, cheer: .2 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 1.25); f.eyes = 'open'; f.mouth = 'rest'; f.puff = false; f.sweat = false; let m = 0;
  Object.assign(p, { 'body.sy': 1 + br * .008, 'wing.r': br * .012, 'wingF.r': -br * .01, 'head.r': Math.sin(clock * .7) * .012, 'head.y': -br * 3, wph: clock * 1.6, 'smoke.sx': .01, 'smoke.sy': .01 }); const e = 1 + small * .12; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  const tip = k => w('tip.r', -.1 * k), puff = k => { if (k <= 0 || k >= 1) return; f.puff = true; const z = Math.sin(Math.min(1, k * 1.4) * Math.PI * .5) * (k > .7 ? 1 - (k - .7) / .3 : 1); p['smoke.sx'] = p['smoke.sy'] = Math.max(.01, z * (.6 + k * .7)); p['smoke.x'] = k * 60; p['smoke.y'] = -k * 100; };
  switch (anim) {
    case 'attack': case 'shoot': { const k = seg(t, 0, 0, .26, -1, .46, 1, 1.1, .85, 1.5, 0), g = Math.max(0, k), c = Math.max(0, -k); w('head.r', -c * .1 + g * .06 + (g > .5 ? Math.sin(clock * 36) * .006 : 0)); w('head.x', g * 26 - c * 14); w('head.y', -c * 12); m = g; if (g > .1) f.mouth = 'shout'; p['mouth.sx'] = p['mouth.sy'] = e * (1 + g * .3); w('wing.r', .08 * c - .06 * g); p['wing.sx'] = p['wing.sy'] = 1 + .04 * g; w('wingF.r', .06 * g); w('browL.y', 8 * g); w('browL.r', .1 * g); tip(k); w('crown.y', -14 * g); puff(cl((t - .4) / 1)); break; }
    case 'cheer': case 'happy': case 'cast': case 'sing': { const q = Math.sin(clock * 9), h = .5 + .5 * q; w('head.r', -.07 + q * .014); w('head.y', -h * 10); m = .3 + h * .4; f.mouth = 'shout'; f.eyes = 'happy'; w('browL.y', -10); w('body.y', -h * 4); w('wing.r', q * .02); w('crown.y', -h * 9); tip(Math.sin(clock * 4)); break; }
    case 'guard': w('head.r', .04); w('head.y', 6); w('browL.y', 8); w('browL.r', .08); puff((clock * .6) % 1); tip(Math.sin(clock * 5) * .8); break;
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .08, 1, .5, .7); w('head.r', -.1 * k); w('head.x', -12 * k); f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = true; m = .5 * k; w('browL.y', -14 * k); w('crown.y', -34 * k); w('crown.r', -.16 * k); w('earN.r', .1 * k); tip(-1.2 * k); w('wing.r', .05 * k); break; }
    case 'down': case 'sit': case 'rest': case 'sad': case 'kneel': { const k = ss(t / .8), z = Math.sin(clock * 1.6); w('head.r', (.15 + z * .008) * k); w('head.y', (58 + z * 5) * k); w('head.x', 10 * k); f.eyes = 'shut'; w('browL.y', 4); p['body.sy'] = 1 + z * .012; break; }
    default: { const c = clock % 11; puff((c - 1.2) / 1.5); tip(c > 3 && c < 5.4 ? Math.sin((c - 3) / 2.4 * TAU) : Math.sin(clock * .9) * .2); if (c > 6 && c < 9.4) { const k = ss((c - 6) / .7) * ss((9.4 - c) / .7); w('head.r', -.06 * k); w('head.y', -10 * k); w('browL.y', -8 * k); if (c > 7 && c < 8.4) f.eyes = 'shut'; } } // 哼一聲，抬起下巴
  }
  p.gape = m; if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; h.smoke = f.puff ? 0 : 1; return h; }
