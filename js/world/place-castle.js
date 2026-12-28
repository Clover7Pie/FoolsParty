// 魔王城：月圓的晚上，魔王的大殿。西邊是大門和門廳（大家剛被怪風捲進來的地方），東邊是大殿正中央（魔王戰的舞台）。
// 後牆是一整排尖拱彩繪玻璃、中間一扇巨大的圓窗（紅月亮透進來）；柱子、紅布幔、會晃的吊燈、紫色火盆，地上是黑紫格子大理石和鑲金邊的紅地毯。
import { Px, hash, noise, ramp, pickR, stonesPx, clothPx } from './tex.js';
import { defMat } from './place-kit.js';
import { flames } from './place-rock.js';

// ---------- 材質 ----------
const ST = ramp('#2a2340', '#3c3258', '#524672', '#6c5e8c', '#8b7ca8', '#b3a6c8'), GO = ramp('#6a3c1c', '#a86c28', '#dda642', '#ffdc86', '#fff4c4'), RD = ramp('#4c1028', '#7c1a34', '#ac2c40', '#d04a50', '#ec7a6c');
defMat('cwall', () => stonesPx({ R: ST, M: 128, cw: 32, ch: 16, row: true, jit: .25, gap: .8, moss: 0, seed: 51, crack: .12, tone: 1.1, mortar: 0x2a2140 }), 8, 4);
defMat('cston', () => new Px(64, 64, true).each((x, y) => { const n = noise(x, y, 20, 0, 5) * .6 + noise(x, y, 7, 0, 9) * .4; return pickR(ST, 3 + (n - .5) * 1.8); }), 4, 4);
defMat('cflr', () => new Px(128, 128, true).each((x, y) => { const X = x % 64, Y = y % 64, e = Math.min(X, Y, 63 - X, 63 - Y), k = ((x >> 6) + (y >> 6)) & 1, v = Math.abs(noise(x, y, 26, 0, k ? 7 : 31) - .5), n = noise(x, y, 11, 0, 3), R = k ? ramp('#2a2038', '#382c48', '#483a58', '#5c4c6c') : ramp('#524468', '#665678', '#7b6a8a', '#9484a0'); if (e < 1) return 0x1c1430; if (e < 3) return R[3]; return pickR(R, (v < .035 ? 2.8 : 1.3) + (n - .5) * 1.1); }), 4.4, 4.4);
defMat('cgold', () => new Px(32, 32, true).each((x, y) => pickR(GO, 2 + (y % 16 < 3 ? 1.4 : y % 16 > 12 ? -1.2 : 0) + (noise(x, y, 8, 0, 4) - .5) * 1.2)), 1, 1);
defMat('carp', () => new Px(256, 128, true).each((x, y) => { const e = Math.min(y, 127 - y), u = Math.abs(x % 128 - 63.5), v = Math.abs(y - 63.5), d = u / 58 + v / 40; if (e < 4) return RD[0]; if (e < 13) return e < 8 ? GO[3] : GO[2]; if (e < 17) return RD[0]; if (Math.abs(d - 1) < .085) return GO[2]; if (d < .2) return GO[3]; if (d < 1) return RD[1]; return RD[2]; }), 1, 1);
// 布幔：一道一道的皺褶，下緣一條金邊加流蘇
defMat('cdrape', () => new Px(96, 96).each((x, y) => { if (y > 90 && (x % 4 > 2 || y > 94)) return null; const f = Math.sin(x * .42 + Math.sin(x * .13) * 1.6) * .5 + .5; if (y > 80 && y < 85) return pickR(GO, 1.4 + f * 2); if (y >= 85) return pickR(GO, 1 + f * 1.6); return pickR(RD, .5 + f * 3 - (y < 6 ? .8 : 0)); }).bleed(), 1, 1, { clip: 1, dbl: 1 });
// 彩繪玻璃：黑色的鉛條、紅紫橘的玻璃片；上半部是尖拱
const lead = 0x1a1028;
defMat('cglass', () => new Px(48, 128).each((x, y) => { const u = x - 23.5, top = 34, a = y < top ? 23.5 * Math.sqrt(Math.max(0, 1 - ((top - y) / 34) ** 1.6)) : 23.5; if (Math.abs(u) > a) return null; if (Math.abs(u) > a - 2.4 || y > 124) return lead; if (Math.abs(u) < 1 || Math.abs(y - 40) < 1 || Math.abs(y - 82) < 1) return lead; const Y = (y + 200) % 42, d = Math.abs(Math.abs(u) - 12) / 10 + Math.abs(Y - 20) / 18; if (Math.abs(d - 1) < .1) return lead; const R = d < 1 ? (d < .42 ? ramp('#c87830', '#e0a04a') : ramp('#b02840', '#d84850')) : ramp('#58309a', '#7c48b8'); return pickR(R, .5 + noise(x, y, 9, 0, 6) + (40 - y) * .003); }).bleed(), 1, 1, { clip: 1, glow: 1 });
// 圓窗：紅色的滿月，外面一圈花瓣形的玻璃
defMat('crose', () => new Px(160, 160).each((x, y) => { const a = x - 79.5, b = y - 79.5, r = Math.hypot(a, b), t = Math.atan2(b, a); if (r > 79) return null; if (r > 75 || Math.abs(r - 44) < 1.6 || Math.abs(r - 62) < 1.3) return lead; const n = noise(x, y, 12, 0, 5); if (r < 44) { const c = noise(x, y, 22, 0, 12); return pickR(ramp('#8c2438', '#c03c40', '#e06048', '#f08c5c'), 2.6 - r * .022 + (c < .36 ? -1.2 : 0) + (n - .5) * .6); } const k = r > 62 ? 24 : 12, s = (t / 6.2832 * k + k) % 1; if (s < .05 * 44 / r * 1.4 || s > .97) return lead; const j = Math.floor(t / 6.2832 * k + k) % 2; return pickR(r > 62 ? (j ? ramp('#5a2ca0', '#8a50d0') : ramp('#a82440', '#e04a58')) : (j ? ramp('#d83048', '#ff6a5c') : ramp('#7c3cc4', '#b070ec')), .5 + n); }).bleed(), 1, 1, { clip: 1, glow: 1 });
// 旗子上的徽章：一頂高帽子加兩支彎角（魔王自己畫的）
defMat('cban', () => { const p = new Px(40, 96); p.each((x, y) => { const v = Math.abs(x - 19.5); if (y > 78 && y - 78 > 17 - v * .9) return null; if (x < 2 || x > 37 || y < 3 || (y > 74 && y - 74 > 17 - v * .9)) return GO[2]; return pickR(ramp('#2c1430', '#4a1e44', '#6c2c58', '#8c4068'), 1.6 + Math.sin(x * .55) * .8 + (noise(x, y, 6, 0, 2) - .5) * .6); }); p.rect(13, 24, 14, 15, GO[3]); p.rect(13, 34, 14, 3, RD[2]); p.rect(9, 39, 22, 3, GO[3]); p.rect(15, 26, 2, 7, GO[4]); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const t = i / 25, a = -1.2 + t * 3.6, r = 8 * (1 - t * .45); p.disc(19.5 + s * (13 + Math.cos(a) * r * .8), 50 + Math.sin(a) * r, 2.6 - t * 1.8, GO[2]); } p.disc(15, 50, 2, GO[4]); p.disc(24, 50, 2, GO[4]); for (let i = -5; i <= 5; i++) p.set(19.5 + i, 58 - Math.abs(i) * .5, GO[4]), p.set(19.5 + i, 59 - Math.abs(i) * .5, GO[3]); return p.bleed(); }, 1, 1, { clip: 1, wave: 1, dbl: 1 });
void clothPx;

// ---------- 路線：大家被捲進門廳，站成一堆 ----------
export const SPOTS = [[-21.4, 1.2, .02]];
export const bare = true; // 沒有格子：不畫石板和圖示
export const L1 = 0;
export const bounds = { x0: -20.5, x1: -17, z0: -.6, z1: 1.6 };
export const boardCam = { dist: 25, pitch: .2, yaw: 0, fov: 26, foc: 4.2, fof: 8, fr: 18, dof: .9 };
const mk = (x, o = {}) => ({ pos: [x, 0, .6], cam: { dist: 22.6, pitch: .15, y: 2.1, foc: 3.6, fof: 7, fr: 16, dof: .85, ...o }, mood: 'castle_battle' });
export const marks = { battle: mk(0) };
export const titlePath = null, butterflies = [], FOLK = [];

// ---------- 小零件 ----------
const T1 = [1, 1, 1], WALL = -7.4, HT = 10.4;
// 成束的柱子：四根細柱包著一根粗的，金色的腰帶，上面接到屋頂
function pier(K, x, z, h = HT, s = 1) {
  K.push(x, 0, z, 0, s); K.box('cston', 0, 0, 0, 1.7, .34, 1.7, { ao: .25, tint: .95 }); K.box('cston', 0, .34, 0, 1.46, .26, 1.46, { tint: 1.1 }); K.cyl('cston', 0, .6, 0, .46, .46, h, { seg: 12, tint: .9 });
  for (const [a, b] of [[-.42, .42], [.42, .42], [-.42, -.42], [.42, -.42]]) K.cyl('cston', a, .6, b, .2, .19, h, { seg: 8, tint: 1.08 });
  for (const y of [.62, 3.5, 6.6]) { K.cyl('cgold', 0, y, 0, .74, .74, .12, { seg: 14 }); K.cyl('cgold', 0, y + .12, 0, .66, .66, .07, { seg: 14, tint: .8 }); } K.pop();
}
// 尖拱彩繪玻璃窗：石頭窗框加玻璃，下面一塊窗台；地上有一片透進來的光
function lancet(K, x, w = 1.9, h = 5.4, y = 2.1) {
  K.push(x, y, WALL + .06); K.quad('cglass', [-w / 2, 0, .06], [w / 2, 0, .06], [w / 2, h, .06], [-w / 2, h, .06], { n: [0, 0, 1], uv: [0, 0, 1, 0, 1, 1, 0, 1] });
  const f = (a, b, c, d) => K.beam('cston', [a, b, .12], [c, d, .12], .3, .34, { tint: 1.12, up: [0, 0, 1] }); f(-w / 2 - .08, -.1, -w / 2 - .08, h * .74); f(w / 2 + .08, -.1, w / 2 + .08, h * .74); for (const s of [-1, 1]) { f(s * (w / 2 + .08), h * .73, s * w * .4, h * .88); f(s * w * .41, h * .87, 0, h + .16); }
  K.box('cston', 0, -.34, .2, w + .8, .3, .6, { tint: 1.2 }); K.box('cgold', 0, h + .1, .16, .26, .36, .2, { rz: .78 }); K.pop(); K.pool(x + 1.1, .02, -3.9, 3, '#c04a9c', .34);
}
// 垂下來的布幔：上緣掛在金桿上，左右各一片往旁邊收
function drape(K, x, y, z, w, h, dir) {
  const n = 7; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, X = t => x + dir * w * t, B = t => y - h * (1 - .62 * Math.pow(t, 1.5)), Z = i => z + (i % 2 ? .16 : 0); K.quad('cdrape', [X(a), B(a), Z(i)], [X(b), B(b), Z(i + 1)], [X(b), y, Z(i + 1)], [X(a), y, Z(i)], { uv: [a, 0, b, 0, b, 1, a, 1], n: [dir * (i % 2 ? .3 : -.3), .1, 1], tint: i % 2 ? .86 : 1.05 }); }
}
// 火盆：三隻腳、金色的碗
function brazier(K, L, x, z, s = 1) {
  K.push(x, 0, z, 0, s); for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; K.beam('cgold', [Math.cos(a) * .42, 0, Math.sin(a) * .42], [Math.cos(a) * .12, 1.05, Math.sin(a) * .12], .09, .09, { tint: .8 }); } K.cyl('cgold', 0, .98, 0, .16, .52, .34, { seg: 12, tint: .95 }); K.cyl('cgold', 0, 1.3, 0, .56, .56, .08, { seg: 12, tint: 1.15 }); K.cyl('plain', 0, 1.33, 0, .46, .46, .06, { seg: 10, tint: [2.2, .7, .9] }); K.pop();
  L.push([x, 1.32 * s, z + .05, .95 * s, 1.35 * s, 1], [x - .16, 1.32 * s, z + .12, .6 * s, .85 * s, 1]); K.lamp(x, 2 * s, z + .5, { i: 5.5, r: 6, color: '#ff7a8a', pri: 2, glow: 2.6 }); K.pool(x, .02, z + .4, 3, '#ff5a7a', .42);
}
// 吊燈：慢慢晃
function chandelier(K, x, y, z, s = 1) {
  K.part(q => { q.push(x, y, z, 0, s); q.beam('metal', [0, 0, 0], [0, 6, 0], .06, .06); q.cyl('cgold', 0, -.5, 0, .1, .22, .6, { seg: 8 }); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, b = (k + 1) / 14 * Math.PI * 2; q.beam('cgold', [Math.cos(a) * 1.15, -.42, Math.sin(a) * 1.15], [Math.cos(b) * 1.15, -.42, Math.sin(b) * 1.15], .13, .1); } for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, X = Math.cos(a) * 1.15, Z = Math.sin(a) * 1.15; q.beam('cgold', [X, -.42, Z], [0, .2, 0], .05, .05, { tint: .8 }); q.cyl('white', X, -.4, Z, .07, .065, .3, { seg: 6, tint: 1.1 }); q.cyl('lamp', X, -.1, Z, .05, .012, .17, { seg: 5 }); q.glow(X, 0, Z, .55, '#ffb878', .75); } q.pop(); },
    (g, dt, t) => { const r = Math.sin(t * .8 + x) * .028; g.rotation.z = r; g.position.set(-Math.sin(r) * (y + 6) * -1, 0, 0); });
  K.lamp(x, y - .6, z + .4, { i: 4, r: 7, color: '#ffb070', pri: 1, glow: 0 });
}
// 蝙蝠石像：蹲在柱子上，眼睛發紅光
function gargoyle(K, x, y, z, d = 1) {
  K.push(x, y, z, 0, .9); K.box('cston', 0, -.3, 0, 1.1, .3, .9, { tint: 1.05 }); K.cyl('cston', 0, 0, 0, .34, .22, .62, { seg: 8, tint: .95 }); K.box('cston', d * .06, .56, .1, .46, .4, .42, { tint: 1.1 }); for (const s of [-1, 1]) { K.beam('cston', [s * .16 + d * .06, .9, .05], [s * .34 + d * .06, 1.26, 0], .12, .1, { tint: 1.05 }); K.quad('cston', [s * .2, .5, -.12], [s * .95, .34, -.2], [s * 1.02, 1.32, -.24], [s * .3, .86, -.14], { n: [0, 0, 1], tint: .82 }); K.quad('cston', [s * .3, .86, -.14], [s * 1.02, 1.32, -.24], [s * .95, .34, -.2], [s * .2, .5, -.12], { n: [0, 0, 1], tint: .82 }); K.box('plain', s * .11 + d * .1, .74, .32, .09, .06, .02, { tint: [2.4, .5, .4] }); K.beam('cston', [s * .22, 0, .2], [s * .24, .34, .34], .16, .16); } K.glow(d * .1, .78, .36, .8, '#ff5040', .5); K.pop();
}

export const paint = () => new Px(8, 8).each(() => 0x2a2140);
export function land(K, world, T) {
  const L = [], X0 = -46, X1 = 27.6;
  // 地板、地毯
  for (let x = X0; x < X1; x += 2.2) for (let z = WALL; z < 18; z += 2.2) { const v = (1 + (hash(Math.round(x * 3), Math.round(z * 3)) - .5) * .12) * (z > 1.6 ? Math.max(.42, 1 - (z - 1.6) * .16) : 1); K.quad('cflr', [x, 0, z + 2.2], [x + 2.2, 0, z + 2.2], [x + 2.2, 0, z], [x, 0, z], { n: [0, 1, 0], tint: v, uv: [x * 1.25, -(z + 2.2) * 1.25, (x + 2.2) * 1.25, -(z + 2.2) * 1.25, (x + 2.2) * 1.25, -z * 1.25, x * 1.25, -z * 1.25] }); }
  for (let x = -26; x < 12; x += 5.6) K.quad('carp', [x, .025, 2.3], [x + 5.6, .025, 2.3], [x + 5.6, .025, -1.1], [x, .025, -1.1], { n: [0, 1, 0], uv: [0, 0, 1, 0, 1, 1, 0, 1] });
  // 中間往上的台階，通到圓窗下面
  for (let i = 0; i < 4; i++) { K.box('cston', 0, 0, WALL + 1.7 - i * .02, 10.4 - i * 1.3, .3 * (i + 1), 3.3 - i * .7, { tint: .94 + i * .06, ao: i ? 0 : .15 }); K.box('cgold', 0, .3 * (i + 1) - .07, WALL + 1.7 + (3.3 - i * .7) / 2, 10.4 - i * 1.3, .07, .05); }
  // 後牆、兩側
  K.quad('cwall', [X0, 0, WALL], [X1, 0, WALL], [X1, 12, WALL], [X0, 12, WALL], { n: [0, 0, 1], uv: [X0, 0, X1, 0, X1, 12, X0, 12], cols: [.8, .8, .62, .62] });
  for (const [y, h, t] of [[0, .9, 1.02], [9.1, .5, 1.1]]) K.box('cston', (X0 + X1) / 2, y, WALL + .12, X1 - X0, h, .34, { tint: t }); K.box('cgold', (X0 + X1) / 2, .9, WALL + .16, X1 - X0, .1, .36, { tint: .85 });
  // 圓窗（在大殿正中間）
  const ry = 6.6, rr = 2.7; K.push(0, ry, WALL + .1); K.quad('crose', [-rr, -rr, .05], [rr, -rr, .05], [rr, rr, .05], [-rr, rr, .05], { n: [0, 0, 1], uv: [0, 0, 1, 0, 1, 1, 0, 1] }); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2, r = rr + .12; K.beam('cston', [Math.cos(a) * r, Math.sin(a) * r, .12], [Math.cos(b) * r, Math.sin(b) * r, .12], .42, .4, { tint: 1.1 + (i % 2) * .1 }); K.beam('cgold', [Math.cos(a) * (r + .27), Math.sin(a) * (r + .27), .2], [Math.cos(b) * (r + .27), Math.sin(b) * (r + .27), .2], .1, .2); } K.pop(); K.glow(0, ry, WALL + .5, 7, '#ff5a50', .32); K.pool(1.4, .02, -1.6, 7, '#ff6a5a', .3); K.lamp(0, 4.6, WALL + 3, { i: 5, r: 9, color: '#ff8a78', pri: 2, glow: 0 });
  for (const x of [-6.2, 6.2, -14.2, -17.6, 10.6]) lancet(K, x); for (const x of [-4.2, 4.2, -8.3, 8.3, -12.1, -19.8]) pier(K, x, WALL + .9);
  for (const s of [-1, 1]) { drape(K, s * 4.0, 9.4, WALL + 1.0, 1.9, 4.6, -s); K.push(s * 3.35, 0, WALL + 2.1); K.pop(); gargoyle(K, s * 4.2, 3.9, WALL + 1.9, -s); }
  for (const x of [-10.2, -16, 12.6]) { K.push(x, 3, WALL + .5); K.card('cban', 0, 0, 0, 1.3, 3.6, {}); K.box('cgold', 0, 3.58, 0, 1.7, .1, .1); K.pop(); }
  // 火盆、吊燈
  for (const [x, z, s] of [[-5.6, -4.3, 1], [5.6, -4.3, 1], [-11.4, -3.6, 1], [-24.6, -2.8, 1.05]]) brazier(K, L, x, z, s); chandelier(K, -2.9, 7.4, -2.6); chandelier(K, 3.4, 7.8, -3.4, .9); chandelier(K, -17.4, 7, -2.6, .95);
  // 大門：兩扇黑鐵門、金色鉚釘，半開著，外面是紫色的夜
  K.push(-24.2, 0, WALL + .1); K.quad('plain', [-1.6, 0, .08], [1.6, 0, .08], [1.6, 4.9, .08], [-1.6, 4.9, .08], { n: [0, 0, 1], cols: [[.55, .3, .75], [.55, .3, .75], [.16, .1, .34], [.16, .1, .34]] }); for (const s of [-1, 1]) { K.box('cston', s * 1.95, 0, .3, .7, 5.2, .8, { tint: 1.05, ao: .2 }); K.push(s * 1.6, 0, .4, -s * 1.05); K.box('woodDark', -s * .78, .04, 0, 1.56, 4.7, .16, { tint: .8 }); for (const y of [.7, 2.3, 3.9]) K.box('cgold', -s * .78, y, .1, 1.5, .16, .06, { tint: .9 }); K.cyl('cgold', -s * 1.3, 2.1, .12, .16, .16, .06, { seg: 10, rx: Math.PI / 2 }); K.pop(); } K.box('cston', 0, 5.0, .3, 4.8, .7, .9, { tint: 1.1 }); K.box('cgold', 0, 5.7, .3, 5, .12, 1); K.pop(); gargoyle(K, -24.2, 6.2, WALL + .5); K.pool(-23.6, .02, -4.6, 4, '#9a5aff', .5);
  // 靠近鏡頭的地方：一排矮欄杆的影子以外什麼都不放（介面在下面）
  K.shafts.push([1.2, 7.4, WALL + .6, 3.2, 9]);
  flames(K, L, { hot: '#ffe6f2', mid: '#ff5a8c', out: '#8a2ad8' });
  K.build; void T; void T1; return { G: { x0: X0, x1: X1, z0: WALL, z1: 9 }, h: () => 0 };
}
export function front() {}
export const viewZ = 13;
export function view(Fk, s) { Fk.box('cston', s * 1.5, -8, 0, 1, 20, .8, { tint: .7 }); }
export function frame(Fk, i) { const s = i ? 1 : -1; Fk.push(s * .75, -.6, 0); pier(Fk, 0, 0, 12, .95); Fk.pop(); drape(Fk, s * 1.1, 7.6, .7, 2.9, 3.6, -s); }
