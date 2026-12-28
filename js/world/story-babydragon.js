// 繪本風的小龍（照牠自己的圖 手繪繪本/小龍）：下山找打工。安全帽頭燈從角中間戴上去，紅條紋領帶、名牌、公事包，手裡舉著自己畫的履歷。外形在 story-babydragon-art.js
// 座標是原圖像素（1024×1536），腳底 y=1440，臉朝右
import { D } from './story-babydragon-art.js';
import { faces, parts, FACE_ALT, ss, plant } from './story-ink.js';
const F = faces({ L: [574, 416, 56, 52, .02], R: [680, 376, 32, 38, .1], M: [690, 524, 58, 40, -.06], lash: '#1d3532', lid: '#3d8a7a', in: '#7c2f35' });
// 打嗝的小煙圈；打噴嚏噴出來的小火
const puff = b => { for (const [x, y, r] of [[840, 470, 24], [866, 450, 30], [896, 470, 26], [870, 490, 24]]) b.dot(x, y, r, '#fff8ec', { free: true }); b.ln('820,484 818,454 842,440 862,420 892,430 906,450 924,470 910,496 880,508 846,502 820,484', 4.6, '#7a8a90', { free: true }); };
export const PARTS = parts(D, [['wingF'], ['tail'], ['wingN'], ['earF'], ['legF'], ['armF', { s: 1.1 }], ['body'], ['legN'], ['tie', { s: 1.05 }], ['case', { s: 1.05 }], ['armN'], ['face', { s: 1.1 }], ['eyeL', { s: 1.4 }], ['eyeR', { s: 1.4 }], ['mouth', { s: 1.3 }], ['FACES'], ['browL', { s: 1.3 }], ['browR', { s: 1.3 }], ['earN'], ['helmet', { s: 1.05 }], ['puff', { box: [808, 408, 936, 518], draw: puff, s: .8 }]], F);
export const HIDE = [...FACE_ALT, 'puff'], SCALE = .8, AW = 2048, H = 1325, W = 860, K = 1.577 / H, FOOT = [560, 1440], VIEW = [-420, -300, 1500, 1640];
export const BONES = {
  root: [null, 560, 1440], body: ['root', 590, 1240], chest: ['body', 590, 960], head: ['chest', 560, 650], helm: ['head', 510, 330], earN: ['head', 415, 500], earF: ['head', 730, 400], eyeL: ['head', 574, 416], eyeR: ['head', 680, 376], browL: ['head', 545, 345], browR: ['head', 668, 312], mouth: ['head', 690, 524], puff: ['head', 800, 470],
  wing: ['chest', 420, 730], wingF: ['chest', 660, 700], tail1: ['body', 380, 990], tail2: ['tail1', 120, 910], tail3: ['tail2', 48, 770], tie: ['chest', 612, 690], tie2: ['tie', 672, 850],
  armN: ['chest', 446, 750], elN: ['armN', 425, 850], case: ['elN', 248, 985], armF: ['chest', 742, 770], hipN: ['body', 440, 1190], ftN: ['hipN', 350, 1330], hipF: ['body', 750, 1170], ftF: ['hipF', 680, 1330],
};
const ok = L => L.filter(q => q[1] > .01);
export const SKIN = {
  wingF: 'wingF', wingN: 'wing', tail: { b: ['tail1', 'tail2', 'tail3'], end: [110, 650], k: .8 }, earF: 'earF', earN: 'earN', helmet: 'helm', case: 'case', armF: 'armF', puff: 'puff', tie: { b: ['tie', 'tie2'], end: [705, 1030], k: .7 },
  body: (x, y) => { const h = ss((672 - y) / 34), k = ss((1130 - y) / 220) * (1 - h); return ok([['head', h * .6], ['chest', k + h * .4], ['body', 1 - k - h]]); },
  armN: (x, y) => { const s = ss((y - 690) / 70), q = ss((y - 790 + (430 - x) * .5) / 80); return ok([['chest', 1 - s], ['armN', s * (1 - q)], ['elN', s * q]]); },
  legN: (x, y) => { const s = ss((y - 1105) / 110), q = ss((y - 1290) / 80); return ok([['body', 1 - s], ['hipN', s * (1 - q)], ['ftN', s * q]]); }, legF: (x, y) => { const s = ss((y - 1050) / 130), q = ss((y - 1290) / 80); return ok([['body', 1 - s], ['hipF', s * (1 - q)], ['ftF', s * q]]); },
  face: 'head', eyeL: 'eyeL', eyeR: 'eyeR', browL: 'browL', browR: 'browR', mouth: 'mouth', ...Object.fromEntries(FACE_ALT.map(n => [n, n[0] === 'm' ? 'mouth' : 'head'])),
};
export const WARP = {};
const sp = (w, wind, max, g = .06, v = .0002) => ({ w, z: .22, g, v, vy: .0002, max, wind }), TAU = Math.PI * 2;
export const SPRING = { tail1: sp(9, .02, .22), tail2: sp(8.5, .03, .32), tail3: sp(8, .06, .45), tie: sp(11, .015, .5, .8, .00012), tie2: sp(10, .04, .5, .1), helm: { w: 13, z: .16, g: .05, v: .00005, vy: .0001, max: .11 }, earN: sp(13, .03, .45), earF: sp(13, .03, .4), case: sp(9, .02, .5, .95, .00012) };
export const BLEND = { attack: .07, hurt: .05, run: .1, idle: .18, fly: .12, down: .1, happy: .1 };
const ground = plant(BONES, [['ftN', 255, 1395], ['ftN', 340, 1450], ['ftN', 475, 1432], ['ftF', 635, 1400], ['ftF', 780, 1432], ['ftF', 870, 1412], ['body', 440, 1300], ['body', 560, 1290], ['body', 700, 1240], ['case', 160, 1240], ['case', 390, 1290], ['wing', 250, 640], ['wing', 200, 720], ['helm', 330, 330]], 1426);
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return k[i + 1] + (k[i + 3] - k[i + 1]) * ss((u - k[i]) / (k[i + 2] - k[i] || 1)); return k[k.length - 1]; };
export function pose(p, f, { anim, u, t, clock, small, blink }) {
  const w = (n, v) => { p[n] = (p[n] || 0) + v; }, br = Math.sin(clock * 2.6); Object.assign(f, { eyes: 'open', mouth: 'rest', brow: 0, browA: 0, puff: false, sweat: false });
  Object.assign(p, { 'chest.sy': 1 + br * .008, 'chest.y': -br * 2, 'head.y': br * 2, 'head.r': Math.sin(clock * 1.3) * .025, 'wing.r': Math.sin(clock * 2.6) * .06, 'wingF.r': -Math.sin(clock * 2.6) * .06, 'armF.r': Math.sin(clock * 1.7) * .03, 'puff.sx': .01, 'puff.sy': .01 }); const e = 1 + small * .12; for (const n of ['eyeL', 'eyeR']) p[n + '.sx'] = p[n + '.sy'] = e;
  const flap = (q, a, b2 = .2) => { p['wing.r'] = b2 + Math.sin(clock * q) * a; p['wing.sx'] = p['wing.sy'] = 1.18; p['wingF.r'] = -b2 - Math.sin(clock * q) * a; p['wingF.sx'] = p['wingF.sy'] = 1.35; };
  const leg = (n, r, y, ft = 0) => { w('hip' + n + '.r', r); w('hip' + n + '.y', y); w('ft' + n + '.r', ft); };
  switch (anim) {
    case 'walk': case 'run': case 'panic': { const a = u * TAU, R = anim !== 'walk', bob = Math.abs(Math.cos(a)) * (R ? 34 : 16); for (const [n, o] of [['N', 0], ['F', Math.PI]]) { const s = Math.sin(a + o), c = Math.max(0, Math.cos(a + o)); leg(n, -s * (R ? .52 : .32), bob * .7 - c * (R ? 60 : 34), s * (R ? .26 : .18) + c * (R ? .3 : .16)); } w('body.r', (R ? .1 : .03) + Math.sin(a) * .045); w('body.y', -bob); w('head.r', -(R ? .07 : .02) - Math.sin(a) * .04); w('armN.r', Math.sin(a) * .16); w('elN.r', Math.sin(a) * .1); w('armF.r', R ? .08 + Math.sin(a) * .12 : Math.sin(a) * .06); if (R) { flap(18, .28); f.mouth = 'shout'; } if (anim === 'panic') { f.eyes = 'hurt'; f.sweat = true; } break; }
    case 'fly': case 'jump': { flap(20, .45, .25); w('root.y', -30); w('body.r', .08); leg('N', .3, -10, .5); leg('F', .2, -10, .5); w('armF.r', -.22); f.mouth = 'shout'; f.eyes = 'happy'; break; }
    case 'attack': case 'shoot': { // 深呼吸 → 不小心打了一個帶火的噴嚏，自己往後彈
      const k = seg(u, 0, 0, .34, -1, .5, 1, .74, .8, 1, 0), g = Math.max(0, k), c = Math.max(0, -k); w('chest.r', -c * .11 + g * .15); p['chest.sx'] = 1 + c * .06; w('head.r', -c * .2 + g * .14); w('head.x', g * 22); w('body.x', -g * 20); f.eyes = c > .2 || g > .2 ? (g > .2 ? 'hurt' : 'shut') : 'open'; f.mouth = g > .15 ? 'shout' : c > .3 ? 'talk' : 'rest'; w('armF.r', -.26 * c + .16 * g); leg('F', -.36 * g, -20 * g, .2 * g); w('helm.r', .12 * g); w('helm.y', -24 * g); flap(16, .2 * Math.abs(k), .25 * g); w('tail2.r', -.2 * g); break; }
    case 'cast': case 'cheer': case 'happy': case 'sing': { const q = Math.sin(clock * 8), h = Math.abs(q), big = anim === 'cheer' ? 1 : .6; w('root.y', -h * 66 * big); leg('N', .2 * h * big, 0, .3 * h * big); leg('F', -.16 * h * big, 0, .3 * h * big); w('armF.r', -.12 + q * .14); w('armN.r', .16 * h * big); w('head.r', q * .05); w('helm.y', -h * 12 * big); flap(18, .3 * big, .2); f.eyes = 'happy'; f.mouth = 'shout'; w('tail1.r', q * .08); w('tail3.r', q * .2); break; }
    case 'give': case 'point': { const k = seg(t, 0, 0, .2, 1); w('chest.r', .15 * k); w('head.r', .12 * k); w('armF.r', .06 * k); w('armF.x', 26 * k); f.eyes = 'shut'; break; }
    case 'guard': { w('body.y', br * 3); w('armF.r', .08 + Math.sin(clock * 24) * .015); w('head.r', .06); f.brow = -8; f.browA = -.2; f.mouth = 'hurt'; break; }
    case 'hurt': case 'shock': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('body.x', -40 * k); w('body.r', -.12 * k); w('head.r', -.14 * k); f.eyes = anim === 'hurt' ? 'hurt' : 'open'; f.mouth = anim === 'hurt' ? 'hurt' : 'shout'; f.brow = -10; f.browA = -.2; f.sweat = true; w('armF.r', -.26 * k); w('armN.r', .26 * k); leg('F', -.3 * k, -14 * k, .1); leg('N', .12 * k, 0, 0); w('helm.y', -30 * k); w('helm.r', -.1 * k); flap(20, .2 * k, .25 * k); break; }
    case 'down': case 'fall': case 'prone': { const k = ss(t / .34); w('root.r', -1.35 * k); w('root.y', -215 * k - Math.sin(k * Math.PI) * 40); w('root.x', 420 * k); f.eyes = 'hurt'; f.mouth = 'hurt'; w('armF.r', -.3 * k); w('armN.r', -.75 * k); w('elN.r', -.3 * k); p['tail1.sx'] = p['tail1.sy'] = 1 - .98 * k; w('wing.r', .9 * k); p['wing.sx'] = p['wing.sy'] = 1 - .25 * k; leg('N', -.2 * k, 0, 0); leg('F', -.5 * k, 0, 0); break; }
    case 'sit': case 'rest': case 'kneel': w('body.y', 146); leg('N', -1.3, -44, .05); leg('F', -1.3, -40, .05); w('chest.r', .04); w('head.r', .1); w('armN.r', .34); w('elN.r', .4); f.eyes = 'shut'; f.brow = -6; f.browA = -.2; f.mouth = anim === 'sit' ? 'rest' : 'hurt'; break;
    case 'sad': w('head.r', .16); w('head.y', 14); w('chest.r', .05); w('armF.r', .3); w('earN.r', .3); w('earF.r', .2); f.eyes = 'shut'; f.mouth = 'hurt'; f.brow = -8; f.browA = -.26; w('tail3.r', .3); break;
    default: { const c = clock % 7; if (c > 2 && c < 3.6) { const k = Math.sin((c - 2) / 1.6 * Math.PI); w('armF.r', (-.13 + Math.sin(c * 14) * .03) * k); w('head.r', -.04 * k); f.brow = -7 * k; if (k > .4) f.mouth = 'shout'; } if (c > 5 && c < 6) { const k = c - 5, z = Math.sin(k * Math.PI); f.puff = true; p['puff.sx'] = p['puff.sy'] = Math.max(.01, z); p['puff.x'] = k * 30; p['puff.y'] = -k * 26; if (k < .6) f.eyes = 'shut'; } } // 舉高履歷給大家看；打一個小煙嗝
  }
  ground(p); if (blink && f.eyes === 'open') f.eyes = 'shut'; w('browL.y', f.brow); w('browR.y', f.brow * .5); w('browL.r', f.browA); w('browR.r', -f.browA * .6);
}
export function show(f) { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; h.puff = f.puff ? 0 : 1; return h; }
