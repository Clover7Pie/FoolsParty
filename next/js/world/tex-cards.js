// 透明底的小圖：樹葉團、草和花、農作物、格子圖示、公告、遠景剪影。密度一樣是每 1 單位 32 像素。
import { Px, RAMP, ramp, rng, hash, noise, pickR, mixc, dith } from './tex.js';

// 一片葉子：沿著方向的小菱形
function leafAt(p, x, y, a, len, R, t) {
  const c = Math.cos(a), s = Math.sin(a), n = Math.ceil(len);
  for (let i = 0; i <= n; i++) { const w = Math.sin(Math.min(1, (i + .6) / n) * Math.PI) * len * .3; for (let k = -Math.ceil(w); k <= Math.ceil(w); k++) { if (Math.abs(k) > w + .35) continue; const X = Math.round(x + c * i - s * k), Y = Math.round(y + s * i + c * k); p.set(X, Y, pickR(R, t + (k < 0 ? .9 : k > 0 ? -.7 : 0) + (i === n ? .6 : 0))); } }
}
export function leafCluster(R, seed, S = 64) {
  const p = new Px(S, S), r = rng(seed * 991 + 7), c = S / 2, M = S * .4;
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * M * .72; p.disc(c + Math.cos(a) * d, c + Math.sin(a) * d * .9, 4 + r() * 4, R[r() < .6 ? 1 : 0]); }
  const L = []; for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * M, x = Math.cos(a) * d, y = Math.sin(a) * d * .92; L.push([x, y, a, (-x * .35 - y * .8) / M + r() * .9]); }
  L.sort((a, b) => a[3] - b[3]);
  for (const [x, y, a, k] of L) leafAt(p, c + x, c + y, a * .6 + (r() - .5) * 1.6 + (y > 0 ? .8 : -.8), 5 + r() * 3.5, R, 1.7 + k * 1.9);
  return p.bleed();
}
export function pineBranch(R, seed, S = 64) { // 往下垂的針葉枝：上緣是主幹，兩側針葉往下
  const p = new Px(S, S), r = rng(seed * 313 + 1), c = S / 2;
  for (let y = 6; y < S - 6; y++) { const w = (y - 2) * .46; for (let x = -w; x <= w; x++) if (hash(x + 40 | 0, y, seed) < .86 - Math.abs(x) / w * .25) p.set(c + x, y, R[hash(x >> 1, y >> 2, seed) > .6 ? 1 : 0]); }
  for (let i = 0; i < 190; i++) { const y = 4 + r() * (S - 16), w = (y + 4) * .46, x = (r() * 2 - 1) * w, l = 5 + r() * 6, lean = x / w * .75, t = 1.2 + r() * 1.6 + (1 - Math.abs(x) / w) * .8; for (let k = 0; k < l; k++) p.set(c + x + lean * k, y + k, pickR(R, t + (k < 2 ? .9 : 0) - k / l)); }
  return p.bleed();
}
export const LEAF_ROWS = ['leaf', 'leafDeep', 'leafGold', 'leafPink', 'leafRed', 'leafDead'];
// 樹葉圖集：4 欄（前 3 欄闊葉、第 4 欄針葉）× 每種顏色一列
export function leafAtlas() { const p = new Px(256, 64 * LEAF_ROWS.length); LEAF_ROWS.forEach((k, j) => { for (let i = 0; i < 3; i++) p.blit(leafCluster(RAMP[k], i + 1 + j * 4), i * 64, j * 64); p.blit(pineBranch(RAMP[k], j + 2), 192, j * 64); }); return p.bleed(); }

// ---------- 草、花、農作物（每格 32×32，腳在下緣） ----------
export const PLANTS = ['tuft', 'tuft2', 'tuft3', 'tall', 'tall2', 'daisy', 'yellow', 'poppy', 'blue', 'wheat', 'cabbage', 'fern', 'shroom', 'reed', 'corn', 'pumpkin'];
export function plantAtlas(G = RAMP.grass) {
  const p = new Px(256, 64), B = (i, f) => { const q = new Px(32, 32); f(q, rng(i * 71 + 5)); p.blit(q, (i % 8) * 32, (i >> 3) * 32); };
  const blade = (q, x, h, lean, t, R = G) => { for (let k = 0; k < h; k++) { const X = x + lean * (k / h) ** 1.6 * h * .5; q.set(Math.round(X), 31 - k, pickR(R, t - 1.4 + k / h * 2.6)); if (k < h * .45) q.set(Math.round(X) + 1, 31 - k, pickR(R, t - 2 + k / h * 2)); } };
  const clump = (n, h, sp) => (q, r) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 2; blade(q, 16 + a * sp * .45 + r() * 2 - 1, h * (.6 + r() * .5) * (1 - Math.abs(a) * .3), a * .9 + (r() - .5) * .5, 2.2 + r() * 1.4); } };
  const flower = (cols, core, n, h = 11) => (q, r) => { clump(6, 7, 9)(q, r); for (let i = 0; i < n; i++) { const x = 8 + r() * 16 | 0, y = 31 - h + r() * 7 | 0; for (let k = y; k < 31; k++) q.set(x + (k > 27 ? 0 : 0), k, G[1 + (k & 1)]); const C = cols[r() * cols.length | 0]; q.set(x - 1, y, C[1]); q.set(x + 1, y, C[1]); q.set(x, y - 1, C[2]); q.set(x, y + 1, C[0]); q.set(x - 1, y - 1, C[1]); q.set(x + 1, y + 1, C[0]); q.set(x, y, core); } };
  B(0, clump(7, 10, 10)); B(1, clump(9, 13, 13)); B(2, clump(5, 8, 8)); B(3, clump(10, 20, 13)); B(4, clump(8, 24, 10));
  B(5, flower([ramp('#b9b7cf', '#eceaf4', '#ffffff')], 0xf0b93c, 6)); B(6, flower([ramp('#c98a24', '#f2bf3a', '#ffe27a')], 0xb5651f, 6)); B(7, flower([ramp('#8e2434', '#cf3b3c', '#f0705a')], 0x3a1a24, 5, 13)); B(8, flower([ramp('#4a4aa0', '#7478d6', '#b3b8f5')], 0xf0e08a, 6, 13));
  B(9, (q, r) => { for (let i = 0; i < 9; i++) { const x = 5 + i * 2.6 + r() * 2, h = 18 + r() * 8, l = (r() - .5) * .5; for (let k = 0; k < h; k++) { const X = Math.round(x + l * k * k / h * .7); q.set(X, 31 - k, pickR(RAMP.straw, 1 + k / h * 2)); if (k > h - 9) { q.set(X + (k & 1 ? 1 : -1), 31 - k, pickR(RAMP.straw, 3 + r() * 2)); q.set(X, 31 - k, pickR(RAMP.straw, 4)); } } } });
  B(10, (q, r) => { const R = RAMP.leaf; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, x = 16 + Math.cos(a) * 9, y = 24 + Math.sin(a) * 5; q.disc(x, y, 4, R[Math.sin(a) > 0 ? 2 : 3], 3); } q.disc(16, 23, 7, (a, b) => pickR(R, 3.4 - a - b * 1.4 + (hash(a * 9 | 0, b * 9 | 0, 1) - .5)), 5.5); void r; q.outline(R[0]); });
  B(11, (q, r) => { for (let i = 0; i < 9; i++) { const a = -3.0 + i / 8 * 2.86; for (let k = 0; k < 13; k++) { const x = 16 + Math.cos(a) * k * 1.05, y = 30 + Math.sin(a) * k * 1.2 + k * k * .045; q.set(x, y, G[2]); q.set(x + 1, y + 1, G[1]); if (k % 2) { q.set(x, y - 1, G[4]); q.set(x, y + 2, G[2]); } } } void r; });
  B(12, (q, r) => { for (const [x, h, s] of [[12, 9, 5], [20, 6, 4], [16, 4, 3]]) { q.rect(x - 1, 31 - h, 3, h, 0xe8d8bc); q.rect(x + 1, 31 - h, 1, h, 0xb9a08c); q.disc(x + .5, 31 - h, s, (a, b) => (b > .35 ? 0x7a2430 : hash(a * 5 | 0, b * 5 | 0, h) > .78 ? 0xf7e9da : a + b < -.3 ? 0xe2604c : 0xbf3a38), s * .8); } void r; });
  B(13, (q, r) => { clump(7, 25, 9)(q, r); for (const [x, t] of [[13, 9], [19, 5]]) { for (let k = 0; k < 31 - t; k++) q.set(x, 31 - k, G[2]); q.rect(x, t, 2, 6, 0x5d4234); q.rect(x, t, 1, 6, 0x80604a); q.set(x, t - 1, G[4]); } });
  B(14, (q, r) => { const R = RAMP.leaf; for (let k = 0; k < 27; k++) q.rect(15, 31 - k, 2, 1, R[k & 3 ? 2 : 3]); for (let i = 0; i < 7; i++) { const s = i & 1 ? 1 : -1, y = 27 - i * 3.4; for (let k = 0; k < 10; k++) { const X = 16 + s * k, Y = y - Math.sin(k / 9 * 2.6) * 5; q.set(X, Y, R[4]); q.set(X, Y + 1, R[3]); if (k < 7) q.set(X, Y + 2, R[1]); } } q.rect(18, 13, 3, 6, 0xf0c64a); q.rect(20, 13, 1, 6, 0xc08a2c); void r; });
  B(15, (q) => { const R = ramp('#8a3a1c', '#b8541f', '#df7a28', '#f5a243'); q.disc(16, 23, 10, (a, b) => { const v = Math.abs(((a * 3.2 + 10) % 1) - .5); return pickR(R, 2.2 - a * .9 - b * .9 - (v < .14 ? 1.4 : 0)); }, 7.4); q.rect(15, 13, 3, 4, 0x5c7a3a); q.set(18, 13, 0x86a84b); q.outline(0x4a1f24); });
  return p.bleed();
}
// 牆頭垂下來的草邊（可以左右接）
export const fringePx = (G = RAMP.grass) => { const p = new Px(128, 16, true); p.each((x, y) => { const h = 4 + noise(x, 0, 6, 0, 3) * 7 + (hash(x >> 1, 1, 4) > .6 ? 3 : 0); if (y > h) return null; return pickR(G, 3.6 - y / h * 2.6 + (hash(x, y >> 1, 5) > .7 ? .8 : 0)); }); return p.bleed(); };
export const ivyPx = (R = RAMP.leafDeep) => { const p = new Px(64, 96), r = rng(5); for (let i = 0; i < 5; i++) { let x = 8 + i * 12 + r() * 5; const h = 40 + r() * 52; for (let y = 0; y < h; y += 1) { x += (r() - .5) * 1.4; p.set(x, y, R[0]); if (r() < .62) leafAt(p, x + (r() - .5) * 7, y, r() * 3.1, 4 + r() * 3, R, 1.6 + r() * 2.2 - y / h * .7); } } return p.bleed(); };

// ---------- 格子上的圖示 ----------
const INK = 0x2a1626, PAL = { '.': null, k: INK, w: 0xffffff, c: 0xfff0c8 };
const ICON = {
  // 事件：橘紅水晶裡的驚嘆號
  event: p => { const R = ramp('#6e1f2a', '#a8323a', '#dc5238', '#f58a45', '#ffc27a'); const W = [2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 9, 9, 9, 9, 9, 8, 7, 6, 5, 4, 3, 2, 1]; W.forEach((w, y) => { for (let x = -w; x <= w; x++) { const f = x < -w * .35 ? 3.2 : x > w * .4 ? 1 : 2.2; p.set(14 + x, 3 + y, pickR(R, f + (y < 6 ? .8 : y > 15 ? -.8 : 0))); } }); for (let y = 0; y < 23; y++) { p.set(14 - W[y], 3 + y, R[4]); } p.outline(INK); p.rect(12, 7, 5, 9, INK).rect(12, 17, 5, 5, INK).rect(13, 8, 3, 7, 0xffffff).rect(13, 18, 3, 3, 0xffffff); p.set(13, 15, INK); p.set(15, 15, INK); p.set(14, 15, 0xffffff); },
  // 幸運：四葉草
  lucky: p => { const R = ramp('#1d4a34', '#2f7a42', '#4fae4e', '#8ad65c', '#d2f58a'); for (let k = 0; k < 9; k++) p.rect(15 + (k * k * .06 | 0), 17 + k, 2, 1, R[k & 1 ? 1 : 2]); for (const [x, y] of [[9, 9], [19, 9], [9, 18], [19, 18]]) { p.disc(x - 2.2, y, 4.2, (a, b) => pickR(R, 2.6 - a - b)); p.disc(x + 2.2, y, 4.2, (a, b) => pickR(R, 2.2 - a - b)); p.disc(x, y + (y < 14 ? -2.4 : 2.2), 3.8, (a, b) => pickR(R, 2.6 - a - b)); } p.line(14, 5, 14, 22, R[1]); p.line(5, 13, 23, 13, R[1]); p.outline(INK); },
  // 商店：錢袋
  shop: p => { const R = ramp('#5a3324', '#8a5530', '#b87a3e', '#dba65a', '#f5d08a'); p.disc(14, 17, 9.4, (a, b) => pickR(R, 2.3 - a * 1.1 - b * .9), 8.4); p.rect(10, 6, 9, 5, R[2]); p.rect(10, 6, 3, 5, R[3]); p.set(9, 5, R[3]); p.set(12, 5, R[3]); p.set(15, 5, R[2]); p.set(18, 5, R[1]); p.rect(9, 10, 11, 2, 0xc23a38); p.rect(9, 11, 11, 1, 0x8a2430); p.disc(14, 18, 4.6, 0xb5761f); p.disc(14, 18, 3.8, 0xffd860); p.rect(13, 15, 2, 7, 0xb5761f); p.set(12, 16, 0xfff4c4); p.outline(INK); },
  // 還不知道是什麼（備用）
  mark: p => { p.disc(14, 14, 10, (a, b) => pickR(ramp('#3a3560', '#5a548a', '#8079b4', '#b0a8dc'), 1.8 - a - b)); p.art(['..www..', '.wwwww.', 'ww...ww', '.....ww', '....ww.', '...ww..', '...ww..', '.......', '...ww..', '...ww..'], PAL, 11, 9); p.outline(INK); },
  goal: p => { const R = ramp('#8a5a1c', '#c8902c', '#f2c44a', '#ffe590', '#fffbe0'); for (let y = 0; y < 24; y++) for (let x = 0; x < 28; x++) { const a = Math.atan2(y - 13, x - 14), d = Math.hypot(x - 14, y - 13), k = Math.abs(((a / 6.2832 * 5 + 5.25) % 1) - .5) * 2; if (d < 5 + k * 7.5) p.set(x, y, pickR(R, 2.4 - (x - 14) * .1 - (y - 13) * .12)); } p.outline(INK); },
};
export const iconPx = k => { const p = new Px(28, 30); (ICON[k] || ICON.mark)(p); return p.bleed(); };
// 目標格上面跳動的金箭頭
export const arrowPx = () => { const p = new Px(24, 24), R = ramp('#b5641c', '#f0a02c', '#ffd34e', '#fff0a0', '#ffffff'); for (let y = 0; y < 9; y++) for (let x = -3; x <= 3; x++) p.set(12 + x, 2 + y, pickR(R, 2.6 - x * .4)); for (let y = 0; y < 10; y++) for (let x = -(9 - y); x <= 9 - y; x++) p.set(12 + x, 11 + y, pickR(R, 2.6 - x * .22 - (y > 6 ? 1 : 0))); return p.outline(INK).bleed(); };

// 石板上刻的圖案（42×42，跟石板一樣大）；type：start event lucky shop goal
export function slabPx(type) {
  const S = 44, p = new Px(S, S), c = S / 2 - .5, A = { start: ramp('#28406e', '#3f64a4', '#6d97d6', '#b4d4f7'), event: ramp('#6e2430', '#a83a3a', '#d8623f', '#f6a566'), lucky: ramp('#1f5238', '#318050', '#57b45e', '#a4e27e'), shop: ramp('#7a4c1c', '#b57b28', '#e6b043', '#ffe08a'), goal: ramp('#8a5a1c', '#c8902c', '#f2c44a', '#fff0a8') }[type] || ramp('#444', '#666', '#999', '#bbb');
  const St = RAMP.stoneWarm, oct = (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * .735);
  p.each((x, y) => { const X = x - c, Y = y - c, d = oct(X, Y); if (d > 21.5) return null; const li = -(X + Y * 1.3) / 34; if (d > 19.6) return pickR(St, 3 + li * 2.4); if (d > 18.4) return St[1]; if (d > 15) return pickR(A, 1.4 + li * 1.2 + (hash(x >> 1, y >> 1, 3) > .8 ? .6 : 0)); if (d > 14) return A[3]; if (d > 13) return St[0]; let v = 3.4 + li * .6 + (noise(x, y, 7, 0, 3) - .5) * 2; if (hash(x, y, 8) > .95) v -= 1; return pickR(St, v); });
  const E = (rows, ox, oy) => rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { p.set(ox + x, oy + y, r[x] === 'o' ? A[2] : A[r[x] === '#' ? 1 : 0]); if (rows[y + 1]?.[x] === '.' || !rows[y + 1]) p.set(ox + x, oy + y + 1, St[5]); } });
  if (type === 'event') E(['.oooo.', '.oooo.', '.oooo.', '.####.', '.####.', '.####.', '..##..', '..##..', '......', '..##..', '.####.', '..##..'], 19, 16);
  if (type === 'lucky') E(['..oo..oo..', '.oooooooo.', 'oooo##oooo', 'ooo####ooo', '.o##..##o.', '.o##..##o.', 'ooo####ooo', 'oooo##oooo', '.oooooooo.', '..oo..oo..', '.....##...', '......##..'], 17, 15);
  if (type === 'shop') E(['...oooo...', '..oooooo..', '.oo#oo#oo.', '.oo#oooo..', '.oo##oo...', '..oo###oo.', '...oooo#oo', '.oo#oo##oo', '.oooooooo.', '..oooooo..', '...oooo...'], 17, 16);
  if (type === 'start') E(['##........', '##ooooo...', '##ooooooo.', '##oooooooo', '##ooooooo.', '##ooooo...', '##oo......', '##........', '##........', '##........', '##........', '##........'], 17, 15);
  if (type === 'goal') E(['.....o.....', '....ooo....', '....ooo....', 'ooooooooooo', '.ooooooooo.', '..ooooooo..', '..ooo#ooo..', '.oooo#oooo.', '.ooo...ooo.', 'oo.......oo'], 16, 16);
  return p.bleed();
}

// ---------- 遠景 ----------
export function mountainsPx(seed = 1, W = 768, H = 150, R = ramp('#5c6796', '#707ba8', '#8790b8', '#a3a9c8', '#c8c8da', '#f4ead9')) {
  const p = new Px(W, H), h = x => { let v = 0, a = 1; for (let o = 0; o < 5; o++) { v += (1 - Math.abs(noise(x, o * 9, 150 / 2 ** o, Math.round(W / (150 / 2 ** o)), seed + o) * 2 - 1)) * a; a *= .48; } return v / 1.95; };
  const T = Array.from({ length: W }, (_, x) => Math.max(0, h(x) - .3) / .7 * H * .95 + 8);
  p.each((x, y) => { const t = H - T[x], d = y - t; if (d < 0) return null; const sl = T[(x + 3) % W] - T[(x + W - 3) % W], n = noise(x + y * .7, y, 9, 0, seed + 9), lit = (sl > 0 ? 1 : -1) * .9 + (n - .5) * 2.4; const snow = T[x] > H * .5 && d < (T[x] - H * .5) * .55 + (n - .5) * 16; if (snow) return R[lit > -.3 ? 5 : 4]; return pickR(R, 1.6 + lit * .8 - d / H * .6); });
  return p;
}
export function hillsPx(seed = 1, W = 768, H = 72, R = RAMP.leafDeep) { // 一排一排的樹冠
  const p = new Px(W, H), r = rng(seed * 17);
  for (let row = 0; row < 5; row++) { const by = H * .3 + row * H * .15; for (let x = 0; x < W; x += 7 + r() * 8) { const s = 6 + r() * 8 + row, y = by + (noise(x, row, 90, 0, seed) - .5) * H * .55 + r() * 5, pine = r() < .35; if (pine) for (let k = 0; k < s * 2.4; k++) { const w = k * .34 * (1 + (k % 6) * .05); for (let i = -w; i <= w; i++) p.set(((x + i) + W) % W, y - s + k, pickR(R, 1.2 + row * .35 - i / (w + 1) * .8 + (k % 6 < 2 ? .5 : 0))); } else p.disc(x, y, s, (a, b) => pickR(R, 1.2 + row * .36 - a * .9 - b * 1.1 + (hash(a * 9 | 0, b * 9 | 0, row) - .5) * .9), s * .85); for (let k = y + s * .5 | 0; k < H; k++) for (let i = -s; i < s; i++) if (!p.al(x + i, k)) p.set(x + i, k, R[1]); } }
  return p.bleed();
}
export function castlePx(R = ramp('#5a648e', '#717ba2', '#8d95b6', '#b0b4ca', '#ffd98a')) {
  const p = new Px(150, 120), tw = (x, y, w, h, roof) => { p.rect(x, y, w, h, R[2]); p.rect(x, y, Math.ceil(w * .3), h, R[3]); p.rect(x + w - Math.ceil(w * .25), y, Math.ceil(w * .25), h, R[1]); for (let i = 0; i < w + 4; i += 4) p.rect(x - 2 + i, y - 3, 2, 3, R[2]); p.rect(x - 2, y, w + 4, 2, R[1]); if (roof) for (let k = 0; k < roof; k++) { const q = (w / 2 + 3) * (k / roof); for (let i = -q; i <= q; i++) p.set(x + w / 2 + i, y - 3 - roof + k, i < -q * .2 ? 0x7f6f9e : 0x5f5484); } for (let k = 0; k < h / 16; k++) if (hash(x, k, 3) > .35) p.rect(x + (w >> 1) - 1, y + 8 + k * 15, 2, 4, R[4]); };
  tw(10, 66, 130, 54, 0); tw(24, 46, 18, 74, 20); tw(108, 40, 18, 80, 22); tw(52, 28, 16, 92, 24); tw(68, 44, 34, 76, 0); tw(78, 14, 14, 60, 26); tw(4, 74, 14, 46, 14); tw(132, 70, 14, 50, 16); p.rect(70, 100, 14, 20, R[0]); return p.bleed();
}
export function cloudPx(seed = 1, W = 200, H = 60) {
  const p = new Px(W, H), r = rng(seed * 57), R = ramp('#b9aecb', '#d9c6cf', '#f2dccb', '#ffeed4', '#fffaf0'); const L = [];
  for (let i = 0; i < 26; i++) { const x = W * .14 + r() * W * .72, k = 1 - Math.abs(x / W - .5) * 2; L.push([x, H * .74 - r() * k * H * .42, 6 + r() * 10 * k + 4]); }
  L.sort((a, b) => a[1] - b[1]); for (const [x, y, s] of L) p.disc(x, y, s, (a, b) => pickR(R, 2.7 - a * .8 - b * 1.7), s * .8);
  for (let y = Math.floor(H * .78); y < H; y++) for (let x = 0; x < W; x++) if (p.al(x, y)) p.d[(y * W + x) * 4 + 3] = dith(x, y) > (y - H * .74) / (H * .26) ? 255 : 0; return p.bleed();
}
export const paperPx = () => { const p = new Px(64, 32), r = rng(4); for (const [x, y, w, h, c] of [[2, 3, 14, 18, 0xf3e6c4], [19, 6, 12, 14, 0xe6d3a4], [34, 2, 13, 20, 0xf7eed6], [50, 8, 12, 15, 0xe9c9a0], [22, 21, 16, 9, 0xf3e6c4]]) { p.rect(x, y, w, h, c); p.rect(x, y + h - 1, w, 1, mixc(c, 0x6a4a3a, .5)); p.rect(x + w - 1, y, 1, h, mixc(c, 0x6a4a3a, .35)); for (let k = y + 4; k < y + h - 3; k += 3) p.rect(x + 2, k, (w - 4) * (.5 + r() * .5) | 0, 1, 0x7a5c50); p.rect(x + (w >> 1), y, 2, 2, 0xc23a38); } p.disc(40, 13, 4, 0x9c3a3a); return p.bleed(); };
// 招牌上畫的圖（24×18 一格，一排 5 個）：mug potion bread crest bed
export const SIGNS = ['mug', 'potion', 'bread', 'crest', 'bed'];
export const signsPx = () => {
  const p = new Px(160, 24), base = (i, R) => { for (let y = 0; y < 20; y++) for (let x = 0; x < 26; x++) { const e = x < 2 || y < 2 || x > 23 || y > 17, c = (x < 1 || x > 24) && (y < 1 || y > 18); if (!c) p.set(i * 32 + x, y, e ? ramp('#6e4a1e', '#b07c2c', '#dcae4c')[x === 0 || y === 0 ? 2 : x === 25 || y === 19 ? 0 : 1] : pickR(R, 1.2 + (y % 6 === 5 ? -1 : 0) + hash(x >> 2, y, i) * .9)); } };
  const D = ramp('#2c2a44', '#3b3a5c', '#4d4c74'), G = ramp('#2a3a34', '#38503f', '#4b6a4e'), W = ramp('#4a2c28', '#653c32', '#7f5040'), c = { y: 0xffd872, o: 0xe29a3a, w: 0xfff4dc, r: 0xd2483e, b: 0x6aa6e8, l: 0xb8dcff, k: 0x1e1626, n: 0xc98a4c, d: 0x8e5a34 };
  base(0, G); p.art(['.wwwwww...', 'wwwwwwww..', 'oyyyyyyoo.', 'oyyyyyyo.o', 'oyoyyoyo.o', 'oyoyyoyo.o', 'oyoyyoyoo.', 'oyyyyyyo..', '.oooooo...'], c, 8, 5);
  base(1, D); p.art(['...nn...', '...ww...', '...ll...', '..l..l..', '.lb.rrl.', 'lrrrrrrl', 'lrwrrrrl', 'lrrrrrrl', '.lrrrrl.', '..llll..'], c, 41, 5);
  base(2, W); p.art(['..nnnnnnn..', '.nyynyynyn.', 'nnnnnnnnnnn', 'nynnnnnnnnd', 'nnnnnnnnndd', '.ddddddddd.'], c, 71, 7);
  base(3, ramp('#6a1f30', '#8f2c36', '#b23f40')); p.art(['.....y.....', '....yyy....', 'yyyyyyyyyyy', '.yywyyyyyy.', '..yyyyyyy..', '..yyyoyyy..', '.yyyo.oyyy.', '.yo.....oy.'], c, 103, 6);
  base(4, D); p.art(['w..........', 'w.www......', 'wwwwwbbbbbb', 'wrrrrrrrrrr', 'wrrrrrrrrrr', 'w.........w'], c, 135, 7);
  return p.bleed();
};
// 直的旗子（20×40）：金邊、星星
export const bannerPx = (k = 'red') => { const R = k === 'red' ? ramp('#5a1828', '#852534', '#b03a3e', '#cf5b4c') : ramp('#1c2850', '#2c4076', '#41599a', '#6280bc'), p = new Px(20, 42); p.each((x, y) => { const tip = y > 33 && y - 33 > Math.abs(x - 9.5) * -.85 + 8.5; if (tip) return null; if (x < 1 || x > 18 || y < 2) return 0xe6b043; const f = Math.sin(x * .9 + y * .06); return pickR(R, 1.6 + f * .8 - (y > 30 ? .5 : 0)); }); p.art(['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.'], { y: 0xffdc78 }, 6, 12); p.rect(6, 23, 9, 1, 0xe6b043); p.rect(7, 26, 7, 1, 0xe6b043); return p.bleed(); };
export const flagPx = () => { const R = ramp('#1c2c5c', '#2f4a8a', '#4668b0', '#7295d0'), p = new Px(48, 28); p.each((x, y) => { const cut = x > 36 && Math.abs(y - 13.5) < (x - 36) * 1.1; if (cut) return null; if (y < 2 || y > 25) return 0xe6b043; return pickR(R, 1.5 + Math.sin(x * .32 + 1) * .95); }); p.art(['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', '.y.....y.'], { y: 0xffe28a }, 13, 10); return p.bleed(); };
export const doorPx = () => { const p = new Px(32, 52), W = RAMP.wood; p.each((x, y) => { const c = (x + .5 - 16) / 16, top = (1 - Math.sqrt(1 - c * c)) * 12; if (y < top) return null; if (y < top + 2 || x < 2 || x > 29) return RAMP.timber[3]; const u = (x - 2) % 7, i = (x - 2) / 7 | 0; if ((y > 15 && y < 19) || (y > 38 && y < 42)) return x < 20 ? RAMP.stoneBlue[y === 16 || y === 39 ? 3 : 1] : W[1]; return pickR(W, u === 6 ? 0 : 1.2 + hash(i, 2, 1) * 1.3 + (u === 0 ? 1 : 0) + (noise(x * 3, y, 8, 0, 2) - .5) * 1.4); }); p.disc(25, 28, 2, 0xe6b043); p.set(24, 27, 0xfff0a8); return p.bleed(); };
