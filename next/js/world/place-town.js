// 一整站的佈置：19 格的路、台地、溪流、房子、地標、事件舞台。新手村是主角；其他地點換主題（themes.js）。
import * as THREE from 'three';
import * as B from './place-build.js';
import { Land, spline, chaikin, paintGround, inPoly } from './place-land.js';
import { hash, rng, noise } from './tex.js';

export const L1 = 1.25, L2 = 3.1;
// 每一格的位置（x, z, 高度）：村口 → 小橋 → 廣場 → 石階 → 教堂 → 大門
export const SPOTS = [[-16.8, 1.5, 0], [-14.8, 2.2, 0], [-12.7, 2.5, 0], [-10.7, 2, 0], [-8.95, 1.1, 0], [-6.45, .75, .34], [-4.05, 1, 0], [-2.2, 1.8, 0], [-.2, 2.35, 0], [1.85, 2.4, 0], [3.8, 1.85, 0], [5.6, 1.05, 0], [7.5, .6, 0], [10.75, .5, L1], [12.55, 0, L1], [14.4, -.45, L1], [16.4, -.35, L1], [18.3, -.8, L1], [20.3, -1.15, L1]];
// 溪從後山兩段瀑布下來，過橋後往東轉，沿著村子前面流
const STREAM = [[-7.3, -34], [-7.2, -20], [-6.9, -14], [-6.7, -11], [-6.75, -7.4], [-6.5, -4], [-6.4, -1], [-6.45, 1], [-6.7, 3.4], [-5.9, 5.9], [-3.2, 7.4], [1, 7.7], [6, 7.6], [11, 8.1], [17, 8.6], [24, 8.8], [32, 9.2], [44, 9.6]];
const CEN = spline(STREAM, 6), upto = (z0, z1) => CEN.filter(p => p[1] >= z0 && p[1] <= z1);
// s=1 是溪的東岸（轉彎後是北岸），-1 是西岸（轉彎後是南岸）
const bank = (s, z0, z1, w = 1.38) => CEN.map(([x, z], i) => { const a = CEN[Math.max(0, i - 1)], b = CEN[Math.min(CEN.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), q = s * (w + (noise(i * 9, s * 50, 14, 0, 3) - .5) * .4); return [x + dz / l * q, z - dx / l * q, z]; }).filter(p => p[2] >= z0 && p[2] <= z1).map(p => [p[0], p[1]]);
const nearWater = (x, z) => { let d = 99; for (const p of CEN) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d; };

export function town(K, world, T, { path, title }) {
  const G = { x0: -40, x1: 40, z0: -20, z1: 12, theme: T, roads: [], stones: [], fields: [], foots: K.foots, edges: [], slabs: path.length ? SPOTS.map(([x, z]) => ({ x, z })) : [] };
  const P = SPOTS.map(s => [s[0], s[1]]), LAND = new Land(K, G), r = rng(T.seed || 7), S = T.show || {};
  // ---------- 路 ----------
  const main = spline([[-40, 1.2], [-33, 1.5], [-26, .9], [-20, 1.1], ...P.slice(0, 13), [9.1, .5], ...P.slice(13), [20.4, -3], [21.2, -7], [20, -12]], 6);
  G.roads.push({ pts: main, w: 1.75 }, { pts: spline([[20, -1], [24, 0], [28, .9], [33, 1.2], [40, .6]], 5), w: 1.1 }, { pts: [[-30, 1.5], [-30, -2.4]], w: 1.7 }, { pts: spline([[-11.4, 2.1], [-10.9, .2], [-10.7, -1.9]], 5), w: .95 }, { pts: spline([[2.4, .5], [2.5, -4], [2.6, -8.4], [-3, -8.9], [-4.6, -10]], 5), w: 1.2 }, { pts: [[11.8, 0], [11.6, -3]], w: .9 }, { pts: [[15.9, -.4], [16, -3]], w: 1.1 }, { pts: spline([[-14.6, 2.2], [-20.6, -1], [-23, -8.8], [-15.4, -8.6]], 6), w: .7 });
  G.stones.push({ x: 1.6, z: .7, rx: 6.1, rz: 2.7 }, { x: 5.4, z: -.7, rx: 2.6, rz: 1.4 }, { x: -1.7, z: -.8, rx: 2.6, rz: 1.5 }, { x: 20.2, z: -1.6, rx: 2.4, rz: 1.7 }); G.cobAt = (x) => (x > -4.8 && x < 10 ? .62 : x > 10 && x < 22 ? .42 : .22);
  // ---------- 台地 ----------
  const W1 = T.wall1 || 'stone', nf = !!T.noFringe;
  const lb = bank(-1, -7.6, 12), rb = bank(1, -7.6, 12);
  const L0a = [[-40, -9], [-40, 12], [44, 12], ...lb.slice().reverse(), [-8.2, -9]], L0b = [...rb, [44, -9], [-5, -9]];
  LAND.top(L0a, 0); LAND.top(L0b, 0);
  for (const [Q, side] of [[L0a, 'a'], [L0b, 'b']]) LAND.wall(Q, -.95, 0, { mat: T.noFringe ? 'cliffD' : 'cliff', cap: false, fringe: !nf, back: true, batter: .02, only: (a, b) => { void side; return nearWater((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) < 1.95; } });
  G.edges.push({ pts: lb }, { pts: rb });
  const A1 = chaikin([[-40, -20], [-40, -7.4], [-35, -7.9], [-29, -9], [-24, -8.6], [-19, -7.2], [-14, -7.6], [-10.6, -7.3], [-8.15, -7.5], [-8.35, -11], [-8.6, -20]], 2), B1 = chaikin([[-5.7, -20], [-5.35, -11], [-5.3, -7.5], [-2.6, -7.3], [2, -7.5], [6.6, -7.1], [8.6, -6.2], [9.5, -4], [9.75, -1.6], [9.8, 1.2], [9.9, 2.8], [11.2, 4], [15, 4.3], [20, 4.1], [25, 4.9], [32, 5], [40, 5.6], [40, -20]], 2);
  LAND.top(A1, L1); LAND.top(B1, L1); LAND.wall(A1, 0, L1, { mat: T.wall1 || 'cliff', cap: false, fringe: !nf }); LAND.wall(B1, 0, L1, { mat: W1, cap: true, fringe: !nf }); G.edges.push({ pts: A1 }, { pts: B1 });
  for (const [e, f] of [[-1, 0], [1, 1]]) { void f; const C = bank(e, -20, -7.4, 1.3); LAND.wall(e < 0 ? [...C, [-20, -7.4], [-20, -20]] : [...C.slice().reverse(), [20, -20], [20, -7.4]], .4, L1, { mat: 'cliff', cap: false, fringe: false, back: true, batter: 0, only: (a, b) => Math.abs((a[0] + b[0]) / 2 + 6.9) < 2 }); }
  const A2 = chaikin([[-44, -46], [-44, -12.4], [-36, -13.2], [-28, -14.4], [-22, -13.4], [-15, -14.4], [-10, -13.6], [-8.5, -14.6], [-8.7, -46]], 2), B2 = chaikin([[-5.8, -46], [-5.6, -14.6], [-3, -14], [4, -15.2], [12, -14], [18, -15.4], [24, -13.4], [31, -14.4], [44, -12.6], [44, -46]], 2);
  for (const Q of [A2, B2]) { LAND.top(Q, L2, 'grassT'); LAND.wall(Q, L1, L2, { mat: T.wall2 || 'cliff', cap: false, fringe: !nf }); G.edges.push({ pts: Q }); }
  for (const s of [-1, 1]) { LAND.top([[s * 40, 12], [s * 40, -9], [s * 90, -9], [s * 90, 12]], s > 0 ? -.01 : 0, 'grassT'); LAND.top([[s * 40, -7], [s * 40, -60], [s * 90, -60], [s * 90, -7]], L1, 'grassT'); } LAND.top([[-90, 12], [-90, 40], [90, 40], [90, 12]], -.005, 'grassT');
  // ---------- 水 ----------
  const SC = CEN; LAND.stream(SC.filter(p => p[1] <= -14.2), L2 - .3, 2.7); LAND.stream(SC.filter(p => p[1] >= -14.4 && p[1] <= -7.1), L1 - .28, 2.8); LAND.stream(SC.filter(p => p[1] >= -7.6), -.36, 3.2);
  LAND.falls(-6.95, -14.25, L1 - .28, L2 - .3, 2.5); LAND.falls(-6.74, -7.35, -.36, L1 - .28, 2.6);
  for (const [x, y, z, s] of [[-8.0, L2 - .42, -14.05, .7], [-5.75, L2 - .42, -14.0, .62], [-8.05, L1 - .42, -13.35, .8], [-5.8, L1 - .42, -13.3, .7], [-7.95, L1 - .42, -7.2, .62], [-5.5, L1 - .45, -7.15, .7], [-7.0, L1 - .5, -7.32, .3], [-7.55, -.5, -6.55, .55], [-6.15, -.55, -6.3, .42]]) B.rock(K, x, z, s, { y, tint: [.66, .72, .86] }); // 瀑布兩旁溼的石頭
  for (const [x, z, s] of [[-7.7, -6.6, .7], [-5.7, -6.7, .85], [-7.8, -3, .5], [-5.2, 3.4, .55], [-8.3, 4.6, .6], [-6, -5.9, .45]]) B.rock(K, x, z, s, { y: -.45 });
  // ---------- 橋 ----------
  K.push(-6.42, 0, .78); { const n = 13, w = 3.9, hy = x => .33 * Math.cos(x / w * Math.PI * .92); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; K.box('wood', x, hy(x) - .1, 0, w / n - .03, .1, 2.1 + hash(i, 3) * .12, { along: true, tint: .88 + hash(i, 4) * .28 }); } for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const a = -w / 2 + i * w / 8, b = a + w / 8; K.beam('timber', [a, hy(a) - .2, s * .92], [b, hy(b) - .2, s * .92], .2, .16, { up: [0, 1, 0] }); K.beam('timber', [a, hy(a) + (s > 0 ? .42 : .6), s * 1.02], [b, hy(b) + (s > 0 ? .42 : .6), s * 1.02], .1, .1, { up: [0, 1, 0], tint: 1.15 }); } for (const x of [-1.95, -.98, 0, .98, 1.95]) { K.box('timber', x, hy(x) - .3, s * 1.02, .15, (s > 0 ? .78 : 1), .15, { along: true, tint: 1.1 }); } } for (const x of [-2.1, 2.1]) K.box('stone', x, -.95, 0, .5, .93, 2.3); } K.pop();
  // ---------- 石階 ----------
  const N = 5; for (let i = 0; i < N; i++) { const x = 8.42 + (i + .5) * .28; K.box('slate', x + .03, (i + 1) * L1 / N - .11, .5, .4, .11, 2.2, { tint: 1.06 + (i & 1) * .08 }); K.box('stone', x + .02, 0, .5, .3, (i + 1) * L1 / N - .11, 2.1, { ao: .25 }); } for (const s of [-1.3, 1.32]) for (const [x, y] of [[8.2, 0], [9.98, L1]]) { K.box('stone', x, y, .5 + s, .4, .72, .4, { ao: .3 }); K.box('slate', x, y + .72, .5 + s, .5, .1, .5, { tint: 1.1 }); }
  if (!S.noAlley) for (let i = 0; i < 5; i++) K.box('slate', 2.55, i * .25, -6.1 - i * .3, 1.7, .25, .62, { tint: 1.05 });

  // ---------- 房子和地標 ----------
  (T.build || village)(K, { L1, L2, B, r, G, path, title });

  // ---------- 樹、草、花 ----------
  const blocked = (x, z, pad = .5) => { for (const f of K.foots) if (inPoly(x, z, f) || f.some(q => Math.hypot(q[0] - x, q[1] - z) < pad)) return true; return false; };
  const h = heightFn(A1, B1, A2, B2), onRoad = (x, z, pad) => G.roads.some(q => q.pts.some(a => Math.hypot(a[0] - x, a[1] - z) < q.w / 2 + pad)) || G.stones.some(s => ((x - s.x) / (s.rx + pad)) ** 2 + ((z - s.z) / (s.rz + pad)) ** 2 < 1), wet = (x, z, w) => SC.some(q => Math.hypot(q[0] - x, q[1] - z) < w), field = (x, z) => G.fields.some(q => x > q.x0 - .1 && x < q.x1 + .1 && z > q.z0 - .1 && z < q.z1 + .1);
  const TK = T.trees || { kinds: ['oak', 'oak', 'pine', 'poplar', 'pine'], rows: [0, 0, 1, 1, 2] };
  // 台地後面的樹林：一排一排越後面越高
  for (let row = 0; row < 3; row++) for (let x = -41 + row * 1.3; x < 42; x += 2.6 + r() * 1.7 + row * .6) { const z = -16.3 - row * 3.4 + (r() - .5) * 1.6; if (wet(x, z, 2.6 + row * .8) || (Math.abs(x - 21.4) < 2.6 + row * 1.1 && !T.closed) || (T.sparse && r() < T.sparse)) continue; const i = (r() * TK.kinds.length) | 0; B.tree(K, x, z, { y: L2, kind: TK.kinds[i], row: TK.rows[(r() * TK.rows.length) | 0], s: 1.05 + r() * .35 + row * .12, foot: false }); }
  for (const [x, z, k, row, s] of T.treeSpots || VT) { const y = h(x, z); if (TK.force) { if (T.sparse && r() < T.sparse) continue; if (z > -7 && x < 22 && x > -24) continue; B.tree(K, x, z, { y, kind: TK.kinds[(hash(x * 9 | 0, z * 9 | 0) * TK.kinds.length) | 0], row: TK.rows[(hash(z * 9 | 0, x * 9 | 0) * TK.rows.length) | 0], s }); } else B.tree(K, x, z, { y, kind: k, row, s }); }
  for (const [x, z, s, bl] of T.bushSpots || VB) B.bush(K, x, z, { y: h(x, z), s, row: TK.bush ?? (hash(x * 9 | 0, 4) > .6 ? 1 : 0), bloom: T.noFringe ? null : bl });
  const Gs = world.Q?.grass ?? .8; void Gs; const pl = T.plants || ['tuft', 'tuft2', 'tuft3', 'tuft', 'tall', 'tuft2', 'fern'], fl = T.flowers || ['daisy', 'yellow', 'poppy', 'blue', 'daisy'];
  const grow = (x, z, name, s, tint) => { if (blocked(x, z, .3) || onRoad(x, z, .12) || wet(x, z, 1.75) || field(x, z)) return; for (const q of G.slabs) if (Math.hypot(q.x - x, q.z - z) < .95) return; const y = h(x, z); if (Math.abs(h(x, z + .35) - y) > .1 || Math.abs(h(x + .3, z) - y) > .1 || Math.abs(h(x - .3, z) - y) > .1) return; K.plant(name, x, y - .02, z, s, tint); };
  const dens = T.grassDens ?? 1; for (let i = 0; i < 5200 * dens; i++) { const x = -39 + r() * 78, z = -13 + r() * 23, n = noise(x * 10, z * 10, 26, 0, 5); if (n < .34 && r() < .8) continue; const nm = pl[(r() * (n > .62 ? pl.length : 3)) | 0]; grow(x, z, nm, (.62 + r() * .5) * (nm === 'tall' ? .85 : 1), .92 + r() * .25); }
  for (let i = 0; i < 190 * (T.flowerDens ?? 1); i++) { const x = -38 + r() * 76, z = -12 + r() * 21, f = fl[(r() * fl.length) | 0]; for (let k = 0; k < 5; k++) grow(x + (r() - .5) * 1.7, z + (r() - .5) * 1.1, f, .7 + r() * .3, 1.05); }
  if (T.water !== 'lava') for (const s of [-1, 1]) for (const [x, z] of bank(s, 2.2, 10, 1.02)) if (r() < .3) for (let k = 0; k < 3; k++) K.plant(r() < .4 ? 'reed' : 'tall', x + (r() - .5) * .8, -.42, z + (r() - .5) * .2, .8 + r() * .4, .95);
  return { G, h, main, A1, B1 };
}
function heightFn(A1, B1, A2, B2) { return (x, z) => { if (inPoly(x, z, A2) || inPoly(x, z, B2)) return L2; if (x > 8.42 && x < 9.95 && z > -.6 && z < 1.6) return Math.min(L1, Math.ceil((x - 8.42) / .28) * L1 / 5); if (inPoly(x, z, A1) || inPoly(x, z, B1)) return L1; if (Math.abs(x + 6.42) < 1.95 && Math.abs(z - .78) < 1.1) return .33 * Math.cos((x + 6.42) / 3.9 * Math.PI * .92); return 0; }; }
// 村裡指定位置的樹和灌木 [x, z, 種類, 葉色列, 大小]
const VT = [[-24.6, -2.6, 'dead', 5, 1.15], [-35.4, -3.4, 'dead', 5, 1], [-36.5, -6, 'pine', 1, 1.2], [-25.2, -7, 'pine', 1, 1.15], [-33.9, -10.6, 'pine', 1, 1.3], [-27, -11, 'pine', 1, 1.4], [-30.6, -11.6, 'pine', 1, 1.25], [-38, -10, 'pine', 1, 1.3], [-22.6, -10.6, 'oak', 0, 1.1], [-19, -11.4, 'poplar', 1, 1.1], [-10.9, -9.6, 'oak', 2, 1.05], [-9.7, -12.6, 'pine', 1, 1.2], [-4.2, -5.6, 'poplar', 1, .95], [-3.9, -12, 'oak', 0, 1.1], [1.2, -9.4, 'oak', 3, .95], [6.6, -9.6, 'poplar', 0, 1.05], [7.7, -3.9, 'oak', 2, .86], [9.2, -11.6, 'pine', 1, 1.3], [12.9, -11, 'oak', 0, 1.15], [17.7, -6.6, 'poplar', 1, 1.15], [18.4, -10.4, 'oak', 0, 1.1], [22.9, -3.4, 'oak', 3, 1.05], [23.6, -9, 'pine', 1, 1.25], [24.9, -6.2, 'big', 0, 1], [27.6, -5.4, 'oak', 0, 1.05], [30.4, -6.1, 'big', 1, .95], [33.2, -5.2, 'oak', 2, 1.1], [35.6, -4.4, 'oak', 0, 1.05], [38, -5.6, 'pine', 1, 1.4], [26.2, -9, 'pine', 1, 1.5], [29, -9.6, 'pine', 1, 1.4], [32, -9.4, 'pine', 1, 1.55], [35, -8.8, 'pine', 1, 1.4], [28, -12, 'oak', 1, 1.3], [33.6, -12, 'oak', 0, 1.3]];
const VB = [[-18.8, 4.3, .8, 'daisy'], [-9.1, 4.2, .8, null], [-3.2, 4.9, .9, 'yellow'], [.9, 5.5, .9, 'blue'], [6.6, 5.2, .9, 'poppy'], [-9.2, -5.9, .8, null], [-4.5, -1.7, .7, 'yellow'], [10.7, 5.4, 1, 'daisy'], [15.6, 5.6, .9, null], [13.4, -2.5, .75, 'poppy'], [18.3, -3, .8, 'daisy'], [23.6, -1.7, .85, 'yellow'], [24.2, -4.2, 1, null], [27, -3.9, 1.1, 'daisy'], [30.6, -4, 1.2, null], [34.4, -3.4, 1.1, 'blue'], [37, -3.6, 1, null], [-34, -1.8, .9, null], [-26.2, -3.2, .8, null], [-21.5, 3.9, .9, 'yellow'], [22.4, 2.9, .9, 'poppy']];

// ---------- 新手村 ----------
function village(K, { L1, L2, B, G }) {
  K.litShare = .62;
  // 西邊：陰森的舊穀倉
  B.barn(K, -30, 0, -3); for (const [x, y] of [[-30.5, .95], [-29.7, 1.3], [-30.1, .5]]) for (const e of [-.06, .06]) K.box('lamp', x + e, y, -2.94, .045, .06, .02); B.lantern(K, -27.3, -1.7, { h: 2, pri: 2, i: 8 }); B.crate(K, -33.2, -2.5, .85, .2); B.crate(K, -33.1, -2.5, .6, -.3, .85); B.barrel(K, -32.4, -2.1); B.hayBale(K, -26.4, -2.1, .2); B.hayBale(K, -26.2, -2.15, -.1, .55); B.hayBale(K, -25.6, -1.6, .6); B.logs(K, -34.7, -1.4); B.fence(K, [[-39, -1.2], [-36, -.9], [-35.7, -4]], { mat: 'woodGray', h: .85 }); B.fence(K, [[-24.4, -1.2], [-23, -1.3], [-22.6, -3]], { mat: 'woodGray', h: .85 }); K.plant('shroom', -33.7, 0, -1.2, .9); K.plant('shroom', -28.1, 0, -2.5, .7); B.cart(K, -36.4, -2.4, { ry: .3 });
  // 農田、柵欄、風車
  G.fields.push({ x0: -21.4, x1: -12.6, z0: -5.9, z1: -1.5 }); const rows = ['wheat', 'cabbage', 'corn', 'cabbage', 'wheat', 'pumpkin', 'wheat'];
  for (let j = 0; j < 7; j++) for (let x = -21; x < -12.8; x += rows[j] === 'cabbage' ? .8 : rows[j] === 'pumpkin' ? 1.05 : .5) { const z = -5.58 + j * .62; if (hash(x * 10 | 0, j) < .08) continue; K.plant(rows[j], x + hash(x * 7 | 0, j) * .2, 0, z, rows[j] === 'wheat' || rows[j] === 'corn' ? 1.02 + hash(x * 5 | 0, j, 3) * .2 : .82, 1); }
  B.fence(K, [[-21.8, -5.6], [-21.8, -1.1], [-17.8, -1.05]]); B.fence(K, [[-16.5, -1.05], [-12.3, -1.1], [-12.2, -5.6]]); scarecrow(K, -17.2, -3.4); B.hay(K, -22.9, -4.4, 1.15); B.hay(K, -12.9, -.2, .8); B.windmill(K, -15.4, L1, -10.6, { s: 1.08 }); B.barrel(K, -13.1, -9.3, .9, L1); B.sacks(K, -17.6, -9.3, L1); B.fence(K, [[-19.8, -8.4], [-18, -8.1]], { y: L1 });
  G.fields.push({ x0: -20.6, x1: -10.2, z0: 5.4, z1: 8.6 }); for (let j = 0; j < 5; j++) for (let x = -20.2; x < -10.5; x += .82) { const z = 5.8 + j * .62; if (hash(x * 10 | 0, j, 7) < .1) continue; K.plant(j % 2 ? 'cabbage' : 'pumpkin', x, 0, z, .8); } B.fence(K, [[-21, 8.4], [-21, 5], [-16.2, 4.9]], { h: .55 }); B.fence(K, [[-14.8, 4.85], [-9.8, 4.8], [-9.6, 7]], { h: .55 }); B.crate(K, -10.4, 4.2, .55, .3); K.plant('pumpkin', -10.4, .55, 4.2, .8);
  // 前面的河：小碼頭、石頭
  for (let i = 0; i < 7; i++) K.box('wood', 3.6, -.06, 5.7 + i * .34, 1.5 + hash(i, 1) * .1, .09, .31, { tint: .9 + hash(i, 2) * .25 }); for (const x of [2.95, 4.25]) for (const z of [6.2, 7.7]) K.box('timber', x, -.9, z, .16, 1.35, .16, { along: true }); B.barrel(K, 4.1, 5.9, .75, .03); for (const [x, z, s] of [[-3.7, 6.3, .7], [.4, 6.7, .5], [8.8, 7, .8], [14.6, 7.4, .6], [21.5, 7.9, .7], [-6.6, 7, .6]]) B.rock(K, x, z, s, { y: -.4 });
  // 村口的旗子和路牌
  B.lantern(K, -18.3, -.2, { h: 1.9 }); sign(K, -19.7, .2); B.rock(K, -19.3, 3.6, .7);
  // 溪邊的水車小屋
  B.house(K, -10.7, 0, -2.5, { w: 3.5, d: 3, h1: 1.95, rise: 1.75, ridge: 'x', wall: 'plaster', roofM: 'thatch', chim: [-.9, -.5], door: -.9, dormers: [.35], flowers: ['blue', 'daisy'], shutter: [.5, .75, 1], ivy: 0 }); B.waterwheel(K, -8.45, .55, -3.9, 1.3); B.logs(K, -12.9, -2.3, { n: 2 }); B.pots(K, -9.4, -2.1, 2);
  // 旅店：山牆朝前的大房子
  B.house(K, -1.75, 0, -2.2, { w: 5, d: 4, h1: 2.1, h2: 1.9, rise: 2.35, ridge: 'z', wall: 'stone', stoneFirst: true, wall2: 'plaster', roofM: 'roofRed', door: -.2, sign: 'mug', shutter: [.55, .85, .6], flowers: ['poppy', 'daisy', 'poppy'], chim: [1.5, -1.2], ivy: 1 }); B.table(K, .15, -1.35, { w: 1.5 }); B.bench(K, .15, -.75, { w: 1.3 }); B.barrel(K, -4, -1.75, 1); B.barrel(K, -3.95, -1.1, .8); B.pots(K, -2.9, -1.7, 1);
  B.laundry(K, [-4.9, -3], [-4.4, -6.4]);
  // 巷子、公告欄
  B.board(K, 1.55, -2.35, { ry: .06 }); B.lantern(K, 2.95, -2.3, { h: 2.2, pri: 1 }); B.crate(K, .95, -4.5, .8, .3); B.crate(K, 1.25, -5.4, .7, -.2); B.crate(K, .98, -4.45, .5, .1, .8);
  // 商店
  B.house(K, 5.25, 0, -2.45, { w: 4.2, d: 3.4, h1: 2.15, h2: 1.6, rise: 1.9, ridge: 'x', wall: 'plasterB', wall2: 'plaster', roofM: 'roofBlue', door: 1.35, sign: 'potion', awn: 'cloth2', dormers: [-.9], flowers: ['yellow', 'blue', 'yellow'], shutter: [.85, .6, .5], chim: [1.2, -.4] }); B.barrel(K, 3.35, -1.9, .85); B.crate(K, 7.8, -2.2, .75, .3); B.sacks(K, 7.5, -1.4);
  // 市集的攤子和水井
  B.stall(K, 2.5, -.95, { cloth: 'cloth1' }); B.crate(K, .7, -1, .55, .2); K.plant('cabbage', .7, .5, -1, .5); B.well(K, 7.1, -1.1);
  B.bunting(K, [-3.9, 3.2, -1.5], [2.9, 2.35, -2.15], .55); B.bunting(K, [3.3, 2.4, -2.1], [8.2, 3, -4.6], .4);
  // 二樓台地上的人家
  B.house(K, -2.6, L1, -9.3, { w: 3.8, d: 3.2, rise: 2, ridge: 'x', roofM: 'roofTeal', wall: 'plasterP', door: .9, chim: [-1, -.4] }); B.house(K, 4.4, L1, -9.2, { w: 4.2, d: 3.4, h2: 1.6, rise: 2, ridge: 'z', roofM: 'roofBrown', wall: 'plaster', chim: [1.1, -1], shutter: [.5, .75, 1] }); B.fence(K, [[-4.9, -7.8], [1.5, -8]], { y: L1, h: .6 }); B.fence(K, [[3.8, -7.9], [6.6, -7.6]], { y: L1, h: .6 }); B.lantern(K, 1.9, -8.2, { y: L1, h: 1.9 });
  // 東邊高台：紫頂民家、教堂、終點大門
  B.house(K, 11.7, L1, -3.3, { w: 3.7, d: 3.1, h2: 1.55, rise: 1.8, ridge: 'z', roofM: 'roofPurple', wall: 'stone', stoneFirst: true, wall2: 'plasterP', door: .2, chim: [1, -1], flowers: ['daisy', 'poppy', 'yellow'], sign: 'bread' }); B.chapel(K, 16, L1, -3.2); B.gate(K, 20.3, L1, -2.4); for (let i = 0; i < 4; i++) K.box('slate', 20.4, L1 + i * .16, -3.6 - i * .42, 2.4, .16, .5, { tint: 1.05 }); B.pots(K, 10.4, -2.5, 2, L1); B.barrel(K, 13.75, -2.9, .85, L1); B.bench(K, 13.3, -1.9, { y: L1 }); B.lantern(K, 13.6, -1.35, { y: L1, h: 2 }); B.fence(K, [[10.6, 3.35], [15, 3.7], [19.4, 3.55]], { y: L1, h: .5, rails: 1 }); B.lantern(K, 18, -2.15, { y: L1, h: 2 });
  graves(K, 22.4, -4.6, L1);
  // 戰鬥的草地：石頭、倒木、舊石柱
  B.rock(K, 25.2, -2.7, 1.3, { y: L1 }); B.rock(K, 26, -3.2, .8, { y: L1 }); B.rock(K, 35.2, -2.4, 1.1, { y: L1 }); K.push(31.8, L1, -3.1, .15); K.cyl('timber', -1.2, .28, 0, .3, .26, 2.6, { seg: 8, cap: 'straw', rz: -Math.PI / 2, tint: 1.25 }); K.pop(); K.plant('shroom', 31, L1 + .4, -2.85, .7); K.plant('shroom', 32.4, L1, -2.6, .9);
  // 光束
  for (const [x, y, z, w, l] of [[-31.6, 4, -2.2, 1.5, 7.5], [-26.6, 4.2, -3, 1, 7.5], [-19, 4.5, -7.4, 1.6, 8], [-5.6, 4, -5.6, 1.4, 8], [1.3, 4.6, -4.4, 1.1, 8], [9, 4.6, -4.8, 1.5, 8], [18.6, 5.4, -5.4, 1.6, 8], [26.4, 5, -4.6, 1.6, 8], [28.6, 5.2, -5, 1, 8], [33, 5, -4.8, 1.8, 8]]) K.shafts.push([x, y, z, w, l]);
}
const M = (x, y, z, o) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o[0], o[1], o[2])), new THREE.Vector3(1, 1, 1));
function scarecrow(K, x, z) { K.push(x, 0, z, .15); K.box('timber', 0, 0, 0, .1, 1.75, .1, { along: true }); K.beam('timber', [-.62, 1.25, 0], [.62, 1.3, 0], .08, .08); K.cyl('cloth2', 0, .75, 0, .3, .18, .62, { seg: 7 }); for (const s of [-1, 1]) K.cyl('cloth2', s * .16, 1.27, 0, .12, .15, .42, { seg: 6, rz: -s * Math.PI / 2 }); for (const s of [-1, 1]) K.plant('wheat', s * .66, .98, .05, .42); K.cyl('straw', 0, 1.42, 0, .16, .19, .3, { seg: 7 }); K.cyl('thatch', 0, 1.68, 0, .42, .4, .05, { seg: 9 }); K.cyl('thatch', 0, 1.72, 0, .22, .05, .3, { seg: 7 }); K.pop(); }
function sign(K, x, z) { K.push(x, 0, z); B.foot(K, .3, .3, 0, 0); K.box('timber', 0, 0, 0, .13, 1.7, .13, { along: true, ao: .3 }); for (const [y, s, w] of [[1.28, 1, 1.05], [.92, -1, .9]]) { K.pushM(M(s * .22, y, .07, [0, s * .12, s * .05])); K.box('wood', 0, 0, 0, w, .27, .07, { tint: 1.1 }); K.tri('wood', [s * w / 2, 0, .035 * s], [s * (w / 2 + .2), .135, 0], [s * w / 2, .27, .035 * s], { tint: 1.1, n: [0, 0, 1] }); for (let i = 0; i < 4; i++) K.box('timber', -w * .3 + i * .17, .08 + (i & 1) * .02, .04, .1, .09, .02, { tint: .8 }); K.pop(); } K.pop(); K.plant('daisy', x + .3, 0, z + .15, .8); }
function graves(K, x, z, y) { for (let i = 0; i < 3; i++) { K.push(x + i * .8, y, z + (i & 1) * .5, .1 * (i - 1)); B.foot(K, .5, .3, 0, 0); K.box('slate', 0, 0, 0, .46, .5, .14, { ao: .3 }); K.cyl('slate', 0, .5, -.07, .23, .23, .14, { seg: 10, rx: Math.PI / 2 }); K.pop(); } }

// ---------- 商店裡面（另外搭的景，放在很遠的地方） ----------
export const SHOP_X = 200;
export function shopSet(K, T = {}) {
  const wall = T.shopWall || 'plasterShop'; K.push(SHOP_X, 0, 0); const w = 13, d = 4.2, h = 5.2; // 地板、後牆、側牆
  for (let i = 0; i < 6; i++) K.quad('floor', [-w / 2 - 6, 0, -d + (i + 1) * 3], [w / 2 + 6, 0, -d + (i + 1) * 3], [w / 2 + 6, 0, -d + i * 3], [-w / 2 - 6, 0, -d + i * 3], { uv: [0, i * 3, w + 12, i * 3, w + 12, i * 3 + 3, 0, i * 3 + 3].map((v, k) => (k & 1 ? -v : v)), cols: i ? [1, 1, 1, 1] : [1, 1, .55, .55] });
  K.box('stone', 0, 0, -d - .2, w + 12, .7, .5, { ao: .35 }); K.box('timber', 0, .7, -d - .12, w + 12, .12, .5); K.box(wall, 0, .8, -d - .25, w + 12, h, .4, { aoTop: .2 }); for (let x = -9; x <= 9; x += 2.25) K.box('timber', x, .8, -d, .2, h, .16, { along: true }); K.box('timber', 0, 3.7, -d + .02, w + 12, .24, .2); for (let x = -9; x <= 9; x += 2.25) K.beam('timber', [x, 3.4, -d + .1], [x + .7, 3.85, -d + .1], .12, .1);
  for (let x = -8; x <= 8; x += 2.7) K.box('timber', x, 4.05, .2, .26, .3, 9, { bottom: true }); K.quad('woodDark', [-w, 4.5, -d], [w, 4.5, -d], [w, 4.5, 5], [-w, 4.5, 5], { tint: .4 });
  for (const s of [-1, 1]) { K.box('stone', s * (w / 2 + .3), 0, -1.6, .5, .7, 5.4, { ao: .3 }); K.box(wall, s * (w / 2 + .3), .7, -1.6, .4, h, 5.4); K.box('timber', s * (w / 2 + .1), 0, 1, .26, h, .26, { along: true }); K.box('timber', s * (w / 2 + .1), 2.8, -1.6, .2, .2, 5.4); }
  // 紅地毯
  K.quad('navyW', [-4.7, .015, 1.5], [-.9, .015, 1.5], [-.9, .015, -1.7], [-4.7, .015, -1.7], { uv: [0, 0, 3.8, 0, 3.8, 3.2, 0, 3.2], n: [0, 1, 0], tint: .98 }); K.quad('redW', [-4.5, .025, 1.3], [-1.1, .025, 1.3], [-1.1, .025, -1.5], [-4.5, .025, -1.5], { uv: [0, 0, 3.4, 0, 3.4, 2.8, 0, 2.8], n: [0, 1, 0], tint: .98 }); for (const [a, b, c, e] of [[-4.3, 1.12, 3, .05], [-4.3, -1.36, 3, .05]]) K.box('gold', a + c / 2, .01, b, c, .025, e); for (const a of [-4.32, -1.3]) K.box('gold', a, .01, -.12, .05, .025, 2.5);
  // 門（左邊）、窗
  K.push(-5.1, 0, -d + .02); B.doorAt(K, 0, { y: .02, h: 2, w: 1.25, lamp: false, step: false }); K.pop(); K.push(-3.05, 0, -d); B.windowAt(K, 0, 1.45, 1.15, 1.35, { glow: .7 }); K.box('redW', -.72, 1.2, .16, .3, 1.8, .08, { tint: .98 }); K.box('redW', .72, 1.2, .16, .3, 1.8, .08, { tint: .98 }); K.box('timber', 0, 3, .16, 1.9, .09, .12); K.pop(); K.shafts.push([SHOP_X - 2.4, 1.7, -2.8, 1.3, 4.4, -.5]);
  // 貨架：上下兩排空著給商品（每格淨高 SH，商品最大 .88 高，選起來放大也碰不到上面的板子），下面是抽屜櫃，頂上擺雜貨
  const goods = [], X0 = -.55, DX = 1.36, SH = 1.06, Y1 = .72, Y2 = Y1 + SH + .1, YT = Y2 + SH + .1; K.push(1.5, 0, -d + .45); K.box('wood', 0, 0, -.32, 5.9, YT, .08, { tint: [.55, .45, .46] }); for (const x of [-2.95, 2.95]) K.box('timber', x, 0, 0, .16, YT + .12, .7, { along: true, tint: 1.15 }); for (const y of [Y1, Y2, YT]) { K.box('wood', 0, y - .1, 0, 5.9, .1, .72, { tint: 1.12 }); K.box('timber', 0, y - .105, .36, 5.9, .1, .04); }
  for (let i = 0; i < 3; i++) K.box('timber', -2.05 + DX * i + .68, Y1, -.1, .08, YT - Y1 - .1, .5, { along: true }); for (const y of [Y2, Y1]) for (let i = 0; i < 4; i++) { const x = -2.05 + i * DX; K.box(i % 2 ? 'navyW' : 'redW', x, y, .1, .82, .02, .5, { tint: .98 }); K.box('gold', x, y - .085, .39, .42, .06, .02); goods.push([SHOP_X + 1.5 + x, y + .03, -d + .8]); }
  K.box('wood', 0, 0, .05, 5.8, Y1 - .1, .56, { ao: .3, tint: .85 }); for (let i = 0; i < 4; i++) { const x = -2.05 + i * DX; K.box('woodDark', x, .1, .33, 1.16, .42, .03, { tint: 1.25 }); K.box('gold', x, .28, .36, .16, .05, .03); }
  for (let i = 0; i < 17; i++) { const x = -2.65 + i * .33, q = hash(i, 9); if (q > .25) (i % 3 ? B.bottle(K, x, YT + .01, .02, i + 2, 1.05) : K.cyl('brick', x, YT + .01, 0, .1, .13, .26, { seg: 7 })); } K.pop(); void X0;
  // 櫃台：帳本、蠟燭（都放在右端，不擋貨架）
  K.push(2.85, -.14, -1.75); K.box('wood', 0, .1, 0, 4.6, .72, .7, { ao: .35, tint: .82 }); for (let i = 0; i < 5; i++) { K.box('timber', -2.2 + i * 1.1, .14, .36, .13, .64, .05, { along: true, tint: 1.1 }); if (i < 4) K.box('woodDark', -1.65 + i * 1.1, .24, .355, .72, .4, .03, { tint: 1.2 }); } K.box('wood', 0, .82, .02, 4.8, .1, .86, { tint: 1.25 }); K.box('gold', 0, .81, .46, 4.8, .035, .03);
  K.box('redW', .92, .92, .05, .5, .07, .36, { tint: .98 }); K.box('white', .92, .99, .05, .46, .03, .32); K.box('navyW', .94, 1.02, .04, .44, .08, .32, { ry: .2, tint: .98 }); K.cyl('gold', 2.12, .92, .1, .1, .06, .05, { seg: 7 }); K.cyl('white', 2.12, .97, .1, .045, .04, .2, { seg: 6 }); K.box('lamp', 2.12, 1.17, .1, .04, .08, .04); K.glow(2.12, 1.24, .15, 1.1, '#ffb052', .7); K.pop();
  // 右邊牆上：盾、劍、草藥、旗子
  K.push(5.35, 0, -d + .06); K.box('timber', 0, 2.62, .05, 1.5, .1, .1); for (let i = 0; i < 3; i++) { const x = -.5 + i * .5; K.box('plain', x, 1.62, .1, .09, .95, .04, { tint: [.62, .68, .8] }); K.box('plain', x + .02, 1.62, .125, .03, .93, .02, { tint: [1, 1.05, 1.15] }); K.box('gold', x, 2.52, .1, .3, .07, .07); K.box('timber', x, 2.58, .1, .07, .2, .07); } K.pop();
  for (let i = 0; i < 5; i++) { const x = -.95 + i * .2; void x; K.plant('fern', -4.35 + i * .26, 3.1 - (i & 1) * .12, -d + .2, .55, .9); } B.banner(K, -1.72, 3.1, -d + .16, 'blue', .62, 1.3);
  // 地上的貨
  B.barrel(K, 5.7, -1.2, 1.1); B.barrel(K, 5.9, -.4, .95); K.push(5.3, 0, -2.7); B.crate(K, 0, 0, .9, .1); B.crate(K, .05, .02, .65, -.2, .9); K.pop(); B.sacks(K, -5.9, -3.2); B.pots(K, -4.1, -3.6, 2); B.crate(K, -5.9, -1.9, .8, .2); K.plant('pumpkin', -5.9, .8, -1.9, .8); B.barrel(K, -6, -.7, 1); for (let i = 0; i < 3; i++) { K.beam('timber', [-6.1 + i * .12, .8, -.72], [-6 + i * .16, 1.75 + i * .1, -.8], .06, .06); }
  for (const [x, z, i] of [[-1.75, -2.4, 8], [4.85, -2.2, 9]]) { K.push(x, 0, z); K.box('rope', 0, 3.42, 0, .04, .7, .04); K.box('metal', 0, 3.34, 0, .34, .09, .34); K.box('lamp', 0, 3.06, 0, .22, .26, .22); K.box('metal', 0, 3, 0, .28, .06, .28); K.lamp(0, 2.95, .4, { i, r: 9, glow: 1.9, pri: 3 }); K.pop(); K.pool(x, .03, z + .6, 3.6, '#ff9a42', .22); }
  K.pop(); return { goods, keeper: [SHOP_X + 4.3, 0, -2.4] };
}
