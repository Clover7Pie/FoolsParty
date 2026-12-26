// 古代遺跡的小劇場：地板一格一格往下掉的機關、一排上鎖的寶箱
// 地板用的是場景裡真的石板（place-ruins.js 的 place.kit.tiles）；在沒有那片石板的地點（龍之巢）改成腳下破一個黑洞
import * as THREE from 'three';
import { ease, rand, pick, puddle } from './stage.js';
import { BIG, OK, NG, BAD, good, at, enterHeroes, seq, cheer, sweat, sit, coinsTo, coinsPop, getItem, hurt } from './common.js';
import { item } from './volcano.js';

const live = S => S.H.filter(h => !h.gone), TAU = Math.PI * 2, cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

// ==================== 自己畫的道具（一單位 = 150 像素，左上受光） ====================
const INK = '#43262b';
const path = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const poly = (g, P, c, ink = 5) => { path(g, P); if (c) { g.fillStyle = c; g.fill(); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.lineJoin = 'round'; g.stroke(); } };
const el = (g, x, y, a, b, c, r = 0, ink = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke(); } };
const line = (g, P, c, w) => { g.beginPath(); g.moveTo(P[0], P[1]); if (P.length > 4) g.quadraticCurveTo(P[2], P[3], P[4], P[5]); else g.lineTo(P[2], P[3]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
const grad = (g, y0, y1, ...C) => { const q = g.createLinearGradient(0, y0, 0, y1); C.forEach((c, i) => q.addColorStop(i / (C.length - 1), c)); return q; };
const clip = (g, f, d) => { g.save(); f(); g.clip(); d(); g.restore(); };
// 四個箱子的顏色：[暗, 中, 亮]
const WOOD = [['#7a2f34', '#b84a42', '#e27a5c'], ['#234e62', '#35798a', '#63aeb0'], ['#4c356e', '#7450a0', '#a57fcc'], ['#5c5428', '#8f8238', '#c4b45c']], GOLD = ['#b5742c', '#efb23e', '#fff0a8'];
const BODY = [[14, 118], [166, 118], [158, 190], [22, 190]];
const band = (g, P) => { poly(g, P, GOLD[1], 4); g.save(); path(g, P); g.clip(); line(g, [P[0][0] + 4, P[0][1], P[3][0] + 4, P[3][1]], GOLD[2], 5); line(g, [P[1][0] - 2, P[1][1], P[2][0] - 2, P[2][1]], GOLD[0], 6); g.restore(); };
function body(g, C) {
  path(g, BODY); g.fillStyle = grad(g, 116, 192, C[1], C[0]); g.fill(); clip(g, () => path(g, BODY), () => { for (const y of [142, 167]) line(g, [10, y, 170, y], 'rgba(50,24,40,.45)', 4); for (const [x, y] of [[62, 129], [112, 154], [70, 179], [126, 131]]) line(g, [x, y, x + 22, y], 'rgba(255,230,200,.35)', 3.5); g.fillStyle = 'rgba(40,18,44,.24)'; g.fillRect(130, 110, 50, 90); }); poly(g, BODY, null);
  band(g, [[34, 118], [52, 118], [55, 190], [39, 190]]); band(g, [[128, 118], [146, 118], [141, 190], [125, 190]]); poly(g, [[20, 184], [160, 184], [159, 194], [21, 194]], GOLD[0], 4);
}
const lidPath = (g, y = 0) => { g.beginPath(); g.moveTo(8, 118 + y); g.lineTo(9, 92 + y); g.quadraticCurveTo(14, 62 + y, 48, 60 + y); g.lineTo(132, 60 + y); g.quadraticCurveTo(166, 62 + y, 171, 92 + y); g.lineTo(172, 118 + y); g.closePath(); };
function lid(g, C, y = 0) {
  lidPath(g, y); g.fillStyle = grad(g, 58 + y, 120 + y, C[2], C[1]); g.fill(); clip(g, () => lidPath(g, y), () => { line(g, [40, 70 + y, 124, 70 + y], 'rgba(255,246,224,.55)', 7); line(g, [8, 94 + y, 172, 94 + y], 'rgba(50,24,40,.32)', 4); g.fillStyle = 'rgba(40,18,44,.2)'; g.fillRect(138, 50 + y, 50, 80); }); lidPath(g, y); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  band(g, [[36, 60 + y], [54, 60 + y], [54, 118 + y], [34, 118 + y]]); band(g, [[126, 60 + y], [144, 60 + y], [146, 118 + y], [128, 118 + y]]); poly(g, [[8, 108 + y], [172, 108 + y], [172, 120 + y], [8, 120 + y]], GOLD[1], 4); line(g, [14, 112 + y, 120, 112 + y], GOLD[2], 3);
}
const lock = (g, y = 0) => { poly(g, [[74, 104 + y], [106, 104 + y], [106, 134 + y], [90, 143 + y], [74, 134 + y]], '#d8dbe8', 4.5); line(g, [79, 109 + y, 79, 130 + y], '#ffffff', 4); el(g, 90, 117 + y, 5.5, 5.5, INK); poly(g, [[88, 118 + y], [92, 118 + y], [95, 131 + y], [85, 131 + y]], INK, 0); };
const heap = (g, y, big) => { const L = [[40, 8], [64, 0], [90, -6], [116, 0], [140, 8], [52, 14], [78, 10], [104, 10], [128, 15]]; for (const [x, d] of L) { el(g, x, y + d, 17, 13, GOLD[1], 0, 4); el(g, x - 2, y + d - 2, 9, 6, GOLD[2]); } if (big) { poly(g, [[90, y - 46], [112, y - 26], [90, y - 2], [68, y - 26]], '#ff6a9c', 4.5); poly(g, [[90, y - 46], [98, y - 27], [90, y - 4], [80, y - 27]], '#ffc0d8', 0); } else { poly(g, [[118, y - 20], [142, y - 24], [146, y - 2], [122, y + 2]], '#d8cbb4', 4); el(g, 132, y - 11, 5, 5, '#8a745c'); } };
function opened(g, C, big) { // 蓋子往後掀，看得到裡面
  g.beginPath(); g.moveTo(10, 112); g.lineTo(16, 52); g.quadraticCurveTo(20, 32, 46, 30); g.lineTo(134, 30); g.quadraticCurveTo(160, 32, 164, 52); g.lineTo(170, 112); g.closePath(); g.fillStyle = C[2]; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); poly(g, [[24, 112], [28, 58], [44, 44], [136, 44], [152, 58], [156, 112]], '#3a1c2c', 4); g.save(); path(g, [[24, 112], [28, 58], [44, 44], [136, 44], [152, 58], [156, 112]]); g.clip(); const q = g.createRadialGradient(90, 112, 8, 90, 104, 92); q.addColorStop(0, big ? '#fff6c0' : '#ffd070'); q.addColorStop(.5, big ? 'rgba(255,190,90,.85)' : 'rgba(220,130,50,.6)'); q.addColorStop(1, 'rgba(120,50,60,0)'); g.fillStyle = q; g.fillRect(0, 20, 180, 100); g.restore(); heap(g, 108, big); body(g, C);
}
const tooth = (g, x, y, s, w = 9) => poly(g, [[x - w, y], [x + w, y], [x, y + s]], '#fffbe8', 3.5);
const googly = (g, x, y, r, dx, dy) => { el(g, x, y, r, r * 1.08, '#fffdf0', 0, 4.5); el(g, x + dx, y + dy, r * .42, r * .46, INK); el(g, x + dx - 2, y + dy - 3, r * .15, r * .15, '#ffffff'); };
const ART = {
  shut: [180, 200, (g, C) => { body(g, C); lid(g, C); lock(g); }],
  peek: [180, 200, (g, C) => { poly(g, [[14, 100], [166, 100], [166, 128], [14, 128]], '#2a1222', 0); body(g, C); lid(g, C, -15); poly(g, [[14, 105], [166, 105], [166, 118], [14, 118]], '#2a1222', 0); for (const x of [68, 112]) { el(g, x, 112, 11, 6, '#fff3a0'); el(g, x + 2, 112, 3.4, 5.4, INK); } }],
  gold: [180, 200, (g, C) => opened(g, C, true)], coin: [180, 200, (g, C) => opened(g, C, false)],
  // 寶箱怪：蓋子是上顎，伸著舌頭
  mimic: [180, 200, (g, C) => { poly(g, [[16, 60], [164, 60], [164, 140], [16, 140]], '#6a1430', 5); el(g, 90, 124, 58, 26, '#8c1c3c'); body(g, C); for (let i = 0; i < 7; i++) poly(g, [[22 + i * 21, 122], [40 + i * 21, 122], [31 + i * 21, 103]], '#fffbe8', 3.5); g.beginPath(); g.moveTo(66, 112); g.quadraticCurveTo(60, 176, 84, 184); g.quadraticCurveTo(108, 188, 110, 150); g.lineTo(112, 112); g.closePath(); g.fillStyle = '#ff7a94'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); line(g, [88, 118, 84, 146, 90, 170], '#d84a6c', 4); lid(g, C, -46); for (let i = 0; i < 7; i++) tooth(g, 27 + i * 21, 74, 20); googly(g, 62, 40, 19, 4, 4); googly(g, 118, 40, 19, -4, 4); line(g, [38, 16, 76, 26], INK, 8); line(g, [142, 16, 104, 26], INK, 8); }],
  // 側面咬住東西（嘴在右邊）
  bite: [200, 170, (g, C) => { poly(g, [[60, 60], [176, 66], [178, 104], [60, 118]], '#6a1430', 4); poly(g, [[14, 96], [168, 104], [158, 156], [24, 154]], C[1], 5); poly(g, [[14, 96], [168, 104], [167, 116], [15, 109]], GOLD[1], 4); g.beginPath(); g.moveTo(12, 92); g.lineTo(10, 58); g.quadraticCurveTo(18, 22, 60, 20); g.lineTo(140, 28); g.quadraticCurveTo(176, 36, 180, 74); g.closePath(); g.fillStyle = grad(g, 18, 92, C[2], C[1]); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); poly(g, [[12, 80], [180, 66], [181, 78], [12, 93]], GOLD[1], 4); for (let i = 0; i < 5; i++) { tooth(g, 92 + i * 20, 82 - i * 1.6, 19); poly(g, [[84 + i * 19, 106], [100 + i * 19, 107], [92 + i * 19, 90]], '#fffbe8', 3.5); } band(g, [[44, 22], [62, 21], [60, 92], [40, 92]]); googly(g, 112, 40, 19, 5, 5); line(g, [90, 18, 130, 24], INK, 8); for (const x of [52, 128]) poly(g, [[x - 10, 154], [x + 10, 154], [x + 14, 167], [x - 12, 167]], GOLD[0], 4); }],
  // 夾腫的手指
  finger: [120, 130, g => { poly(g, [[22, 124], [20, 78], [34, 66], [88, 66], [100, 80], [98, 124]], '#ffd8b4', 5); g.beginPath(); g.moveTo(44, 72); g.quadraticCurveTo(26, 10, 60, 8); g.quadraticCurveTo(94, 10, 76, 72); g.closePath(); g.fillStyle = '#ff5a48'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); el(g, 52, 28, 9, 13, '#ffb09a', .2); for (const [a, b, c, d] of [[14, 34, 26, 40], [10, 14, 24, 24], [106, 34, 94, 40], [110, 14, 96, 24]]) line(g, [a, b, c, d], '#ffd23c', 7); line(g, [42, 86, 78, 86], '#e8a884', 4); }],
  // 史萊姆：一大坨（把人包在裡面）、頭上的一小坨、泡泡
  dome: [320, 220, g => { g.beginPath(); g.moveTo(10, 208); g.quadraticCurveTo(-2, 178, 30, 166); g.quadraticCurveTo(48, 30, 160, 22); g.quadraticCurveTo(272, 30, 290, 166); g.quadraticCurveTo(322, 178, 310, 208); g.quadraticCurveTo(160, 226, 10, 208); g.closePath(); const q = g.createRadialGradient(124, 80, 10, 160, 130, 170); q.addColorStop(0, 'rgba(226,255,150,.55)'); q.addColorStop(.6, 'rgba(116,214,74,.72)'); q.addColorStop(1, 'rgba(46,150,70,.92)'); g.fillStyle = q; g.fill(); g.strokeStyle = '#1f5a34'; g.lineWidth = 7; g.stroke(); el(g, 96, 78, 26, 14, 'rgba(255,255,240,.95)', -.7); el(g, 70, 112, 8, 12, 'rgba(255,255,240,.9)', .3); for (const [x, y, r] of [[232, 96, 10], [250, 136, 7], [80, 172, 8], [214, 172, 11]]) el(g, x, y, r, r, 'rgba(236,255,190,.75)', 0, 0); }],
  splat: [170, 100, g => { g.beginPath(); g.moveTo(18, 62); g.quadraticCurveTo(20, 12, 86, 10); g.quadraticCurveTo(150, 12, 152, 62); g.lineTo(150, 82); g.quadraticCurveTo(140, 98, 132, 80); g.lineTo(128, 62); g.quadraticCurveTo(108, 72, 104, 66); g.lineTo(102, 84); g.quadraticCurveTo(92, 98, 84, 82); g.lineTo(82, 66); g.quadraticCurveTo(60, 74, 48, 62); g.lineTo(44, 88); g.quadraticCurveTo(32, 98, 26, 84); g.closePath(); g.fillStyle = grad(g, 8, 96, '#c8f46c', '#4eb84e'); g.fill(); g.strokeStyle = '#1f5a34'; g.lineWidth = 5.5; g.stroke(); el(g, 60, 30, 18, 8, '#f4ffd0', -.3); }],
  glob: [60, 60, g => { el(g, 30, 32, 22, 21, '#7cd84e', 0, 0); g.beginPath(); g.ellipse(30, 32, 22, 21, 0, 0, TAU); g.strokeStyle = '#1f5a34'; g.lineWidth = 5; g.stroke(); el(g, 23, 25, 7, 5, '#f4ffd0', -.5); }],
};
const CV = new Map(), canvas = (k, v = 0) => { const id = `${k}|${v}`; let c = CV.get(id); if (!c) { const [w, h, f] = ART[k]; c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), WOOD[v % 4]); CV.set(id, c); } return c; };
const art = (S, k, h, x, y, z, o = {}) => item(S, canvas(k, o.v || 0), h, x, y, z, o);
// 一群亂飛的史萊姆水珠
function globs(S, p, n = 7) { if (S.skipping) return; S.fx.burst(p, 'water', 14, { size: 1.1, col: ['#c8f46c', '#7cd84e', '#4eb84e'] }); for (let i = 0; i < n; i++) { const c = art(S, 'glob', rand(.16, .34), p.x, p.y, p.z, { mid0: true }), q = c.root.position; let vx = rand(-2.6, 2.6), vy = rand(3.4, 6), vz = rand(-.2, 1.2), t = 0; const l = S.loop(dt => { if (c.dead) { l(); return; } t += dt; vy -= 13 * dt; q.x += vx * dt; q.y += vy * dt; q.z += vz * dt; if (t > .5) c.opacity = Math.max(0, 1 - (t - .5) * 3); if (t > .85) { l(); c.kill(); } }); } }

// ==================== 會掉下去的地板 ====================
// 石板的狀態：y 高度、r 歪掉的角度；舞台收掉時全部歸位
function floor(S) {
  const me = S.board.place?.kit?.tiles, m = S.mark.pos; if (!me || Math.abs(me.userData.home[0][0] - m[0]) > 12) return null; const H = me.userData.home.map(([x, z]) => ({ x: x - m[0], z: z - m[2], y: 0, r: 0, X: x, Z: z, sh: 0 })), O = new THREE.Object3D(); let dirty = true;
  const put = () => { H.forEach((t, i) => { O.position.set(t.X + (t.sh ? Math.sin(performance.now() * .05 + i) * t.sh : 0), t.y, t.Z); O.rotation.set(t.r * .6, 0, t.r); O.updateMatrix(); me.setMatrixAt(i, O.matrix); }); me.instanceMatrix.needsUpdate = true; };
  S.loop(() => { if (dirty || H.some(t => t.sh)) put(); dirty = false; }); S.atEnd(() => { H.forEach(t => { t.y = t.r = t.sh = 0; }); put(); });
  const F = { H, near: (x, z) => H.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)), col: x => { const c = F.near(x, 0).x; return H.filter(t => Math.abs(t.x - c) < .1); },
    set(t, o) { Object.assign(t, o); dirty = true; },
    async drop(t, d = .42) { if (t.busy) return; t.busy = true; t.sh = 0; const s = (t.x * 7 + t.z * 3) % 2 > 0 ? 1 : -1; S.sfx('thud', { vol: .35 }); S.fx.burst({ x: t.x, y: .05, z: t.z }, 'dust', 3); await S.tween(d, k => { F.set(t, { y: -4.2 * k, r: s * k * .7 }); }, ease.in); F.set(t, { y: -30, r: 0 }); },
    async rise(t, d = .4) { t.busy = true; await S.tween(d, k => { F.set(t, { y: -3 * (1 - k), r: 0 }); }, ease.back); F.set(t, { y: 0 }); t.busy = false; } };
  return F;
}
const COLS = [[-1.95], [-3.25, -.65], [-4.55, -1.95, .65], [-4.55, -2.6, -.65, 1.3]];
export const trap = {
  mark: 'barn', sheets: [],
  async setup(S) {
    const n = S.H.length, F = S.F = floor(S); S.H.forEach((h, i) => { const x = COLS[n - 1][i], t = F?.near(x, [.35, -.95][i % 2]); h.home = t ? { x: t.x, z: t.z + .02 } : { x, z: [.3, -.6][i % 2] }; });
    await enterHeroes(S, { v: 6 }); const f = live(S).slice(-1)[0]; if (!f) return;
    // 帶頭的人踩下去：喀
    f.a.face('right').play('run'); await S.wait(.12); const t = F?.near(f.home.x, f.home.z); if (t) F.set(t, { y: -.09 }); f.a.hop = -.09; f.a.play('idle'); S.sfx('hit', { vol: .6 }); S.fx.ring(at(f.a), 1.5, '#7ae8ff'); S.fx.burst(at(f.a), 'dust', 4); live(S).forEach(h => h !== f && h.a.face('right')); S.bubble(f.a, 'dots', .6); await S.wait(.45); f.a.hop = 0; if (t) F.set(t, { y: 0 });
    S.sfx('rumble'); S.shake(.22); live(S).forEach((h, i) => S.wait(i * .05).then(() => { if (S.phase) return; h.a.play('shock'); S.bubble(h.a, 'ex', .8); S.hop(h.a, .2, .22); }));
    // 等的時候：沒有人站的石板一塊塊掉下去，又一塊塊升回來
    if (F) { const free = F.H.filter(q => !S.H.some(h => Math.abs(h.home.x - q.x) < .7 && q.z > -1.2)); F.free = free; S.wave = S.every(.28, .5, () => { if (S.phase) return; const q = pick(free.filter(v => !v.busy)); if (!q) return; F.drop(q).then(() => S.wait(rand(.9, 1.8))).then(() => (S.phase ? null : F.rise(q))); }); }
    await S.wait(.4); live(S).forEach(h => { if (!S.phase) h.a.play('guard'); }); S.every(1.1, 2, () => { if (S.phase) return; const h = pick(live(S)); if (!h) return; h.a.face(pick(['left', 'right', 'down'])); S.bubble(h.a, pick(['sweat', 'ex', 'q']), .8); S.hop(h.a, .1, .18); });
  },
  // 自己腳下那塊也開始抖
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); S.sfx('rumble'); const F = S.F; live(S).forEach(h => { h.a.face('right').play('panic', { loop: true }); S.bubble(h.a, 'sweat', 0); if (F) F.near(h.home.x, h.home.z).sh = .03; }); S.sw = S.every(.14, .24, () => { S.shake(.05); const q = F && pick(F.free.filter(v => !v.busy)); if (q) F.drop(q, .34); const h = pick(live(S)); if (h) S.fx.burst(at(h.a), 'dust', 2); }); },
  async result(S, ev) {
    S.phase = 2; S.sw?.(); const F = S.F, hs = live(S), n = hs.length; S.cam({ zoom: n > 2 ? .84 : .88, x: .2 }, 5); S.sfx(['rumble', 'whoosh']); S.shake(.2);
    // 大成功的人要跑過去的路先留著，其他沒人站的全部掉光
    const wins = hs.filter(h => h.tier === BIG); wins.forEach((h, i) => { h.end = { x: 4.55 - i * 1.3, z: .35 }; }); if (F) { F.free.forEach((q, i) => { if (q.busy) { q.busy = false; F.set(q, { y: -30 }); } if (wins.length && q.z > -.2 && q.z < .7) { F.set(q, { y: 0, r: 0 }); return; } if (q.y > -1) S.wait(.02 * i).then(() => F.drop(q)); }); }
    await Promise.all(hs.map((h, i) => S.wait(i * .12).then(() => (FALL[h.tier] || FALL.miss)(S, h, F, wins.indexOf(h))))); void ev; S.cam({}, 2);
  },
};
const hole = (S, h) => puddle(S, h.home.x, h.home.z, .62, .3, ['#08060c', '#0c0a14', '#120e1c', '#120e1c']);
// 腳下那一直排（自己站的那塊和它前面、後面的）掉下去
const under = (S, h, F) => { if (!F) { hole(S, h); return; } F.col(h.home.x).forEach(t => { t.busy = false; t.y > -1 && F.drop(t, .34); }); };
// 卡通的那一拍：地板沒了，人還停在半空中划手
async function hang(S, h) { const a = h.a; a.bub?.end(); a.noShadow = true; a.face('down').play('shock'); S.bubble(a, 'ex', .35); await S.wait(.26); a.play('panic', { loop: true }); await S.tween(.26, k => { a.pivot.position.x = Math.sin(k * 30) * .06; a.hop = .06 * Math.sin(k * Math.PI); }); a.pivot.position.x = 0; S.sfx('slide_down'); await S.tween(.24, k => { a.hop = -3 * k; a.sy = 1 + k * .3; }, ease.in); a.sy = 1; a.opacity = 0; S.sfx('splash'); globs(S, { x: h.home.x, y: .1, z: h.home.z + .1 }, 8); S.shake(.14); }
const FALL = {
  // 踩著一塊塊正在掉的石板跳過去，終點的石板升起來，裡面是寶物
  async [BIG](S, h, F, wi) {
    const a = h.a, p = a.root.position, e = h.end, k = Math.max(2, Math.min(4, Math.round((e.x - h.home.x) / 1.9))); a.bub?.end(); a.face('right');
    for (let i = 1; i <= k; i++) { const q = F?.near(p.x, p.z); await S.arc(a, h.home.x + (e.x - h.home.x) * i / k, h.home.z + (e.z - h.home.z) * i / k, { h: .75, d: .25, spin: i === k ? 1 : 0 }); S.sfx('hop'); S.fx.burst(at(a), 'dust', 3); if (F && q && q !== F.near(p.x, p.z) && !S.H.some(o => o !== h && Math.hypot(o.home.x - q.x, o.home.z - q.z) < .4)) { q.busy = false; F.drop(q, .3); } }
    S.sfx('sparkle'); S.fx.ring(at(a), 2, '#ffe08a'); S.squash(a, .2, .16); if (wi === 0) { S.fx.beam?.({ x: p.x + .75, y: 0, z: p.z - .1 }, 1, 5, '#ffe08a', { dur: .7 }); await getItem(S, h, 'amulet2', { x: p.x + .75, y: -.2, z: p.z }); } else coinsPop(S, at(a, .3, .5), 10); cheer(S, h, { big: true }); await S.wait(.2);
  },
  // 跳起來，掛在半空中等石板升回來，再站好
  async [OK](S, h, F) {
    const a = h.a; a.bub?.end(); a.face('right'); under(S, h, F); S.sfx('hop'); a.play('jump', { hold: true }); await S.tween(.28, k => { a.hop = 1.25 * k; }, ease.out); a.play('panic', { loop: true }); const t = F?.near(h.home.x, h.home.z); const up = S.tween(.62, k => { a.hop = 1.25 + Math.sin(k * 22) * .05; }); await S.wait(.3); const rise = t ? F.rise(t, .34) : S.wait(.1); await Promise.all([up, rise]); await S.tween(.18, k => { a.hop = 1.25 * (1 - k); }, ease.in); a.hop = 0; a.play('idle'); S.sfx('thud', { vol: .6 }); S.squash(a, .24, .2); S.fx.burst(at(a), 'dust', 6); await sweat(S, h, 1); coinsTo(S, { x: h.home.x + .3, y: .1, z: h.home.z }, h, 3); cheer(S, h);
  },
  // 掉下去，又濕答答地爬上來
  async [NG](S, h, F) {
    const a = h.a; under(S, h, F); await hang(S, h); await S.wait(.18); const t = F?.near(h.home.x, h.home.z); if (t) { t.busy = false; F.rise(t, .3); } a.opacity = 1; a.hop = 0; a.root.position.set(h.home.x, -1.6, h.home.z); a.setTint('#7ce05a', .32); S.sfx('boing'); globs(S, { x: h.home.x, y: .1, z: h.home.z + .1 }, 4); await S.arc(a, h.home.x, h.home.z, { h: 2.1, d: .5, spin: -1 }); a.noShadow = false; const s = art(S, 'splat', .5, 0, 0, 0); sit(S, h, false); S.carry(a, s, { up: -.72, dx: -.02 }); S.fx.burst(at(a), 'water', 8, { col: ['#c8f46c', '#4eb84e'] }); S.every(.4, .7, () => S.fx.burst(at(a, .7), 'water', 1, { pow: .3, col: ['#9ce85c'] })); await S.wait(.1);
  },
  // 掉進史萊姆池，被一大坨史萊姆包著浮上來
  async [BAD](S, h, F) {
    const a = h.a; under(S, h, F); await hang(S, h); await S.wait(.22); a.opacity = 1; a.setTint('#7ce05a', .25); a.face('down').play('panic', { loop: true }); a.root.position.set(h.home.x, 0, h.home.z); const d = art(S, 'dome', 1.12, h.home.x, 0, h.home.z + .22, { lit: false }); d.opacity = .74; S.sfx(['splash', 'boing']); globs(S, { x: h.home.x, y: .3, z: h.home.z + .3 }, 9); S.shake(.2); hurt(S, h);
    await S.tween(.36, k => { a.hop = -1.5 + 1.74 * k; d.hop = -1.5 + 1.5 * k; }, ease.back); let t0 = 0; S.loop(dt => { t0 += dt; const w = Math.sin(t0 * 5.2); d.sy = 1 + w * .05; d.sx = 1 - w * .035; a.hop = .24 + w * .06; a.rot = Math.sin(t0 * 2.6) * .1; }); S.every(.5, .9, () => S.fx.burst({ x: h.home.x + rand(-.5, .5), y: .2, z: h.home.z + .3 }, 'water', 2, { pow: .4, col: ['#c8f46c', '#7cd84e'] })); S.bubble(a, 'ex', 1.2, { up: .15 }); await S.wait(.2);
  },
  async miss(S, h) { h.a.face('right').play('shock'); S.bubble(h.a, 'dots', 1.4); },
};

// ==================== 一排上鎖的寶箱 ====================
const CX = [[.6], [-.9, 1.7], [-1.9, .1, 2.1], [-2.5, -.85, .8, 2.4]], CHEST = 1.36;
function chest(S, x, z, v) {
  const T = {}, c = { x, z, st: 'shut', set(k) { for (const n in T) T[n].opacity = 0; (T[k] ||= art(S, k, CHEST, x, 0, z, { v })).opacity = 1; c.st = k; c.o = T[k]; return c.o; } }; c.set('shut'); return c;
}
export const lockbox = {
  mark: 'stall', sheets: [],
  async setup(S) {
    const n = S.H.length, X = CX[n - 1]; S.H.forEach((h, i) => { h.spot = { x: X[i] - .78, z: -.05 }; h.home = { x: -3.3 + i * .82 + (n === 1 ? .8 : 0), z: [1.0, 1.45][i % 2] }; }); S.ch = X.map((x, i) => chest(S, x, -.4, i)); S.ch.forEach((c, i) => { c.o.sx = c.o.sy = 0; S.wait(.1 + i * .08).then(() => S.tween(.26, k => { c.o.sx = c.o.sy = Math.max(.01, k); }, ease.back)); });
    await enterHeroes(S, { v: 6, from: -4.2 }); live(S).forEach((h, i) => { S.bubble(h.a, pick(['ex', 'q']), .9); S.hop(h.a, .14, .2); h.a.play(i % 2 ? 'happy' : 'idle'); });
    // 等的時候：箱子自己抖一下，偶爾有眼睛從縫裡偷看（每個箱子都會，猜不出哪個是假的）
    S.every(.7, 1.3, () => { if (S.phase) return; const c = pick(S.ch); if (c.busy) return; c.busy = true; (Math.random() < .5 ? S.shakeA({ pivot: { position: c.o.m.position } }, .035, .3).then(() => S.sfx('hop', { vol: .25 })) : (c.set('peek'), S.wait(.75).then(() => { if (!S.phase) c.set('shut'); }))).then(() => { c.busy = false; }); }); S.every(1.2, 2.1, () => { if (S.phase) return; const h = pick(live(S)); if (h) { S.bubble(h.a, pick(['q', 'dots', 'note']), 1); h.a.play(pick(['idle', 'happy'])); } });
  },
  // 每個人走到自己的箱子前面，蹲下來開鎖
  async roll(S) { S.phase = 1; S.cam({ zoom: .92 }, 2); S.ch.forEach(c => c.set('shut')); await Promise.all(live(S).map(async (h, i) => { await S.wait(i * .05); await S.go(h.a, h.spot.x, h.spot.z, { v: 7.5 }); h.a.face('right').play('kneel'); h.home = { ...h.spot }; h.sw = S.every(.16, .34, () => { const c = S.ch[h.i]; if (!c || S.phase > 1) return; S.sfx('hit', { vol: .16 }); S.fx.burst({ x: c.x - .1, y: .52, z: c.z + .12 }, 'star', 1, { spread: .2, col: ['#fff0a0', '#ffffff'] }); c.o.rot = rand(-.025, .025); h.a.pivot.position.x = rand(-.012, .012); }); })); },
  async result(S) {
    S.phase = 2; const hs = live(S), n = hs.length; S.cam({ zoom: n > 2 ? .86 : .82, x: .1 }, 5); hs.forEach(h => { h.sw?.(); h.a.pivot.position.x = 0; h.a.root.position.set(h.spot.x, 0, h.spot.z); h.home = { ...h.spot }; }); S.ch.forEach(c => { c.o.rot = 0; }); await seq(S, hs, n > 2 ? .24 : .34, (h, i) => (OPEN[h.tier] || OPEN.miss)(S, h, S.ch[h.i], hs.findIndex(q => q.tier === BIG) === i)); S.cam({}, 2);
  },
};
const click = async (S, h, c) => { S.sfx('hit', { vol: .5 }); S.fx.ring({ x: c.x, y: .5, z: c.z + .1 }, .9, '#fff0a0', { dur: .25 }); await S.tween(.16, k => { c.o.sy = 1 - .14 * Math.sin(k * Math.PI); }); c.o.sy = 1; };
const pop = (S, o, s = .3) => S.tween(.26, k => { const q = Math.sin(k * Math.PI) * s; o.sy = 1 + q; o.sx = 1 - q * .5; }).then(() => { o.sx = o.sy = 1; });
const OPEN = {
  async [BIG](S, h, c, first) { const a = h.a; await click(S, h, c); const o = c.set('gold'); S.sfx(['sparkle', 'burst']); pop(S, o, .34); S.fx.beam({ x: c.x, y: .4, z: c.z - .05 }, .8, 6, '#ffc860', { dur: .8 }); S.fx.burst({ x: c.x, y: .8, z: c.z + .1 }, 'star', 16, { col: ['#ffe08a', '#ffc0d8', '#c0f0ff'] }); a.play('shock'); S.hop(a, .3, .24); await S.wait(.28); if (first) await getItem(S, h, 'amulet', { x: c.x, y: .7, z: c.z + .1 }); else coinsPop(S, { x: c.x, y: .8, z: c.z + .1 }, 12); S.every(.35, .6, () => S.fx.burst({ x: c.x + rand(-.4, .4), y: rand(.7, 1.3), z: c.z + .1 }, 'star', 1, { spread: .2 })); cheer(S, h, { big: true }); await S.wait(.2); },
  async [OK](S, h, c) { await click(S, h, c); const o = c.set('coin'); S.sfx('pop'); pop(S, o, .22); S.fx.burst({ x: c.x, y: .7, z: c.z + .1 }, 'dust', 7, { col: ['#d8c8b0', '#b8a490'] }); h.a.play('happy'); await S.wait(.24); coinsTo(S, { x: c.x, y: .7, z: c.z + .1 }, h, 7); await S.wait(.28); cheer(S, h); },
  // 蓋子自己關起來，夾到手指
  async [NG](S, h, c) {
    const a = h.a; await click(S, h, c); c.set('coin'); S.sfx('pop'); a.play('happy'); await S.wait(.3); const o = c.set('shut'); S.sfx(['hit', 'heavy']); S.stop(.06); S.shake(.16); S.fx.hit({ x: c.x - .42, y: .6, z: c.z + .2 }, 1.1, '#ffd070', { n: 7 }); S.squash({ get sx() { return o.sx; }, set sx(v) { o.sx = v; }, get sy() { return o.sy; }, set sy(v) { o.sy = v; } }, .2, .2); a.play('shock'); hurt(S, h);
    await S.arc(a, h.spot.x - .15, h.spot.z + .15, { h: 1.0, d: .4, anim: 'panic' }); const f = art(S, 'finger', .74, 0, -9, 0, { lit: false, front: true }); let t = 0; S.loop(dt => { t += dt; const p = a.root.position, k = ease.back(cl(t / .2)), b = 1 + Math.sin(t * 9) * .07; f.root.position.set(p.x - .5, p.y + a.height * .98 + a.hop * .4, p.z + .1); f.sx = f.sy = Math.max(.02, k * b); }); sit(S, h, false); let u = 0; S.every(.55, .9, () => { c.set(u++ % 2 ? 'shut' : 'peek'); S.shakeA({ pivot: { position: c.o.m.position } }, .03, .25); }); await S.wait(.2);
  },
  // 寶箱怪：咬住屁股不放
  async [BAD](S, h, c) {
    const a = h.a; await click(S, h, c); const o = c.set('peek'); void o; a.play('shock'); S.bubble(a, 'q', .3); await S.wait(.24); const m = c.set('mimic'); S.sfx(['heavy', 'boing']); S.shake(.18); pop(S, m, .4); S.fx.burst({ x: c.x, y: .4, z: c.z + .2 }, 'smoke', 8, { size: .8 }); S.bubble(a, 'ex', .5); await S.hop(a, .34, .24); a.face('left').play('panic', { loop: true }); S.go(a, h.spot.x - .7, h.spot.z + .5, { v: 6, anim: 'panic', end: null }); await S.arc({ root: m.root, get rot() { return m.rot; }, set rot(v) { m.rot = v; }, set hop(v) { m.hop = v; }, get hop() { return m.hop; }, play() {}, face() {} }, h.spot.x - .1, h.spot.z + .5, { h: .8, d: .28, anim: null });
    m.opacity = 0; const b = art(S, 'bite', 1.02, 0, 0, 0, { v: h.i }); S.sfx(['hit', 'heavy']); S.stop(.08); S.shake(.24); hurt(S, h); S.bubble(a, 'anger', 1.2); const x0 = h.spot.x + .85, z0 = h.spot.z + .55; let t = 0; const w = S.H.length > 2 ? .42 : 1.0; S.loop(dt => { t += dt; const s = Math.cos(t * 3.4), dir = s > 0 ? 1 : -1, x = x0 - .4 + Math.sin(t * 3.4) * w; a.face(dir > 0 ? 'right' : 'left'); a.root.position.set(x, 0, z0); a.hop = Math.abs(Math.sin(t * 10)) * .16; b.root.position.set(x - dir * .62, a.hop + .1 + Math.sin(t * 20) * .03, z0 + .04); b.sx = dir; b.rot = dir * (.12 + Math.sin(t * 14) * .08); }); S.every(.3, .5, () => S.fx.burst(at(a), 'dust', 2)); await S.wait(.45);
  },
  async miss(S, h) { h.a.face('right').play('sad'); S.bubble(h.a, 'dots', 1.4); },
};
