// 繪本風的「幻影狼」（照原圖 手繪繪本/鬼火）：精靈養的靈體狼。冰藍的毛、白的臉和胸口、會發光的葉子紋，尾巴像火焰，越到尖端越淡。外形在 story-wisp-art.js
// 座標是原圖像素（1024×1536），腳底 y=1310，臉朝右
// 動作：idle guard（壓低身體低吼）attack（撲上去咬）cast／cheer／sing（仰頭長嚎）run walk hurt down fly sad；透明度變低時整隻往上散成霧（進場、消失）
import { D } from './story-wisp-art.js';
import { faces, parts, FACE_ALT, ss, art, plant } from './story-ink.js';
const F = faces({ L: [772, 526, 62, 30, .18], R: [920, 500, 20, 34, .1], M: [872, 640, 56, 26, .02], lash: '#1d2340', lid: '#5f86cc' });
// 尖端越來越淡：把顏色和線稿一起擦掉一部分
const fade = (draw, x0, y0, x1, y1, k) => b => { draw(b); for (const c of [b.a, b.b]) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(.45, `rgba(0,0,0,${k * .5})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(-200, -200, 1500, 1900); c.restore(); } };
// 舌頭垂到下巴外面：嘴換成別的形狀時，下巴要有自己的輪廓
const chin = draw => b => { draw(b); for (const c of [b.a, b.b]) { c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(858, 696); c.lineTo(884, 704); c.lineTo(916, 702); c.lineTo(944, 686); c.lineTo(966, 700); c.lineTo(960, 760); c.lineTo(850, 760); c.closePath(); c.fill(); c.restore(); } b.ln('836,690 860,697 886,704 916,702 944,684 952,672', 6, '#2f4a80', { free: true, taper: .4 }); };
export const PARTS = parts(D, [['tail', { box: D.tail.b, draw: fade(art(D.tail), 90, 180, 260, 720, .74) }], ['legBF'], ['legFF'], ['body'], ['legBN'], ['legFN', { s: 1.05 }], ['mane', { box: D.mane.b, draw: fade(art(D.mane), 350, 560, 540, 600, .6), s: 1.05 }], ['face', { box: D.face.b, draw: chin(art(D.face)), s: 1.1 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES']], F);
export const HIDE = FACE_ALT, SCALE = .74, AW = 2048, H = 1120, W = 1000, K = .00142, FOOT = [500, 1312], VIEW = [-280, -120, 1350, 1500];
export const BONES = {
  root: [null, 500, 1000], body: ['root', 330, 900], chest: ['body', 620, 900], head: ['chest', 690, 690], earN: ['head', 650, 440], earF: ['head', 870, 390], eyeL: ['head', 772, 526], eyeR: ['head', 920, 500], mouth: ['head', 870, 606], mane: ['head', 560, 600],
  tail1: ['body', 230, 770], tail2: ['tail1', 170, 600], tail3: ['tail2', 290, 400],
  bn: ['body', 240, 880], bn2: ['bn', 104, 1090], bf: ['body', 370, 990], bf2: ['bf', 312, 1130], fn: ['chest', 560, 880], fn2: ['fn', 530, 1120], ff: ['chest', 750, 1000], ff2: ['ff', 750, 1130],
};
const ok = L => L.filter(q => q[1] > .01), cl = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2, leg2 = (a, b, y0) => (x, y) => { const k = ss((y - y0) / 90); return ok([[a, 1 - k], [b, k]]); };
export const SKIN = {
  tail: { b: ['tail1', 'tail2', 'tail3'], end: [220, 230], k: .8 }, legBN: leg2('bn', 'bn2', 1050), legBF: leg2('bf', 'bf2', 1090), legFN: leg2('fn', 'fn2', 1070), legFF: leg2('ff', 'ff2', 1080),
  body: (x, y) => { const h = ss((760 - y) / 60) * ss((x - 600) / 60), k = ss((x - 380) / 160) * (1 - h); return ok([['head', h * .7], ['chest', k + h * .3], ['body', 1 - k - h]]); },
  mane: (x, y) => { const k = ss((800 - y) / 180), m = ss((560 - x) / 160) * k; return ok([['mane', m], ['head', (k - m) * .9], ['chest', 1 - m - (k - m) * .9]]); },
  face: (x, y) => { const n = ss((440 - y) / 110) * ss((730 - x) / 40), f = ss((390 - y) / 70) * ss((x - 780) / 50); return ok([['earN', n], ['earF', f], ['head', 1 - n - f]]); },
  eyeL: 'eyeL', eyeR: 'eyeR', mouth: 'mouth', ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'head'])),
};
// 尾巴像火一樣飄，越尖飄得越大；dis＝散掉的程度（往上拉、左右晃開）
const diss = (x, y, ch) => { const d = ch.dis || 0; if (!d) return [x, y]; const k = cl((1310 - y) / 1150, 0, 1), p = ch.wph || 0; return [x + (Math.sin(y * .018 + p * 2) * 80 + Math.sin(y * .05 + p) * 34) * d - k * 110 * d, y - d * (k * 330 + k * k * 260 + Math.sin(x * .028 + p) * 44)]; };
const flow = (f, a, b) => (x, y, ch) => { const k = f(x, y) * (ch.wave ?? 1), q = ch.wph || 0; return diss(x + (Math.sin(y * .016 + q) + Math.sin(y * .031 - q * 1.3) * .5) * k * a, y + Math.cos(x * .015 + q * .9) * k * b, ch); };
export const WARP = { tail: flow((x, y) => cl(Math.hypot(x - 240, y - 780) / 560, 0, 1) ** 1.3, 18, 11), mane: flow((x, y) => cl((600 - x) / 240, 0, 1) ** 1.3 * cl((800 - y) / 100, 0, 1), 8, 12) };
for (const n of Object.keys(SKIN)) WARP[n] = WARP[n] || diss;
const tl = (w, wind, max) => ({ w, z: .3, g: .03, v: .0001, vy: .0001, max, wind });
export const SPRING = { tail1: tl(9, .02, .2), tail2: tl(8, .04, .26), tail3: tl(7, .06, .3), mane: tl(10, .02, .12), earN: { w: 14, z: .24, g: 0, v: .0001, vy: -.0002, max: .14, wind: .01 }, earF: { w: 15, z: .24, g: 0, v: .0001, vy: .0002, max: .14, wind: .01 } };
export const BLEND = { attack: .06, hurt: .05, run: .1, idle: .18, cast: .14, down: .1 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
const ground = plant(BONES, [['bn2', 60, 1290], ['bn2', 130, 1302], ['bn2', 205, 1270], ['bf2', 330, 1262], ['bf2', 440, 1255], ['fn2', 490, 1300], ['fn2', 570, 1322], ['fn2', 655, 1290], ['ff2', 770, 1280], ['ff2', 830, 1296], ['ff2', 912, 1270], ['body', 400, 1020], ['chest', 640, 1068]], 1300), LEG = ['bn', 'bf', 'fn', 'ff'];
export function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  if (!actor.wispMat) { actor.wispMat = 1; actor.mat.alphaTest = .03; actor.mat.color.set('#a9c4f0'); actor.mat.emissiveIntensity = .3; /* 毛色很淡，場景燈一照就發白，先壓深一點 */ actor.mat.polygonOffset = true; actor.mat.polygonOffsetUnits = -(actor.seed % 9 | 0) * 6; }
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.8); f.eyes = 'open'; f.mouth = 'rest'; f.sweat = false; let leg = null;
  const op = actor.opacity ?? 1; actor.opMax = Math.max(op, actor.opMax || .6); p.dis = cl(1.05 - op / actor.opMax, 0, 1) * .9; // 變淡的時候散成霧
  Object.assign(p, { 'body.sy': 1 + br * .01, 'head.r': Math.sin(clock * 1.3) * .02, 'chest.y': br * 3, wph: clock * 2.6, wave: 1 });
  const e = 1 + small * .1; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e;
  const mouth = k => { p['mouth.sy'] *= k; p['mouth.sx'] *= 1 + (k - 1) * .3; };
  switch (anim) {
    case 'walk': case 'run': { const R = anim === 'run', a = u * TAU, O = R ? [0, .55, Math.PI + .2, Math.PI + .75] : [0, Math.PI, Math.PI * .5, Math.PI * 1.5], A = R ? .62 : .26;
      LEG.forEach((n, i) => { const s = Math.sin(a + O[i]), c = Math.max(0, Math.cos(a + O[i])); w(n + '.r', -s * A); w(n + '2.r', c * (R ? .6 : .34)); w(n + '.y', -c * (R ? 24 : 12)); });
      if (R) { w('root.y', -26 - Math.sin(a) * 22); w('body.r', Math.cos(a) * .07 - .02); w('chest.r', -Math.cos(a) * .06); w('head.r', .06 - Math.cos(a - .5) * .05); p.wave = 1.5; p.wph = clock * 9; mouth(1.12); w('earN.r', -.14); w('earF.r', -.1); } else { w('body.y', -Math.abs(Math.cos(a)) * 8); w('head.r', Math.sin(a * 2) * .025); } break; }
    case 'attack': case 'shoot': { const k = seg(u, 0, 0, .28, -1, .5, 1, .74, .85, 1, 0), g = Math.max(0, k), c = Math.max(0, -k); // 往後一縮，撲上去，喀嚓一口
      w('body.x', k * 110); w('root.y', c * 30 - g * 90); w('body.r', c * .05 - g * .16); w('head.r', c * .12 + g * .06); w('head.x', g * 20);
      leg = [[.1 * c + .5 * g, 0], [.05 * c + .6 * g, -.1 * g], [-.2 * c - .66 * g, .1 * c + .4 * g], [-.1 * c - .85 * g, .4 * g]]; mouth(seg(u, 0, .9, .3, 1.15, .5, 1.42, .62, .7, 1, 1)); w('earN.r', -.14); w('earF.r', -.1); p.wave = 1.5; p.wph = clock * 6; break; }
    case 'cast': case 'cheer': case 'sing': case 'happy': { const k = seg(t, 0, 0, .1, -.2, .34, 1); // 仰頭長嚎
      w('head.r', -.52 * k + Math.sin(clock * 30) * .006 * k); w('head.x', -10 * k); w('head.y', 10 * k); w('body.r', -.05 * k); w('chest.y', -6 * k); leg = [[.05 * k, 0], [.05 * k, 0], [.05 * k, 0], [.05 * k, 0]]; if (k > .3) f.eyes = 'shut'; mouth(1.1 + Math.sin(clock * 9) * .05); w('earN.r', -.12 * k); w('earF.r', -.1 * k); p.wave = 1.7; p.wph = clock * 5; break; }
    case 'guard': w('body.y', 34); w('body.r', .04); w('head.r', .1 + Math.sin(clock * 26) * .006); w('head.y', 26); leg = [[-.2, .26], [-.12, .2], [.16, -.26], [.06, -.2]]; f.mouth = 'talk'; w('earN.r', -.16); w('earF.r', -.12); p.wave = 1.4; p.wph = clock * 5; break;
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('body.x', -60 * k); w('body.r', -.12 * k); w('head.r', -.14 * k); leg = [[.1, .1], [.16, .1], [-.36 * k, -.2 * k], [-.5 * k, -.2 * k]]; f.eyes = 'hurt'; f.mouth = 'shout'; w('earN.r', -.2 * k); w('earF.r', -.16 * k); p.wave = 2; p.wph = clock * 11; p.dis = Math.max(p.dis, .12 * k); break; }
    case 'jump': case 'fly': w('root.y', -60); w('body.r', -.14); leg = [[.5, -.1], [.62, -.2], [-.66, .3], [-.85, .4]]; mouth(1.15); p.wave = 1.5; p.wph = clock * 7; break;
    case 'down': case 'fall': case 'prone': case 'sit': case 'rest': case 'kneel': { const k = ss(t / .4), Q = anim !== 'sit' && anim !== 'rest'; w('body.y', 190 * k); leg = [[.55 * k, -.9 * k], [.7 * k, -.95 * k], [-1.05 * k, -.15 * k], [-1.0 * k, -.2 * k]]; w('body.r', Q ? .03 * k : 0); w('head.r', (Q ? .2 : .04) * k); w('head.y', (Q ? 40 : 6) * k); f.eyes = Q ? 'hurt' : 'shut'; f.mouth = Q ? 'hurt' : 'rest'; if (Q) p.dis = Math.max(p.dis, .06 * k); w('earN.r', -.16 * k); w('earF.r', -.12 * k); break; }
    case 'sad': w('head.r', .16); w('head.y', 24); w('earN.r', -.2); w('earF.r', -.16); f.eyes = 'shut'; f.mouth = 'hurt'; break;
    default: { const c = clock % 7; if (c > 4.4 && c < 5.6) { const k = Math.sin((c - 4.4) / 1.2 * Math.PI); w('fn.r', -.3 * k); w('fn2.r', .4 * k); w('head.r', .04 * k); } if (c > 1.2 && c < 1.5) w('earN.r', -.12); }
  }
  if (leg) LEG.forEach((n, i) => { w(n + '.r', leg[i][0]); w(n + '2.r', leg[i][1]); });
  ground(p); if (blink && f.eyes === 'open') f.eyes = 'shut';
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; return h; }
