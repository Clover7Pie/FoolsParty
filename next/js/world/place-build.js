// 建築和小物：全部用 Kit 拼。房子正面朝 +z（鏡頭那一側），座標原點在正面中間的地上往後 d/2。
import * as THREE from 'three';
import { hash } from './tex.js';

const T1 = [.92, .9, .95];
// ---------- 木骨架牆面：在 z=0 的牆上釘柱子、橫樑、斜撐 ----------
export function timberFace(K, w, h, { y = 0, bays, brace = 'ends', skip = [], bt = .17, base = true } = {}) {
  const n = bays || Math.max(2, Math.round(w / 1.15)), s = w / n, z = .035, d = .1;
  K.box('timber', 0, y + h - bt, z, w + .06, bt, d, { along: false }); if (base) K.box('timber', 0, y, z, w + .06, bt, d);
  for (let i = 0; i <= n; i++) { const x = -w / 2 + i * s; K.box('timber', Math.max(-w / 2 + bt / 2, Math.min(w / 2 - bt / 2, x)), y + bt, z + .005, bt, h - bt * 2, d, { along: true }); }
  for (let i = 0; i < n; i++) { if (skip.includes(i)) continue; const x0 = -w / 2 + i * s + bt / 2, x1 = x0 + s - bt; if (brace === 'ends' && i > 0 && i < n - 1) continue; const f = i < n / 2; if (brace === 'x') { K.beam('timber', [x0, y + bt, z], [x1, y + h - bt, z], bt * .8, .07); K.beam('timber', [x1, y + bt, z - .01], [x0, y + h - bt, z - .01], bt * .8, .07); } else K.beam('timber', [f ? x1 : x0, y + bt, z], [f ? x0 : x1, y + h - bt, z], bt * .8, .07); }
}
// 窗：亮的玻璃、窗台、窗板、花箱
export function windowAt(K, x, y, w = .8, h = 1, { shutter = null, flowers = null, arch = false, glow = .9, lit = true } = {}) {
  if (lit && !arch && K.litShare) { const p = K.pt(x, y, 0); lit = hash(p.x * 13 | 0, p.y * 11 | 0, p.z * 7 | 0) < K.litShare; }
  K.card(arch ? 'winA' : lit ? 'win' : 'winDark', x, y, .06, w, h); K.box('timber', x, y - .07, .1, w + .16, .08, .2); if (!arch) K.box('timber', x, y + h - .01, .08, w + .14, .08, .13);
  if (shutter) for (const s of [-1, 1]) { K.box('wood', x + s * (w / 2 + .2), y, .07, .34, h, .05, { tint: shutter }); K.box('wood', x + s * (w / 2 + .2), y + h * .2, .1, .3, .06, .03, { tint: shutter.map(v => v * .6) }); K.box('wood', x + s * (w / 2 + .2), y + h * .74, .1, .3, .06, .03, { tint: shutter.map(v => v * .6) }); }
  if (flowers) { K.box('wood', x, y - .27, .21, w + .1, .2, .22, { tint: .8 }); for (let i = 0; i < 3; i++) K.plant(flowers[i % flowers.length], x + (i - 1) * w * .33, y - .16, .25 + (i & 1) * .03, .62); }
  if (glow && lit) K.glow(x, y + h * .45, .15, 1.7, '#ff9d3c', .34 * glow);
}
// 屋頂：脊沿 x；一排一排疊上去的瓦，屋簷微微上翹
export function roof(K, mat, w, d, rise, { y = 0, over = .45, side = .38, curve = 1.16, ridge = 'timber', gable = null, ridgeTint = .9, rowH = .5, face = 'xX', noTimber = false } = {}) {
  const L = Math.hypot(d / 2 + over, rise * (1 + over / (d / 2))), n = Math.max(3, Math.round(L / rowH)), W = w + side * 2, half = d / 2 + over, tot = rise * (1 + over / (d / 2) * .8), y0 = y - rise * over / (d / 2) * .8;
  const P = t => [half * (1 - t), y0 + tot * Math.pow(t, curve)]; // t 0 屋簷 → 1 屋脊
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const [z0, a] = P(i / n), [z1, b] = P((i + 1) / n), l = Math.hypot(z0 - z1, b - a), up = .06, A = [-W / 2 * s, a + up, z0 * s], B = [W / 2 * s, a + up, z0 * s], C = [W / 2 * s, b + .012, z1 * s], D = [-W / 2 * s, b + .012, z1 * s], v = i * rowH, u = (i % 2) * .33;
    K.quad(mat, A, B, C, D, { uv: [u, v, u + W, v, u + W, v + l * rowH / l, u, v + rowH], cols: [1, 1, .9, .9] });
    K.quad(mat, [-W / 2 * s, a - .03, (z0 - .01) * s], [W / 2 * s, a - .03, (z0 - .01) * s], B, A, { uv: [u, v, u + W, v, u + W, v + .09, u, v + .09], tint: .5 });
    for (const e of [-1, 1]) K.beam('timber', [e * (W / 2 - .01), a - .07, z0 * s], [e * (W / 2 - .01), b - .07, z1 * s], .11, .2, { up: [0, 1, 0], tint: 1.05 });
  }
  for (const s of [1, -1]) K.quad('woodDark', [W / 2 * s, y0 - .04, half * s], [-W / 2 * s, y0 - .04, half * s], [-W / 2 * s, y0 + tot - .1, 0], [W / 2 * s, y0 + tot - .1, 0], { tint: .45 });
  const m = Math.round(W / .42); for (let i = 0; i < m; i++) K.box(mat, -W / 2 + (i + .5) * W / m, y0 + tot - .07, 0, W / m - .03, .17 + (i & 1) * .02, .26, { tint: ridgeTint });
  if (gable) for (const s of face.includes('x') && face.includes('X') ? [-1, 1] : face.includes('X') ? [1] : [-1]) { // 山牆三角
    K.push(s * w / 2, y, 0, s * Math.PI / 2); const N = 5; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, h0 = d / 2 * (1 - t0), h1 = d / 2 * (1 - t1), f = t => rise * Math.pow((over + t * d / 2) / half, curve) * tot / rise - (y - y0), ya = i ? f(t0) : 0, yb = f(t1); K.quad(gable, [-h0, ya, 0], [h0, ya, 0], [h1, yb, 0], [-h1, yb, 0], { uv: [-h0, ya, h0, ya, h1, yb, -h1, yb], cols: [1, 1, .8, .8] }); }
    if (!noTimber) { K.box('timber', 0, 0, .04, d, .17, .1); K.box('timber', 0, .17, .045, .16, rise * .82, .09, { along: true }); K.box('timber', 0, rise * .42, .04, d * .54, .14, .09); for (const e of [-1, 1]) K.beam('timber', [e * d * .3, .1, .04], [e * .08, rise * .5, .04], .13, .07); }
    K.pop();
  }
}
export function chimney(K, x, y, z, h = 1.3, { s = .55, mat = 'brick', smoke = 1 } = {}) { K.box(mat, x, y, z, s, h, s, { ao: .2 }); K.box('slate', x, y + h, z, s + .16, .12, s + .16); K.box('slate', x, y + h + .12, z, s - .1, .1, s - .1, { tint: .35 }); if (smoke) K.smoke(x, y + h + .3, z, smoke); }
export function dormer(K, x, y, z, roofM, { w = 1.05, h = .85, wall = 'plaster' } = {}) { K.push(x, y, z); K.box(wall, 0, 0, -.8, w, h, 1.6); windowAt(K, 0, .1, .6, .66, { glow: .7 }); K.box('timber', -w / 2 + .06, 0, .03, .12, h, .08, { along: true }); K.box('timber', w / 2 - .06, 0, .03, .12, h, .08, { along: true }); K.push(0, h, -.75, Math.PI / 2); roof(K, roofM, 1.7, w, .6, { over: .2, side: .14, gable: wall, face: 'x', noTimber: true, rowH: .25 }); K.pop(); K.pop(); }
export function doorAt(K, x, { y = .16, w = 1, h = 1.62, lamp = true, step = true, awn = null } = {}) {
  K.card('door', x, y, .07, w, h); for (const s of [-1, 1]) K.box('timber', x + s * (w / 2 + .07), 0, .06, .15, h * .82 + y, .14, { along: true });
  if (step) { K.box('slate', x, 0, .3, w + .5, .16, .55, { tint: 1.1 }); K.box('slate', x, 0, .62, w + .8, .08, .5, { tint: 1.05 }); }
  if (lamp) wallLamp(K, x + w / 2 + .3, y + 1.35);
  if (awn) { K.quad(awn, [x - w * .8, y + h + .02, .85], [x + w * .8, y + h + .02, .85], [x + w * .8, y + h + .42, .04], [x - w * .8, y + h + .42, .04], { cols: [.9, .9, 1, 1] }); for (const s of [-1, 1]) K.beam('timber', [x + s * w * .72, y + h - .3, .04], [x + s * w * .72, y + h, .75], .07, .07); }
}
export function wallLamp(K, x, y, { i = 4, pri = 0 } = {}) { K.box('metal', x, y + .26, .16, .05, .05, .3); K.box('metal', x, y + .18, .28, .2, .06, .2); K.box('lamp', x, y, .28, .13, .18, .13); K.box('metal', x, y - .04, .28, .18, .05, .18); K.lamp(x, y + .08, .34, { i, r: 5, glow: 1.5, pri }); }
const signCard = (K, x, y, z, pic, w) => { const i = Math.max(0, ['mug', 'potion', 'bread', 'crest', 'bed'].indexOf(pic)), a = i * 32 / 160, b = (i * 32 + 26) / 160; K.card('signs', x, y, z, w, w * 20 / 26, { uv: [a, 4 / 24, b, 4 / 24, b, 1, a, 1] }); };
// 掛在牆上往外伸的招牌；pic 是小木雕的樣子
export function hangSign(K, x, y, pic = 'bed', { side = 1 } = {}) {
  K.box('timber', x, y + .62, .42, .08, .08, .84); K.beam('timber', [x, y + .3, .05], [x, y + .62, .5], .06, .06);
  K.push(x, y, .55, 0); K.box('metal', -.22, .5, 0, .03, .14, .03); K.box('metal', .22, .5, 0, .03, .14, .03); K.box('wood', 0, 0, 0, .74, .54, .08, { tint: [.72, .55, .45] });
  signCard(K, 0, -.03, .05, pic, .8);
  void side; K.pop();
}

// ---------- 房子 ----------
// o：w d h1 h2（0＝平房）rise ridge('x'|'z') wall wall2 roof mat1 door 窗 dormers chim sign awning shutters flowers ry
export function house(K, x, y, z, o) {
  const { w = 4.6, d = 3.4, h1 = 2.05, h2 = 0, rise = 2, ridge = 'x', wall = 'plaster', wall2 = wall, roofM = 'roofRed', base = 'stone', door = 0, dormers = [], chim = [w * .3, -.5], sign = null, shutter = null, flowers = ['poppy', 'yellow', 'daisy'], ry = 0, jet = .16, bays, stoneFirst = false, awn = null, side = .38, noDoor = false, smoke = 1, wins = null, ivy = 0, foot = true } = o;
  K.push(x, y, z, ry); if (foot) K.foots.push([...rectPts(K, w + .2, d + .2, 0, -d / 2)]);
  K.box(base, 0, 0, -d / 2, w + .14, .42, d + .14, { ao: .3 }); // 石基座
  const W1 = stoneFirst ? base : wall; K.box(W1, 0, .42, -d / 2, w, h1 - .42, d, { ao: .22, aoTop: h2 ? .38 : .3 });
  const n = bays || Math.max(3, Math.round(w / 1.15)), s = w / n; const bx = i => -w / 2 + (i + .5) * s;
  const di = noDoor ? -1 : Math.max(0, Math.min(n - 1, Math.round((door + w / 2) / s - .5)));
  if (!stoneFirst) { timberFace(K, w, h1 - .42, { y: .42, bays: n, brace: 'ends', skip: [di] }); for (const e of [1, -1]) { K.push(e * w / 2, 0, -d / 2, e * Math.PI / 2); timberFace(K, d, h1 - .42, { y: .42, brace: 'ends' }); if (e > 0 || !ry) windowAt(K, 0, .95, .62, .78, { flowers: null, glow: .5 }); K.pop(); } }
  else for (const e of [1, -1]) for (let k = 0; k < 5; k++) K.box('slate', e * (w / 2 - .02), .42 + k * (h1 - .42) / 5, -.02, k & 1 ? .34 : .24, (h1 - .42) / 5 - .02, .14, { tint: 1.12 });
  const W = wins || Array.from({ length: n }, (_, i) => i).filter(i => i !== di && (n < 4 || (i !== 0 && i !== n - 1) || (i === 0 ? di !== 1 : di !== n - 2)));
  for (const i of W) if (i !== di) windowAt(K, bx(i), .92, Math.min(.8, s - .3), .84, { shutter: s > 1.35 ? shutter : null, flowers: flowers && (i + n) % 2 === 0 ? flowers : null });
  if (!noDoor) doorAt(K, bx(di), { awn });
  let top = h1, wd = d, ww = w, zf = 0;
  if (h2) { ww = w + .06; wd = d + jet; zf = jet; K.box(wall2, 0, h1, -d / 2 + jet / 2, ww, h2, wd, { aoTop: .34 }); for (let i = 0; i < n * 2; i++) K.box('timber', -w / 2 + (i + .5) * w / n / 2, h1 - .13, jet * .4, .13, .15, jet * 1.7, { tint: .85 });
    K.push(0, 0, zf); timberFace(K, ww, h2, { y: h1, bays: n, brace: 'ends' }); for (let i = 0; i < n; i++) if (n < 4 || (i !== 0 && i !== n - 1)) windowAt(K, bx(i), h1 + .5, Math.min(.8, s - .3), .92, { shutter: s > 1.35 ? shutter : null, flowers: flowers && i % 2 === 1 ? flowers : null }); K.pop();
    for (const e of [1, -1]) { K.push(e * ww / 2, 0, -d / 2 + jet / 2, e * Math.PI / 2); timberFace(K, wd, h2, { y: h1, brace: 'ends' }); windowAt(K, 0, h1 + .5, .62, .84, { glow: .5 }); K.pop(); } top = h1 + h2; }
  const cz = -d / 2 + (h2 ? jet / 2 : 0);
  if (ridge === 'x') { K.push(0, top, cz); roof(K, roofM, ww, wd, rise, { gable: wall2, side }); K.pop(); for (const dx of dormers) dormer(K, dx, top + rise * .2, cz + wd * .36, roofM, { wall: wall2 }); }
  else { K.push(0, top, cz, -Math.PI / 2); roof(K, roofM, wd, ww, rise, { gable: wall2, side }); K.pop(); K.push(0, 0, zf + .01); windowAt(K, 0, top + rise * .16, .62, .7, { arch: true }); K.pop(); }
  if (chim) chimney(K, chim[0], top + rise * .42, cz + chim[1], rise * .85, { smoke });
  if (sign) hangSign(K, bx(di) - s * .62, h1 - .5, sign);
  if (ivy) { K.card('ivy', ivy * (w / 2 - .7), h1 - .5 - (h2 ? 0 : .3), .12, 1.6, 2.2, { uv: [0, 0, 1, 0, 1, 1, 0, 1] }); K.card('ivy', ivy * (w / 2 - .2), .05, .13, 1.4, 2, {}); }
  K.pop();
}
const rectPts = (K, w, d, cx = 0, cz = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = K.pt(cx + a * w / 2, 0, cz + b * d / 2); return [p.x, p.z]; });
export const foot = (K, w, d, cx, cz) => K.foots.push(rectPts(K, w, d, cx, cz));

// ---------- 大型地標 ----------
export function windmill(K, x, y, z, { s = 1, roofM = 'roofRed', wall = 'plaster' } = {}) {
  K.push(x, y, z, .18, s); foot(K, 3.4, 3.4, 0, 0); K.cyl('stone', 0, 0, 0, 1.85, 1.7, 1.3, { seg: 8, ry: Math.PI / 8, ao: .3 }); K.cyl('slate', 0, 1.3, 0, 1.85, 1.85, .12, { seg: 8, ry: Math.PI / 8 }); K.cyl(wall, 0, 1.4, 0, 1.6, 1.12, 3.6, { seg: 8, ry: Math.PI / 8, ao: .12 });
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; const p = (r, h) => [Math.sin(a) * r, h, Math.cos(a) * r]; K.beam('timber', p(1.62, 1.4), p(1.14, 5), .15, .12, { up: [Math.sin(a), 0, Math.cos(a)] }); }
  for (const h of [2.7, 3.9]) K.cyl('timber', 0, h, 0, 1.62 - (h - 1.4) * .133 + .03, 1.6 - (h - 1.4) * .133 + .02, .14, { seg: 8, ry: Math.PI / 8 });
  K.push(0, 0, 1.52); doorAt(K, 0, { lamp: false }); K.pop(); K.push(0, 0, 1.36); windowAt(K, 0, 2.95, .55, .7, { arch: true }); K.pop();
  K.cyl('timber', 0, 4.95, 0, 1.4, 1.4, .18, { seg: 8, ry: Math.PI / 8 }); for (let i = 0; i < 4; i++) K.cyl(roofM, 0, 5.1 + i * .5, 0, 1.55 - i * .37, 1.3 - i * .37, .52, { seg: 8, ry: Math.PI / 8 }); K.cyl('gold', 0, 7.1, 0, .07, .02, .5, { seg: 5 });
  K.beam('timber', [0, 4.5, .9], [0, 4.62, 2.0], .26, .26, { up: [0, 1, 0] });
  K.push(0, 4.6, 1.95); K.part(k => { k.cyl('timber', 0, 0, -.1, .24, .24, .34, { seg: 8, rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = new THREE.Matrix4().makeRotationZ(a); k.pushM(m); k.beam('timber', [0, 0, .06], [0, 3.3, .06], .13, .1); k.quad('white', [.08, .7, .02], [.92, .7, -.06], [.92, 3.2, -.06], [.08, 3.2, .02], {}); k.quad('white', [.92, .7, -.07], [.08, .7, .01], [.08, 3.2, .01], [.92, 3.2, -.07], { tint: .8 }); for (let j = 0; j < 6; j++) k.box('timber', .5, .7 + j * .49, .04, .94, .06, .05); k.box('timber', .9, .7, .0, .06, 2.5, .05, { along: true }); k.pop(); } }, (g, dt) => { g.children.length && (g.rotation.z -= dt * .42); }); K.pop(); K.pop();
}
export function waterwheel(K, x, y, z, r = 1.25) { K.push(x, y, z); K.part(k => { for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2; k.beam('woodDark', [s * .32, Math.cos(a) * r, Math.sin(a) * r], [s * .32, Math.cos(b) * r, Math.sin(b) * r], .1, .16, { up: [1, 0, 0] }); if (i % 2 === 0) k.beam('timber', [s * .32, 0, 0], [s * .32, Math.cos(a) * r, Math.sin(a) * r], .1, .08, { up: [1, 0, 0] }); } for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; k.pushM(new THREE.Matrix4().makeRotationX(a)); k.box('wood', 0, r - .2, 0, .72, .36, .06); k.pop(); } k.cyl('timber', -.6, 0, 0, .12, .12, 1.2, { seg: 6, rz: -Math.PI / 2 }); }, (g, dt) => { g.rotation.x += dt * .7; }); K.pop(); }
export function barn(K, x, y, z, { roofM = 'roofBrown', wall = 'woodRed' } = {}) {
  K.push(x, y, z); const w = 6.4, d = 4.4, h = 2.7; foot(K, w + .3, d + .3, 0, -d / 2); K.box('stoneG', 0, 0, -d / 2, w + .16, .36, d + .16, { ao: .3 }); K.box(wall, 0, .36, -d / 2, w, h - .36, d, { ao: .35, aoTop: .35 });
  for (const e of [-1, 1]) K.box('wood', e * (w / 2 - .1), .36, .04, .24, h - .36, .12, { along: true, tint: 1.25 }); K.box('wood', 0, h - .2, .05, w, .2, .12, { tint: 1.25 });
  K.push(0, h, -d / 2, -Math.PI / 2); roof(K, roofM, d, w, 2.6, { gable: wall, side: .5, curve: .86, noTimber: true, over: .5 }); K.pop();
  // 半開的大門：裡面一片黑。門片是會動的零件：K.barnDoor(k) k=1 照平常半開、0 關緊
  const doors = []; K.barnDoor = k => doors.forEach(d => { d.g.rotation.y = d.a * k; }); K.box('plain', 0, .05, .02, 2.5, 2.2, .06, { tint: [.03, .025, .06] }); for (const s of [-1, 1]) { K.box('wood', s * 1.34, 0, .08, .18, 2.4, .14, { along: true, tint: 1.25 }); K.push(s * 1.3, .05, .1); const leaf = K.part(k => { k.box(wall, -s * .6, 0, 0, 1.2, 2.2, .08, { tint: 1.15 }); k.beam('wood', [-s * .08, .1, .07], [-s * 1.12, 2.1, .07], .14, .05, { tint: 1.3 }); k.box('wood', -s * .6, 2.02, .06, 1.2, .16, .05, { tint: 1.3 }); k.box('wood', -s * .6, .02, .06, 1.2, .16, .05, { tint: 1.3 }); }); doors.push({ g: leaf, a: s > 0 ? .35 : -1.15 }); K.pop(); } K.box('wood', 0, 2.32, .1, 2.9, .2, .16, { tint: 1.25 }); K.barnDoor(1);
  K.box('plain', 0, h + .5, .02, 1, 1, .06, { tint: [.04, .03, .07] }); K.box('wood', 0, h + 1.5, .06, 1.3, .14, .12, { tint: 1.2 }); K.box('wood', 0, h + .4, .06, 1.3, .12, .12, { tint: 1.2 }); K.beam('timber', [0, h + 1.9, -.1], [0, h + 1.9, 1], .14, .14, { up: [0, 1, 0] }); K.box('rope', 0, h + .9, .9, .05, 1, .05); K.box('metal', 0, h + .75, .9, .12, .2, .08);
  for (const s of [-1, 1]) windowAt(K, s * 2.3, 1.15, .7, .75, { lit: false }); K.pop();
}
export function chapel(K, x, y, z, { roofM = 'roofBlue', wall = 'stoneG' } = {}) {
  K.push(x, y, z); const w = 4, d = 4.2, h = 2.7; foot(K, w + .3, d + .3, 0, -d / 2); K.box('stoneG', 0, 0, -d / 2, w + .3, .5, d + .3, { ao: .3 }); K.box('plaster', 0, .5, -d / 2, w, h - .5, d, { ao: .15, aoTop: .3 });
  for (const e of [-1, 1]) { K.box(wall, e * (w / 2 - .06), 0, .06, .34, h - .5, .26, { ao: .25 }); K.box('slate', e * (w / 2 - .06), h - .5, .06, .42, .1, .34); } K.box('timber', 0, h - .16, .04, w, .16, .1); K.push(0, h, -d / 2, -Math.PI / 2); roof(K, roofM, d, w, 2.5, { gable: 'plaster', noTimber: true, over: .3 }); K.pop();
  for (const s of [-1, 1]) windowAt(K, s * 1.28, .95, .62, 1.25, { arch: true }); doorAt(K, 0, { w: 1.15, h: 1.86 }); K.push(0, 0, .02); windowAt(K, 0, h + .5, .8, .95, { arch: true }); K.pop();
  // 鐘塔
  K.push(-w / 2 - .7, 0, -.9); foot(K, 2, 2, 0, 0); K.box(wall, 0, 0, 0, 1.8, 4.6, 1.8, { ao: .25 }); K.push(0, 0, .9); windowAt(K, 0, 2.4, .5, .9, { arch: true }); K.pop(); K.box('slate', 0, 4.6, 0, 2.05, .16, 2.05); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(wall, a * .72, 4.76, b * .72, .32, 1.25, .32); K.cyl('gold', 0, 5.05, 0, .36, .16, .48, { seg: 8 }); K.cyl('gold', 0, 5.5, 0, .1, .05, .4, { seg: 6 }); K.box('slate', 0, 6, 0, 2.05, .16, 2.05); for (let i = 0; i < 5; i++) { const r = 1.55 - i * .3; K.cyl(roofM, 0, 6.14 + i * .5, 0, r, r - .26, .52, { seg: 4, ry: Math.PI / 4 }); } K.cyl('gold', 0, 8.6, 0, .05, .03, .7, { seg: 5 }); K.box('gold', 0, 8.95, 0, .3, .06, .06); K.pop(); K.pop();
}
// 終點大門：石門柱、拱、旗子
export function gate(K, x, y, z, { cloth = 'red', wall = 'stoneG', w = 3 } = {}) {
  K.push(x, y, z); for (const s of [-1, 1]) { K.push(s * w / 2, 0, 0); foot(K, 1.1, 1.1, 0, 0); K.box(wall, 0, 0, 0, 1.05, .4, 1.05, { ao: .3 }); K.box(wall, 0, .4, 0, .84, 2.9, .84, { ao: .15 }); K.box('slate', 0, 3.3, 0, 1.06, .18, 1.06); K.cyl('roofBlue', 0, 3.48, 0, .82, .02, 1.05, { seg: 4, ry: Math.PI / 4 }); K.box('gold', 0, 4.48, 0, .12, .22, .12); K.push(0, 0, .44); wallLamp(K, 0, 1.75, { i: 5, pri: 1 }); K.pop(); K.pop(); }
  const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * (i + .5) / n, R = w / 2 - .42 + .2, px = Math.cos(a) * R, py = 2.3 + Math.sin(a) * .85; K.box(i === 4 ? 'gold' : 'slate', px, py, 0, .5, .42, .7, { rz: a - Math.PI / 2, tint: i & 1 ? 1.1 : .95 }); }
  K.box(wall, 0, 3.32, 0, w - .8, .34, .6); K.box('slate', 0, 3.66, 0, w - .7, .1, .72);
  for (const s of [-1, 1]) banner(K, s * (w / 2 + .02), 3.02, .5, cloth, .56, 1.15); signCard(K, 0, 3.12, .4, 'crest', .86); K.pop();
}
export function banner(K, x, y, z, cloth = 'red', w = .62, h = 1.3) { K.box('timber', x, y, z - .02, w + .16, .07, .07); K.box('gold', x - w / 2 - .08, y - .01, z - .02, .07, .09, .09); K.box('gold', x + w / 2 + .08, y - .01, z - .02, .07, .09, .09); K.quad(cloth === 'red' ? 'bannerRed' : 'bannerBlue', [x - w / 2, y - h, z + .03], [x + w / 2, y - h, z + .03], [x + w / 2, y, z + .03], [x - w / 2, y, z + .03], { cols: [.8, .8, .99, .99], uv: [0, 0, 1, 0, 1, 1, 0, 1] }); }

// ---------- 小物 ----------
export function barrel(K, x, z, s = 1, y = 0) { K.push(x, y, z, 0, s); foot(K, .7, .7, 0, 0); K.cyl('barrel', 0, 0, 0, .27, .34, .42, { seg: 9, ao: .3 }); K.cyl('barrel', 0, .42, 0, .34, .27, .42, { seg: 9, cap: 'wood' }); K.pop(); }
export function crate(K, x, z, s = .8, ry = 0, y = 0) { K.push(x, y, z, ry); foot(K, s, s, 0, 0); const f = (a, b, c, d) => K.quad('crate', a, b, c, d, { uv: [0, 0, 1, 0, 1, 1, 0, 1], cols: [.75, .75, 1, 1] }); const h = s / 2; f([-h, 0, h], [h, 0, h], [h, s, h], [-h, s, h]); f([h, 0, h], [h, 0, -h], [h, s, -h], [h, s, h]); f([-h, 0, -h], [-h, 0, h], [-h, s, h], [-h, s, -h]); K.quad('crate', [-h, s, h], [h, s, h], [h, s, -h], [-h, s, -h], { uv: [0, 0, 1, 0, 1, 1, 0, 1] }); K.pop(); }
export function hay(K, x, z, s = 1, y = 0) { K.push(x, y, z, 0, s); foot(K, 1.8, 1.8, 0, 0); K.cyl('straw', 0, 0, 0, .95, .86, .5, { seg: 9, ao: .3, us: .7 }); K.cyl('straw', 0, .5, 0, .88, .52, .5, { seg: 9, us: .7 }); K.cyl('straw', 0, 1, 0, .54, .08, .36, { seg: 9, us: .7 }); K.beam('timber', [.35, .2, .75], [.75, 1.5, .5], .05, .05); for (let i = 0; i < 5; i++) K.plant('wheat', Math.sin(i * 1.3) * .95, 0, .5 + Math.cos(i * 2) * .4, .4); K.pop(); }
export function hayBale(K, x, z, ry = 0, y = 0) { K.push(x, y, z, ry); foot(K, 1, .7, 0, 0); K.box('straw', 0, 0, 0, 1, .55, .62, { ao: .3 }); K.box('rope', -.25, -.005, 0, .05, .57, .64); K.box('rope', .25, -.005, 0, .05, .57, .64); K.pop(); }
export function fence(K, pts, { h = .72, y = 0, gap = 1.25, mat = 'wood', rails = 2 } = {}) {
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap)); for (let j = 0; j <= n; j++) { if (j === n && i < pts.length - 2) continue; const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, hh = h * (.94 + hash(x * 9 | 0, z * 9 | 0) * .14); K.box(mat, x, y, z, .13, hh, .13, { along: true, ao: .3, ry: hash(x * 5 | 0, 3) * .3 }); K.box(mat, x, y + hh, z, .16, .05, .16, { tint: 1.1 }); }
    for (let r = 0; r < rails; r++) { const k = y + h * (.36 + r * .4); for (let j = 0; j < n; j++) { const p = t => [a[0] + (b[0] - a[0]) * t, k + (hash(j, r, i) - .5) * .05, a[1] + (b[1] - a[1]) * t]; K.beam(mat, p(j / n), p((j + 1) / n), .09, .05, { up: [0, 1, 0], tint: .95 + hash(j, i, r) * .15 }); } } }
}
export function lantern(K, x, z, { y = 0, h = 2.1, pri = 0, i = 6 } = {}) { K.push(x, y, z); foot(K, .3, .3, 0, 0); K.box('slate', 0, 0, 0, .34, .16, .34, { ao: .3 }); K.box('timber', 0, .16, 0, .12, h, .12, { along: true }); K.beam('timber', [0, h, 0], [.4, h + .06, 0], .08, .08, { up: [0, 0, 1] }); K.beam('timber', [0, h - .35, 0], [.3, h + .02, 0], .06, .06); K.box('metal', .38, h - .12, 0, .03, .14, .03); K.box('metal', .38, h - .18, 0, .24, .07, .24); K.box('lamp', .38, h - .42, 0, .17, .24, .17); K.box('metal', .38, h - .48, 0, .22, .06, .22); K.lamp(.38, h - .3, .1, { i, r: 6.5, pri, glow: 2 }); K.pool(.38, .02, .2, 3.4); K.pop(); }
export function well(K, x, z, { y = 0, roofM = 'roofRed' } = {}) {
  K.push(x, y, z); foot(K, 2, 2, 0, 0); K.cyl('stone', 0, 0, 0, .98, .92, .72, { seg: 12, ao: .35 }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.box('slate', Math.sin(a) * .82, .7, Math.cos(a) * .82, .42, .15, .32, { ry: a, tint: .95 + (i & 1) * .15 }); } K.cyl('plain', 0, .5, 0, .68, .68, .02, { seg: 12, tint: [.05, .13, .2] });
  for (const s of [-1, 1]) K.box('timber', s * .84, .6, 0, .15, 1.65, .15, { along: true }); K.cyl('timber', -.84, 1.7, 0, .09, .09, 1.68, { seg: 6, rz: -Math.PI / 2 }); K.box('metal', .98, 1.62, 0, .05, .3, .05); K.box('rope', 0, 1.1, 0, .05, .6, .05); K.cyl('barrel', 0, .84, 0, .15, .2, .28, { seg: 8, tint: .95 }); K.push(0, 2.2, 0); roof(K, roofM, 1.9, 1.5, .72, { over: .22, side: .18, rowH: .25 }); K.pop(); K.pop();
}
export function stall(K, x, z, { y = 0, cloth = 'cloth1', w = 2.8, goods = 'potion' } = {}) {
  K.push(x, y, z); foot(K, w, 1.3, 0, -.2); for (const s of [-1, 1]) { K.box('timber', s * w / 2, 0, .45, .12, 1.95, .12, { along: true }); K.box('timber', s * w / 2, 0, -.75, .12, 2.5, .12, { along: true }); }
  K.box('wood', 0, 0, .2, w - .1, .82, .7, { ao: .35, tint: .9 }); K.box('wood', 0, .82, .22, w + .06, .09, .86, { tint: 1.15 });
  const n = Math.round(w / .5); for (let i = 0; i < n; i++) { const x0 = -w / 2 - .15 + i * (w + .3) / n, x1 = x0 + (w + .3) / n; for (const [a, b, ya, yb, t] of [[1.05, .1, 1.86, 2.3, 1], [.1, -.95, 2.3, 2.62, .92]]) K.quad(i & 1 ? 'white' : cloth, [x0, ya, a], [x1, ya, a], [x1, yb, b], [x0, yb, b], { uv: [0, 0, .5, 0, .5, 1, 0, 1], cols: [t * .92, t * .92, t, t] }); K.quad(i & 1 ? 'white' : cloth, [x0, 1.66 + (i & 1) * .02, 1.06], [x1, 1.66 + (i & 1) * .02, 1.06], [x1, 1.87, 1.05], [x0, 1.87, 1.05], { uv: [0, 0, .5, 0, .5, .3, 0, .3], tint: .85 }); }
  K.quad('woodDark', [-w / 2, .9, -.78], [w / 2, .9, -.78], [w / 2, 2.4, -.78], [-w / 2, 2.4, -.78], { tint: .7 }); K.box('wood', 0, 1.35, -.62, w - .2, .06, .3);
  for (let i = 0; i < 9; i++) { const px2 = -w / 2 + .3 + (i % 5) * (w - .6) / 4 + (i > 4 ? .2 : 0), row = i > 4; if (goods === 'potion') bottle(K, px2, row ? 1.41 : .91, row ? -.6 : .12 + (i & 1) * .18, i); else K.box('cloth3', px2, row ? 1.41 : .91, row ? -.6 : .2, .2, .2, .2); } wallLampFree(K, 0, 1.62, .35); K.pop();
}
const wallLampFree = (K, x, y, z) => { K.box('metal', x, y + .18, z, .2, .06, .2); K.box('lamp', x, y, z, .13, .18, .13); K.box('rope', x, y + .24, z, .03, .4, .03); K.lamp(x, y + .08, z + .12, { i: 5, r: 5, glow: 1.6, pri: 1 }); };
export { wallLampFree as hangLamp };
const BOT = [[1.3, .28, .3], [.35, .6, 1.4], [.4, 1.15, .5], [1.25, .85, .25], [.95, .4, 1.25]];
export function bottle(K, x, y, z, i = 0, s = 1) { const c = BOT[i % 5]; K.cyl('plain', x, y, z, .09 * s, .1 * s, .16 * s, { seg: 6, tint: c }); K.cyl('plain', x, y + .16 * s, z, .1 * s, .035 * s, .06 * s, { seg: 6, tint: c.map(v => v * 1.2) }); K.cyl('plain', x, y + .21 * s, z, .035 * s, .035 * s, .08 * s, { seg: 5, tint: c.map(v => v * .8 + .2) }); K.box('wood', x, y + .29 * s, z, .06 * s, .05 * s, .06 * s); }
export function board(K, x, z, { y = 0, ry = 0 } = {}) { K.push(x, y, z, ry); foot(K, 2, .4, 0, 0); for (const s of [-1, 1]) K.box('timber', s * .92, 0, 0, .14, 1.8, .14, { along: true, ao: .3 }); K.box('wood', 0, .62, -.02, 1.8, 1.02, .08, { tint: .85 }); K.card('paper', 0, .64, .04, 1.7, .94); K.push(0, 1.72, 0); roof(K, 'roofBrown', 2, .5, .3, { over: .14, side: .1, rowH: .25 }); K.pop(); K.pop(); }
export function bench(K, x, z, { y = 0, ry = 0, w = 1.4 } = {}) { K.push(x, y, z, ry); foot(K, w, .5, 0, 0); for (const s of [-1, 1]) K.box('timber', s * (w / 2 - .15), 0, 0, .12, .36, .34, { ao: .3 }); K.box('wood', 0, .36, 0, w, .08, .42, { tint: 1.1 }); K.pop(); }
export function table(K, x, z, { y = 0, w = 1.7 } = {}) { K.push(x, y, z); foot(K, w, .9, 0, 0); for (const s of [-1, 1]) K.box('timber', s * (w / 2 - .2), 0, 0, .14, .66, .6, { ao: .3 }); K.box('wood', 0, .66, 0, w, .09, .85, { tint: 1.15 }); K.box('white', 0, .755, 0, .5, .015, .87); for (const [a, b] of [[-.55, .1], [.5, -.12], [.2, .22]]) { K.cyl('wood', a, .75, b, .07, .08, .16, { seg: 6, tint: 1.2 }); } K.cyl('gold', -.1, .765, 0, .14, .18, .06, { seg: 8 }); K.pop(); }
export function cart(K, x, z, { y = 0, ry = 0 } = {}) { K.push(x, y, z, ry); foot(K, 2, 1.2, 0, 0); K.box('wood', 0, .5, 0, 1.8, .08, 1); for (const s of [-1, 1]) K.box('wood', 0, .58, s * .48, 1.8, .34, .06, { tint: 1.1 }); K.box('wood', -.88, .58, 0, .06, .34, 1); K.beam('timber', [.9, .5, .35], [2, .25, .3], .08, .08, { up: [0, 1, 0] }); K.beam('timber', [.9, .5, -.35], [2, .25, -.3], .08, .08, { up: [0, 1, 0] }); for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, b = (i + 1) / 10 * Math.PI * 2; K.beam('timber', [-.1 + Math.cos(a) * .44, .45 + Math.sin(a) * .44, s * .6], [-.1 + Math.cos(b) * .44, .45 + Math.sin(b) * .44, s * .6], .08, .08, { tint: 1.2 }); if (i % 2) K.beam('timber', [-.1, .45, s * .6], [-.1 + Math.cos(a) * .42, .45 + Math.sin(a) * .42, s * .6], .05, .05); } K.box('metal', -.17, .38, s * .6, .14, .14, .12); } K.cyl('straw', -.1, .55, 0, .66, .3, .5, { seg: 8 }); for (let i = 0; i < 4; i++) K.plant('pumpkin', -.6 + i * .36, .72 + (i & 1) * .1, .32, .5); K.pop(); }
export function laundry(K, a, b, { y = 0 } = {}) {
  K.push(a[0], y, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0])); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const x of [0, L]) { foot(K, .25, .25, x, 0); K.box('timber', x, 0, 0, .1, 1.75, .1, { along: true }); K.box('timber', x, 1.66, 0, .1, .07, .5); }
  const H = x => 1.66 - Math.sin(x / L * Math.PI) * .16; for (let i = 0; i < 8; i++) K.beam('rope', [i / 8 * L, H(i / 8 * L), .2], [(i + 1) / 8 * L, H((i + 1) / 8 * L), .2], .03, .03); let x = .2, i = 0; const M = ['whiteW', 'navyW', 'whiteW', 'redW', 'whiteW']; while (x < L - .7) { const w = .42 + hash(i, 5) * .34, h = .6 + hash(i, 6) * .35; K.quad(M[i % 5], [x, H(x) - h, .2], [x + w, H(x + w) - h, .2], [x + w, H(x + w), .2], [x, H(x), .2], { cols: [.72, .72, .98, .98], uv: [0, 0, .5, 0, .5, h, 0, h] }); x += w + .14; i++; } K.pop();
}
export function bunting(K, a, b, sag = .5) { const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .42), P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], M = ['redW', 'whiteW', 'navyW', 'whiteW']; for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n); K.beam('rope', p, q, .03, .03); const m = P((i + .5) / n); K.quad(M[i % 4], [m[0] - .001, m[1] - .36, m[2]], [m[0], m[1] - .36, m[2]], [q[0] - .05, q[1], q[2]], [p[0] + .05, p[1], p[2]], { cols: [.75, .75, .98, .98], uv: [.25, 0, .25, 0, .45, .4, .05, .4], n: [0, 0, 1] }); } }
export function pots(K, x, z, n = 3, y = 0) { for (let i = 0; i < n; i++) { const a = x + (i % 2) * .42 + (i > 1 ? .2 : 0), b = z + (i > 1 ? .35 : 0); K.push(a, y, b); foot(K, .4, .4, 0, 0); K.cyl('brick', 0, 0, 0, .13, .2, .28, { seg: 8, ao: .3 }); K.plant(['poppy', 'yellow', 'blue', 'daisy'][(i + (x * 3 | 0) + 40) % 4], 0, .22, 0, .85); K.pop(); } }
export function sacks(K, x, z, y = 0) { for (const [a, b, s] of [[0, 0, 1], [.42, .1, .85], [.2, .34, .8]]) { K.push(x + a, y, z + b, a * 3, s); foot(K, .5, .5, 0, 0); K.cyl('rope', 0, 0, 0, .24, .27, .3, { seg: 8, ao: .3, tint: [1, .95, .85] }); K.cyl('rope', 0, .3, 0, .27, .08, .16, { seg: 8 }); K.cyl('rope', 0, .44, 0, .07, .13, .1, { seg: 6 }); K.pop(); } }
export function logs(K, x, z, { y = 0, n = 3 } = {}) { K.push(x, y, z); foot(K, 1.4, .9, 0, 0); for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) K.cyl('timber', -.65, .14 + r * .24, (i - (n - r - 1) / 2) * .28, .14, .14, 1.3, { seg: 7, cap: 'straw', rz: -Math.PI / 2, tint: 1 + (i & 1) * .2 }); K.pop(); }
export function rock(K, x, z, s = 1, { y = 0, mat = 'rock', tint = 1 } = {}) { // 不規則的石頭：三圈亂數半徑
  K.push(x, y, z, hash(x * 7 | 0, z * 7 | 0) * 6, s); foot(K, .9, .8, 0, 0); const n = 7, h = (i, j) => hash(x * 13 + i * 5 | 0, z * 11 + j * 3 | 0, i + j * 9), R = [[.56, -.12], [.55, .2], [.36, .46], [.06, .53]].map(([r, yy], j) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + j * .25, q = r * (.8 + h(i, j) * .42); return [Math.sin(a) * q * 1.12, yy * (.86 + h(i, j + 5) * .3), Math.cos(a) * q * .92]; }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, u = i / n * 2.6; K.quad(mat, R[j][i], R[j][k], R[j + 1][k], R[j + 1][i], { uv: [u, j * .4, u + .37, j * .4, u + .37, j * .4 + .4, u, j * .4 + .4], cols: j ? [1, 1, 1.05, 1.05] : [.5, .5, 1, 1], tint }); } K.pop(); if (y >= 0) K.plant('tuft', x + s * .45, y, z + s * .4, .9); }
export function tent(K, x, z, { y = 0, cloth = 'cloth1', w = 3, h = 2.4, ry = 0 } = {}) { K.push(x, y, z, ry); foot(K, w, 2.6, 0, -1.2); const n = 6; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z0 = .1 - i * .45, z1 = z0 - .45, m = i & 1 ? 'white' : cloth; const A = [s * w / 2, 0, z0], B = [s * w / 2, 0, z1], C2 = [0, h, z1], D = [0, h, z0]; K.quad(m, ...(s > 0 ? [A, B, C2, D] : [B, A, D, C2]), { cols: [.7, .7, 1, 1], uv: [0, 0, .45, 0, .45, 2, 0, 2] }); } K.tri(cloth, [-w / 2, 0, .05], [-.35, 0, .12], [0, h, .05], { tint: .9 }); K.tri(cloth, [.35, 0, .12], [w / 2, 0, .05], [0, h, .05], { tint: .9 }); K.tri('plain', [-.5, 0, 0], [.5, 0, 0], [0, h * .8, 0], { tint: [.08, .05, .1] }); for (const zz of [.1, -2.6]) K.box('timber', 0, 0, zz, .1, h + .35, .1, { along: true }); K.box('gold', 0, h + .35, .1, .16, .16, .16); K.pop(); }
export function column(K, x, z, { y = 0, h = 3, broken = false } = {}) { K.push(x, y, z); foot(K, 1, 1, 0, 0); K.box('stoneG', 0, 0, 0, 1, .3, 1, { ao: .3 }); K.cyl('slate', 0, .3, 0, .38, .34, h - .3, { seg: 10, tint: 1.15, ao: .15 }); if (!broken) { K.box('stoneG', 0, h, 0, .95, .26, .95, { tint: 1.1 }); } else K.cyl('slate', .06, h, 0, .34, .1, .3, { seg: 7, tint: 1.05 }); K.pop(); }
export function crystal(K, x, z, { y = 0, s = 1, tint = [.6, .5, 1.6] } = {}) { K.push(x, y, z, x, s); foot(K, .7, .7, 0, 0); for (const [a, b, h, r, tilt] of [[0, 0, 1.3, .2, 0], [.25, .1, .8, .14, -.35], [-.24, .08, .9, .15, .3], [.05, .26, .55, .12, .1]]) { K.cyl('plain', a, 0, b, r * .8, r, h * .7, { seg: 5, rz: tilt, tint: tint.map(v => v * .7) }); K.push(a, 0, b); K.cyl('plain', -Math.sin(tilt) * h * .7, Math.cos(tilt) * h * .7, 0, r, .01, h * .35, { seg: 5, rz: tilt, tint }); K.pop(); } K.glow(0, .7, .1, 2.2, new THREE.Color(...tint.map(v => Math.min(1, v))), .6); K.pop(); }

// ---------- 樹 ----------
// kind：oak 圓樹、poplar 高瘦、pine 針葉、dead 枯樹、big 大樹；row 是樹葉顏色（tex-cards 的 LEAF_ROWS）
export function tree(K, x, z, { y = 0, kind = 'oak', s = 1, row = 0, foot: ft = true } = {}) {
  const r = K.r; K.push(x, y, z, 0, s); if (ft) foot(K, .7, .7, 0, 0); const lean = (r() - .5) * .3, tk = (h, w, l = lean) => { K.beam('timber', [0, -.1, 0], [l * .5, h * .5, 0], w, w, { tint: T1 }); K.beam('timber', [l * .5, h * .48, 0], [l, h, 0], w * .78, w * .78, { tint: T1 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; K.beam('timber', [Math.cos(a) * w * .95, -.08, Math.sin(a) * w * .95], [Math.cos(a) * w * .3, .42, Math.sin(a) * w * .3], w * .5, w * .4, { tint: .9 }); } };
  if (kind === 'oak' || kind === 'big') { const b = kind === 'big' ? 1.35 : 1, h = 1.75 * b; tk(h, .3 * b); for (const [a, c] of [[-.7, .5], [.75, .62], [.1, 1]]) K.beam('timber', [lean * .8, h * .82, 0], [a * b, h + c * b, 0], .14 * b, .14 * b, { tint: .9 }); const cy = h + 1.1 * b; K.blob(lean - .85 * b, h + .55 * b, .1, .95 * b, .75 * b, .8 * b, { n: 9, row, cy, size: 1.35, tint: .86 }); K.blob(lean + .9 * b, h + .68 * b, .15, .95 * b, .75 * b, .8 * b, { n: 9, row, cy, size: 1.35, tint: .9 }); K.blob(lean, h + .5 * b, .55 * b, .9 * b, .7 * b, .6 * b, { n: 8, row, cy, size: 1.3, tint: .88 }); K.blob(lean + .1, h + 1.45 * b, 0, 1.15 * b, .95 * b, .95 * b, { n: 14, row, cy, size: 1.4, tint: 1.05 }); if (b > 1) K.blob(lean, h + 1.2 * b, .7, 1.7, .9, .8, { n: 12, row, cy, size: 1.4 }); }
  if (kind === 'poplar') { tk(1.2, .22); for (let i = 0; i < 5; i++) { const q = 1 - i / 5; K.blob(lean, 1.3 + i * .82, 0, .62 * (q * .6 + .4), .62, .55 * (q * .6 + .4), { n: 7, row, cy: 2.6, size: 1.15, tint: .86 + i * .06 }); } }
  if (kind === 'pine') { K.beam('timber', [0, -.1, 0], [0, 4, 0], .22, .22, { tint: .8 }); for (let i = 0; i < 6; i++) { const t = i / 5, rr = 1.25 * (1 - t) + .22, yy = .85 + i * .66, n = i < 3 ? 7 : i < 5 ? 5 : 3; for (let j = 0; j < n; j++) { const a = (j + (i & 1) * .5) / n * Math.PI * 2, c = Math.sin(a), d = Math.cos(a); if (d < -.55) continue; K.leaf(c * rr * .55, yy + .1, d * rr * .5, 1.15 * (1.25 - t * .55), [c * .9, .55, d * .6 + .5], row, 3, .72 + t * .4 + d * .1, [.25 * d, c * .5, c * .42]); } } }
  if (kind === 'dead') { tk(1.9, .28, .5); for (const [x0, y0, x1, y1] of [[.4, 1.5, 1.3, 2.7], [.5, 1.9, .1, 3.2], [.3, 1.2, -.9, 2.1], [1, 2.3, 1.7, 2.5], [-.4, 1.7, -.6, 2.8], [.2, 2.8, .7, 3.5], [1.2, 2.5, 1.3, 3.3]]) K.beam('timber', [x0, y0, 0], [x1, y1, (x1 - x0) * .2], .1, .1, { tint: .85 }); }
  K.pop();
}
export function bush(K, x, z, { y = 0, s = 1, row = 0, bloom = null } = {}) { K.push(x, y, z, 0, s); foot(K, 1.1, .8, 0, 0); K.blob(0, .28, 0, .55, .38, .4, { n: 8, row, size: .85, cy: .2, tint: .95 }); K.pop(); if (bloom) for (let i = 0; i < 3; i++) K.plant(bloom, x + (i - 1) * .4 * s, y + .12, z + .5 * s, .8); }
