// 繪本風的精靈猜謎門（照原圖 手繪繪本/門）：石柱木拱門，爬滿藤蔓和小花，拱頂一顆綠寶石；門板上是一張愛生氣的木頭臉，眉毛長青苔、鬍子是葉子。外形在 story-door-art.js
// 座標是原圖像素（1024×1536），門檻底 y=1480，正面朝鏡頭（face('left') 會左右翻過來，眼睛就看向左邊的主角）。高約 2.6 單位
// 動作：idle 打量人、偶爾打呵欠　talk（sing 一樣）出題　think（guard point 一樣）瞇眼等答案　happy（cheer laugh 一樣）笑　sad 感動到哭　angry（cast 一樣）整扇門在震
//   attack（spit 一樣）噴花粉　eat 張大嘴吞人　chew 鼓著臉嚼　spitout 吐出來　hurt shock knock 被敲　open 兩片門往裡開　shut 關門
import { D } from './story-door-art.js';
import { faces, parts, FACE_ALT, ss, art, patch } from './story-ink.js';
import { hash } from './story-paint.js';
const F = faces({ L: [430, 510, 84, 40, 0], R: [690, 500, 66, 38, 0], M: [540, 740, 40, 30, 0], lash: '#33200f', lid: '#a87a52' });
// 跨在中線上的零件畫成左右兩半，開門時各跟各的門板走
const SEAM = [[541, 0], [538, 700], [523, 1390], [522, 1536]];
const half = (draw, L) => b => { draw(b); for (const c of [b.a, b.b]) { c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.beginPath(); SEAM.forEach(([x, y], i) => (i ? c.lineTo(x + (L ? 1 : -1), y) : c.moveTo(x + (L ? 1 : -1), y))); const e = L ? 1400 : -400; c.lineTo(e, 1536); c.lineTo(e, 0); c.closePath(); c.fill(); c.restore(); } };
const two = (n, draw = art(D[n]), box = D[n].b, o = {}) => [[n + 'L', { box: [box[0], box[1], 552, box[3]], draw: half(draw, true), ...o }], [n + 'R', { box: [512, box[1], box[2], box[3]], draw: half(draw, false), ...o }]];
function behind(b) { // 門後面：發光的林間小路
  b.shape('176,1400! 180,700 200,480 260,340 350,262 450,222 540,214 640,226 740,290 806,380 846,560 860,800 862,1400!', '#8fe0a8', { ink: 0, line: false }).grad(0, 220, 0, 1400, [[0, '#2f7f78'], [.3, '#6fd6b0'], [.55, '#fbffd0'], [.72, '#b8ec9a'], [1, '#5ea65a']]).soft(530, 780, 220, 300, '#fffff0', 1).soft(530, 730, 100, 190, '#ffffff', .9);
  for (const [x, w, a, c] of [[256, 40, .5, '#2f7a68'], [330, 26, .4, '#57ad86'], [736, 30, .4, '#57ad86'], [806, 42, .5, '#2f7a68'], [410, 16, .35, '#8fd8a4'], [656, 16, .35, '#8fd8a4']]) b.sh(`${x - w / 2},1080 ${x - w * .3},600 ${x - w * .4},240 ${x + w * .4},240 ${x + w * .3},600 ${x + w / 2},1090`, c, a + .35, .2);
  b.sh('440,1080 620,1080 690,1210 800,1400 260,1400 370,1210', '#f6eeb8', .95, .15).sh(['180,1090 300,1064 420,1082 376,1210 262,1400 166,1400', '860,1090 760,1064 640,1082 684,1210 800,1400 870,1400'], '#3f8c4c', .95, .2);
  for (let i = 0; i < 28; i++) b.dot(230 + hash(i, 3) * 590, 400 + hash(i, 4) * 760, 4 + hash(i, 5) * 6, i % 2 ? '#fffff0' : '#e8ffb0', { alpha: .9 }); for (let i = 0; i < 14; i++) { const x = i % 2 ? 210 + hash(i, 8) * 130 : 700 + hash(i, 8) * 130, y = 1130 + hash(i, 9) * 230; b.dot(x, y, 8, i % 3 ? '#fff4d8' : '#f6a0b8').dot(x, y, 3.4, '#f0bb24'); }
}
const INK = '#33200f', mv = (q, x, y) => q.split(' ').map(t => { const [a, b] = t.split(','); return `${+a + x},${+b + y}`; }).join(' '), tear = (x, y) => b => b.shape(mv('30,4 46,44 52,70 46,96 30,106 14,96 8,70 14,44', x, y), '#a9defe', { ink: 4.6, inkC: '#3a6fb0' }).sh(mv('20,60 26,50 28,76 22,88', x, y), '#ffffff', .9, .1);
// 閉眼時的木頭眼皮
const lids = b => { for (const [x, y, w] of [[430, 512, 94], [690, 500, 76]]) b.shape(`${x - w},${y - 6} ${x - w * .7},${y - 42} ${x},${y - 54} ${x + w * .7},${y - 44} ${x + w},${y - 6} ${x + w * .7},${y + 36} ${x},${y + 48} ${x - w * .7},${y + 36}`, '#cf9f70', { ink: 4.6, inkC: '#6b4426' }).sh(`${x - w * .8},${y - 14} ${x},${y - 44} ${x + w * .8},${y - 16} ${x},${y - 26}`, '#a87448', .5, .2).sh(`${x - w * .6},${y + 24} ${x},${y + 36} ${x + w * .6},${y + 24} ${x},${y + 14}`, '#e6bd90', .8, .2); };
const pool = b => { for (const [x, y, w] of [[430, 562, 82], [690, 550, 66]]) b.shape(`${x - w},${y - 16} ${x},${y - 6} ${x + w},${y - 18} ${x + w * .7},${y + 14} ${x},${y + 24} ${x - w * .7},${y + 16}`, '#a9defe', { ink: 4.6, inkC: '#3a6fb0' }); };
const cheek = (x, y, r) => b => b.shape(`${x - r},${y} ${x - r * .8},${y - r * .7} ${x},${y - r} ${x + r * .8},${y - r * .7} ${x + r},${y} ${x + r * .8},${y + r * .74} ${x},${y + r} ${x - r * .8},${y + r * .74}`, '#efc79c', { ink: 6, inkC: INK }).soft(x, y + r * .2, r * .6, r * .5, '#e59a78', .6).soft(x - r * .3, y - r * .45, r * .3, r * .2, '#ffe9cc', .9);
// 嘴裡：下排牙齒後面補成黑洞，下巴往下掉才不會露出兩排
const hole = patch(art(D.mouthU), '404,770 414,744 440,730 480,728 550,724 630,734 684,744 698,760 712,790 706,802 640,790 560,778 470,798 400,812 384,806', '#5d2420');
export const PARTS = parts(D, [['behind', { box: [164, 206, 872, 1404], draw: behind, s: .7 }], ...two('face'), ['ckN', { box: [278, 640, 442, 804], draw: cheek(360, 722, 74) }], ['ckF', { box: [668, 640, 832, 804], draw: cheek(750, 722, 72) }], ...two('beard'), ...two('mouthU', hole), ...two('jaw'), ['eyeL', { s: 1.2 }], ['eyeR', { s: 1.2 }], ['lids', { box: [328, 440, 776, 566], draw: lids }], ['FACES'], ['pool', { box: [336, 526, 768, 592], draw: pool }], ...two('nose'), ['browL', { s: 1.1 }], ['browR', { s: 1.1 }],
  ...[[350, 560], [710, 548], [460, 566], [640, 556]].map(([x, y], i) => ['tr' + (i + 1), { box: [x, y, x + 60, y + 112], draw: tear(x, y) }]), ...two('knock'), ['frame']], F);
export const HIDE = [...FACE_ALT, 'lids', 'behind', 'pool', 'tr1', 'tr2', 'tr3', 'tr4', 'ckN', 'ckF'];
export const SCALE = .7, AW = 2048, K = 2.6 / 1466, FOOT = [512, 1478], H = 1466, W = 1000, VIEW = [-130, -120, 1160, 1580];
export const BONES = {
  root: [null, 512, 1478], pane: ['root', 530, 860], face: ['pane', 530, 720], eyes: ['face', 550, 510], eyeL: ['eyes', 430, 510], eyeR: ['eyes', 690, 500], browL: ['face', 420, 430], browR: ['face', 680, 420], nose: ['face', 580, 560], lip: ['face', 540, 680], jaw: ['face', 540, 780], beard: ['jaw', 560, 800], knock: ['pane', 531, 1000],
  ckN: ['face', 360, 722], ckF: ['face', 750, 722], tr1: ['face', 380, 560], tr2: ['face', 740, 548], tr3: ['face', 490, 566], tr4: ['face', 670, 556],
};
const LR = ['L', 'R'], cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const SKIN = { behind: 'root', frame: 'root', eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', pool: 'eyes', lids: 'eyes', ...Object.fromEntries(FACE_ALT.map(n => [n, 'eyes'])), ...Object.fromEntries(['ckN', 'ckF', 'tr1', 'tr2', 'tr3', 'tr4'].map(n => [n, n])), ...Object.fromEntries(LR.flatMap(q => [['face' + q, 'pane'], ['beard' + q, 'beard'], ['mouthU' + q, 'lip'], ['jaw' + q, 'jaw'], ['nose' + q, 'nose'], ['knock' + q, 'knock']])) };
// 門往裡面開（ch.op 0→1）：兩片各自往自己的鉸鏈收窄，靠中間的那一邊因為比較遠，上下也縮一點
const swing = (x, y, ch, L) => { const o = ch.op || 0; if (o < .002) return [x, y]; const hx = L ? 190 : 846, d = Math.abs(x - hx) / 340, a = o * 1.36, z = Math.sin(a) * d * .34, s = 1 / (1 + z); return [hx + (x - hx) * Math.cos(a) * s, 860 + (y - 860) * s]; };
// 笑：嘴角往上彎；打開嘴：嘴裡的黑洞跟著下巴長長
const curve = (x, ch) => (ch.smile || 0) * (.4 - ((x - 540) / 175) ** 2) * 74;
export const WARP = { frame: (x, y, ch) => { const k = y < 1220 ? cl((62 - x) / 50, 0, 1) + cl((x - 966) / 40, 0, 1) : 0; return k ? [x + Math.sin((ch.wph || 0) * .8 + y * .012) * k * 6, y] : [x, y]; } };
for (const n of ['eyeL', 'browL', 'ckN']) WARP[n] = (x, y, ch) => swing(x, y, ch, true); for (const n of ['eyeR', 'browR', 'ckF']) WARP[n] = (x, y, ch) => swing(x, y, ch, false);
for (const n of [...FACE_ALT, 'lids']) WARP[n] = (x, y, ch) => swing(x, y, ch, x < 550);
for (const q of LR) { const L = q === 'L';
  WARP['face' + q] = WARP['nose' + q] = WARP['knock' + q] = (x, y, ch) => swing(x, y, ch, L);
  WARP['mouthU' + q] = (x, y, ch) => { const g = Math.max(0, ch.gape || 0) * 330; return swing(x, y + curve(x, ch) + g * ss((y - 716) / 50), ch, L); };
  WARP['jaw' + q] = (x, y, ch) => swing(x, y + curve(x, ch), ch, L);
  WARP['beard' + q] = (x, y, ch) => { const k = cl((y - 830) / 110, 0, 1); return swing(x + Math.sin((ch.wph || 0) + y * .02) * k * (5 + (ch.beard || 0) * 11), y + (ch.smile || 0) * 24, ch, L); };
}
export const SPRING = { jaw: { w: 24, z: .3, g: 0, v: 0, vy: 0, max: .02 }, knock: { w: 9, z: .1, g: 0, v: .0005, vy: 0, max: .3 }, beard: { w: 12, z: .2, g: 0, v: .0002, vy: 0, max: .1 } };
export const BLEND = { idle: .25, eat: .05, spitout: .05, attack: .08, open: .1, shut: .1, hurt: .05, shock: .05 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  if (actor && !actor.doorMat) { actor.doorMat = 1; actor.mat.color.set('#a99e90'); actor.mat.emissiveIntensity = .26; } // 門口掛著好幾盞燈，壓深一點才看得到木紋和表情
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }; f.eyes = 'open'; f.tears = 0; f.puff = 0; let gape = 0, bn = [0, 0], smile = 0; // gape：0＝原圖的嘴，-.1＝咬緊牙，1＝張到最大；bn＝[眉毛高低, 眉毛角度]
  Object.assign(p, { wph: clock * 1.6, op: 0, beard: 0, 'pane.sx': 1, 'pane.sy': 1 }); const e = 1 + small * .08; for (const n of ['eyeL', 'eyeR']) p[n + '.sx'] = p[n + '.sy'] = e;
  const quake = k => { w('root.x', Math.sin(clock * 47) * 5 * k); w('face.y', Math.sin(clock * 39) * 4 * k); };
  switch (anim) {
    case 'talk': case 'sing': { const q = Math.floor(clock * 6.5), a = hash(q, 5), b = hash(q + 1, 5), k = ss((clock * 6.5) % 1); gape = -.07 + (a + (b - a) * k) * .3; const z = Math.sin(clock * 3.2); bn = [-6 - Math.max(0, z) * 14, z * .05]; w('face.r', Math.sin(clock * 2.4) * .01); w('face.y', -Math.max(0, gape) * 12); p.beard = 1; break; }
    case 'think': case 'guard': case 'point': bn = [8, .05]; gape = -.085; w('jaw.x', Math.sin(clock * 3) * 12); p['browR.y'] = -30; break;
    case 'happy': case 'cheer': case 'laugh': { const z = Math.abs(Math.sin(clock * 8.5)); f.eyes = 'happy'; smile = 1; gape = .06 + z * .12; bn = [-18, -.12]; w('face.y', -z * 10); w('root.r', Math.sin(clock * 4.2) * .012); p.beard = 1.4; break; }
    case 'sad': { const z = Math.sin(clock * 9); f.tears = 1; bn = [-16, -.26]; gape = -.03 + Math.max(0, z) * .06; w('jaw.x', Math.sin(clock * 23) * 5); w('face.y', Math.sin(clock * 5) * 4); for (const [i, n] of ['tr1', 'tr2', 'tr3', 'tr4'].entries()) { const c = (clock * .8 + i * .29) % 1; p[n + '.y'] = c * c * 520; p[n + '.x'] = (i % 2 ? 1 : -1) * c * 24; p[n + '.sx'] = p[n + '.sy'] = Math.min(1, c * 5) * (c > .86 ? (1 - c) / .14 : 1) * (.85 + (i > 1 ? -.2 : 0)) + .01; } break; }
    case 'angry': case 'cast': { const k = seg(t, 0, 0, .2, 1); quake(k); bn = [18 * k, .14 * k]; gape = .02 + Math.sin(clock * 30) * .03; w('jaw.x', Math.sin(clock * 41) * 6); p.beard = .8; break; }
    case 'attack': case 'spit': case 'shoot': case 'spitout': { const S = anim === 'spitout', k = seg(u, 0, 0, .3, -1, .42, 1, .8, .8, 1, 0); f.puff = k < -.1 ? 1 : 0; gape = k > 0 ? k * (S ? .8 : .36) : -.09; if (k < 0) { p['ckN.sx'] = p['ckN.sy'] = p['ckF.sx'] = p['ckF.sy'] = .6 - k * .5; w('face.y', k * 12); } else { p['pane.sx'] = 1 + k * .012; w('face.y', k * 12); quake(k * .6); p.beard = 3 * k; } f.eyes = k > .1 ? 'hurt' : 'open'; bn = [k < 0 ? 14 : -12, k < 0 ? .12 : -.05]; break; }
    case 'eat': { const k = Math.max(0, seg(u, 0, 0, .3, -.2, .75, 1.06, 1, 1)); gape = k * .85; bn = [-30 * k, -.08 * k]; w('face.y', -14 * k); p.beard = 2 * k; break; }
    case 'chew': { const z = Math.sin(clock * 12); f.puff = 1; f.eyes = z > .9 ? 'happy' : 'open'; gape = -.09 + Math.max(0, z) * .06; w('jaw.x', Math.cos(clock * 12) * 20); p['ckN.sx'] = p['ckN.sy'] = 1 + z * .16; p['ckF.sx'] = p['ckF.sy'] = 1 - z * .16; bn = [-8 + z * 8, .03]; w('root.r', Math.sin(clock * 6) * .008); p.beard = 1.5; break; }
    case 'hurt': case 'shock': case 'knock': { const k = Math.exp(-t * 5), z = Math.sin(t * 40) * k; w('root.r', z * .02); w('face.y', z * 12); f.eyes = t < .5 && anim !== 'knock' ? 'hurt' : 'open'; gape = .1 * k; bn = [-24 * k, 0]; w('knock.r', Math.sin(t * 26) * k * .22); break; }
    case 'open': case 'down': case 'fall': p.op = seg(u, 0, 0, .1, .04, .8, 1.03, 1, 1); f.eyes = 'happy'; gape = -.09; bn = [-14, -.05]; break;
    case 'shut': { const k = seg(u, 0, 1, .7, 0, .8, .05, .9, 0); p.op = k; gape = -.09 * Math.min(1, k * 8); quake(u > .68 ? 1 - u : 0); break; }
    default: { const c = clock % 9; if (c > 5.8 && c < 7.6) { const k = Math.sin((c - 5.8) / 1.8 * Math.PI); gape = .34 * k; if (k > .5) f.eyes = 'shut'; bn = [-18 * k, -.04 * k]; w('face.y', -8 * k); } else if (c > 2 && c < 3.4) p['browR.y'] = -22 * Math.sin((c - 2) / 1.4 * Math.PI); else gape = Math.sin(clock * 1.7) * .012; } // 打呵欠；挑起一邊眉毛
  }
  if (p.op < .002) p.op = 0; f.op = p.op; if (blink && f.eyes === 'open') f.eyes = 'shut';
  w('browL.y', bn[0]); w('browR.y', bn[0]); w('browL.r', bn[1]); w('browR.r', -bn[1]); p.gape = gape; p.smile = smile; w('jaw.y', gape * 330);
}
export function show(f) { const h = {}, op = f.op || 0; for (const n of FACE_ALT) h[n] = 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; h.lids = f.eyes === 'open' ? 1 : 0; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.pool = h.tr1 = h.tr2 = h.tr3 = h.tr4 = f.tears ? 0 : 1; h.ckN = h.ckF = f.puff ? 0 : 1; h.behind = op > 0 ? 0 : 1; return h; }
