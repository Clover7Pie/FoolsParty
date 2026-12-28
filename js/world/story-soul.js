// 繪本風的「靈魂出竅」：被嚇暈的人頭上飄出來的一小隻（原稿像素，尾巴尖 y=700，臉朝右）。
// 水滴形、歪歪的光圈、小翅膀，睡得很香，不知道自己已經飄走了。
import { fade } from './story-ghost.js';
const C = { m: '#deecff', l: '#fbfdff', s: '#b6d1f6', d: '#8aafe6', x: '#7898d6', k: '#48639c' }, NV = '#33406e', G = { m: '#ffd873', l: '#fff3bf', d: '#e0a03e', k: '#8a5f2c' };
const body = b => {
  b.shape('330,150 420,164 484,224 506,310 494,396 456,462 410,512 376,556 366,600 384,650 420,696! 350,690 304,652 290,596 280,540 244,492 196,440 166,366 164,290 196,212 256,164', C.m, { ink: 6, inkC: C.k });
  b.sh('160,300 190,360 240,440 300,510 330,580 340,640 420,698 340,694 296,650 280,550 200,450 160,370', C.s, .95, .2).sh('508,330 480,410 420,480 370,540 356,600 390,660 360,600 400,530 470,450 512,390', C.s, .8, .2).sh('166,340 200,420 262,494 292,560 280,570 240,500 180,430', C.d, .55, .1);
  b.soft(270, 240, 80, 70, C.l, 1).soft(360, 400, 90, 60, C.l, .8).ln(['300,520 326,560 330,620', '386,506 356,550 348,600'], 3.4, C.x, { alpha: .7 }); fade(b, 470, 700, .7);
};
const tuft = b => b.shape('316,160 296,124 304,92! 328,108 336,130! 344,100 372,86! 372,122 356,160', C.m, { ink: 5, inkC: C.k }).sh('316,160 300,120 306,96 326,130 340,160', C.s, .8, .1);
const wing = far => b => { const X = far ? x => 660 - x : x => x, P = a => a.split(' ').map(t => { const c = t.endsWith('!'), [u, v] = (c ? t.slice(0, -1) : t).split(','); return `${X(+u)},${v}${c ? '!' : ''}`; }).join(' '); b.shape(P('190,380 150,330 100,306 56,312! 70,334 48,344 40,364! 62,372 56,390 58,406! 92,408 104,424! 146,428 186,414'), far ? C.s : C.l, { ink: 5.4, inkC: C.k }).sh(P('190,390 150,400 100,396 60,384 58,408 104,426 150,430 190,416'), far ? C.d : C.s, .9, .2).ln([P('74,336 108,344 140,360'), P('62,374 100,378 136,384')], 3.2, C.x); };
const halo = b => { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2; p.push(`${(334 + Math.cos(a) * 96).toFixed(1)},${(52 + Math.sin(a) * 27).toFixed(1)}`); } const l = p.join(' '); b.cur = null; b.ln(l, 25, G.k, { free: true, taper: 0 }).ln(l, 15, G.m, { free: true, taper: 0 }).ln(p.slice(13, 25).join(' '), 6, G.l, { free: true, taper: 0 }).ln(p.slice(1, 11).join(' '), 5, G.d, { free: true, taper: 0 }); };
const hand = far => b => { const x = far ? 456 : 236; b.shape(`${x - 30},386 ${x - 26},372 ${x},366 ${x + 26},374 ${x + 32},396 ${x + 18},420 ${x - 4},426 ${x - 26},414`, far ? C.s : C.m, { ink: 5, inkC: C.k }).sh(`${x - 32},400 ${x},412 ${x + 32},398 ${x + 18},424 ${x - 6},430 ${x - 28},416`, C.s, .9, .1).ln([`${x - 6},424 ${x - 4},410`, `${x + 12},421 ${x + 12},408`], 3, C.x); };
const sleep = b => { b.ln('264,302 284,322 312,324 334,308', 10, NV, { free: true, taper: 0 }).ln('412,296 430,314 454,314 472,300', 9.5, NV, { free: true, taper: 0 }).ln(['268,312 256,322', '330,314 338,326', '470,304 480,314'], 4, NV, { free: true, taper: 3 }); b.cur = null; };
const peek = b => { sleep(b); b.a.clearRect(400, 270, 90, 70); b.b.clearRect(400, 270, 90, 70); b.shape('414,304 418,276 440,264 462,276 468,304 460,326 440,334 420,326', NV, { ink: 0 }).dot(434, 288, 9, '#ffffff').dot(450, 312, 5, '#ffffff').dot(440, 324, 11, '#7ab0ec', { ry: 5 }); };
const blush = b => { b.cur = null; b.soft(254, 356, 36, 22, '#ff9db4', 1).soft(474, 348, 30, 20, '#ff9db4', 1); };
const mouth = b => b.shape('356,344 376,336 396,344 400,366 386,384 366,384 352,366', '#8a4a72', { ink: 4.6, inkC: NV }).sh('356,372 376,364 396,370 386,386 366,386', '#f59ab0', 1, 0);
const smile = b => b.ln('346,350 364,364 388,364 406,348', 7, NV, { free: true, taper: 0 });
export const SIZE = [680, 720];
export const PARTS = [['wingF', [460, 298, 626, 438], wing(true)], ['tuft', [286, 78, 384, 172], tuft], ['body', [154, 140, 518, 706], body], ['wingN', [34, 298, 200, 438], wing(false)], ['blush', [214, 330, 508, 382], blush], ['sleep', [248, 288, 488, 334], sleep, 1.1], ['peek', [248, 258, 488, 340], peek, 1.1], ['mouth', [342, 328, 410, 392], mouth, 1.1], ['smile', [338, 338, 414, 374], smile], ['handF', [420, 358, 494, 432], hand(true)], ['handN', [200, 358, 274, 432], hand(false)], ['halo', [222, 8, 446, 96], halo]].map(([name, box, draw, s = 1]) => ({ name, box, draw, s }));
export const HIDE = ['peek', 'smile'], SCALE = .9, AW = 768, H = 690, W = 420, K = 1.08 / H, FOOT = [370, 700], VIEW = [-60, -70, 740, 770];
export const BONES = { root: [null, 370, 700], body: ['root', 330, 420], face: ['body', 360, 330], mouth: ['face', 376, 360], halo: ['body', 334, 150], tuft: ['body', 336, 160], wingN: ['body', 186, 396], wingF: ['body', 474, 396], handN: ['body', 236, 380], handF: ['body', 456, 380], tail: ['body', 340, 500] };
export const SKIN = { wingF: 'wingF', wingN: 'wingN', tuft: 'tuft', body: 'body', blush: 'face', sleep: 'face', peek: 'face', mouth: 'mouth', smile: 'mouth', handF: 'handF', handN: 'handN', halo: 'halo' };
export const WARP = { body: (x, y, ch, A) => { const t = Math.max(0, (y - 420) / 280); if (!t) return [x, y]; const q = Math.pow(t, 1.4); return [x + Math.sin((ch.wph || 0) - y * .012) * q * 40 + (A.spr.tail?.x || 0) * 260 * q, y]; } };
export const SPRING = { tail: { w: 9, z: .25, g: .3, v: .0003, max: .8, wind: .05, shear: 1 }, halo: { w: 10, z: .2, g: .3, v: -.0002, vy: .0002, max: .4, wind: .06 }, tuft: { w: 13, z: .16, g: 0, v: -.0002, max: .4, wind: .06 } };
export const BLEND = {};
export function pose(p, f, { anim, clock, small, actor }) {
  if (!actor.ghostMat) { actor.ghostMat = 1; actor.mat.alphaTest = .02; actor.u.uInk.value.set(.32, .42, .68); actor.u.uOut.value = 1.8; }
  const br = Math.sin(clock * 2.2), z = Math.sin(clock * 9), e = 1 + small * .2, c = clock % 6; f.peek = c > 3.4 && c < 4.8; f.smile = f.peek;
  Object.assign(p, { 'body.r': -.1 + Math.sin(clock * 1.4) * .08, 'body.sy': 1 + br * .03, 'body.sx': 1 - br * .025, 'halo.r': -.16 + Math.sin(clock * 1.7) * .06, 'halo.y': br * 7 - 4, 'wingN.r': .15 + z * .34, 'wingF.r': -.15 - z * .34, 'face.sx': e, 'face.sy': e, 'mouth.sx': 1 + br * .12, 'mouth.sy': 1 + br * .16, wph: clock * 3.6, 'handN.y': br * 5, 'handF.y': br * 5, 'handF.r': 0 });
  if (f.peek) { p['handF.y'] = -56; p['handF.x'] = 40 + Math.sin(clock * 12) * 12; } // 偷看一眼，揮揮手
  if (anim === 'hurt' || anim === 'run') p['body.r'] += .2;
}
export const show = f => ({ sleep: f.peek ? 1 : 0, peek: f.peek ? 0 : 1, mouth: f.smile ? 1 : 0, smile: f.smile ? 0 : 1 });
