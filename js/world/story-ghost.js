// 繪本風的穀倉幽靈（照原圖 手繪繪本/幽靈）：白裡透藍的一團，戴著田裡稻草人掉的破草帽，頭頂一撮捲毛從破洞鑽出來，舉起兩隻爪子裝兇。先兇一秒鐘，裝不下去就露出本性。外形在 story-ghost-art.js
// 座標是原圖像素（1024×1536），尾巴尖 y=1385，臉朝右
// 動作：idle（先兇一下，再吐舌頭、揮揮手）attack（cast shoot shock 一樣，嚇人）hurt（run walk panic fly down fall 一樣，被吼回來）cheer happy
import { D } from './story-ghost-art.js';
import { faces, parts, FACE_ALT, ss, art, plant } from './story-ink.js';
// 往下漸漸變透明（顏色和線一起）
export const fade = (b, y0, y1, k = .62) => { for (const c of [b.a, b.b]) { c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${k})`); c.fillStyle = g; c.fillRect(-400, y0, 2200, y1 - y0 + 400); c.restore(); } };
const F = faces({ L: [570, 572, 58, 48, 0], R: [742, 548, 38, 42, 0], M: [664, 722, 66, 40, -.05], lash: '#40211c', lid: '#a9b8dc', in: '#9c413f', tongue: '#f08377' });
// 尾巴（左下）越到尖端越淡
const body = b => { art(D.face)(b); { const c = b.b; c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillRect(480, 466, 212, 176); c.fillRect(686, 478, 104, 140); c.restore(); } for (const c of [b.a, b.b]) { c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(560, 930, 130, 1400); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); c.fillStyle = g; c.fillRect(-200, 700, 1400, 900); c.restore(); } };
// 放下眉毛的圓眼睛：露出本性時用
const cute = b => { for (const [x, y, w, h] of [[592, 566, 34, 48], [752, 548, 24, 42]]) b.shape(`${x - w},${y} ${x - w * .7},${y - h * .72} ${x},${y - h} ${x + w * .7},${y - h * .72} ${x + w},${y} ${x + w * .7},${y + h * .72} ${x},${y + h} ${x - w * .7},${y + h * .72}`, '#40211c', { ink: 0, line: false }).sh(`${x - w * .1},${y - h * .5} ${x + w * .3},${y - h * .72} ${x + w * .6},${y - h * .4} ${x + w * .25},${y - h * .14}`, '#ffffff', 1, 0).dot(x - w * .3, y + h * .45, w * .2, '#c8b4b0'); };
const tongue = b => { b.shape('596,706 630,716 668,718 704,710 734,694 728,726 700,748 664,756 628,744', '#9c413f', { ink: 5, inkC: '#4a2a22' }).sh('612,716 640,722 630,742 622,736', '#fffaf4', 1, 0).shape('650,734 684,728 706,732 704,760 688,778 664,774 652,756', '#f08377', { ink: 4.4, inkC: '#7a2f2c' }).ln('680,738 682,752', 3.4, '#b9524c', { free: true }); };
export const PARTS = parts(D, [['hatB'], ['face', { box: D.face.b, draw: body, s: 1.05 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['cute', { box: [548, 494, 786, 622], draw: cute, s: 1.3 }], ['tong', { box: [584, 684, 746, 788], draw: tongue, s: 1.3 }], ['FACES'], ['armF', { s: 1.1 }], ['armN', { s: 1.1 }], ['hat', { s: 1.05 }], ['curl', { s: 1.05 }]], F);
export const HIDE = [...FACE_ALT, 'cute', 'tong'], SCALE = .72, AW = 2048, H = 1290, W = 980, K = 1.9 / 1290, FOOT = [470, 1390], VIEW = [-300, -160, 1330, 1580];
export const BONES = {
  root: [null, 470, 1390], body: ['root', 500, 950], face: ['body', 640, 640], eyeL: ['face', 580, 570], eyeR: ['face', 742, 548], mouth: ['face', 664, 700], hat: ['body', 520, 460], curl: ['hat', 450, 256], armN: ['body', 280, 980], armN2: ['armN', 420, 800], armF: ['body', 790, 940], armF2: ['armF', 850, 780], tail: ['body', 460, 1060],
};
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const SKIN = { hatB: 'hat', hat: 'hat', curl: 'curl', face: 'body', eyeL: 'eyeL', eyeR: 'eyeR', mouth: 'mouth', cute: 'face', tong: 'mouth', armN: { b: ['armN', 'armN2'], end: [520, 770], k: .5 }, armF: { b: ['armF', 'armF2'], end: [960, 750], k: .5 }, ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'face'])) };
// 下半身像布一樣飄：越靠近尾巴尖擺得越大，移動時整條往後拖
export const WARP = { face: (x, y, ch, A) => { const t = cl((y - 960 + (520 - x) * .35) / 520, 0, 1.1); if (!t) return [x, y]; const q = Math.pow(t, 1.4), ph = (ch.wph || 0) - y * .007 + x * .004, s = A.spr.tail?.x || 0; return [x + Math.sin(ph) * q * 40 * (ch.wave ?? 1) + s * 300 * q, y - Math.abs(s) * 90 * q + Math.cos(ph * 1.1) * q * 26 * (ch.wave ?? 1)]; } };
export const SPRING = { tail: { w: 8, z: .3, g: .35, v: .0002, vy: .0001, max: .7, wind: .04, shear: 1 }, hat: { w: 13, z: .2, g: 0, v: -.00004, vy: .0001, max: .1 }, curl: { w: 13, z: .14, g: 0, v: -.0002, vy: .0004, max: .4, wind: .06 }, armN2: { w: 12, z: .22, g: 0, v: .0001, vy: .0002, max: .2 }, armF2: { w: 12, z: .22, g: 0, v: .0001, vy: -.0002, max: .2 } };
export const BLEND = { attack: .05, hurt: .06, idle: .16 };
const ground = plant(BONES, [['body', 260, 1366], ['body', 340, 1386], ['body', 460, 1376]], 1382);
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, t, clock, small, blink, actor }) {
  if (!actor.ghostMat) { actor.ghostMat = 1; actor.mat.alphaTest = .02; actor.mat.color.set('#bcc6e0'); actor.u.uOut.value = 2; } // 淡入淡出要平順
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.6); f.eyes = 'cute'; f.mouth = 'smile'; f.sweat = false;
  Object.assign(p, { 'body.sy': 1 + br * .018, 'body.sx': 1 - br * .014, 'body.r': Math.sin(clock * 1.3) * .03, 'face.y': -br * 4, 'hat.y': -br * 4 - 2, wph: clock * 3.4, wave: 1, 'armN.r': -.05 + br * .04, 'armF.r': -.04 - br * .04 }); const e = 1 + small * .1; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  const scare = k => { f.eyes = 'open'; f.mouth = 'rest'; const z = Math.sin(clock * 34); w('armN.r', -.2 * k); w('armF.r', -.12 * k); w('armN2.r', z * .02); w('armF2.r', -z * .02); w('body.r', .08 * k); p['body.sx'] += .09 * k; p['body.sy'] += .08 * k; w('hat.y', -34 * k); w('hat.r', -.06 * k); p.wave = 1.6; for (const n of ['eyeL', 'eyeR', 'mouth']) { p[n + '.sx'] *= 1 + .1 * k + z * .01; p[n + '.sy'] *= 1 + .1 * k + z * .01; } w('face.x', Math.sin(clock * 41) * 2.4); };
  switch (anim) {
    case 'attack': case 'cast': case 'shoot': case 'shock': scare(seg(t, 0, 0, .13, 1.2, .24, 1)); break;
    case 'hurt': case 'run': case 'walk': case 'panic': case 'fly': case 'down': case 'fall': { // 被吼回來：眼淚汪汪、手亂揮
      const z = Math.sin(clock * 19); f.eyes = anim === 'walk' ? 'cute' : 'hurt'; f.mouth = 'hurt'; f.sweat = true; w('armN.r', -.3 + z * .2); w('armF.r', -.14 + z * .2); w('body.r', .14 + z * .03); w('hat.y', -28 + z * 5); w('hat.r', z * .05); p.wave = 1.9; p.wph = clock * 9; break; }
    case 'cheer': case 'happy': { const z = Math.abs(Math.sin(clock * 6)); f.eyes = 'happy'; f.mouth = 'tong'; w('armN.r', -.3 - z * .16); w('armF.r', -.16 - z * .14); w('body.y', -z * 34); w('hat.y', -z * 12); break; }
    default: { // 先兇一下（剛冒出來、剛嚇完人），然後就裝不下去了
      const op = actor.opacity ?? 1; if (op < .88 || t < .22) { scare(1); break; }
      const c = (t - .2) % 6; if (t < 1.1) { f.eyes = 'happy'; f.mouth = 'tong'; w('face.r', .04); w('hat.y', seg(t, .2, -34, .34, 6, .5, 0)); w('hat.r', seg(t, .2, -.06, .36, .07, .6, 0)); }
      else if (c > 2.2 && c < 3.6) { f.eyes = 'happy'; w('armF.r', -.16); w('armF2.r', Math.sin(clock * 11) * .2); w('body.r', -.04); } // 揮揮手
      else { w('face.x', Math.sin(clock * .9) * 6); if (c > 4.6 && c < 5.2) f.mouth = 'faint'; } }
  }
  ground(p); if (blink && /open|cute/.test(f.eyes)) f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; h.cute = f.eyes === 'cute' ? 0 : 1; if (!/open|cute/.test(f.eyes)) h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; h.tong = f.mouth === 'tong' ? 0 : 1; if (!/rest|tong/.test(f.mouth)) h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; return h; }
