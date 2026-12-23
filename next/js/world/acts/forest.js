// 迷霧森林的小劇場：會咬人的猜謎門、濃霧裡繞圈圈、八卦蘑菇、映出帥臉的泉水、會排隊的咒文石碑
// （幻影狼和大史萊姆是戰鬥，在 battle.js）
import * as THREE from 'three';
import { ease, rand, pick } from './stage.js';
import { BIG, OK, NG, BAD, good, at, mid, enterHeroes, seq, cheer, sweat, launch, sit, coinsTo, coinsPop, getItem, pile, hurt } from './common.js';

const live = S => S.H.filter(h => !h.gone), TAU = Math.PI * 2;
const by = (hs, ...t) => hs.filter(h => t.includes(h.tier));

// ---------- 自己畫的小圖（舞台專用，不用讀檔） ----------
const INK = '#5a3a2c';
const el = (g, x, y, a, b, c, r = 0, ink = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fillStyle = c; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
const poly = (g, P, c, ink = 4) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.lineJoin = 'round'; g.stroke(); } };
const line = (g, P, c, w) => { g.beginPath(); g.moveTo(P[0], P[1]); if (P.length > 4) g.quadraticCurveTo(P[2], P[3], P[4], P[5]); else g.lineTo(P[2], P[3]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
const leaf = (g, x, y, l, w, r, c = '#6fae4c', d = '#477f35') => { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -w, l, 0); g.quadraticCurveTo(l * .5, w, 0, 0); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 3.5; g.stroke(); line(g, [l * .1, 0, l * .85, 0], d, 3); g.restore(); };
const bloom = (g, x, y, r, c, d, core, n = 6, face = false) => { for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * TAU + .3 - Math.PI / 2; const u = x + Math.cos(a) * r * .62, v = y + Math.sin(a) * r * .62; if (!k) el(g, u, v, r * .46, r * .34, INK, a); else { el(g, u, v, r * .46 - 3.5, r * .34 - 3.5, c, a); el(g, x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42, r * .2, r * .12, d, a); } } el(g, x, y, r * .32, r * .3, core, 0, 3.5); el(g, x - r * .1, y - r * .12, r * .1, r * .07, '#fff6c8'); if (face) { line(g, [x - r * .14, y - r * .04, x - r * .14, y + r * .05], INK, 4); line(g, [x + r * .14, y - r * .04, x + r * .14, y + r * .05], INK, 4); line(g, [x - r * .1, y + r * .13, x, y + r * .2, x + r * .1, y + r * .13], INK, 3.5); } };
const FC = [['#f08cb4', '#d45a8c', '#f6c94c'], ['#fff4e2', '#e8c8a8', '#f0b03c'], ['#a894f0', '#7a62cc', '#ffe07a'], ['#ffb45a', '#e8823a', '#8a4a2c']];
const flower = k => g => { line(g, [64, 158, 56 + k * 5, 110, 64, 62], INK, 11); line(g, [64, 158, 56 + k * 5, 110, 64, 62], '#5f9c44', 6); leaf(g, 62, 122, 40, 13, -.5); leaf(g, 62, 134, 38, 12, Math.PI + .5); bloom(g, 64, 50, 44, ...FC[k], 6); };
const ART = {
  f0: [128, 160, flower(0)], f1: [128, 160, flower(1)], f2: [128, 160, flower(2)], f3: [128, 160, flower(3)],
  // 長在頭上的那朵：有臉，很得意
  curse: [160, 176, g => { line(g, [80, 174, 66, 140, 80, 88], INK, 13); line(g, [80, 174, 66, 140, 80, 88], '#5f9c44', 7); leaf(g, 74, 142, 50, 16, -.5); leaf(g, 72, 150, 48, 15, Math.PI + .45); bloom(g, 80, 62, 58, '#c48cf4', '#8c54cc', '#ffd76a', 7, true); }],
  // 指得亂七八糟的路牌
  sign: [220, 260, g => { poly(g, [[100, 20], [122, 18], [126, 254], [96, 256]], '#8a6446'); poly(g, [[102, 24], [110, 22], [110, 250], [100, 252]], '#a88060', 0); const b = (y, r, d, c) => { g.save(); g.translate(110, y); g.rotate(r); g.scale(d, 1); poly(g, [[-46, -19], [62, -20], [90, 0], [62, 20], [-46, 18]], c); line(g, [-34, -8, 54, -9], '#d8b484', 4); line(g, [-28, 6, 8, 5], '#7a563c', 4); line(g, [22, 6, 56, 5], '#7a563c', 4); g.restore(); }; b(54, -.14, 1, '#bf9262'); b(104, .1, -1, '#b0845a'); b(154, .34, 1, '#c89c6c'); for (const [x, y] of [[104, 252], [92, 254], [124, 253]]) el(g, x, y - 4, 13, 9, '#6fae4c', 0, 3); }],
  // 一籃野莓
  berry: [150, 140, g => { leaf(g, 70, 50, 62, 18, -.6); leaf(g, 76, 50, 58, 16, Math.PI + .5); for (const [x, y, c, d] of [[46, 58, '#d8405a', '#f48a94'], [78, 46, '#6a4cc0', '#a48cf0'], [108, 58, '#d8405a', '#f48a94'], [62, 74, '#6a4cc0', '#a48cf0'], [94, 74, '#e4506a', '#ffa0a4']]) { el(g, x, y, 19, 19, c, 0, 4); el(g, x - 6, y - 7, 6, 4.5, d); el(g, x + 5, y + 5, 2.4, 2.4, d); el(g, x - 3, y + 7, 2, 2, d); } poly(g, [[22, 78], [130, 78], [116, 130], [36, 130]], '#b98a52'); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) poly(g, [[32 + i * 15, 84 + j * 15], [46 + i * 15, 84 + j * 15], [46 + i * 15, 96 + j * 15], [32 + i * 15, 96 + j * 15]], '#dcb074', 0); poly(g, [[16, 70], [136, 70], [134, 84], [18, 84]], '#d2a066'); }],
  moon: [128, 128, g => { g.beginPath(); g.arc(64, 64, 50, .6, 5.1); g.quadraticCurveTo(48, 58, 64 + 50 * Math.cos(.6), 64 + 50 * Math.sin(.6)); g.fillStyle = '#ffeeb0'; g.fill(); g.strokeStyle = '#9a7a4c'; g.lineWidth = 5; g.stroke(); el(g, 34, 66, 6, 8, '#eccf86'); el(g, 52, 92, 8, 5, '#eccf86'); line(g, [30, 46, 36, 50, 42, 46], '#9a7a4c', 4); }],
  sun: [160, 160, g => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; poly(g, [[80 + Math.cos(a - .16) * 48, 80 + Math.sin(a - .16) * 48], [80 + Math.cos(a) * 74, 80 + Math.sin(a) * 74], [80 + Math.cos(a + .16) * 48, 80 + Math.sin(a + .16) * 48]], '#ffb03c', 4); } el(g, 80, 80, 46, 46, '#ffd65c', 0, 5); el(g, 66, 62, 14, 9, '#fff2b0', -.5); line(g, [62, 78, 62, 86], INK, 6); line(g, [98, 78, 98, 86], INK, 6); line(g, [66, 98, 80, 110, 94, 98], INK, 5); el(g, 50, 96, 8, 5, '#ff9a5c'); el(g, 110, 96, 8, 5, '#ff9a5c'); }],
  // 睡覺的鼻涕泡
  snot: [96, 96, g => { el(g, 48, 48, 42, 42, 'rgba(176,222,250,.72)', 0, 0); g.strokeStyle = '#5a86a8'; g.lineWidth = 5; g.beginPath(); g.arc(48, 48, 42, 0, TAU); g.stroke(); el(g, 34, 32, 11, 7, 'rgba(255,255,255,.95)', -.6); el(g, 64, 66, 5, 4, 'rgba(255,255,255,.7)'); }],
  // 想晚餐的泡泡（裡面再放一塊肉）
  think: [200, 170, g => { const B = [[60, 66, 42], [104, 52, 46], [146, 74, 38], [116, 96, 44], [70, 96, 38]]; for (const [x, y, r] of B) el(g, x, y, r + 5, r + 5, '#6a5a5c'); for (const [x, y, r] of B) el(g, x, y, r, r, '#fffaf0'); el(g, 52, 146, 11, 9, '#fffaf0', 0, 4); el(g, 34, 162, 6, 5, '#fffaf0', 0, 3); }],
  // 水做的鏡子：一圈銀色的浪花框，裡面是深藍綠的水面
  mirror: [170, 230, g => { el(g, 85, 116, 80, 110, '#4a7f96'); el(g, 85, 116, 75, 105, '#d8f8fb'); el(g, 85, 116, 63, 92, '#5aa0b4'); const q = g.createLinearGradient(0, 30, 0, 210); q.addColorStop(0, '#2f8ea6'); q.addColorStop(.6, '#54c2cc'); q.addColorStop(1, '#a4ece2'); g.fillStyle = q; g.beginPath(); g.ellipse(85, 116, 59, 88, 0, 0, TAU); g.fill(); g.save(); g.clip(); for (let i = 0; i < 4; i++) line(g, [20, 176 + i * 11, 85, 168 + i * 13, 150, 178 + i * 10], 'rgba(240,255,255,.5)', 3); poly(g, [[36, 40], [66, 26], [40, 130], [18, 140]], 'rgba(255,255,255,.22)', 0); g.restore(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; el(g, 85 + Math.cos(a) * 73, 116 + Math.sin(a) * 102, 6 + i % 3 * 2, 6 + i % 3 * 2, '#ffffff', 0, 0); } el(g, 85, 11, 11, 10, '#8ff0ff', 0, 3.5); el(g, 81, 8, 4, 3, '#ffffff'); }],
  // 軟軟的光暈
  halo: [128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.55)'); q.addColorStop(.6, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }],
  r0: [64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(34, 32, 20, .8, 5.5); g.stroke(); el(g, 40, 32, 5, 5, '#fff'); }], r1: [64, 64, g => { line(g, [32, 58, 32, 28], '#fff', 7); line(g, [32, 36, 12, 30, 12, 10], '#fff', 7); line(g, [32, 36, 52, 30, 52, 10], '#fff', 7); }], r2: [64, 64, g => { line(g, [8, 22, 20, 6, 34, 22], '#fff', 7); line(g, [34, 22, 46, 38, 58, 20], '#fff', 7); line(g, [8, 48, 20, 32, 34, 48], '#fff', 7); line(g, [34, 48, 46, 62, 58, 46], '#fff', 7); }], r3: [64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.ellipse(32, 32, 26, 15, 0, 0, TAU); g.stroke(); el(g, 32, 32, 7, 7, '#fff'); }],
  // 摀耳朵的毛球（左右各一顆）
  muff: [64, 64, g => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; el(g, 32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 10, 10, INK); } for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; el(g, 32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 7, 7, '#ffd0dc'); } el(g, 32, 32, 19, 19, '#ffe6ea'); el(g, 26, 25, 7, 5, '#ffffff', -.5); }],
  fog: [256, 128, g => { for (let i = 0; i < 26; i++) { const x = 60 + (i * 53 % 137), y = 48 + (i * 37 % 33), r = 24 + (i * 29 % 23), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.26)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); } }],
};
const CV = new Map(); const canvas = k => { let c = CV.get(k); if (!c) { const [w, h, f] = ART[k]; c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); CV.set(k, c); } return c; };
const GEO = (w, h, mid0) => { const g = new THREE.PlaneGeometry(w, h); if (!mid0) g.translate(0, h / 2, 0); return g; };
// 一片小圖：h 是高度；底邊在 (x, y, z)。k 是亮度（暗的地方要壓下來）；可以拿給 S.carry 用
export function pic(S, name, h, x = 0, y = 0, z = 0, { k = .86, mid0 = false, front = false, solid = false } = {}) {
  const c = canvas(name), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(GEO(h * c.width / c.height, h, mid0), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: !front, fog: false, color: new THREE.Color(k, k, k) })); m.position.set(x, y, z); m.renderOrder = solid ? 0 : 8; m.material.forceSinglePass = true; if (solid) { m.material.depthWrite = true; m.material.alphaTest = .45; } S.own(m);
  return { root: m, m, mat: m.material, get dead() { return S.dead || !m.parent; }, set opacity(v) { m.material.opacity = v; m.visible = v > .01; }, get opacity() { return m.material.opacity; }, kill() { m.removeFromParent(); } };
}
// 滾來滾去的濃霧：S.fog（0～1）是現在多濃，自己慢慢跟上
function fogBank(S, n = 12, col = '#d4e6de') {
  S.fog = 0; let f = 0; const L = Array.from({ length: n }, (_, i) => { const p = pic(S, 'fog', rand(2.6, 3.8), rand(-7, 7), 0, i % 3 === 0 ? 1.4 : i % 3 === 1 ? -1 : -1.7, { mid0: true, front: i % 3 === 0 }); p.mat.color.set(col); p.m.scale.x = rand(1.5, 2.1); p.v = rand(.5, 1.1) * (i % 2 ? 1 : -1); p.y = [.1, 1, 1.5][i % 3]; p.w = [.5, 1.1, 1][i % 3]; p.ph = rand(0, 6); p.m.renderOrder = 9; p.opacity = 0; return p; });
  S.loop((dt, t) => { f += (S.fog - f) * Math.min(1, dt * 3.2); for (const p of L) { const q = p.m.position; q.x += p.v * dt * (1 + (S.gust || 0) * 7); if (q.x > 8.5) q.x -= 17; if (q.x < -8.5) q.x += 17; q.y = p.y + Math.sin(t * .8 + p.ph) * .16; p.opacity = f * p.w * (.72 + Math.sin(t * .9 + p.ph) * .14) * Math.min(1, (8.5 - Math.abs(q.x)) * .5); } S.gust = Math.max(0, (S.gust || 0) - dt * 1.4); });
}
// 光暈：一閃就淡掉（特效的 glow 是像素格，放大在柔和的場景裡會變成一塊一塊）
function halo(S, p, size, col, { dur = .8, a = .6 } = {}) { if (S.skipping) return; const q = pic(S, 'halo', size, p.x, p.y, p.z || 0, { mid0: true }); q.mat.blending = THREE.AdditiveBlending; q.mat.color.set(col); q.m.renderOrder = 6; q.opacity = 0; S.tween(dur, k => { q.opacity = a * Math.min(1, k * 7) * (1 - k) ** .7; q.m.scale.setScalar(.8 + k * .3); }).then(() => q.kill()); }
// 柔和的光柱（特效的 beam 太亮，會把人整個蓋掉）
const ray = (S, x, y, z, w, col, { dur = 1, k = .4, h = 8, rot = 0 } = {}) => S.fx.quad('beam', { x, y: y + h / 2, z }, w, h, dur, { col, core: col, k, kc: k * 1.5, G: 40, rot });
// 霧散開，幾道陽光斜斜照下來
const rays = (S, x) => { halo(S, { x, y: 2, z: -1.9 }, 9, '#fff0b0', { dur: 1.8, a: .42 }); [-2.3, -.9, .5, 2].forEach((d, i) => S.wait(i * .08).then(() => { ray(S, x + d, -.2, -1.8, [1.5, .9, 1.8, 1.1][i], '#ffe9a0', { dur: 1.8, k: .34, rot: -.2 }); })); };
// 發光的小點：每一格都補一顆短命的粒子，看起來像一直亮著
const dot = (S, p, s, c = '#e4ff8a', c2 = '#fbffd8') => { S.fx.burst(p, 'up', 1, { col: c, each: () => ({ cell: 'soft', s: s * 2.6, life: .09, vy: 0, x: 0, z: 0, a: .75, grow: 1 }) }); S.fx.burst(p, 'up', 1, { col: c2, each: () => ({ cell: 'dot', s, life: .09, vy: 0, x: 0, z: 0, grow: 1 }) }); };
const pollen = (S, p, n, o = {}) => S.fx.burst(p, 'smoke', n, { col: ['#ffe45c', '#fff2a0', '#f4c23c'], ...o });

// ==================== 精靈的猜謎門 ====================
export const elfgate = {
  mark: 'plaza', sheets: ['door', 'elf'],
  async setup(S) {
    const d = S.d = S.npc('door', 2.2, -1.95, 'left'), big = d.story ? 1.3 : 1; d.root.scale.setScalar(big); d.play('idle'); S.mth = { x: 2.05, y: d.story ? 1.12 : 1, z: -1.72 }; S.hd = d.story ? .95 : 1.2; // S.hd：頭頂的符號要再高多少（門放大了）
    await enterHeroes(S); const f = live(S)[0]; if (f) { f.a.play('point'); S.hop(f.a, .1, .16); } S.sfx('door'); d.play('knock', { speed: 1.4 }); S.shakeA(d, .05, .3); await S.wait(.34);
    d.play('talk'); S.squash(d, .07, .3); S.shake(.08); S.bubble(d, 'q', 0, { up: S.hd - 1.25, dx: -1.2 }); live(S).forEach((h, i) => { h.a.play('shock'); S.bubble(h.a, 'ex', .6); S.wait(.55 + i * .08).then(() => { if (!S.phase) { h.a.play('idle'); S.bubble(h.a, 'dots', 1.2); } }); }); await S.wait(.3);
    S.every(1.6, 2.8, () => { if (S.phase) return; if (Math.random() < .5) { d.play(pick(['talk', 'talk', 'think'])); S.squash(d, .04, .3); } else { const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['q', 'dots']), 1.1); h.a.face(pick(['left', 'right', 'down'])); } } });
  },
  // 想答案：大家走來走去，門瞇著眼等
  async roll(S) { S.phase = 1; S.cam({ zoom: .92, x: .2 }, 2); S.d.play('think'); S.d.bub?.end(); S.bubble(S.d, 'dots', 0, { up: S.hd - 1.25, dx: -1.2 }); live(S).forEach((h, i) => { h.a.play('walk', { loop: true, speed: .9 }); S.bubble(h.a, 'dots', 0); let f = 0; h.lk = S.loop((dt, t) => { const v = Math.cos(t * 2.4 + i * 1.7), g = v > 0 ? 1 : -1; h.a.root.position.x = h.home.x + Math.sin(t * 2.4 + i * 1.7) * .26; if (g !== f) { f = g; h.a.face(g > 0 ? 'right' : 'left'); } }); }); },
  async result(S) {
    S.phase = 2; const d = S.d, hs = live(S), ng = by(hs, NG), bad = by(hs, BAD), ok = by(hs, OK), big = by(hs, BIG), q = [ng, bad, [...ok, ...big]].filter(l => l.length).length > 2 ? .6 : 1, M = S.mth;
    d.bub?.end(); hs.forEach(h => { h.lk?.(); h.lk = null; h.a.bub?.end(); h.a.root.position.x = h.home.x; h.a.face('right').play('idle'); }); S.cam({ zoom: .8, x: .45 }, 5);
    // 答錯：深吸一口氣，噴得滿臉花粉
    if (ng.length) {
      ng.forEach(h => { h.a.play('point'); S.bubble(h.a, 'q', .4); }); d.play('attack', { speed: 1.15 }); S.sfx('charge'); await S.wait(.36 * q); S.sfx(['whoosh_big', 'pop']); S.shake(.18); S.squash(d, .1, .3);
      for (let i = 0; i < 7; i++) { pollen(S, M, 9, { size: 1.15, each: () => ({ vx: rand(-11, -6.5), vy: rand(-1.4, .9), vz: rand(1.2, 3.4), drag: 1.5, life: rand(.55, .95), s: rand(.22, .5), grow: 2, x: 0, y: rand(-.1, .15) }) }); if (i === 2) hs.filter(h => !ng.includes(h)).forEach(h => h.a.play('kneel')); if (i === 3) ng.forEach(h => { hurt(S, h); h.a.setTint('#ffdf4a', .6); h.a.play('shock'); }); await S.wait(.045); }
      ng.forEach((h, i) => { const sneeze = async () => { if (h.a.dead) return; h.a.play('shock'); await S.tween(.3, k => { h.a.rot = .14 * k; }); h.a.play('hurt', { loop: true }); S.sfx('pop', { vol: .5 }); pollen(S, at(h.a, h.a.height * .62, .3), 7, { size: .7, each: () => ({ vx: rand(1, 3), vy: rand(-.3, .8), life: rand(.3, .6) }) }); await S.tween(.12, k => { h.a.rot = .14 - .4 * k; h.a.hop = Math.sin(k * Math.PI) * .16; }, ease.out); await S.tween(.2, k => { h.a.rot = -.26 * (1 - k); }); h.a.play('sad'); }; S.wait(.2 + i * .12).then(() => { sneeze(); S.every(1.3, 2, sneeze); }); }); await S.wait(bad.length || ok.length || big.length ? .14 : .92); if (!bad.length && !ok.length && !big.length) { d.play('laugh'); S.sfx('cheer_small'); }
    }
    // 大錯特錯：整個人被吞進去嚼一嚼，吐出來，錢留在門裡
    if (bad.length) {
      bad.forEach(h => { h.a.play('point'); S.bubble(h.a, 'q', .3); }); d.play('eat', { speed: 1.5 }); S.sfx('growl'); await S.wait(.26 * q); for (let i = 0; i < 5; i++) S.fx.burst({ x: M.x - 1.6 - i * .5, y: rand(.4, 1.6), z: -1 }, 'dust', 2, { col: '#fff6e0', each: () => ({ vx: rand(4, 7), vz: -1.5, vy: 0, life: .35 }) });
      await seq(S, bad, .1, async h => { const a = h.a, p = a.root.position, x0 = p.x, z0 = p.z; a.play('panic', { loop: true }); S.sfx('whoosh'); S.bubble(a, 'ex', .3); a.noShadow = true; await S.tween(.38 * q, k => { p.x = x0 + (M.x - x0) * k; p.z = z0 + (M.z - z0) * k; a.hop = (M.y - .5) * k + Math.sin(k * Math.PI) * .5; a.rot = -k * 1.4; a.sx = a.sy = 1 - k * .62; }, ease.in); a.opacity = 0; a.bub?.end(); });
      d.play('chew', { speed: 1.5 }); S.sfx('thud'); S.shake(.16); for (let i = 0; i < 3; i++) { S.squash(d, .07, .17); S.sfx('step'); S.fx.burst(M, 'coin', 2, { size: .8, vx: -.6 }); S.fx.burst({ ...M, x: M.x - .3 }, 'star', 2); await S.wait(.19 * q); }
      d.play('spitout', { speed: 1.5 }); await S.wait(.25 * q); S.sfx(['pop', 'whoosh_big']); S.shake(.22); S.fx.burst(M, 'water', 14, { vx: -3 });
      const out = seq(S, bad, .1, async (h, i) => { const a = h.a, x = h.home.x - .15, z = h.home.z; a.root.position.set(M.x, M.y - .5, M.z); a.hop = 0; a.rot = 0; a.opacity = 1; a.noShadow = false; S.tween(.25, k => { a.sx = a.sy = .4 + .6 * k; }); a.setTint('#a8e0c0', .4); await launch(S, h, x, z, { hgt: 1.1, d: .46, spin: 1 }); S.fx.burst(at(a, .3), 'water', 8); h.dz = S.dizzy(a); S.every(.7, 1.2, () => S.fx.burst(at(a, .35), 'water', 1, { pow: .4 })); void i; }); if (ok.length || big.length) await S.wait(.2); else await out;
      if (!ok.length && !big.length) { d.play('happy', { loop: true }); S.every(.7, 1.1, () => { S.fx.burst(M, 'coin', 1, { size: .8 }); S.sfx('coin', { vol: .4 }); }); }
    }
    // 答對：門不甘願地開；答得太好，門哭了，精靈出來送祝福
    const win = [...ok, ...big]; if (!win.length) { S.cam({}, 2); return; }
    win.forEach(h => { h.a.play('point'); S.bubble(h.a, 'idea', .5); }); S.sfx('turn'); await S.wait(.26 * q); win.forEach(h => S.bubble(h.a, 'ok', .7));
    if (big.length) { d.play('sad', { loop: true }); S.sfx(['aww', 'sparkle']); S.bubble(d, 'heart', 1, { up: S.hd - 1.25, dx: -1.2 }); const e1 = S.every(.05, .08, () => { for (const s of [-1, 1]) S.fx.burst({ x: 2.2 + s * .34, y: d.story ? 1.95 : 1.4, z: -1.7 }, 'water', 2, { size: 1.05, each: () => ({ vx: s * rand(.8, 2.6), vy: rand(1, 2.6), vz: rand(.3, 1) }) }); }); S.shakeA(d, .04, .7); await S.wait(.72 * q); e1(); }
    else { d.play('angry', { loop: true }); S.bubble(d, 'anger', .7, { up: S.hd - 1.25, dx: -1.2 }); S.shakeA(d, .05, .36); await S.wait(.36 * q); S.sfx('sigh'); S.fx.burst(M, 'smoke', 7, { size: .7, vx: -1.4 }); }
    d.play('open', { speed: 1.7 }); S.sfx(['door', 'slide_up']); await S.wait(.42 * q); halo(S, { x: 2.2, y: 1.4, z: -1.75 }, big.length ? 4.6 : 3.2, '#e8ffb0', { dur: 1, a: .7 }); S.fx.burst({ x: 2.2, y: .8, z: -1.6 }, big.length ? 'petal' : 'leaf', big.length ? 14 : 8, { each: () => ({ x: rand(-.5, .5), y: rand(0, 1.2), z: 0, vx: rand(-3, -.6), vy: rand(-.1, 1.1), vz: rand(.4, 1.4), life: rand(1.2, 2.4) }) });
    if (!big.length) { ok.forEach((h, i) => { coinsTo(S, { x: 2.2, y: 1, z: -1.5 }, h, 4); cheer(S, h, { d: i * .06 }); }); S.sfx('good'); await S.wait(.3); }
    else {
      const e = S.npc('elf', 2.2, -1.62, 'left'); e.opacity = 0; e.play('walk', { loop: true }); S.sfx('holy'); S.tween(.2, k => { e.opacity = k; }); await S.go(e, 1.35, -.35, { v: 5.2, anim: 'walk', end: null }); e.face('left').play('give', { loop: false }); S.fx.circle(at(e), 2, '#a0f0b0', { dur: 1 }); S.every(.12, .22, () => S.fx.burst({ x: rand(-4, 2.4), y: rand(2, 3.2), z: rand(-.8, .8) }, 'petal', 1, { each: () => ({ x: 0, y: 0, z: 0 }) }));
      win.forEach(h => S.fx.burst(at(h.a), 'up', 12, { col: ['#8cf0a0', '#e8ffd0'], over: .5 })); await Promise.all(big.map((h, i) => S.wait(i * .08).then(() => getItem(S, h, 'pot_green', at(e, 1, -.4), { glow: '#c0ffb0' })))); hs.forEach((h, i) => good(h.tier) && cheer(S, h, { big: h.tier === BIG, d: i * .05 })); e.play('happy', { loop: true });
    }
    S.cam({ x: .2 }, 2);
  },
};

// ==================== 在霧裡迷路 ====================
export const lost = {
  mark: 'field', sheets: ['elf'],
  async setup(S) {
    fogBank(S); S.fog = .35; S.sign = pic(S, 'sign', 2.05, 1.15, 0, -.35, { k: .8, solid: true }); await enterHeroes(S, { v: 4.6 }); S.fog = 1; S.gust = 1; S.sfx('whoosh_big'); live(S).forEach((h, i) => { h.a.play('shock'); S.bubble(h.a, 'ex', .6); S.wait(.5 + i * .1).then(() => { if (S.phase) return; h.a.play('idle'); h.a.face(i % 2 ? 'left' : 'right'); S.bubble(h.a, 'q', 1.2); }); }); await S.wait(.55);
    S.every(.8, 1.6, () => { if (S.phase) return; const h = pick(live(S)); if (!h) return; h.a.face(pick(['left', 'right'])); S.bubble(h.a, pick(['q', 'dots', 'sweat']), 1); if (Math.random() < .5) S.hop(h.a, .1, .18); });
  },
  // 一個牽一個，慢慢摸索
  async roll(S) { S.phase = 1; S.cam({ zoom: .94 }, 2); live(S).forEach((h, i) => { h.a.face('right').play('walk', { loop: true, speed: .7 }); S.bubble(h.a, 'dots', 0); h.lk = S.loop((dt, t) => { h.a.root.position.x = h.home.x + Math.sin(t * 1.6 - i * .5) * .16; }); }); S.every(.3, .6, () => S.phase === 1 && dot(S, { x: rand(1, 5), y: rand(.6, 2.2), z: -1.6 }, .12)); },
  async result(S, ev) {
    S.phase = 2; const hs = live(S), n = hs.length, g = ev.groupTier; hs.forEach(h => { h.lk?.(); h.a.bub?.end(); h.a.root.position.x = h.home.x; });
    if (g === OK) { // 螢火蟲帶路：霧往兩邊退，走進陽光裡
      S.cam({ zoom: .9, x: .5 }, 3); const F = Array.from({ length: 9 }, (_, i) => ({ ph: i * .7, r: rand(.25, .75), v: rand(2, 3.4) })); let cx = 4.6, cy = 1.4, sp = 1; S.loop((dt, t) => { F.forEach((f, i) => dot(S, { x: cx + Math.cos(t * f.v + f.ph) * f.r * (1.2 + sp) - i * .1 * sp, y: cy + Math.sin(t * f.v * 1.3 + f.ph) * f.r, z: .3 + Math.sin(t * f.v + f.ph) * .5 }, .11 + (i % 3) * .03)); });
      S.sfx('sparkle'); S.tween(.55, k => { cx = 4.6 - 5 * k; }, ease.io); await S.wait(.34); hs.forEach(h => { h.a.face('right').play('happy'); S.bubble(h.a, 'ex', .6); }); await S.wait(.3); S.tween(1.3, k => { cx = -.4 + 4.4 * k; cy = 1.4 + k * .3; }, ease.io); S.fog = .08; S.gust = .5; S.sfx('whoosh');
      halo(S, { x: 4.6, y: 1.8, z: -1 }, 6, '#fff0a8', { dur: 1.8, a: .55 }); await seq(S, hs, .1, h => S.go(h.a, h.home.x + 2.9, h.home.z * .8 + .25, { v: 2.75, anim: 'walk' })); sp = 1.8; cx = .6; rays(S, 1.2); hs.forEach((h, i) => cheer(S, h, { d: i * .06 })); coinsPop(S, { x: 1.6, y: .8, z: .3 }, 5); await S.wait(.3);
    } else if (g === BIG) { // 抄捷徑：鑽進霧裡，從前面的草叢蹦出來，手上全是野莓
      S.cam({ zoom: .92, x: .2 }, 5); const L = hs[0]; S.bubble(L.a, 'idea', .7); S.sfx('turn'); L.a.face('right').play('point'); S.hop(L.a, .2, .24); await S.wait(.4); S.sfx(['run', 'whoosh']); await seq(S, hs, .07, async h => { await S.go(h.a, 1.9, -1.1, { v: 10, end: null }); S.fx.burst(at(h.a, .3), 'leaf', 6); S.fx.burst(at(h.a, .3), 'smoke', 6, { col: '#d4e6de' }); h.a.opacity = 0; });
      S.sfx('step'); S.shake(.06); S.fog = 0; S.gust = 1.4; S.sfx('whoosh_big'); await S.wait(.26); S.cam({ zoom: .84 }, 5); rays(S, 0);
      await seq(S, hs, .11, async (h, i) => { const x = (i - (n - 1) / 2) * 1.25, a = h.a; a.root.position.set(x + .5, 0, 1); a.opacity = 1; a.face('left'); S.sfx('hop'); S.fx.burst(at(a, .2), 'leaf', 14); await S.arc(a, x, .35, { h: 1.1, d: .34 }); a.play('cheer'); S.fx.burst(at(a), 'dust', 4); const b = pic(S, 'berry', .74, 0, -9, 0, { k: .95 }); S.carry(a, b, { up: -.06 }); S.sfx('item'); S.fx.burst(at(a, a.height + .3), 'star', 8, { spread: .6 }); cheer(S, h, { big: true }); S.every(.7, 1.3, () => S.fx.burst(at(a, a.height + .5), 'mud', 1, { col: ['#e4506a', '#7a5cd0'], pow: .4, size: .45 })); }); S.flash('#fff6d0', .18); await S.wait(.2);
    } else if (g === NG) { // 繞著同一塊路牌跑三圈，回到原地，開始吵架
      S.cam({ zoom: .92, x: .15 }, 5); S.sfx('run'); const c = { x: .55, z: -.32 }, rx = 1.95, rz = .75, T = 1.75; hs.forEach(h => { h.a.play('run', { loop: true, speed: 2 }); }); let was = hs.map(() => 0), turns = 0; await S.tween(.18, k => hs.forEach((h, i) => { const a = Math.PI + i * .5; const p = h.a.root.position; p.x = h.home.x + (c.x + Math.cos(a) * rx - h.home.x) * k; p.z = h.home.z + (c.z + Math.sin(a) * rz - h.home.z) * k; }));
      await S.tween(T, k => { const w = k * TAU * 3; hs.forEach((h, i) => { const a = Math.PI + i * .5 - w, p = h.a.root.position, dx = Math.sin(a); p.x = c.x + Math.cos(a) * rx; p.z = c.z + Math.sin(a) * rz; const f = dx > 0 ? 1 : -1; if (f !== was[i]) { was[i] = f; h.a.face(f > 0 ? 'right' : 'left'); } if (Math.random() < .2) S.fx.burst(at(h.a), 'dust', 1); }); const q = Math.floor(k * 3); if (q > turns) { turns = q; S.sfx('step'); S.tween(.3, u => { S.sign.m.scale.x = Math.cos(u * TAU); }).then(() => { S.sign.m.scale.x = 1; }); } }, ease.io);
      S.sfx('slide_down'); await seq(S, hs, .03, h => S.go(h.a, h.home.x * .92 + .5, h.home.z, { v: 9 })); S.fog = .5; hs.forEach(h => { h.a.face('right').play('shock'); S.bubble(h.a, 'ex', .45); }); await S.wait(.36); // 咦，這塊牌子看過
      hs.forEach((h, i) => { h.a.face(n > 1 && i % 2 === 0 ? 'left' : 'right').play('point'); S.bubble(h.a, 'anger', 0); hurt(S, h); }); S.sfx('bad'); let q = 0; const spat = () => { q++; hs.forEach((h, i) => { const on = (i + q) % 2 === 0 || n === 1; h.a.play(on ? 'point' : 'shock', { loop: true }); if (on) { S.hop(h.a, .15, .16, 2); S.fx.burst(at(h.a, h.a.height * .7, .4 * (h.a.flip ? -1 : 1)), 'spark', 3, { col: '#ff7050', size: .8 }); } else S.fx.burst(at(h.a, 1.4), 'sweat', 2); }); if (n === 1) { S.sign.m.rotation.z = .1 * (q % 2 ? 1 : -1); } }; S.every(.55, .8, spat); await S.wait(.45);
    } else { // 一頭撞進精靈的花園，踩得稀巴爛
      const FL = []; for (let i = 0; i < 26; i++) { const z = -1.05 + (i % 4) * .5 + rand(-.12, .12), f = pic(S, `f${(i * 7) % 4}`, rand(.52, .72), -.9 + (i / 26) * 4.1 + rand(-.2, .2), 0, z, { k: .9, solid: true }); f.opacity = 0; f.ph = rand(0, 6); FL.push(f); } S.sign.opacity = 0; let lit = 0; S.loop((dt, t) => { for (const f of FL) { if (!f.flat) f.m.rotation.z = Math.sin(t * 2 + f.ph) * .06; f.opacity = lit; for (const h of hs) { const p = h.a.root.position; if (!f.flat && lit > .3 && h.a.hop < .25 && Math.abs(p.x - f.m.position.x) < .34 && Math.abs(p.z - f.m.position.z) < .42) { f.flat = true; f.m.scale.set(1.25, .22, 1); f.m.rotation.z = rand(-.3, .3); f.mat.color.multiplyScalar(.72); S.fx.burst({ x: f.m.position.x, y: .3, z: f.m.position.z }, 'petal', 5, { each: () => ({ x: 0, y: 0, z: 0, vx: rand(-1.4, 1.4), vy: rand(.8, 2.4), life: rand(.8, 1.6) }) }); S.sfx('step', { vol: .8 }); } } } });
      S.cam({ zoom: .92, x: .4 }, 4); S.tween(.3, k => { lit = k; }); S.sfx('run'); const X = hs.map((_, i) => 2.15 - i * .95), Z = hs.map((_, i) => [.1, -.55, .4, -.1][i % 4]); await seq(S, hs, .08, async (h, i) => { const a = h.a; await S.go(a, X[i] + .5, -Z[i] * .7, { v: 6.4, anim: 'panic', end: null }); await S.go(a, X[i] - .5, Z[i] * .6 + .1, { v: 6.4, anim: 'panic', end: null }); await S.go(a, X[i], Z[i], { v: 6.4, anim: 'panic' }); a.play('shock'); });
      S.fog = 0; S.gust = 1.2; S.sfx('whoosh'); hs.forEach(h => { h.a.face('down').play('shock'); S.bubble(h.a, 'ex', .5); }); FL.filter((f, i) => !f.flat && i % 4 !== 1).forEach(f => { f.flat = true; f.m.scale.set(1.2, .24, 1); f.mat.color.multiplyScalar(.72); }); await S.wait(.3);
      const e = S.npc('elf', 7, .1, 'left'); S.sfx(['step', 'awful']); await S.go(e, X[0] + 1.15, .15, { v: 11 }); e.face('left').play('point'); S.bubble(e, 'anger', 0); S.shake(.2); S.shakeA(e, .06, .3); hs.forEach(h => { h.a.face('right'); hurt(S, h); S.fx.burst(at(h.a, h.a.height * .6), 'coin', 2, { to: at(e, .9), over: .2, floor: null }); }); S.sfx('coins'); await S.wait(.34); hs.forEach((h, i) => { h.a.play('kneel'); S.wait(i * .1).then(() => S.loop((dt, t) => { h.a.rot = Math.max(0, Math.sin(t * 5 - i * .6)) * -.12; })); }); S.every(.8, 1.3, () => { S.hop(e, .12, .18, 2); }); S.every(.5, .9, () => S.fx.burst(at(pick(hs).a, 1.2), 'sweat', 2)); await S.wait(.1);
    }
    S.cam({ x: g === OK ? .5 : 0 }, 2);
  },
};

// 蘑菇頭上的八卦泡泡：求婚 → 恩愛 → 吵架 → 分家產，一格一格換
function gossip(S, m) {
  const c = pic(S, 'think', 1.55, 0, -9, 0, { k: .97, front: true }), P = ['ring', 'b_heart', 'b_anger', 'coins_s'].map(n => { const a = S.prop(n, 0, -9, 0); a.noShadow = true; a.mesh.renderOrder = 9; a.mat.depthTest = false; a.opacity = 0; return a; }); let s = 0, goal = 1, w = 0, i = 0;
  S.loop((dt, t) => { s += (goal - s) * Math.min(1, dt * 9); w += dt; if (w > .62) { w = 0; i = (i + 1) % 4; } const p = m.root.position, y = p.y + m.height + .12 + Math.sin(t * 2) * .04, k = ease.back(Math.min(1, w / .16)); c.m.visible = s > .03; c.m.position.set(p.x + .55, y, p.z + .06); c.m.scale.set(s, s, 1); P.forEach((a, j) => { a.opacity = j === i && s > .2 ? .98 : 0; const q = 1.5 / Math.max(.6, a.height * 2.2) * s * k; a.sx = a.sy = q; a.root.position.set(p.x + .55, y + 1.02 * s - a.height * q / 2, p.z + .14); }); });
  return { stop() { goal = 0; } };
}
// ==================== 會說話的蘑菇 ====================
export const mushroom = {
  mark: 'stall', sheets: ['shroom'],
  async setup(S) {
    const m = S.m = S.npc('shroom', 2, -.15, 'left'); m.play('idle'); S.H.forEach((h, i) => { h.home = { x: .12 - i * .88, z: [.1, -.5, .45, -.15][i % 4] }; }); const inH = enterHeroes(S, { v: 5 }); await S.wait(.5); m.play('whisper'); S.bubble(m, 'note', .8); S.sfx('pop'); await inH;
    live(S).forEach((h, i) => S.wait(i * .06).then(() => { h.a.play('shock'); S.bubble(h.a, 'ex', .6); S.hop(h.a, .16, .2); })); await S.wait(.3); m.play('talk'); S.gos = gossip(S, m); live(S).forEach(h => h.a.play('idle'));
    S.every(.9, 1.6, () => { if (S.phase) return; const a = Math.random(); if (a < .4) { m.play(pick(['talk', 'talk', 'laugh'])); } else { const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['ex', 'q', 'heart']), .8); S.hop(h.a, .1, .18); } } });
  },
  async result(S) {
    S.phase = 2; const m = S.m, hs = live(S), big = by(hs, BIG), lean = d => hs.forEach(h => { const x = h.a.root.position.x; S.tween(.2, k => { h.a.root.position.x = x + d * k; h.a.rot = d > 0 ? -.1 * k : -.1 * (1 - k); }); }); S.cam({ zoom: .82, x: .25 }, 4);
    // 湊過去聽悄悄話 → 倒抽一口氣 → 全部記起來
    m.play('whisper'); hs.forEach(h => { h.a.face('right').play('happy'); }); lean(.2); S.sfx('ghost', { vol: .25 }); for (let i = 0; i < 3; i++) { S.fx.burst(at(m, 1, -.5), 'note', 2, { vx: -1.6, pow: .5, size: .8 }); await S.wait(.17); }
    m.play('laugh'); S.sfx('ex'); lean(-.2); hs.forEach((h, i) => { h.a.play('shock'); S.bubble(h.a, 'ex', .55); S.hop(h.a, .3, .24); void i; }); S.shake(.06); await S.wait(.45); hs.forEach((h, i) => S.wait(i * .07).then(() => { h.a.play('happy'); S.bubble(h.a, 'idea', big.length ? .7 : 1.4); S.sfx('turn', { vol: .6 }); S.fx.burst(at(h.a), 'up', 8, { col: ['#ffe08a', '#fffbe0'] }); })); await S.wait(.4);
    if (big.length) { S.gos?.stop(); // 講到興起：從樹洞裡把私房錢拖出來
      m.play('run', { loop: true }); await S.go(m, 2.95, -1.5, { v: 7.5, anim: 'run', end: null }); m.face('right').play('give', { loop: false }); const H = { x: 3.7, y: .7, z: -2.3 }; S.sfx(['step', 'chest']); S.fx.burst(H, 'leaf', 12); S.shake(.06); await S.wait(.2); halo(S, H, 3, '#ffe08a', { dur: .9 }); m.face('left').play('laugh'); S.fx.burst(H, 'coin', 16, { each: () => ({ vx: rand(-3.4, -.6), vy: rand(2.6, 5) }) }); S.sfx('coins');
      await Promise.all(big.map((h, i) => S.wait(i * .09).then(() => getItem(S, h, 'wallet', H)))); big.forEach(h => coinsTo(S, H, h, 6)); S.bubble(m, 'heart', 1.4); 
    } else { m.play('talk'); S.every(1, 1.7, () => { m.play(pick(['talk', 'whisper', 'laugh'])); S.fx.burst(at(m, 1.1, -.45), 'note', 2, { vx: -.8 }); }); coinsPop(S, { x: 1.2, y: .8, z: .2 }, 3); }
    hs.forEach((h, i) => { if (h.tier === BIG) cheer(S, h, { big: true, d: i * .05 }); else { h.a.play('happy', { loop: true }); if (hs.length > 1) S.every(1.2, 2.2, () => { h.a.face(pick(['left', 'right'])); S.hop(h.a, .08, .16, 2); }); else S.every(1, 1.8, () => S.hop(h.a, .08, .16, 2)); } }); S.cam({}, 2); await S.wait(.15);
  },
};

// ==================== 精靈之泉的試煉 ====================
export const spring = {
  mark: 'well', sheets: ['elf'],
  async setup(S) {
    const W = S.WY = S.mark.spot ? S.mark.spot[1] : 0, n = S.H.length; S.wet = !!S.mark.spot; S.H.forEach((h, i) => { h.home = { x: .55 - i * (n > 3 ? 1.02 : 1.2), z: -1.3 + (i % 2) * .3 }; });
    S.every(.12, .26, () => S.fx.burst({ x: rand(-2, 3.4), y: W + .06, z: rand(-4.2, -2.8) }, 'star', 1, { each: () => ({ x: 0, y: 0, vx: 0, vy: rand(.1, .5), s: rand(.14, .3), life: rand(.4, .8) }) }));
    const p = S.sp = S.npc('elf', 2.45, -3, 'left'); p.root.position.y = W; p.noShadow = true; p.setTint('#4cc8ec', .4); p.opacity = 0; p.hop = .1; let up = 0; await enterHeroes(S, { v: 6 }); live(S).forEach(h => S.bubble(h.a, 'ex', .7));
    ray(S, 2.45, W, -3.05, 2, '#7fe4f4', { dur: 1, h: 5 }); S.fx.ring({ x: 2.45, y: W, z: -3 }, 3, '#c8faff', { dur: .8 }); S.sfx(['holy', 'drip']); S.fx.burst({ x: 2.45, y: W, z: -3 }, 'water', 16); p.play('cast', { loop: false }); await S.tween(.55, k => { up = k; p.opacity = .96 * k; }, ease.out); S.loop((dt, t) => { p.hop = .1 + .42 * up + Math.sin(t * 1.9) * .07; }); S.every(.12, .25, () => S.fx.burst(at(p, -.3), 'up', 1, { col: '#a8f4ff', size: .8 })); S.bubble(p, 'dots', 1.4);
    S.every(1.7, 3, () => { if (S.phase) return; if (Math.random() < .5) { p.play('point', { loop: false }); S.bubble(p, pick(['dots', 'star']), 1); } else { const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['q', 'dots']), 1); } } });
  },
  // 靜坐：水面一圈一圈的波紋
  async roll(S) { S.phase = 1; S.cam({ zoom: .9 }, 2); S.sp.play('cast', { loop: true, speed: .5 }); live(S).forEach(h => { h.a.face('right').play('sit'); h.sw = S.every(.7, 1.2, () => S.fx.burst(at(h.a), 'up', 2, { col: '#b8f8ff' })); }); S.every(.5, .7, () => S.phase === 1 && S.fx.ring({ x: rand(-1.5, 2.6), y: S.WY, z: -3.2 }, rand(1.2, 2.2), '#d8fcff', { dur: .9 })); },
  async result(S) {
    S.phase = 2; const W = S.WY, p = S.sp, hs = live(S), ng = by(hs, NG), bad = by(hs, BAD), ok = by(hs, OK), big = by(hs, BIG), q = [[...ng, ...ok], bad, big].filter(l => l.length).length > 2 ? .75 : 1; hs.forEach(h => { h.sw?.(); h.a.face('right').play('idle'); }); S.cam({ zoom: .82, x: .1 }, 5); p.play('idle');
    // 只想到晚餐
    ng.forEach((h, i) => S.wait(i * .12).then(async () => { const a = h.a; a.play('happy'); const c = pic(S, 'think', 1.2, a.root.position.x + (ok.length ? -.4 : .45), a.root.position.y + a.height + .02, a.root.position.z + .08, { k: .95, front: true }), f = S.prop('meat', 0, -9, 0); f.noShadow = true; let s = 0; S.loop((dt, t) => { const y = a.root.position.y + a.height + .02 + Math.sin(t * 2.2 + i) * .05; c.m.position.y = y; c.m.scale.set(Math.max(.01, s) * (ok.length ? -1 : 1), Math.max(.01, s), 1); f.root.position.set(c.m.position.x + .02, y + .36 * s, a.root.position.z + .16); f.sx = f.sy = 1.45 * s * (1 + Math.sin(t * 6) * .04); }); f.mesh.renderOrder = 9; f.mat.depthTest = false; f.opacity = .98; S.sfx('pop'); await S.tween(.25, k => { s = k; }, ease.back); S.every(.4, .7, () => S.fx.burst(at(a, a.height * .45, .2), 'sweat', 1, { pow: .5 })); await S.wait(.45); S.sfx('growl', { vol: .6 }); S.shakeA(a, .05, .35); S.squash(a, .08, .35); hurt(S, h); await S.wait(.3); a.play('sad'); S.every(1.4, 2.2, () => { S.shakeA(a, .035, .3); }); })); if (ng.length) S.wait(.8).then(() => S.bubble(p, 'anger', 1.4));
    // 水裡的自己比本人還帥
    ok.forEach((h, i) => S.wait(i * .1).then(async () => {
      const a = h.a, x = a.root.position.x, y = () => a.root.position.y + a.height + .1, z = a.root.position.z + .04, m = pic(S, 'mirror', 1.95, x, y(), z, { k: .95, front: true }), r = S.add(S.hero({ job: h.job, color: h.color, alt: h.alt }), x, 0, z + .05, 'left'); r.noShadow = true; r.mesh.renderOrder = 9; r.mat.depthTest = false; r.opacity = .98; r.setTint('#bff4ff', .1); r.play('cheer'); let u = .01; const f = .82 * 1.55 / r.height;
      S.loop((dt, t) => { m.m.position.y = y() + Math.sin(t * 2 + i) * .04; m.m.scale.set(u, u, 1); r.root.position.y = m.m.position.y + .3 * u; r.sx = r.sy = f * u; }); S.fx.burst({ x, y: W, z: -2.6 }, 'water', 12); S.sfx(['drip', 'sparkle']); a.play('shock'); await S.tween(.3, k => { u = Math.max(.01, k); }, ease.back); S.fx.burst({ x, y: y() + 1.1, z: z + .1 }, 'star', 12, { spread: 1 }); S.sfx('cheer_small'); a.face('right').play('point'); await S.wait(.5); a.play('happy', { loop: true });
      S.every(.45, .8, () => S.fx.burst({ x: x + rand(-.4, .4), y: y() + rand(.6, 1.7), z: z + .1 }, 'star', 1, { each: () => ({ x: 0, y: 0, vx: 0, vy: .2, s: rand(.22, .42) }) })); S.every(1, 1.6, () => { const d = pick(['left', 'right']), an = pick(['cheer', 'happy', 'point']); a.face(d).play(an, { loop: true }); r.face(d === 'left' ? 'right' : 'left').play(an, { loop: true }); S.hop(a, .08, .18); if (Math.random() < .5) S.fx.burst(at(a, a.height * .7), 'heart', 1); });
    }));
    if (ng.length || ok.length) await S.wait((ok.length ? 1.05 : 1.25) * q);
    // 看得太入神，掉下去了；錢包漂走
    if (bad.length) await seq(S, bad, .14, async (h, i) => { const a = h.a, x0 = a.root.position.x, z1 = S.wet ? -2.95 - (i % 2) * .3 : -1.8; a.play('point'); S.bubble(a, 'star', .3); await S.tween(.3 * q, k => { a.rot = -.24 * k; }, ease.in); S.sfx('slide_down'); S.bubble(a, 'ex', .3); a.noShadow = true; await S.arc(a, x0 + .35, z1, { h: .75, d: .32, spin: -.5, anim: 'panic', y: W }); a.hop = -.55; a.play('panic', { loop: true }); S.fx.burst({ x: x0 + .35, y: W + .1, z: z1 + .15 }, 'water', 30, { size: 1.4 }); S.fx.ring({ x: x0 + .35, y: W, z: z1 }, 3, '#e8feff'); S.shake(.16); S.sfx('splash'); hurt(S, h); S.loop((dt, t) => { a.hop = -.56 + Math.sin(t * 5 + i) * .07; }); S.every(.25, .45, () => S.fx.burst({ x: x0 + .35, y: W + .1, z: z1 + .2 }, 'water', 3, { pow: .55 }));
      const w = S.prop('wallet', x0 - .3, W, z1 - .1); w.noShadow = true; w.hop = .2; w.sx = w.sy = 1.9; S.sfx('pop', { vol: .5 }); let t0 = 0; S.loop((dt, t) => { t0 += dt; const g = w.root.position; g.x = x0 - .3 - Math.max(0, t0 - .25) * .6; w.hop = .26 + Math.sin(t * 4 + i) * .06 + Math.max(0, .5 - t0 * 1.5); w.rot = Math.sin(t * 2.4) * .22; if (Math.random() < dt * 5) S.fx.ring({ x: g.x, y: W, z: g.z }, .9, '#e8feff', { dur: .5 }); if (g.x < x0 - 2.4) w.opacity = Math.max(0, w.opacity - dt * 2); }); S.wait(.45).then(() => { a.face('left'); S.bubble(a, 'sweat', 0); }); });
    if (bad.length) { p.play('shock'); S.bubble(p, 'ex', .8); await S.wait(.55 * q); }
    // 心很靜：泉底的光自己浮上來
    if (big.length) { S.cam({ zoom: .78, x: .2 }, 5); big.forEach(h => { h.a.face('right').play('kneel'); ray(S, h.a.root.position.x + .55, W, -2.75, 1.5, '#8cecff', { dur: 1.3, k: .55 }); halo(S, { x: h.a.root.position.x + .55, y: W + .2, z: -2.7 }, 2.2, '#c8fbff', { dur: 1 }); }); S.sfx('holy'); p.play('give', { loop: false }); await S.wait(.4 * q); S.fx.burst(at(p, 1), 'heart', 4); await Promise.all(big.map((h, i) => S.wait(i * .1).then(async () => { const f = { x: h.a.root.position.x + .55, y: W + .1, z: -2.6 }; S.fx.burst(f, 'water', 22, { size: 1.2 }); S.fx.ring(f, 2.6, '#c8faff'); S.sfx('splash'); await getItem(S, h, 'pot_sky', f, { glow: '#a8f6ff' }); S.fx.burst(at(h.a, h.a.height + .3), 'water', 8, { pow: .5 }); cheer(S, h, { big: true }); }))); p.play('cheer', { loop: true }); await S.wait(.1); }
    else if (ok.length && !bad.length && !ng.length) p.play('happy', { loop: true }); if (!big.length && !bad.length) await S.wait(ok.length ? .35 : .3); S.cam({}, 2);
  },
};

// ==================== 奇怪的石碑 ====================
// 石碑上的字是場景裡的發光字（同一塊網格），直接搬它們的頂點：會抖、會飛、會排隊；收場時放回原位
// 這個地點沒有石碑（例如遺跡還沒蓋好）：自己擺一塊，字用小圖
function ownLetters(S, M) {
  const b = S.prop('tablet', 2.4, 0, -1.3), k = 1.5 / Math.max(.5, b.height), L = [], O = { L, sp: 9 }; b.sx = b.sy = k; for (let i = 0; i < 12; i++) { const m = pic(S, `r${(i * 7 + (i >> 2)) % 4}`, .4, 0, -9, 0, { mid0: true, k: 1.2 }); m.mat.color.set('#c9a2ff'); const X = M[0] + 1.77 + (i % 4) * .42, Y = M[1] + 1.55 + Math.floor(i / 4) * .52, Z = M[2] - 1.15; L.push({ m, X, Y, Z, x: X, y: Y, z: Z, s: 1, r: 0, i, ph: i * 1.7 }); }
  O.color = () => L.forEach(g => g.m.mat.color.set('#ffd070')); S.loop((dt, t) => { for (const g of L) { step(g, O, dt, t); g.m.m.position.set(g.x - M[0], g.y - M[1], g.z - M[2]); g.m.m.scale.setScalar(g.s); g.m.m.rotation.z = g.r; } }); return O;
}
const step = (g, O, dt, t) => { g.hx = g.X; g.hy = g.Y; g.hz = g.Z; g.hs = 1; g.hr = 0; if (g.own) g.own(g, t); else O.f?.(g, t); const k = Math.min(1, dt * (g.sp || O.sp)); g.x += (g.hx - g.x) * k; g.y += (g.hy - g.y) * k; g.z += (g.hz - g.z) * k; g.s += (g.hs - g.s) * k; g.r += (g.hr - g.r) * k; };
function letters(S) {
  let mesh = null; S.world.scene.traverse(o => { if (o.name === 'rune' && o.geometry?.attributes.color) mesh = o; }); const M = S.mark.pos, L = []; if (!mesh) return ownLetters(S, M);
  const p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color, p0 = p.array.slice(), c0 = c.array.slice();
  for (let v = 0; v + 3 < p.count; v += 4) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { x += p.getX(v + k) / 4; y += p.getY(v + k) / 4; z += p.getZ(v + k) / 4; } if (Math.abs(x - M[0] - 2.44) < 1.1 && y - M[1] > .6 && y - M[1] < 3.6 && Math.abs(z - M[2] + 1.4) < .5) L.push({ v, X: x, Y: y, Z: z, x, y, z, s: 1, r: 0, i: L.length, ph: L.length * 1.7 }); }
  if (L.length < 8) return ownLetters(S, M); const O = { L, sp: 9 }; L.forEach(g => { g.d = Array.from({ length: 4 }, (_, k) => [p0[(g.v + k) * 3] - g.X, p0[(g.v + k) * 3 + 1] - g.Y, p0[(g.v + k) * 3 + 2] - g.Z]); });
  O.color = (r, g2, b) => { for (const g of L) for (let k = 0; k < 4; k++) c.setXYZ(g.v + k, r, g2, b); c.needsUpdate = true; };
  S.loop((dt, t) => { for (const g of L) { step(g, O, dt, t); const cs = Math.cos(g.r) * g.s, sn = Math.sin(g.r) * g.s; for (let q = 0; q < 4; q++) { const [a, b, e] = g.d[q]; p.setXYZ(g.v + q, g.x + a * cs - b * sn, g.y + a * sn + b * cs, g.z + e); } } p.needsUpdate = true; });
  S.atEnd(() => { if (!p.array || p.array.length !== p0.length) return; p.array.set(p0); c.array.set(c0); p.needsUpdate = c.needsUpdate = true; }); return O;
}
export const curse = {
  mark: 'barn', sheets: [],
  async setup(S) {
    const T = S.T = letters(S), M = S.mark.pos; S.tb = { x: 2.4, y: 2, z: -1.2 };
    T.f = (g, t) => { g.hy += Math.sin(t * 1.4 + g.ph) * .03; }; S.H.forEach(h => { h.home = { x: h.home.x + .1, z: h.home.z + .15 }; }); await enterHeroes(S, { v: 5 });
    S.sfx(['rumble', 'ghost']); S.shake(.1); halo(S, S.tb, 5, '#9a5aff', { dur: 1.1, a: .7 }); T.sp = 7; // 字開始爬來爬去
    T.f = (g, t) => { const w = t * 1.5 + g.ph; g.hx = g.X + Math.sin(w * 1.3) * .3; g.hy = g.Y + Math.cos(w) * .22; g.hz = g.Z + .08; g.hr = Math.sin(w * 1.7) * .9; g.hs = 1.05 + Math.sin(w * 2.3) * .25; }; live(S).forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .7); }); await S.wait(.5); live(S).forEach(h => h.a.play('guard')); void M;
    S.every(1.4, 2.6, () => { if (S.phase) return; S.sfx('ghost', { vol: .35 }); halo(S, S.tb, 4, '#a468ff', { dur: .8, a: .5 }); S.fx.burst(S.tb, 'up', 8, { col: ['#b07aff', '#e4ccff'], spread: 1.4 }); const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['sweat', 'q', 'ex']), .9); S.hop(h.a, .1, .16); } });
  },
  // 念咒：字飛出來繞圈圈，越繞越大
  async roll(S) { S.phase = 1; const M = S.mark.pos; S.cam({ zoom: .9, x: .15 }, 2); S.T.sp = 5; S.T.f = (g, t) => { const n = S.T.L.length || 1, w = t * 2.6 + g.i / n * TAU * 2, r = 1.15 + (g.i % 3) * .22; g.hx = M[0] + 2.3 + Math.cos(w) * r; g.hy = M[1] + 2 + Math.sin(w) * r * .72; g.hz = M[2] - .75 + Math.sin(w) * .2; g.hs = 1.15; g.hr = w * .5; }; S.cir = S.fx.circle({ x: 2.4, y: .02, z: -.3 }, 3.6, '#a050ff', { loop: true, spin: .4 }); live(S).forEach(h => { h.a.face('right').play('guard'); h.sw = S.every(.5, 1, () => S.fx.burst(at(h.a, 1.4), 'sweat', 1)); h.sh = S.loop((dt, t) => { h.a.pivot.position.x = Math.sin(t * 38 + h.i) * .012; }); }); S.every(.08, .16, () => S.phase === 1 && S.fx.burst({ x: 2.4, y: .1, z: -.4 }, 'up', 2, { col: ['#a050ff', '#d8b0ff'], spread: 2.4 })); },
  async result(S) {
    S.phase = 2; const T = S.T, M = S.mark.pos, L = T.L, hs = live(S), ng = by(hs, NG), bad = by(hs, BAD), ok = by(hs, OK), big = by(hs, BIG), q = [ng, bad, ok, big].filter(l => l.length).length > 2 ? .75 : 1; S.cir?.stop(); hs.forEach(h => { h.sw?.(); h.sh?.(); h.a.pivot.position.x = 0; }); S.cam({ zoom: .84, x: .1 }, 5);
    // 字分成幾組，去找中招的人
    const lose = [...ng, ...bad]; lose.forEach((h, j) => { h.gl = L.filter((g, i) => i % Math.max(3, lose.length) === j).slice(0, 5); });
    const swarm = (h, r, y, sp) => h.gl.forEach((g, i) => { g.sp = sp; g.own = (o, t) => { const a = h.a.root.position, w = t * 5 + i / h.gl.length * TAU; o.hx = M[0] + a.x + Math.cos(w) * r; o.hy = M[1] + y + Math.sin(w * 2) * .06; o.hz = M[2] + a.z + .12 + Math.sin(w) * .1; o.hs = .8; o.hr = Math.sin(w) * .3; }; });
    const home = h => h.gl.forEach(g => { g.own = null; g.sp = 0; });
    // 摀住耳朵、哼著歌走過去：咒文打在歌聲上彈開
    const pass = ok.length ? seq(S, ok, .16, async (h, i) => { const a = h.a; a.face('right').play('walk', { loop: true, speed: 1.3 }); S.bubble(a, 'note', 0); const n = S.every(.16, .28, () => S.fx.burst(at(a, a.height * .8), 'note', 1, { size: .75, pow: .8 })); const mf = [-1, 1].map(d => { const q = pic(S, 'muff', a.story ? .36 : .3, 0, -9, 0, { mid0: true, front: true, k: .95 }); S.loop((dt, t) => { const s = 1 + Math.abs(Math.sin(t * 9 + i)) * .12; q.m.position.set(a.root.position.x + (a.story ? .05 : .02) + d * (a.story ? .31 : .36), a.root.position.y + a.hop + a.height * (a.story ? .64 : .6), a.root.position.z + .1); q.m.scale.setScalar(s); }); return q; }); const b = S.every(.22, .36, () => { const p = at(a, rand(.7, 1.6), .55); S.fx.hit(p, .7, '#c08aff', { n: 3 }); S.sfx('note', { vol: .35 }); }); S.loop((dt, t) => { if (a.anim === 'walk') a.rot = Math.sin(t * 9 + i) * .07; }); await S.go(a, 4.55 - i * .92, .55 + (i % 2) * .3, { d: 1.15 * q + .1 * (4 - i) * .3, anim: null, end: null }); b(); n(); a.rot = 0; a.bub?.end(); a.play('idle'); S.fx.burst(at(a, 1), 'sweat', 2); S.bubble(a, 'ok', 1.2); S.sfx('sigh'); mf.forEach(m => m.kill()); cheer(S, h, {}); S.fx.burst(at(a), 'up', 10, { col: ['#8cf0a0', '#e8ffd0'] }); }) : null;
    if (lose.length) {
      S.sfx(['whoosh', 'ghost']); lose.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .5); swarm(h, .75, 1.5, 9); }); await S.wait(.55 * q);
      // 頭上長出一朵很得意的花
      await Promise.all([seq(S, ng, .14, async h => { const a = h.a; swarm(h, .12, a.height, 14); await S.wait(.2 * q); S.fx.burst(at(a, a.height), 'smoke', 14, { col: ['#c79aff', '#efdcff'], size: .9 }); S.sfx(['pop', 'boing']); hurt(S, h); a.setTint('#a878f0', .35); home(h); const f = pic(S, 'curse', 1.05, 0, -9, 0, { k: .95 }); let s = .05; S.loop((dt, t) => { const p = a.root.position; f.m.position.set(p.x + .02, p.y + a.hop + a.height - .1, p.z + .07); f.m.scale.set(s, s * (1 + Math.sin(t * 5 + h.i) * .05), 1); f.m.rotation.z = Math.sin(t * 2.5 + h.i) * .16; }); a.play('shock'); await S.tween(.4, k => { s = .05 + .95 * k; }, ease.back); S.fx.burst(at(a, a.height + .7), 'petal', 6, { each: () => ({ x: 0, y: 0, z: 0, vx: rand(-1, 1), vy: rand(.3, 1.4), life: 1 }) }); await S.wait(.2); a.play('sad'); S.bubble(a, 'sweat', 0, { dx: .55, up: -.35 }); }),
        // 咒到睡著：月亮過去、太陽出來，還在睡
        seq(S, bad, .12, async (h, i) => { const a = h.a, p = a.root.position; await S.tween(.35 * q, k => { a.rot = Math.sin(k * 12) * .16; }); a.play('sad'); S.sfx('sigh'); await S.tween(.18, k => { a.rot = .3 * k; }); a.rot = 0; a.play('down'); S.squash(a, .2, .2); S.fx.burst(at(a), 'dust', 8); hurt(S, h); S.sfx('thud'); const b = pic(S, 'snot', .5, 0, -9, 0, { mid0: true, front: true }); S.loop((dt, t) => { const s = .55 + .45 * Math.sin(t * 2.6 + i); b.m.position.set(p.x - .38 + s * .16, p.y + .55 + s * .2, p.z + .1); b.m.scale.setScalar(.35 + s * .9); }); h.gl.forEach((g, j) => { g.own = (o, t) => { const w = t * 1.6 + j * 1.3; o.hx = M[0] + p.x + Math.cos(w) * .8; o.hy = M[1] + 1.25 + Math.sin(w * 1.4) * .22; o.hz = M[2] + p.z; o.hs = .7; o.hr = Math.sin(w) * .4; }; g.sp = 4; }); })]);
      if (bad.length) { S.cam({ zoom: .95, x: -.1, y: .25 }, 4); const mo = pic(S, 'moon', 1.05, -6, 0, -1.6, { mid0: true, k: 1.1 }), su = pic(S, 'sun', 1.35, -6, -3, -1.6, { mid0: true, k: 1.15 }); const arc = (o, k) => { o.m.position.set(-5 + k * 9.4, 2 + Math.sin(k * Math.PI) * 1.75, -1.6); o.m.rotation.z = -k * .5 + .25; o.opacity = Math.min(1, k * 6, (1 - k) * 6); }; S.sfx('note'); await S.tween(.85 * q, k => arc(mo, k), ease.lin); S.sfx('sparkle'); halo(S, { x: -2.6, y: 3.2, z: -1.8 }, 6, '#ffd890', { dur: 1.2, a: .5 }); await S.tween(.5 * q, k => arc(su, k * .42), ease.out); let t1 = 0; S.loop(dt => { t1 += dt; arc(su, .42 + Math.sin(t1 * .5) * .03); }); }
    }
    await pass;
    // 瞪回去：字嚇到發抖，跳回石碑上排得整整齊齊
    if (big.length) {
      const ld = big[0].a; big.forEach((h, i) => { S.go(h.a, h.home.x + .9 - i * .1, h.home.z * .8, { v: 8, anim: 'run' }).then(() => { h.a.face('right').play('point'); }); }); await S.wait(.2); S.bubble(ld, 'anger', 1); S.sfx(['heavy', 'cheer']); S.shake(.18); for (let i = 0; i < 3; i++) S.fx.ring({ x: ld.root.position.x + .5 + i * .4, y: 1.2, z: ld.root.position.z }, 1.6 + i * .8, '#ffe08a', { ground: false, dur: .4 });
      const X0 = L.map(g => [g.x, g.y]); L.forEach(g => { g.own = null; g.sp = 20; }); T.f = (g, t) => { g.hx = X0[g.i][0] + Math.sin(t * 60 + g.ph) * .07; g.hy = X0[g.i][1]; g.hz = M[2] - .8; g.hs = .85; }; S.fx.burst(S.tb, 'sweat', 10, { spread: 2 }); await S.wait(.45 * q);
      T.color?.(3.2, 2.1, .7); const n = L.length, cols = 4; S.sfx('step'); let hopT = 0; T.f = (g, t) => { const r = Math.floor(g.i / cols), c = g.i % cols, m = Math.min(cols, n - r * cols); g.hx = M[0] + 2.4 + (c - (m - 1) / 2) * .44; g.hy = M[1] + 3.02 - r * .54 + Math.max(0, Math.sin(t * 9)) * .1 * hopT; g.hz = g.Z + .06; g.hs = 1.08; g.hr = 0; }; await S.wait(.3 * q); hopT = 1; S.sfx(['stone', 'turn']); halo(S, S.tb, 4.5, '#ffe08a', { dur: .8 }); S.fx.burst(S.tb, 'star', 14, { spread: 1.6 }); await S.wait(.25); coinsPop(S, { x: 1.9, y: .8, z: -.4 }, 8); big.forEach((h, i) => cheer(S, h, { big: true, d: i * .05 }));
    } else if (lose.length) T.f = (g, t) => { g.hx = g.X + Math.sin(t * 5 + g.Y * 2) * .12; g.hy = g.Y + Math.abs(Math.sin(t * 6 + g.X * 2)) * .16; g.hr = Math.sin(t * 6) * .3; g.hz = g.Z + .05; g.hs = 1.1; }; // 得意地跳舞
    else { T.sp = 3; T.f = (g, t) => { g.hx = g.X + Math.sin(g.ph) * .16; g.hy = Math.max(M[1] + .75, g.Y - .7) + Math.sin(t + g.ph) * .02; g.hr = Math.sin(g.ph * 3) * 1.2; g.hs = .85; }; S.sfx('aww'); } // 沒人理，字全部垂頭喪氣
    S.cam(bad.length ? { zoom: .95, y: .25 } : { x: ok.length ? .5 : 0 }, 2); await S.wait(.2);
  },
};
void sit; void sweat; void pile; void mid; void launch;
