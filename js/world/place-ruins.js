// 古代遺跡：月亮剛升起來的黃昏，長滿青苔的紫灰色石城。自己的一塊地：
// 上層石台（巨大的石手指著路）→ 石階 → 下沉的廣場（打瞌睡的大石頭臉，水從嘴巴流出來）→ 裂谷上飄著的石板 → 寶物間 → 大石階 → 月亮門。
// 西邊更遠是石碑圓環（詛咒）和地板會掉下去的機關大廳；東邊是月光下的圓形競技場。
import * as THREE from 'three';
import * as B from './place-build.js';
import { Px, hash, noise, rng, ramp, pickR, mixc, stonesPx, plasterPx } from './tex.js';
import { defMat } from './place-kit.js';
import { spline } from './place-land.js';
import { FLORA, floraAtlas } from './tex-cards.js';
import { sstep, lineD, field, terrain, tube, pond, flora, mist, giant } from './place-wild.js';
import { loft, flames } from './place-rock.js';

// ---------- 材質：紫灰色的大石塊、磨平的石面、地磚、刻花的橫帶 ----------
const RU = ramp('#544d6c', '#786f86', '#9d94a2', '#c0b7ba', '#dcd4ce', '#f4eee2'), MO = ramp('#2f5a52', '#47795a', '#6b9c62', '#9cc27a', '#d0e29c');
defMat('ruin', () => stonesPx({ R: RU, M: 128, cw: 32, ch: 16, row: true, jit: .32, gap: .8, moss: .2, mossR: MO, seed: 25, crack: .2, tone: 1.2, mortar: 0x625a74 }), 8, 4);
defMat('ruinS', () => { const p = plasterPx(ramp('#8b8294', '#a49ba6', '#bab1b6', '#cfc6c4', '#e2dad2', '#f4eee4'), 15, 128, 0); return p; }, 4, 4);
defMat('pave', () => stonesPx({ R: RU, N: 128, cw: 32, ch: 32, row: true, jit: .14, gap: .9, moss: .26, mossR: MO, seed: 35, crack: .24, tone: 1.1, mortar: 0x5e566e }), 4, 4);
defMat('tileR', () => new Px(64, 64).each((x, y) => { const e = Math.min(x, y, 63 - x, 63 - y), r = Math.hypot(x - 31.5, y - 31.5), n = noise(x, y, 9, 0, 6), m = noise(x, y, 15, 0, 16); if (e < 1) return RU[0]; if (m < .3 && e < 13) return pickR(MO, 1.2 + n * 2); if (e < 4) return y > 59 || x > 59 ? RU[1] : RU[5]; if (Math.abs(e - 8) < 1) return RU[1]; if (Math.abs(r - 15) < 1.3 || Math.abs(r - 6) < 1.4) return RU[1]; if (Math.abs(r - 16.8) < .8 || Math.abs(r - 7.9) < .7) return RU[5]; return n > .66 ? RU[4] : n < .28 ? RU[2] : RU[3]; }), 1, 1);
defMat('frieze', () => new Px(96, 32, true).each((x, y) => { const D = RU[1], L = RU[5], M = RU[3], n = noise(x, y, 7, 0, 3); if (y < 3 || y > 28) return y === 2 || y === 29 ? D : n > .6 ? RU[4] : M; const u = x % 32, a = u - 15.5, b = y - 15.5, r = Math.hypot(a, b), k = Math.floor(x / 32); let on = false; // 三種圖案輪流：同心圓、眼睛形狀的橢圓、四顆圓點
  if (k === 0) on = Math.abs(r - 9.5) < 1.5 || Math.abs(r - 4.6) < 1.3; else if (k === 1) on = Math.abs(Math.hypot(a, b * 1.7) - 12) < 1.5 || r < 3.4; else on = Math.hypot(Math.abs(a) - 6, Math.abs(b) - 5) < 3.1; return on ? D : n > .68 ? L : n < .3 ? RU[2] : M; }), 3, 1);

// ---------- 路線和地形 ----------
const R = [[-20.8, 1.5], [-18.5, 2.2], [-16.2, 2.3], [-13.95, 1.4], [-11.0, .8], [-8.8, 1.45], [-6.5, 1.75], [-4.25, 1.2], [-1.85, .55], [.5, .15], [2.85, .5], [5.2, 1.15], [7.5, 1.65], [9.75, 1.25], [12.95, .55], [15.0, 1.2], [17.1, 1.0], [18.9, -.25], [19.2, -2.4]];
const TA = 1.2, TB = 1, TC = 2.4, DY = .3, GATE = [19.2, -5.6]; export const PIT = [-48.4, .5, 6.5, 2.6];
const lin = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const base = x => (x < -20 ? TA * lin(-27.6, -25.2, x) : x < 0 ? TA * (1 - lin(-13.05, -11.9, x)) : x < 11.8 ? TB + (TC - TB) * lin(10.6, 11.9, x) : TB + (TC - TB) * (1 - lin(24.4, 27.4, x)));
const chX = z => .5 + .16 * z, chD = (x, z) => Math.abs(x - chX(z)) - 3.15 - Math.max(0, -z - 3) * .06 + (noise(x * 10 + 500, z * 10 + 500, 15, 0, 9) - .5) * .8; // 裂谷
const PL = [-7.6, -4.4, 3.7, 1.9], plD = (x, z) => (Math.hypot((x - PL[0]) / PL[2], (z - PL[1]) / PL[3]) - 1) * 2.2; // 石頭臉前面的水池
const FLAT = { barn: [-48.4, .8, 7, 2.8, 0], field: [-34, .9, 6.8, 2.6, 0], plaza: [-18, 1.1, 5.2, 2.2, TA], well: [-7.6, .9, 3.2, 1.7, 0], stall: [7.4, .8, 3, 2, TB], battle: [36, .6, 7.4, 3, TB] };
// 後面第一層高台的邊
const BZ = [[-62, -3.4], [-42, -3.4], [-41, -5.6], [-27, -5.6], [-25, -4.6], [-13, -4.6], [-11.6, -6.6], [-3.4, -6.6], [4.6, -4.4], [11.4, -4.4], [12.6, -5.6], [16, -7.4], [22.6, -7.4], [25, -5], [28, -6], [30, -8.4], [43, -8.4], [62, -8.4]];
const lerpX = (T, x) => { for (let i = 0; i < T.length - 1; i++) if (x < T[i + 1][0]) { const k = Math.max(0, (x - T[i][0]) / (T[i + 1][0] - T[i][0])); return T[i][1] + (T[i + 1][1] - T[i][1]) * k; } return T[T.length - 1][1]; };
const raw = (x, z) => {
  const n = noise(x * 10 + 400, z * 10 + 400, 34, 0, 3), n2 = noise(x * 10 + 400, z * 10 + 400, 90, 0, 8), d = lineD(x, z, R); let y = base(x);
  y += (n - .45) * .4 * sstep(1.6, 4, d); y -= sstep(5.5, 5.75, z + (n - .5) * .5) * .75 + sstep(8, 14, z) * .8;
  const w = lerpX(BZ, x) - z + (n - .5) * .6, low = 1 - .55 * sstep(30, 32, x) * sstep(44, 42, x); y += (1.3 + n2 * 1.1) * low * sstep(0, .12, w) + (.8 + n2 * 1.2) * low * sstep(2.6, 2.75, w + n); y += (-7 - y) * sstep(-11.5, -17, z);
  for (const k in FLAT) { const f = FLAT[k], q = Math.hypot(Math.max(0, Math.abs(x - f[0]) - f[2]), Math.max(0, Math.abs(z - f[1]) - f[3])); if (q < 1.3) y += (f[4] - y) * sstep(1.3, .1, q); }
  R.forEach(([a, b], i) => { if (i > 7 && i < 11) return; const q = Math.hypot(x - a, z - b); if (q < 1.4) y += (base(a) - y) * sstep(1.4, .95, q); });
  const p = plD(x, z); if (p < .4) y += (-.9 - y) * sstep(.12, -.35, p);
  const c = chD(x, z); if (c < .6) y += (-5.2 - y) * sstep(.12, -.5, c);
  const t = Math.max(Math.abs(x - PIT[0]) - PIT[2], Math.abs(z - PIT[1]) - PIT[3]); if (t < .1) y += (-3.4 - y) * sstep(.05, -.12, t); return y;
};
let HF = null; const H = (x, z) => (HF ||= field(raw, { x0: -84, x1: 78, z0: -34, z1: 32, s: .4 }))(x, z);
const walkY = (x, z) => { for (let i = 8; i < 11; i++) if (Math.hypot(x - R[i][0], z - R[i][1]) < 1.35) return SPOTS[i][2]; if (Math.abs(x - PIT[0]) < PIT[2] + .3 && Math.abs(z - PIT[1]) < PIT[3] + .3) return 0; if (chD(x, z) < .3 && Math.abs(z - .6) < 1.6) return TB * lin(-3.4, 4.2, x); return H(x, z); };
export const SPOTS = R.map(([x, z], i) => [x, z, i > 7 && i < 11 ? [DY, DY + .22, .82][i - 8] : base(x) + .02]);
export const L1 = 0;
export const bounds = { x0: -21.5, x1: 19.5, z0: -2.6, z1: 4 };
export const boardCam = { dist: 31, pitch: .39, yaw: 0, fov: 26, foc: 4.8, fof: 9.5, fr: 20, dof: .95 };
const mk = (k, o = {}) => ({ pos: [FLAT[k][0], FLAT[k][4], FLAT[k][1]], cam: { pitch: .175, foc: 3.4, fof: 5.6, fr: 14, dof: 1.05, ...o.cam }, mood: `ruins_${k}`, ...o });
export const marks = { plaza: mk('plaza'), barn: mk('barn', { cam: { pitch: .23 } }), well: mk('well', { spot: [0, .1, -5] }), stall: mk('stall'), field: mk('field'), battle: mk('battle') };
export const stageOf = { trap: 'barn', rockfall: 'barn', curse: 'field', rabbit: 'plaza', lockbox: 'stall', merchant: 'plaza' };
export const titlePath = null;
export const butterflies = [];
export const FOLK = [
  { id: 'scout', y: TC + .02, p: [[14.2, -2.6]], face: 'left' }, { id: 'goblin1', y: .02, p: [[-10.6, -1.6]], face: 'right' }, { id: 'goblin2', y: TB + .02, v: .8, p: [[5.2, -1.9], [8.8, -2.0]] }, { id: 'villager2', y: TA + .02, v: .6, p: [[-16.4, -1.3], [-15.0, -1.1]] },
];

// ---------- 小零件 ----------
const E = [], FI = k => FLORA.indexOf(k), put = (k, x, z, s = 1, o = {}) => E.push([x, (o.y ?? H(x, z)) - .05 * s, z, s, FI(k), o.t ?? 1, o.w ?? (['vine', 'drape'].includes(k) ? -1 : ['caps', 'bigcap', 'moss', 'shelf', 'stag'].includes(k) ? 0 : .7)]);
export const TI = [1.03, 1, 1.03], CY = [.5, 1.9, 2.1];
// 石柱：直的溝、柱頭；broken 就從中間斷掉
export function pillar(K, x, z, { y = H(x, z), h = 3.4, r = .42, broken = false, tint = TI, lean = 0 } = {}) {
  K.push(x, y, z); B.foot(K, r * 3, r * 3, 0, 0); K.box('ruin', 0, -.4, 0, r * 3, .62, r * 3, { ao: .2, tint }); K.cyl('ruinS', 0, .22, 0, r * 1.32, r * 1.18, .2, { seg: 12, tint });
  const S = 12, n = broken && h < 1.8 ? 1 : 3; for (let j = 0; j < n; j++) K.cyl('ruinS', lean * j * .06, .42 + (h - .42) * j / n, 0, r * (1 - j * .05), r * (1 - (j + 1) * .05), (h - .42) / n - .025, { seg: S, tint: tint.map(v => v * (.92 + hash(j, x * 9 | 0) * .14)), ao: j ? .08 : .2, ry: j * .2 });
  if (broken) { K.cyl('ruinS', 0, h - .02, 0, r * .86, r * .8, r * .3, { seg: 7, tint, cap: 'ruin' }); K.box('ruinS', -r * .3, h + r * .2, -.05, r * .8, r * .55, r * .9, { tint, rz: .22, ry: .4 }); } else { K.cyl('ruinS', 0, h - .02, 0, r * .92, r * 1.4, .24, { seg: 12, tint: tint.map(v => v * 1.05) }); K.box('ruin', 0, h + .22, 0, r * 2.9, .24, r * 2.9, { tint: tint.map(v => v * 1.08) }); } K.pop();
}
const drum = (K, x, z, ry = 0, r = .42, l = .9, y = H(x, z)) => { K.push(x, y + r * .82, z, ry); K.cyl('ruinS', -l / 2, 0, 0, r, r * .97, l, { seg: 12, rz: -Math.PI / 2, tint: TI }); K.cyl('ruinS', -l / 2, 0, 0, r, r * .97, l, { seg: 12, rz: -Math.PI / 2, tint: TI }); K.pop(); };
// 拱門：兩根方柱、一塊塊拼成的拱；cut：拱缺掉幾塊
export function arch(K, x, y, z, { w = 2.2, h = 2.2, d = .8, t = .62, top = .5, cut = 0, ry = 0, tint = TI, frieze = true, n = 9 } = {}) {
  K.push(x, y, z, ry); const R0 = w / 2; for (const s of [-1, 1]) { K.box('ruin', s * (R0 + t / 2), -.6, 0, t, h + .6, d, { tint, ao: .2 }); K.box('ruinS', s * (R0 + t / 2), h - .02, 0, t + .16, .18, d + .16, { tint: tint.map(v => v * 1.08) }); }
  for (let i = 0; i < n; i++) { if (cut && i >= n - cut) continue; const a = Math.PI * (i + .5) / n, c = Math.cos(a), s = Math.sin(a); K.box('ruinS', -c * R0, h + .16 + s * R0, 0, Math.PI * (R0 + t / 2) / n - .03, t, d + (i % 2 ? .06 : 0), { rz: Math.PI / 2 - a, bottom: true, tint: tint.map(v => v * (.9 + hash(i, x * 7 | 0) * .2)) }); }
  if (top && !cut) { K.box(frieze ? 'frieze' : 'ruin', 0, h + .2 + R0 + t, 0, w + t * 2 + .2, top, d + .1, { tint }); K.box('ruinS', 0, h + .2 + R0 + t + top, 0, w + t * 2 + .5, .16, d + .36, { tint: tint.map(v => v * 1.08) }); } K.pop();
}
// 刻在石頭上會發光的圓形記號：外圈（留一個缺口）、裡面的點
function glyph(K, x, y, z, s = 1, { k = 0, c = CY, ry = 0, glow = .5, flat = false } = {}) {
  K.push(x, y, z, ry, s); if (flat) K.pushM(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); const N = 20, ring = (r, w, a0 = 0, a1 = 1) => { for (let i = 0; i < N; i++) { const p = i / N, q = (i + 1) / N; if (p < a0 || q > a1 + .001) continue; const f = (t, e) => { const a = t * 6.2832 - Math.PI / 2; return [Math.cos(a) * (r + e), Math.sin(a) * (r + e), 0]; }; K.quad('plain', f(p, w), f(q, w), f(q, 0), f(p, 0), { tint: c, n: [0, 0, 1] }); } };
  ring(.46, .07, k === 1 ? .1 : 0, k === 1 ? .9 : 1); if (k === 0) { ring(.24, .06); ring(0, .1); } else if (k === 1) { ring(0, .2); } else for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.571; K.push(Math.cos(a) * .22, Math.sin(a) * .22, 0); ring(0, .1); K.pop(); } if (flat) K.pop(); if (glow) K.glow(0, 0, .15, 1.9, '#5fe0ff', glow); K.pop();
}
// 地形很陡的地方自動砌成一塊塊的石牆和石台（高度一層一層的，頂上長青苔）
function masonry(K, { x0, x1, z0, z1, s = .84, skip }) {
  const nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), C = new Map(), hs = [[s, 0], [-s, 0], [0, s], [0, -s]];
  const cell = (a, b) => { const k = a * 1000 + b; let c = C.get(k); if (c) return c; const x = x0 + (a + .5) * s, z = z0 + (b + .5) * s, me = H(x, z); let lo = me, hi = me; for (const [p, q] of hs) { const h = H(x + p, z + q); lo = Math.min(lo, h); hi = Math.max(hi, h); } const on = !skip(x, z) && hi - lo > (z > 6.4 ? .5 : .17) && me > -4.6, path = lineD(x, z, R) < 1.5; c = { x, z, on, lo, path, y: on ? (path ? me : Math.round(me / .28) * .28 + [-.28, 0, 0, 0, 0, 0, .14, .28][hash(a, b, 5) * 8 | 0] * (me > -.2 ? 1 : 2.4)) : me - .1 }; C.set(k, c); return c; };
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const c = cell(a, b); if (!c.on) continue; const { x, z, y } = c, h = s / 2, dk = Y => .34 + .66 * sstep(-3.6, .2, Y), t = .9 + hash(a, b, 6) * .2, cool = sstep(1, 4, y), T = [t * (1 - .1 * cool), t * (1 - .05 * cool), t * (1 + .06 * cool)];
    const face = (n, p, q, N, sh) => { const y0 = Math.min(n.y, n.on ? n.y : c.lo - .3); if (y0 > y - .02) return; const u = N[0] ? z : x, d0 = dk(y0) * .78, d1 = dk(y); K.quad('ruin', [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y, q[1]], [p[0], y, p[1]], { n: N, uv: [u, y0, u + s, y0, u + s, y, u, y], cols: [d0, d0, d1, d1], tint: T.map(v => v * sh) }); };
    face(cell(a, b + 1), [x - h, z + h], [x + h, z + h], [0, 0, 1], 1); face(cell(a + 1, b), [x + h, z + h], [x + h, z - h], [1, 0, 0], 1); face(cell(a - 1, b), [x - h, z - h], [x - h, z + h], [-1, 0, 0], 1); const g = hash(a, b, 8) > .45 && !c.path ? [.72, 1.02, .74] : [1, 1, 1], q = dk(y); K.quad('pave', [x - h, y, z + h], [x + h, y, z + h], [x + h, y, z - h], [x - h, y, z - h], { n: [0, 1, 0], uv: [x, -z - s, x + s, -z - s, x + s, -z, x, -z], tint: T.map((v, i) => v * g[i] * q * 1.06) }); }
}
const STAIR = (x, z) => (x > -13.3 && x < -11.6 && z > -1.1 && z < 3.1) || (x > 10.3 && x < 12.3 && z > -1.6 && z < 3.2), POOLZ = (x, z) => plD(x, z) < .5, PITZ = (x, z) => Math.abs(x - PIT[0]) < PIT[2] + .7 && z > PIT[1] - PIT[3] - .3 && z < 3.9, GZ = (x, z) => Math.abs(x - GATE[0]) < 3 && z > -9 && z < -3;
const noM = (x, z) => STAIR(x, z) || POOLZ(x, z) || PITZ(x, z) || GZ(x, z);
const groundH = (x, z) => { let y = H(x, z); if (STAIR(x, z)) return y - .5; if ((POOLZ(x, z) && z > -5.4) || z < -12.4 || z > 11.4) return y; let lo = y; for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]]) lo = Math.min(lo, H(x + a, z + b)); return y - sstep(.14, .36, y - lo) * (y - lo + .3); };
function stairs(K, x0, x1, y0, y1, z0, z1, n = 6) { for (let i = 0; i < n; i++) { const up = y1 > y0, k = up ? i + 1 : n - i, w = (x1 - x0) / n, y = Math.min(y0, y1) + Math.abs(y1 - y0) * (up ? (i + .6) / n : (n - i - .4) / n); void k; K.box('ruin', x0 + (i + .5) * w, y - .9, (z0 + z1) / 2, w + .02, .9, z1 - z0 + (hash(i, 3) - .5) * .14, { faces: 'xXYZ', tint: TI.map(v => v * (1.02 + hash(i, x0 | 0) * .12)) }); } }

// 打瞌睡的大石頭臉：閉著眼、張著嘴，水從嘴裡流出來。原點在下巴下面
function sleeper(K, x, y, z, { s = 1, ry = 0, rz = 0 } = {}) {
  K.pushM(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, ry, rz)), new THREE.Vector3(s, s, s)));
  const g = (a, b, A, C, sa, sb) => Math.exp(-(((a - A) / sa) ** 2) - (((b - C) / sb) ** 2)), M = 46, N = 64, P = (j, i) => { const b = -1.35 + 2.75 * j / (M - 1), t = i / (N - 1) * 2 - 1, a = Math.sign(t) * Math.abs(t) ** 1.35 * Math.PI, m = Math.abs(a); // b 緯度、a 經度（0 是正面）
    let r = 1 - .06 * sstep(.2, 1.3, b); r += .11 * g(m, b, .42, .36, .34, .075) + .09 * g(m, b, .42, .13, .22, .11) - .045 * g(m, b, .42, .035 + .10 * (m - .42) ** 2 * 6, .26, .026) - .05 * g(m, b, .40, .245, .30, .05); // 眉骨、眼皮、眼縫
    const nz = sstep(.36, .30, b) * sstep(-.20, -.13, b); r += .24 * nz * (.45 + .55 * sstep(.3, -.12, b)) * Math.exp(-((m / (.10 + .07 * sstep(.2, -.14, b))) ** 2)) + .05 * g(m, b, .17, -.12, .06, .05); // 鼻子
    r += .055 * g(m, b, .62, -.2, .26, .2); const e = Math.hypot(a / .27, (b + .44) / .15); r += .075 * Math.exp(-(((e - 1.12) / .28) ** 2)); r -= .34 * sstep(1, .62, e); r += .08 * g(m, b, 0, -.82, .4, .14) + .13 * g(m, b, 1.52, .06, .10, .26); // 臉頰、嘴、下巴、耳朵
    const c = Math.cos(b); return [Math.sin(a) * c * r * 1.95, Math.sin(b) * r * 2.35 + 2.15, Math.cos(a) * c * r * 1.95, e, b, m]; };
  loft(K, 'ruinS', Array.from({ length: M }, (_, j) => Array.from({ length: N }, (_, i) => P(j, i).slice(0, 3))), { col: (j, i) => { const [, Y, , e, b, m] = P(j, i), mo = sstep(.62, .9, b + (noise(i * 4, j * 4, 12, 0, 5) - .5) * .7), eye = Math.exp(-(((b - .035) / .035) ** 2)) * sstep(.75, .55, Math.abs(m - .42) * 2.6), k = (1 - .8 * sstep(1.05, .7, e)) * (1 - .5 * eye) * (.72 + .28 * sstep(0, 1.6, Y)), S = [1.0, .95, 1.05], G = [.52, .86, .50]; return S.map((v, q) => (v + (G[q] - v) * mo) * k); } });
  const on = (a, b, up) => { const t = Math.sign(a) * (Math.abs(a) / Math.PI) ** (1 / 1.35), q = P((b + 1.35) / 2.75 * (M - 1), (t + 1) / 2 * (N - 1)), l = 1 + up; return [q[0] * l, (q[1] - 2.15) * l + 2.15, q[2] * l]; }, line = (f, w, tint, n = 9) => tube(K, 'ruinS', Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1, [a, b, up] = f(t); return [...on(a, b, up ?? .01), w * (1 - .75 * t * t) + .012]; }), { seg: 6, sub: 2, moss: 0, rough: 0, tint });
  for (const e of [-1, 1]) { line(t => [e * (.44 + t * .25), .075 - .075 * (1 - t * t), .012], .052, [.26, .20, .34]); line(t => [e * (.44 + t * .29), .40 + .05 * (1 - t * t) - (t > 0 ? .05 * t : 0), .035], .10, [.88, .84, .92]); line(t => [e * (.44 + t * .2), .215 + .03 * (1 - t * t), .006], .026, [.55, .50, .62]); } line(t => [t * .3, -.27 + .035 * (1 - t * t), .02], .10, [1.06, .94, .98]); line(t => [t * .26, -.60 - .03 * (1 - t * t), .02], .115, [1.06, .94, .98]);
  for (let i = 0; i < 15; i++) { const a = (i - 7) * .235; K.push(Math.sin(a) * 1.78, 3.42 - Math.abs(i - 7) * .012, Math.cos(a) * 1.78, a); K.box('frieze', 0, 0, 0, .46, .46, .3, { tint: [1.02, .98, 1.08], uo: i * .75 }); K.pop(); } // 頭上的石帶
  K.box('ruinS', 0, 3.6, 1.9, .5, .62, .16, { tint: [1.1, 1.05, 1.15], rz: .02 }); glyph(K, 0, 3.91, 2.0, .42, { k: 0, glow: .6 });
  K.pop();
}
// 從地裡伸出來、指著路的大石手
function hand(K, x, z, s = 1) {
  K.push(x, H(x, z), z, 0, s); B.foot(K, 2, 1.6, 0, 0); const t = (p, o = {}) => tube(K, 'ruinS', p, { seg: 10, sub: 4, moss: .75, mossT: [.55, .9, .55], tint: [1.02, .97, 1.08], rough: .03, cap: true, ...o });
  t([[-.1, -.5, 0, .74], [-.05, .5, 0, .64], [0, 1.3, 0, .56], [.06, 1.75, 0, .6]]); K.cyl('frieze', -.03, .72, 0, .74, .72, .42, { seg: 14, tint: TI }); K.cyl('ruinS', -.03, .64, 0, .8, .78, .1, { seg: 14, tint: TI }); K.cyl('ruinS', -.03, 1.13, 0, .77, .75, .1, { seg: 14, tint: TI });
  t([[.05, 1.55, 0, .5], [.14, 2.0, 0, .74], [.34, 2.45, 0, .78], [.5, 2.82, -.02, .58], [.56, 3.05, -.02, .3]], { sq: .8 }); // 手掌
  t([[.62, 2.86, .02, .30], [1.3, 2.93, .04, .275], [1.95, 2.94, .05, .25], [2.55, 2.93, .05, .22], [2.78, 2.92, .05, .12]]); K.cyl('ruinS', 1.38, 2.93, .04, .29, .29, .05, { seg: 10, rz: -Math.PI / 2, tint: [.8, .76, .88] }); K.cyl('ruinS', 2.0, 2.94, .05, .265, .265, .05, { seg: 10, rz: -Math.PI / 2, tint: [.8, .76, .88] }); // 食指
  [[2.42, .27], [1.98, .26], [1.58, .22]].forEach(([y, r], i) => t([[.7, y, .05, r], [1.12 - i * .05, y - .02, .16, r], [1.18 - i * .06, y - .05, .48, r * .96], [.86 - i * .04, y - .06, .72, r * .9], [.5, y - .04, .74, r * .7]])); // 握起來的三根
  t([[.02, 2.35, .42, .3], [.2, 2.72, .66, .27], [.62, 2.98, .66, .24], [1.0, 3.08, .56, .19], [1.12, 3.1, .52, .1]]); K.pop(); // 拇指
}
// 終點的月亮門：一圈石塊、裡面是發光的薄膜，上面飄著幾塊
function moonGate(K, x, y, z) {
  K.push(x, y, z); B.foot(K, 6, 2.4, 0, 0); for (let i = 0; i < 3; i++) K.box('ruin', 0, i * .18 - .5, .5 - i * .3, 6.2 - i * .8, .68, 2.7 - i * .5, { tint: TI.map(v => v * (1.02 + i * .05)) }); const cy = 2.95, N = 16;
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 6.2832 - Math.PI / 2, up = i === 8 || i === 9 ? .22 : i === 5 ? .1 : 0, r = 2.32 + up; K.pushM(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * r, cy + Math.sin(a) * r, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a - Math.PI / 2)), new THREE.Vector3(1, 1, 1))); K.box(i % 4 === 1 ? 'frieze' : 'ruinS', 0, -.36, 0, 6.2832 * 2.32 / N - .05, .74, .8 + (i % 2) * .12, { tint: TI.map(v => v * (.95 + hash(i, 4) * .16)), bottom: true }); if (i % 2 === 0) { K.push(0, 0, .48); glyph(K, 0, 0, 0, .42, { k: i / 2 % 3, glow: 0 }); K.pop(); } K.pop(); }
  for (let k = 0; k < 4; k++) { const r0 = 1.96 * (1 - k / 4), r1 = 1.96 * (1 - (k + 1) / 4), c0 = [[.30, 1.0, 1.5], [.22, .62, 1.25], [.32, .46, 1.05], [.7, .72, 1.3]][k], c1 = [[.22, .62, 1.25], [.32, .46, 1.05], [.7, .72, 1.3], [1.05, 1.05, 1.5]][k]; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832, b = (i + 1) / 28 * 6.2832, f = (t, r) => [Math.cos(t) * r, cy + Math.sin(t) * r, -.06]; K.quad('plain', f(a, r0), f(b, r0), f(b, r1 + .001), f(a, r1 + .001), { n: [0, 0, 1], cols: [c0, c0, c1, c1] }); } }
  K.glow(0, cy, .4, 7, '#6ad0ff', .28); K.glow(0, cy, .5, 2.6, '#e0d8ff', .22); K.lamp(0, 2.4, 1.8, { i: 6, r: 9, color: '#7ad4ff', glow: 0, pri: 3 }); K.pool(0, .06, 2.4, 6.5, '#4ac0ff', .4);
  for (const s of [-1, 1]) { pillar(K, s * 3.6, .6, { y: -.1, h: s > 0 ? 2.1 : 3.6, broken: s > 0 }); } K.pop();
}
// 飄在半空中、慢慢上下的石頭
function floaters(K, list) { list.forEach(([x, y, z, s, k], i) => K.part(q => { q.push(x, y, z, i); q.box(k ? 'frieze' : 'ruin', 0, 0, 0, s, s * .5, s * .8, { tint: TI, bottom: true, rz: .1 }); q.cyl('ruin', 0, -s * .55, 0, s * .06, s * .5, s * .56, { seg: 6, tint: [.8, .76, .9] }); q.pop(); }, (g, dt, t) => { g.position.y = Math.sin(t * .6 + i * 1.7) * .16; })); }

// ---------- 蓋場景 ----------
export function land(K, world, T, { path, title }) {
  E.length = 0; void title; const r = rng(71), G = { x0: -62, x1: 46, z0: -13, z1: 13, theme: T, roads: [], stones: [], fields: [], foots: K.foots, edges: [], slabs: path.length ? SPOTS.map(([x, z]) => ({ x, z })) : [] };
  const mA = spline([[-62, .8], [-48, 1], [-41, 1.2], [-34, 1.4], [-27, 1.6], ...R.slice(0, 4), [-13, 1.2]], 6), mB = spline([[-12, .9], ...R.slice(4, 8), [-3, .9]], 6), mC = spline([[4, .8], ...R.slice(11), [19.2, -4]], 6);
  G.roads.push({ pts: mA, w: 2.1 }, { pts: mB, w: 2.1 }, { pts: mC, w: 2.1 }, { pts: spline([[17, 1], [22, 1.4], [29, 1], [36, .8], [46, .8]], 5), w: 1.8 });
  G.stones.push({ x: -7.6, z: -.8, rx: 4, rz: 1.6 }, { x: 7.4, z: -1.2, rx: 3.6, rz: 1.8 }, { x: 18.6, z: -2, rx: 3.4, rz: 2.4 }, { x: -18, z: -.6, rx: 4.4, rz: 1.8 }, { x: -34, z: .4, rx: 5, rz: 2.4 }, { x: 36, z: .4, rx: 7, rz: 3 }); G.cobAt = () => .72;
  const tint = (x, z) => { const n = noise(x * 10 + 400, z * 10 + 400, 46, 0, 21), d = lineD(x, z, R), a = sstep(.45, .75, n) * sstep(.9, 2.4, d), b = sstep(5, 10, z); return [(1.02 - a * .22) * (1 - b * .3), (.98 - a * .04) * (1 - b * .26), (1.08 - a * .22) * (1 - b * .12)]; };
  terrain(K, groundH, { tint, x0: G.x0, x1: G.x1, z0: G.z0, z1: G.z1, sx: .5, sz: .5, G, skip: (x, z) => chD(x, z) < -.9 || (Math.abs(x - PIT[0]) < PIT[2] - .6 && Math.abs(z - PIT[1]) < PIT[3] - .6) });
  for (const [x0, x1, z0, z1] of [[-84, 78, -34, -12.6], [-84, 78, 12.6, 30], [-84, -61.5, -12.6, 12.6], [45.5, 78, -12.6, 12.6]]) terrain(K, H, { x0, x1, z0, z1, sx: 1.5, sz: 1.5, mat: 'grassT', G, dy: -.05, tint: () => [.6, .62, .86] });
  masonry(K, { x0: -61, x1: 45.5, z0: -12.4, z1: 11.4, skip: noM }); masonry(K, { x0: 45.62, x1: 60, z0: -12.4, z1: -7.3, skip: noM });
  stairs(K, -13.15, -11.8, TA, 0, -1.2, 3.1); stairs(K, 10.5, 12, TB, TC, -1.7, 3.2, 7); for (const [x, z0, y] of [[-12.5, -1.5, TA], [-12.5, 3.4, TA], [11.2, -2, TC], [11.2, 3.5, TC]]) { K.box('ruin', x, y - 1.5, z0, 1.9, 1.75, .5, { tint: TI }); K.box('ruinS', x, y + .25, z0, 2.05, .14, .64, { tint: TI.map(v => v * 1.08) }); }
  // ---------- 水：石頭臉的水池、裂谷底的河 ----------
  pond(K, plD, { x0: -11.6, x1: -3.6, z0: -6.6, z1: -2.2, y: -.16, s: .4, deep: '#0d4a68', mid: '#1f7f96', shal: '#6ad0c4', glow: .55, drop: [-7.35, -4.15] });
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832, x = PL[0] + Math.cos(a) * (PL[2] + .22), z = PL[1] + Math.sin(a) * (PL[3] + .2); if (z < -5.6) continue; K.box('ruinS', x, -.4, z, .84, .56 + (hash(i, 2) > .86 ? -.2 : 0), .42, { ry: -Math.atan2(Math.cos(a) * PL[3], -Math.sin(a) * PL[2]), tint: TI.map(v => v * (.94 + hash(i, 7) * .18)), ao: .2 }); }
  pond(K, (x, z) => chD(x, z) + .2, { x0: -5, x1: 6, z0: -13, z1: 13, y: -4.3, s: .6, deep: '#0c4a6a', mid: '#1c86a0', shal: '#58d8d8', glow: 1.3 });
  sleeper(K, -7.6, -.75, -6.9, { s: 1, rz: .1, ry: .06 });
  { const [x, y1, z] = [-7.52, .62, -5.0], w = .62; for (let i = 0; i < 5; i++) { const f = t => { const u = t * 1.0; return [z + u * .72, y1 - u * u * .8]; }, [z0, a0] = f(i / 5), [z1, a1] = f((i + 1) / 5); K.quad('falls', [x - w / 2, a1, z1], [x + w / 2, a1, z1], [x + w / 2, a0, z0], [x - w / 2, a0, z0], { uv: [0, (i + 1) * .3, w, (i + 1) * .3, w, i * .3, 0, i * .3], cols: [[1, (i + 1) / 5, 1], [1, (i + 1) / 5, 1], [1, i / 5, 1], [1, i / 5, 1]], n: [0, .3, 1] }); } K.glow(x, -.05, z + .8, 1.8, '#bff4ff', .3); }
  // 裂谷後面掉下來的大瀑布
  for (const [x, z, w, y1] of [[-.6, -11.3, 3, 2.7], [2.5, -11.3, 1.3, 2.7]]) for (let i = 0; i < 6; i++) { const q = t => y1 - (y1 + 4.2) * t, a = i / 6, b = (i + 1) / 6; K.quad('falls', [x - w / 2, q(b), z + b * .5], [x + w / 2, q(b), z + b * .5], [x + w / 2, q(a), z + a * .5], [x - w / 2, q(a), z + a * .5], { uv: [0, b * 6, w * .85, b * 6, w * .85, a * 6, 0, a * 6], cols: [[1, b, 1], [1, b, 1], [1, a, 1], [1, a, 1]], n: [0, .3, 1] }); }
  K.box('ruin', .9, -5, -12.2, 10.6, 8.2, 1.2, { tint: TI.map(v => v * .92) }); K.box('ruinS', .9, 3.2, -12.1, 11, .24, 1.7, { tint: TI.map(v => v * 1.08) }); for (const [x, w, y] of [[-.6, 3, 2.4], [1.4, 1.3, 3.0]]) { void y; for (const q of [-1, 1]) K.box('ruinS', x + q * (w / 2 + .12) + (w < 2 ? 1.1 : 0), 1.7, -11.5, .3, 1.5, .8, { tint: TI }); }
  // ---------- 飄著的石板（格子 8～10） ----------
  for (let i = 8; i < 11; i++) { const [x, z] = R[i], y = SPOTS[i][2]; K.push(x, y, z, hash(i, 3) * .5 - .25); K.cyl('pave', 0, -.42, 0, 1.12, 1.16, .4, { seg: 8, ry: .39, tint: [1.1, 1.06, 1.14], cap: 'pave' }); K.cyl('ruin', 0, -1.0, 0, .62, 1.12, .6, { seg: 8, ry: .39, tint: [.86, .82, .98] }); K.cyl('ruin', .06, -1.75, 0, .1, .6, .78, { seg: 7, tint: [.62, .62, .84] }); K.pop(); K.glow(x, y - 1.5, z + .3, 2.4, '#5fe0ff', .55); }
  K.lamp(.5, -1.4, 1.4, { i: 9, r: 7, color: '#5ad8ff', glow: 0, pri: 1 });
  floaters(K, [[-2.9, 1.9, -3.4, .8, 0], [.2, 2.7, -5.6, 1.1, 1], [2.9, 1.4, -3.0, .62, 0], [-.9, .1, 3.5, .5, 0], [3.0, -.2, 3.2, .6, 1], [18.0, 8.6, -5.8, .7, 0], [20.6, 8.4, -5.4, .6, 0], [-34, 4.6, -4.6, .8, 1], [-37.4, 3.5, -4, .55, 0]]);
  // ---------- 地標 ----------
  hand(K, -19.6, -2.1, .92); moonGate(K, GATE[0], TC, GATE[1]);
  // 上層石台：斷掉的柱廊、倒下的柱子
  for (const [x, z, h, b] of [[-23.4, -3.2, 3.6, 0], [-15.6, -3.3, 3.5, 0], [-13.4, -3.3, 3.5, 0], [-25.8, -2.8, 1.7, 1], [-23.8, 4.8, 1.0, 1], [-13.9, 4.8, .8, 1]]) pillar(K, x, z, { h, broken: !!b }); K.box('frieze', -14.5, H(-14.5, -3.3) + 3.94, -3.3, 3.4, .5, 1, { tint: TI, bottom: true }); K.box('ruinS', -14.5, H(-14.5, -3.3) + 4.44, -3.3, 3.8, .18, 1.3, { tint: TI.map(v => v * 1.08) }); drum(K, -23.6, .2, .5); drum(K, -24.5, .9, .2, .42, .8);
  // 廣場兩邊的拱門
  arch(K, -11.9, 0, -3.6, { w: 1.5, h: 1.9, cut: 4 }); arch(K, -2.9, 0, -4.4, { w: 1.4, h: 2.0, t: .55 }); for (const [x, z, h, b] of [[-3.6, 4.4, .9, 1]]) pillar(K, x, z, { h, broken: !!b }); drum(K, -9.2, 4.4, -.2); drum(K, -5.4, 4.6, .3, .42, .7);
  // 寶物間：一排壁龕，裡面有金色的光
  { const y = TB, z = -3.5; K.box('ruin', 7.4, y - .4, z - .75, 7.6, 3.9, .8, { tint: TI, ao: .15 }); K.box('frieze', 7.4, y + 2.62, z - .3, 7.9, .5, .5, { tint: TI.map(v => v * 1.04) }); K.box('ruinS', 7.4, y + 3.12, z - .4, 8.2, .18, .9, { tint: TI.map(v => v * 1.1) }); for (let i = 0; i < 4; i++) { const x = 4.65 + i * 1.83, dk = [.17, .11, .2]; K.quad('plain', [x - .5, y + .5, z - .32], [x + .5, y + .5, z - .32], [x + .5, y + 1.75, z - .32], [x - .5, y + 1.75, z - .32], { n: [0, 0, 1], cols: [[.74, .42, .18], [.74, .42, .18], dk, dk] }); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI, b = (k + 1) / 7 * Math.PI; K.tri('plain', [x, y + 1.75, z - .32], [x + Math.cos(a) * .5, y + 1.75 + Math.sin(a) * .42, z - .32], [x + Math.cos(b) * .5, y + 1.75 + Math.sin(b) * .42, z - .32], { n: [0, 0, 1], tint: dk }); } for (const s of [-1, 1]) K.box('ruinS', x + s * .62, y + .3, z - .2, .22, 1.55, .3, { tint: TI }); K.box('ruinS', x, y + .3, z - .12, 1.5, .2, .5, { tint: TI.map(v => v * 1.1) });
      const it = i; if (it === 0) { K.cyl('gold', x, y + .5, z - .1, .09, .2, .1, { seg: 8 }); K.cyl('gold', x, y + .6, z - .1, .2, .24, .34, { seg: 10 }); } else if (it === 1) { for (let q = 0; q < 6; q++) K.cyl('gold', x - .2 + (q % 3) * .2, y + .5 + (q / 3 | 0) * .08, z - .12 + (q & 1) * .08, .13, .13, .07, { seg: 9 }); } else if (it === 2) { K.cyl('gold', x, y + .5, z - .1, .22, .1, .12, { seg: 8 }); K.cyl('plain', x, y + .64, z - .1, .05, .19, .16, { seg: 6, tint: [1.6, .5, .9] }); K.cyl('plain', x, y + .8, z - .1, .19, .02, .2, { seg: 6, tint: [2, .8, 1.2] }); } else { K.cyl('ruinS', x, y + .5, z - .1, .16, .24, .3, { seg: 9, tint: [.9, 1.1, 1.3] }); K.cyl('ruinS', x, y + .8, z - .1, .12, .16, .1, { seg: 9, tint: [.9, 1.1, 1.3] }); } K.glow(x, y + .75, z + .1, 1.5, '#ffc060', .3); } for (const s of [-1, 1]) pillar(K, 7.4 + s * 4.1, z + .2, { y, h: 3.2, r: .4 }); K.lamp(7.4, y + 1, z + 1.2, { i: 3.4, r: 6, color: '#ffb860', glow: 0, pri: 2 }); }
  { const g = giant(K, 9.6, -7.6, { r: 1.5, seed: 77, ground: (x, z) => H(x, z), moss: .7, h: 16, roots: [[-.7, 3.4], [0, 2.8], [.7, 3.2], [1.6, 3], [-1.6, 3], [2.6, 2]], tint: [.92, .82, .90] }); void g; }
  // 大石階兩邊和高台
  for (const [x, z, h, b] of [[13.6, -3.4, 3.4, 0], [15.6, -4.4, 1.6, 1], [22.6, -1.4, 3.6, 0], [23.4, 1.6, 1.4, 1], [9.9, 4.6, .8, 1], [14.2, 4.4, 1.0, 1], [20.6, 4.2, .8, 1]]) pillar(K, x, z, { h, broken: !!b }); drum(K, 21.8, 2.9, .9); drum(K, 16.6, 4.2, .1, .42, 1.1);
  // ---------- 石碑圓環（field） ----------
  { const [cx, , cz] = marks.field.pos; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 - i * .145), x = cx + Math.cos(a) * 6.9, z = cz - .8 - Math.sin(a) * 4.0, h = 2 + hash(i, 5) * 1.5, y = H(x, z); if (i === 6) { K.push(x, y, z, .4); K.box('ruin', 0, -.1, 0, 2.6, .5, .95, { tint: TI, rz: .06 }); K.pop(); continue; } K.push(x, y - .2, z, (hash(i, 6) - .5) * .5); K.box('ruin', 0, 0, 0, .98, h, .56, { tint: TI.map(v => v * (.92 + hash(i, 8) * .16)), ao: .25, rz: (hash(i, 9) - .5) * .14 }); K.box('ruinS', 0, h, 0, .8, .24, .46, { tint: TI, rz: (hash(i, 9) - .5) * .14 }); glyph(K, 0, h * .68, .31, .62, { k: i % 3, glow: .5, c: [1.0, .62, 2.1] }); K.pop(); B.foot(K, 1.2, .8, x, z); }
    K.pool(cx, .04, cz - .8, 9, '#8a5aff', .22); K.lamp(cx, 1.4, cz - 3, { i: 6, r: 8, color: '#a684ff', glow: 0, pri: 1 }); for (const [x, z] of [[cx - 4.6, cz + 4.4], [cx + 5, cz + 4.6]]) drum(K, x, z, x); }
  // ---------- 機關大廳（barn）：石板地下面是史萊姆池 ----------
  hall(K);
  // ---------- 競技場（battle） ----------
  { const [cx, cy, cz] = marks.battle.pos; for (let i = 0; i < 9; i++) { const a = Math.PI * (.93 - i * .1075), x = cx + Math.cos(a) * 8.8, z = cz - 1.6 - Math.sin(a) * 5.6; const b = [0, 0, 1, 0, 0, 0, 1, 0, 0][i]; pillar(K, x, z, { y: cy, h: b ? 1.5 + hash(i, 2) : 4.1, broken: !!b, r: .46 }); if (i && !b && ![0, 0, 1, 0, 0, 0, 1, 0, 0][i - 1]) { const a0 = Math.PI * (.93 - (i - 1) * .1075), X = cx + Math.cos(a0) * 8.8, Z = cz - 1.6 - Math.sin(a0) * 5.6; K.push((x + X) / 2, cy + 4.56, (z + Z) / 2, Math.atan2(-(z - Z), x - X)); K.box('frieze', 0, 0, 0, Math.hypot(x - X, z - Z) + .4, .5, .9, { tint: TI, bottom: true }); K.box('ruinS', 0, .5, 0, Math.hypot(x - X, z - Z) + .6, .16, 1.2, { tint: TI.map(v => v * 1.08) }); K.pop(); } }
    glyph(K, cx + .4, cy + .05, cz - .3, 5.4, { k: 0, flat: true, glow: 0, c: [.34, .86, 1.05] }); K.pool(cx + .4, cy + .05, cz - .3, 8, '#5ad0ff', .2); for (const s of [-1, 1]) { K.push(cx + s * 5.9, cy, cz - 3.0); K.cyl('ruinS', 0, 0, 0, .5, .34, .3, { seg: 9, tint: TI }); K.cyl('ruinS', 0, .3, 0, .22, .22, .7, { seg: 9, tint: TI }); K.cyl('ruinS', 0, 1, 0, .26, .6, .34, { seg: 10, tint: TI.map(v => v * 1.08), cap: 'ruin' }); K.pop(); FL.push([cx + s * 5.9, cy + 1.28, cz - 3.0, .8, 1.0, 1]); K.lamp(cx + s * 5.9, cy + 2, cz - 2.4, { i: 8, r: 7, color: '#b48aff', glow: 1.8, pri: 2 }); } drum(K, cx - 4.6, cz + 4.6, .3); drum(K, cx + 5.6, cz + 4.4, -.4, .46, 1.2); }
  flames(K, FL, { hot: '#f4e8ff', mid: '#b08aff', out: '#5a3ad0' });
  // ---------- 小石頭、植物 ----------
  const road = (x, z, p) => G.roads.some(q => q.pts.some(a => Math.hypot(a[0] - x, a[1] - z) < q.w / 2 + p)), slab = (x, z, d) => SPOTS.some(s => Math.hypot(s[0] - x, s[1] - z) < d), FB = K.foots.map(f => [Math.min(...f.map(q => q[0])), Math.max(...f.map(q => q[0])), Math.min(...f.map(q => q[1])), Math.max(...f.map(q => q[1]))]), low = Object.values(FLAT).map(f => [f[0], f[1], f[2]]);
  const free = (x, z) => !(chD(x, z) < .5 || plD(x, z) < .6 || STAIR(x, z) || PITZ(x, z) || GZ(x, z) || slab(x, z, 1.05) || FB.some(([a, b, c, d]) => x > a - .1 && x < b + .1 && z > c - .1 && z < d + .1)), flat = (x, z) => Math.abs(H(x + .4, z) - H(x - .4, z)) + Math.abs(H(x, z + .4) - H(x, z - .4)) < .3;
  for (const [k, n, s, sp, on] of [['fern', 90, .95, .9], ['moss', 110, 1.1, 1, 1], ['hosta', 46, .8, .8], ['bells', 46, .85, .6], ['stars', 60, .75, .7], ['lily', 24, .85, .6], ['curl', 30, .85, .6], ['caps', 26, .7, .6], ['sapling', 14, 1.4, 1], ['reedg', 26, 1, .5]]) for (let i = 0; i < n; i++) { const fr = i % 3 === 0, x = fr ? -24 + r() * 46 : -56 + r() * 100, z = fr ? 3.2 + r() * 6 : -10.5 + r() * 18; for (let j = 0; j < 3; j++) { const a = x + (r() - .5) * 2 * sp, b = z + (r() - .5) * 1.2 * sp; if (!free(a, b) || !flat(a, b) || (!on && road(a, b, .1))) continue; let q = s * (.75 + r() * .5); if (low.some(([u, v, w]) => Math.abs(a - u) < w && b > v - 1.8 && b < v + 2)) { if (k !== 'moss' && k !== 'stars') continue; q *= .6; } else if (low.some(([u, v, w]) => Math.abs(a - u) < w + 1 && b > v + 1 && b < v + 8)) q = Math.min(q, .7); put(k, a, b, q, { t: .92 + r() * .2 }); } }
  for (let i = 0; i < 420; i++) { const x = -56 + r() * 100, z = -6 + r() * 14; if (free(x, z) && flat(x, z) && !low.some(([u, v, w]) => Math.abs(x - u) < w && Math.abs(z - v) < 2.6)) K.plant(['tuft', 'tall', 'tuft3', 'fern', 'blue'][i % 5], x, H(x, z), z, .5 + r() * .45, .95); }
  for (let i = 0; i < 90; i++) { const x = -56 + r() * 100, z = -5 + r() * 11; if (!free(x, z) || !flat(x, z) || road(x, z, -.3)) continue; if (i % 3) B.rock(K, x, z, .14 + r() * .2, { y: H(x, z) - .03, tint: [1.05, 1, 1.2] }); else K.box('ruin', x, H(x, z) - .1, z, .3 + r() * .4, .16 + r() * .2, .24 + r() * .2, { ry: r() * 3, rz: (r() - .5) * .4, tint: TI }); }
  // 牆頭垂下來的藤
  for (let i = 0; i < 90; i++) { const x = -56 + r() * 100; if ((x > 3 && x < 12) || (x > -12 && x < -3) || (x > -56 && x < -41)) continue; let z = lerpX(BZ, x) + .8; while (z > -12 && H(x, z) < H(x, z - .4) - .5 === false) z -= .2; if (z < -10) continue; const y = H(x, z - .7); E.push([x, y - 1.1, z + .5, 1.3 + r() * .5, FI(i % 3 ? 'vine' : 'drape'), .95, -1]); }
  for (const [x, y, z, s] of [[-14.9, TA + 3.0, -2.75, 1.3], [-13.0, TA + 3.1, -2.75, 1.0], [-3.2, 1.9, -3.9, 1.1], [4.4, TB + 1.6, -3.0, 1.2], [10.6, TB + 1.8, -3.0, 1.3], [17.0, TC + 3.0, -5.0, 1.5], [21.6, TC + 2.2, -5, 1.4]]) E.push([x, y, z, s, FI('drape'), 1, -1]);
  flora(K, E, { key: 'floraAtlas', make: floraAtlas, glow: 1.5, name: 'moon' });
  // ---------- 後面：高架拱橋的剪影、遠處的階梯神殿、大月亮、薄霧 ----------
  for (let i = 0; i < 24; i++) { const x = -70 + i * 6.1, z = -17.5, gone = [4, 5, 11, 12, 17, 21].includes(i); arch(K, x, -4.6, z, { w: 4.2, h: gone ? 3 : 5.4 + (i % 7) * .1, d: 1.6, t: .95, top: gone ? 0 : .9, cut: gone ? 5 : 0, frieze: false, n: 7, tint: [.62, .60, .92] }); }
  for (const [x, s] of [[-31, 1], [13.5, 1.1], [31, .9]]) for (let i = 0; i < 6; i++) K.box('ruin', x, -5 + i * 1.75 * s, -27, (13 - i * 2.1) * s, 1.75 * s, 6 - i * .8, { tint: [.46, .46, .84] });
  moon(K, world); const M = []; for (let i = 0; i < 30; i++) { const x = -58 + i * 3.6 + r() * 2, z = -9.5 - r() * 5; M.push([x, 1.6 + r() * 1.4, z, 12 + r() * 6, 3 + r(), .4]); } for (let i = 0; i < 9; i++) M.push([.5 + (r() - .5) * 3, -2.6 + r() * .8, -9 + i * 2.1, 7, 2, .5]); mist(K, world, M);
  for (const [x, y, z, w, l] of [[-18.6, 5.6, -4.4, 1.9, 10], [-7.4, 5.4, -5, 2.0, 10], [7.4, 6, -4, 1.7, 10], [19.2, 7.6, -5, 1.7, 10], [-34, 5.4, -4, 2, 10], [-46, 5.6, -3, 1.6, 10], [36, 6.4, -5, 2.2, 11]]) K.shafts.push([x, y, z, w, l, .7]);
  return { G, h: walkY, main: mA };
}
const FL = []; // 火盆

// 機關大廳：後牆和拱、天花板的橫樑、會掉下去的石板（acts/ruins.js 從 place.kit.tiles 拿去演）
export const TILE = { nx: 10, nz: 4, w: 1.3, d: 1.3 };
export function hall(K) {
  const [px, pz, hw, hd] = PIT, y0 = -3.4, W = hw * 2, z1 = pz - hd - .1; const wall = (a, b, c, d, n) => K.quad('ruin', a, b, c, d, { n, cols: [[.35, .8, .5], [.35, .8, .5], .8, .8] });
  wall([px - hw, y0, pz - hd], [px + hw, y0, pz - hd], [px + hw, -.02, pz - hd], [px - hw, -.02, pz - hd], [0, 0, 1]); wall([px - hw, y0, pz + hd], [px - hw, y0, pz - hd], [px - hw, -.02, pz - hd], [px - hw, -.02, pz + hd], [1, 0, 0]); wall([px + hw, y0, pz - hd], [px + hw, y0, pz + hd], [px + hw, -.02, pz + hd], [px + hw, -.02, pz - hd], [-1, 0, 0]);
  pond(K, (x, z) => Math.max(Math.abs(x - px) - hw, Math.abs(z - pz) - hd), { x0: px - hw, x1: px + hw, z0: pz - hd, z1: pz + hd, y: -1.2, s: .65, deep: '#1c7a3c', mid: '#3fb04a', shal: '#94d85a', glow: .8, sheen: '#d8ff9a' }); for (const x of [-4.4, -1.4, 1.6, 4.6]) K.glow(px + x, -1.1, pz - 1.2, 2.6, '#7aff6a', .3);
  for (const [x, z, w, d] of [[0, -hd - .34, W + 1.4, .7], [0, hd + .34, W + 1.4, .7], [-hw - .34, 0, .7, hd * 2], [hw + .34, 0, .7, hd * 2]]) K.box('ruin', px + x, -.6, pz + z, w, .6, d, { tint: TI.map(v => v * 1.08) }); // 坑邊的石框
  // 後牆：三個拱，中間那個最大；兩旁是張著嘴的石獸
  for (const [x, w, h] of [[-4.7, 2.2, 2.0], [0, 2.8, 2.5], [4.7, 2.2, 2.0]]) { arch(K, px + x, 0, z1 - .9, { w, h, d: .9, t: .6, top: .5 }); K.quad('plain', [px + x - w / 2, 0, z1 - 1.3], [px + x + w / 2, 0, z1 - 1.3], [px + x + w / 2, h + w / 2 + .3, z1 - 1.3], [px + x - w / 2, h + w / 2 + .3, z1 - 1.3], { n: [0, 0, 1], cols: [[.20, .30, .42], [.20, .30, .42], [.07, .06, .14], [.07, .06, .14]] }); } glyph(K, px, 1.75, z1 - 1.2, 1.7, { k: 1, glow: .9 }); glyph(K, px - 4.7, 1.4, z1 - 1.2, 1.1, { k: 0, glow: .5 }); glyph(K, px + 4.7, 1.4, z1 - 1.2, 1.1, { k: 2, glow: .5 });
  for (const s of [-1, 1]) { pillar(K, px + s * 2.45, z1 + .2, { y: 0, h: 4.4, r: .4 }); pillar(K, px + s * 7.4, z1 + .3, { y: 0, h: 4.4, r: .44 }); pillar(K, px + s * 7.5, pz + hd + 1.6, { y: 0, h: s < 0 ? 1.2 : .8, broken: true }); } K.box('frieze', px, 4.88, z1 + .22, 16, .55, 1, { tint: TI, bottom: true }); for (const x of [-5.4, -1.8, 1.8, 5.4]) K.box('ruin', px + x, 5.3, z1 + 1.8, .7, .5, 4.2, { tint: TI.map(v => v * .8), bottom: true });
  const t = K.tileGeo = new THREE.BoxGeometry(TILE.w - .05, .3, TILE.d - .05); t.translate(0, -.15, 0); const uv = t.attributes.uv; for (let i = 0; i < uv.count; i++) i > 7 && i < 12 || uv.setXY(i, uv.getX(i) * .8 + .1, .16 + uv.getY(i) * .05); const m = K.material('tileR'); m.vertexColors = false; const me = new THREE.InstancedMesh(t, m, TILE.nx * TILE.nz); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.name = 'tiles'; const O = new THREE.Object3D(), c = new THREE.Color(); me.userData.home = [];
  for (let j = 0; j < TILE.nz; j++) for (let i = 0; i < TILE.nx; i++) { const k = j * TILE.nx + i; O.position.set(px + (i - (TILE.nx - 1) / 2) * TILE.w, 0, pz + (j - (TILE.nz - 1) / 2) * TILE.d); me.userData.home.push([O.position.x, O.position.z]); O.updateMatrix(); me.setMatrixAt(k, O.matrix); const v = .92 + hash(i, j, 4) * .2; me.setColorAt(k, c.setRGB(v * 1.05, v, v * 1.1)); }
  K.tiles = me; K.owned.push(t); K.anim.push({ g: me, tick: null }); const g = new THREE.Group(); void g;
}
// 又大又白的月亮：跟著鏡頭走一半，走棋盤時低一點
function moon(K, world) {
  const u = { uK: { value: 1 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 q; void main(){ q=(uv-.5)*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float uK; float c(vec2 p,float r){ return smoothstep(r,r*.72,length(q-p)); } void main(){ float r=length(q)*2.6; float d=smoothstep(1.,.985,r); vec2 p=q; float cr=0.; q; float k=c(vec2(-.10,.10),.13)*.5+c(vec2(.13,.16),.075)*.45+c(vec2(.06,-.10),.15)*.4+c(vec2(-.18,-.11),.08)*.45+c(vec2(.22,-.02),.06)*.4+c(vec2(-.02,.27),.05)*.35; vec3 col=mix(vec3(.94,.88,.80),vec3(.66,.60,.74),k); col=mix(col,vec3(.98,.80,.88),smoothstep(-.1,-.42,p.y)*.35); float h=exp(-max(0.,r-1.)*1.9)*.42*smoothstep(2.6,1.6,r); vec3 hc=vec3(.80,.66,1.); float a=max(d,h); gl_FragColor=vec4(mix(hc,col*uK,d),a); }` });
  const g = new THREE.PlaneGeometry(1, 1), me = new THREE.Mesh(g, m), G = new THREE.Group(); me.scale.setScalar(26); G.add(me); me.renderOrder = 2; K.owned.push(g, m); K.anim.push({ g: G, tick: () => { const c = world.cam, up = sstep(.34, .2, c.pitch); G.position.set(c.x + 4.6 - c.x * .06, -5.6 + up * 6.8, -46); me.scale.setScalar(24 - up * 3); } });
}

// 走棋盤時畫面下緣的前景：暗的斷柱和蕨
export function front(Fk) {
  const L = []; for (let i = 0; i < 30; i++) { const x = -27 + i * 1.8 + hash(i, 1), z = 11.4 + hash(i, 2) * 1.6; if (chD(x, z) < .6) continue; const y = H(x, z); if (i % 4 === 0) Fk.cyl('ruinS', x, y - .4, z + .8, .5, .46, .9 + hash(i, 3) * .9, { seg: 10 }); L.push([x, y - .1, z, 1.3 + hash(i, 4) * .9, FI(['fern', 'hosta', 'curl', 'fern', 'bells'][i % 5]), .6, .6]); } flora(Fk, L, { key: 'floraAtlas', make: floraAtlas, glow: .4 });
}
// 貼在畫面四周：上角的斷拱、垂下來的藤（s：-1 左、1 右）
export const viewZ = 13;
export function view(Fk, s) {
  for (let i = 0; i < 6; i++) Fk.box('ruinS', s * (.9 - i * .42), -.5 + i * .16 + i * i * .012, 0, .5, .6, .6, { rz: -s * (.12 + i * .07) }); Fk.box('ruin', s * 1.1, -8, 0, .9, 7.6, .7); const L = []; for (let i = 0; i < 7; i++) { const h = hash(i, s + 5); L.push([-s * (.1 + i * .34) + s * .6, .3 - (.9 + h * .8) + .12 * i, .4, .9 + h * .8, FI(i % 2 ? 'vine' : 'drape'), .3, -1]); } flora(Fk, L, { key: 'floraAtlas', make: floraAtlas, glow: .3 });
}
// 事件舞台左右兩邊：近處的石柱、頭上的斷樑和藤（x=0 是畫面邊緣）
export function frame(Fk, i) {
  const s = i ? 1 : -1; Fk.cyl('ruinS', s * .55, -2, 0, .62, .58, i ? 4.1 : 9, { seg: 12 }); if (i) Fk.cyl('ruinS', s * .6, 2.1, 0, .5, .2, .4, { seg: 7 }); else Fk.box('ruin', s * .3, 6.7, 0, 3.4, .7, 1, { rz: -.05, bottom: true });
  const L = []; for (let k = 0; k < 6; k++) { const h = hash(k, i, 3); L.push([-s * (k * .44 - .5), 6.9 - (.9 + h) + k * .06, .6, 1 + h, FI(k % 2 ? 'vine' : 'drape'), .3, -1]); } for (let k = 0; k < 8; k++) L.push([-s * (hash(k, i, 5) ** 1.4 * 2.6 - .5), -.5, .6 + hash(k, 6) * 1.5, 1 + hash(k, i, 7) * .7, FI(['fern', 'hosta', 'curl', 'bells', 'fern'][k % 5]), .34, .7]); flora(Fk, L, { key: 'floraAtlas', make: floraAtlas, glow: .4 });
}
