// 像素貼圖工具箱：全部用程式一格一格畫，密度固定每 1 單位 32 像素（跟角色一樣）。
// 每張圖都用一組「色階」（暗部偏藍紫、亮部偏黃），石頭、瓦片、木板都有自己的亮邊、暗邊和裂縫。
import * as THREE from 'three';

// 手繪風的風景（玩家選的 B）：預設開；網址加 ?scene=pixel 可以看原本的像素貼圖
let soft = null; try { if ((new URLSearchParams(location.search).get('scene') || JSON.parse(localStorage.getItem('foolsparty.next.scene') || '"soft"')) === 'soft') soft = (await import('./tex-soft.js')).softTex; } catch (e) { console.warn(e); }
export const softOn = !!soft;
export const PPU = 32;
export const hex = h => parseInt(h.slice(1), 16);
export const ramp = (...a) => a.map(hex);
export const mixc = (a, b, k) => { const f = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (f(16) << 16) | (f(8) << 8) | f(0); };
export const RAMP = {
  grass: ramp('#33502f', '#426437', '#547b3c', '#698f42', '#86a84b', '#a9c25c'),
  grassDark: ramp('#243a33', '#2f4c39', '#3d6040', '#4f7546', '#668a4c', '#84a256'),
  grassDry: ramp('#5a5231', '#73683a', '#8d8044', '#a7994f', '#c0b35f', '#d6ca78'),
  dirt: ramp('#5d4438', '#755746', '#8e6d53', '#a58362', '#bb9c76', '#d2b890'),
  stone: ramp('#3f3c4c', '#56525f', '#716b75', '#8d868b', '#a9a29f', '#c8c0b4'),
  stoneWarm: ramp('#463e46', '#62565b', '#80726f', '#9d8f85', '#baab9b', '#d6cab4'),
  stoneBlue: ramp('#2f3448', '#434a60', '#5b647a', '#768093', '#949dab', '#b7bdc4'),
  timber: ramp('#2a2026', '#3e302f', '#564238', '#6f5846', '#8b7159', '#a78e70'),
  wood: ramp('#44332f', '#61493b', '#7f624a', '#9c7d5c', '#b89a73', '#d1b78f'),
  woodGray: ramp('#38333a', '#4e474b', '#676060', '#827a74', '#9d958a', '#b8b0a2'),
  plaster: ramp('#a48f86', '#bda795', '#d3bfa6', '#e4d3b7', '#f0e3c8', '#faf1da'),
  plasterBlue: ramp('#7d8596', '#97a0ab', '#b1b9bd', '#c8cfcb', '#dbdfd6', '#ebece0'),
  plasterPink: ramp('#9d7c7a', '#b8958b', '#cfae9d', '#e0c4ae', '#edd7c0', '#f7e7d2'),
  roofRed: ramp('#471f2a', '#6b2f32', '#8e4238', '#ad5840', '#c8724d', '#de9264'),
  roofBlue: ramp('#262d48', '#364261', '#495a7b', '#607595', '#7e94ad', '#a2b5c4'),
  roofTeal: ramp('#1f3640', '#2c4d54', '#3e6767', '#568179', '#769c8d', '#9db8a2'),
  roofBrown: ramp('#33232b', '#4c3537', '#684a44', '#856252', '#a27d64', '#bd9b7b'),
  roofPurple: ramp('#30274a', '#463960', '#5f4d78', '#7b668f', '#9983a6', '#b9a5bd'),
  straw: ramp('#6a4a33', '#8c673e', '#ad864a', '#c9a65a', '#dec371', '#f0de95'),
  leaf: ramp('#1f3b34', '#2d5438', '#40703c', '#5c8c40', '#83a94a', '#b3c95f'),
  leafDeep: ramp('#17303a', '#20443f', '#2d5b45', '#41744b', '#5f8d53', '#8aaa62'),
  leafGold: ramp('#5b2a2a', '#874029', '#b0602c', '#d08636', '#e6ae4c', '#f7d777'),
  leafPink: ramp('#74405e', '#a05f7c', '#c98399', '#e3a5b0', '#f2c6c8', '#fde6e0'),
  leafRed: ramp('#481c2c', '#702a30', '#9a3c34', '#bf583c', '#db7f4c', '#efab68'),
  leafDead: ramp('#2a2733', '#3b3742', '#514b52', '#6a6363', '#857d77', '#a39a8c'),
  lava: ramp('#4a1a1c', '#8a2a1c', '#cc4a1c', '#f07a26', '#ffb640', '#ffe98a'),
  sand: ramp('#8a6a56', '#a7866a', '#c2a37f', '#d8bd94', '#e8d2aa', '#f5e6c4'),
  ash: ramp('#2b2430', '#3b323c', '#4f444b', '#66595c', '#7f7170', '#9c8d86'),
};

export const hash = (x, y = 0, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const rng = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n, sm = t => t * t * (3 - 2 * t);
// 可以接起來的雜訊：cell 是格子大小（像素），per 是幾格重複一次（0 = 不重複）
export function noise(x, y, cell, per = 0, s = 0) {
  const gx = x / cell, gy = y / cell, ix = Math.floor(gx), iy = Math.floor(gy), fx = sm(gx - ix), fy = sm(gy - iy), w = v => (per ? mod(v, per) : v);
  const a = hash(w(ix), w(iy), s), b = hash(w(ix + 1), w(iy), s), c = hash(w(ix), w(iy + 1), s), d = hash(w(ix + 1), w(iy + 1), s);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
export const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

export class Px {
  constructor(w, h, wrap = false) { this.w = w; this.h = h; this.wrap = wrap; this.d = new Uint8ClampedArray(w * h * 4); }
  set(x, y, c, a = 255) { x |= 0; y |= 0; if (this.wrap) { x = mod(x, this.w); y = mod(y, this.h); } else if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 4, d = this.d; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = a; }
  get(x, y) { x = mod(x | 0, this.w); y = mod(y | 0, this.h); const i = (y * this.w + x) * 4, d = this.d; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; }
  al(x, y) { if (this.wrap) { x = mod(x, this.w); y = mod(y, this.h); } else if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; return this.d[((y | 0) * this.w + (x | 0)) * 4 + 3]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  each(f) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = f(x, y); if (c != null) this.set(x, y, c); } return this; }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = 0; k < w; k++) this.set(Math.round(x) + k, Math.round(y), c); } return this; }
  disc(cx, cy, r, c, ry = r) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, typeof c === 'function' ? c((x - cx) / r, (y - cy) / ry) : c); return this; }
  // 用文字排的小圖：每個字元查 pal
  art(rows, pal, ox = 0, oy = 0) { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c != null) this.set(ox + x, oy + y, c); } }); return this; }
  blit(p, ox, oy, flip = false) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = (y * p.w + (flip ? p.w - 1 - x : x)) * 4; if (p.d[i + 3]) this.set(ox + x, oy + y, (p.d[i] << 16) | (p.d[i + 1] << 8) | p.d[i + 2], p.d[i + 3]); } return this; }
  outline(c) { const s = this.d.slice(), A = (x, y) => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : s[(y * this.w + x) * 4 + 3]); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!A(x, y) && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1))) this.set(x, y, c); return this; }
  // 透明的地方填上附近的顏色（縮小顯示時邊緣不會變黑）
  bleed() { const d = this.d; for (let k = 0; k < 6; k++) { const s = d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = (y * this.w + x) * 4; if (s[i + 3] || s[i] + s[i + 1] + s[i + 2]) continue; let r = 0, g = 0, b = 0, n = 0; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + e; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const j = (Y * this.w + X) * 4; if (s[j] + s[j + 1] + s[j + 2]) { r += s[j]; g += s[j + 1]; b += s[j + 2]; n++; } } if (n) { d[i] = r / n; d[i + 1] = g / n; d[i + 2] = b / n; } } } return this; }
  tex({ repeat = this.wrap, aniso = 4, mip = true } = {}) {
    const st = soft?.(this, { repeat, aniso, mip }); if (st) return st; // ?scene=soft：變成手繪貼圖
    const f = new Uint8Array(this.d.length), row = this.w * 4; for (let y = 0; y < this.h; y++) f.set(this.d.subarray((this.h - 1 - y) * row, (this.h - y) * row), y * row);
    const t = new THREE.DataTexture(f, this.w, this.h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; /* 銳利的邊由 world.js 的 pxTex 處理 */ t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; t.generateMipmaps = mip; t.anisotropy = aniso;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
  }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c; }
}
export const pickR = (R, i) => R[Math.max(0, Math.min(R.length - 1, Math.round(i)))];

// ---------- 地面 ----------
export function grassPx(R = RAMP.grass, seed = 3, N = 256) {
  const p = new Px(N, N, true), P = N / 32;
  p.each((x, y) => { const n = noise(x, y, 32, P, seed) * .6 + noise(x, y, 16, P * 2, seed + 1) * .4; const e = n + (dith(x, y) - .5) * .07; return e > .56 ? mixc(R[2], R[3], .7) : e < .33 ? mixc(R[1], R[2], .45) : R[2]; });
  const lv = c => (c === R[2] ? 2 : c === mixc(R[2], R[3], .7) ? 3 : 1);
  const r = rng(seed * 77);
  // 一叢一叢的草：下面暗、葉尖亮
  for (let gy = 0; gy < N; gy += 8) for (let gx = 0; gx < N; gx += 9) {
    if (r() < .16) continue; const x = gx + (r() * 7 | 0), y = gy + (r() * 6 | 0), t = lv(p.get(x, y)), k = r();
    if (k < .5) { p.set(x, y, R[t + 1]); p.set(x, y + 1, R[t + 1]); p.set(x + 1, y + 2, R[t - 1]); p.set(x + 2, y + 1, R[t + 1]); p.set(x + 2, y, R[Math.min(5, t + 2)]); p.set(x + 1, y + 3, R[t - 1]); }
    else if (k < .8) { p.set(x, y + 1, R[t + 1]); p.set(x, y + 2, R[t]); p.set(x + 1, y, R[Math.min(5, t + 2)]); p.set(x + 1, y + 1, R[t + 1]); p.set(x + 1, y + 2, R[t - 1]); p.set(x + 3, y + 1, R[t + 1]); p.set(x + 3, y + 2, R[t - 1]); p.set(x + 2, y + 3, R[t - 1]); }
    else { p.set(x, y, R[t - 1]); p.set(x + 1, y, R[t - 1]); p.set(x + 1, y - 1, R[t + 1]); }
  }
  return p;
}
export function dirtPx(R = RAMP.dirt, seed = 5, N = 256) {
  const p = new Px(N, N, true), P = N / 32;
  p.each((x, y) => { const n = noise(x, y, 32, P, seed) * .5 + noise(x * 1, y * 2, 16, P * 2, seed + 1) * .5; const e = n + (dith(x, y) - .5) * .14; return e > .62 ? mixc(R[3], R[4], .55) : e < .34 ? mixc(R[2], R[3], .5) : R[3]; });
  const r = rng(seed * 31);
  for (let i = 0; i < 230; i++) { const x = r() * N | 0, y = r() * N | 0, t = 3; if (r() < .5) { p.set(x, y, R[Math.min(5, t + 1)]); p.set(x + 1, y, R[Math.min(5, t + 1)]); p.set(x, y + 1, R[t - 1]); p.set(x + 1, y + 1, R[t - 1]); } else { p.set(x, y, R[t - 1]); p.set(x + 1, y, R[t - 1]); p.set(x + 2, y, R[t - 1]); } }
  return p;
}
// 石頭拼的面（鋪石、石牆都用）：cw×ch 是一顆大概多大，row：像砌牆一樣一排一排錯開
export function stonesPx({ R = RAMP.stone, N = 256, M = N, cw = 14, ch = 12, seed = 1, row = false, jit = .7, gap = 1.3, moss = 0, mortar = null, mossR = RAMP.grass, crack = .12, tone = 1.5 } = {}) {
  const nx = Math.round(N / cw), ny = Math.round(M / ch) & ~1, sx = N / nx, sy = M / ny, p = new Px(N, M, true), G = mortar ?? mixc(R[0], 0x1c1420, .25);
  const cen = (i, j) => { const a = mod(i, nx), b = mod(j, ny); return [(i + .5 + (row || true ? (mod(j, 2) ? .5 : 0) : 0) + (hash(a, b, seed) - .5) * jit * (row ? .75 : 1)) * sx, (j + .5 + (hash(a, b, seed + 9) - .5) * jit * (row ? .35 : 1)) * sy, a + b * 997]; };
  p.each((x, y) => {
    const ci = Math.floor(x / sx), cj = Math.floor(y / sy); let f1 = 1e9, f2 = 1e9, c1 = null, c2 = null;
    const q = jit > .85 ? 2 : 1; for (let j = cj - q; j <= cj + q; j++) for (let i = ci - 1 - q; i <= ci + q; i++) { const c = cen(i, j), dx = Math.abs(x + .5 - c[0]) / sx, dy = Math.abs(y + .5 - c[1]) / sy, d = row ? Math.pow(dx ** 3 + dy ** 3, 1 / 3) : Math.hypot(dx, dy); if (d < f1) { f2 = f1; c2 = c1; f1 = d; c1 = c; } else if (d < f2) { f2 = d; c2 = c; } }
    const e = (f2 - f1) * Math.min(sx, sy); void c2;
    if (e < gap + noise(x, y, 5, 0, seed) * .8) return moss && noise(x, y, 24, Math.round(N / 24), seed + 5) < moss ? mossR[0] : G;
    const dx = (x - c1[0]) / sx, dy = (y - c1[1]) / sy, h = hash(c1[2], 3, seed), t = 2 + h * tone; let v = t;
    if (e < gap + 2.6) { if (dy < -.12 || dx < -.3) v = t + 1.2; else if (dy > .16 || dx > .3) v = t - 1.1; } else if (noise(x, y, 6, 0, seed + 3) > .72) v = t + .6; else if (noise(x, y, 5, 0, seed + 4) < .22) v = t - .6;
    if (h < crack && Math.abs(dx * 1.4 + dy * (h > crack / 2 ? 1 : -1) + (noise(x, y, 4, 0, seed) - .5) * .25) < .05) v = 0;
    let c = pickR(R, v); if (h > .8) c = mixc(c, 0xb98a6a, .16); else if (h < .2) c = mixc(c, 0x5c6c8a, .16);
    if (moss && noise(x, y, 24, Math.round(N / 24), seed + 5) < moss * .8 && dy < .1 + noise(x, y, 5, 0, seed) * .3) c = pickR(mossR, 1 + (dy < -.15 ? 2 : 1) + (hash(x, y, 2) > .7 ? 1 : 0));
    return c;
  });
  return p;
}
// ---------- 牆 ----------
// bare：剝落露磚的塊數（大面積的牆用 0，不然會看到同一塊一直重複）
export function plasterPx(R = RAMP.plaster, seed = 2, N = 128, bare = 1) {
  const p = new Px(N, N, true);
  p.each((x, y) => { const n = noise(x, y, 16, N / 16, seed) * .55 + noise(x, y * 2, 8, N / 8, seed + 1) * .45, e = n + (dith(x, y) - .5) * .1; return R[e > .66 ? 5 : e < .3 ? 3 : 4]; });
  const r = rng(seed * 13); for (let i = 0; i < 26 * (N / 128) ** 2; i++) { const x = r() * N | 0, y = r() * N | 0, w = 3 + r() * 6 | 0; for (let k = 0; k < w; k++) p.set(x + k, y, R[r() < .5 ? 3 : 5]); }
  for (let i = 0; i < 4; i++) { let x = r() * N, y = r() * N; for (let k = 0; k < 9 + r() * 8; k++) { p.set(x, y, R[1]); p.set(x + 1, y, R[5]); x += r() * 2.4 - 1.2; y += 1; } }
  // 灰泥剝落露出的磚
  for (let i = 0; i < bare; i++) { const cx = r() * N | 0, cy = r() * N | 0; for (let y = -5; y < 6; y++) for (let x = -8; x < 9; x++) { const d = (x / 8) ** 2 + (y / 5) ** 2 + noise(x + cx, y + cy, 3, 0, seed) * .7; if (d < .85) { const b = (y + 8) % 4 === 0 || (x + 20 + ((y + 8) >> 2) % 2 * 4) % 8 === 0; p.set(cx + x, cy + y, b ? R[0] : hash(x >> 3, y >> 2, i) > .5 ? 0xa9705a : 0x96604f); } else if (d < 1.05) p.set(cx + x, cy + y, R[2]); } }
  return p;
}
export function planksPx({ R = RAMP.wood, N = 128, pw = 10, seed = 4, horiz = false, worn = .5 } = {}) {
  const n = Math.round(N / pw), sw = N / n, p = new Px(N, N, true), r = rng(seed);
  const cut = Array.from({ length: n }, () => r() * N | 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = Math.floor(x / sw), u = x - Math.floor(i * sw), last = Math.floor((x + 1) / sw) !== i, t = 2 + hash(i, 1, seed) * 1.6; let v = t;
    const g = noise(x * 4 + i * 90, y, 14, 0, seed); if (g > .66) v += .7; else if (g < .3) v -= .8; if (hash(x + i * 7, (y / 11) | 0, seed) > .9) v -= .7;
    if (u === 0) v = t + 1; if (last) v = 0; const c = mod(y - cut[i], N); if (c === 0) v = 0; else if (c === 1) v = t + 1; if ((c === 4 || c === N - 4) && u === Math.floor(sw / 2)) v = 0;
    if (worn && noise(x, y, 20, 0, seed + 8) < .2 * worn) v -= .6;
    p.set(horiz ? y : x, horiz ? x : y, pickR(R, v));
  }
  return p;
}
export function timberPx(R = RAMP.timber, seed = 6) { // 樑柱：木紋沿 x
  const p = new Px(128, 32, true); p.each((x, y) => { const g = noise(x, y * 5, 18, 0, seed), k = noise(x, y * 2, 40, 0, seed + 1); let v = 2 + (g > .64 ? 1 : g < .32 ? -1 : 0) + (k > .7 ? .6 : 0); if (y % 8 === 0) v += 1; if (y % 8 === 7) v -= 1; return pickR(R, v); });
  const r = rng(seed); for (let i = 0; i < 6; i++) { const x = r() * 128 | 0, y = (r() * 4 | 0) * 8 + 4; p.set(x, y, R[0]); p.set(x + 1, y, R[0]); p.set(x, y - 1, R[1]); p.set(x + 1, y + 1, R[3]); }
  return p;
}
// ---------- 屋頂 ----------
export function tilesPx(R = RAMP.roofRed, { N = 128, tw = 10.6667, th = 8, seed = 8, moss = .22, square = false } = {}) {
  const p = new Px(N, N, true), nx = Math.round(N / tw), sx = N / nx, ny = N / th;
  const at = (i, j) => hash(mod(i, nx), mod(j, ny), seed);
  p.each((x, y) => {
    // 由下往上蓋：上一排的下緣圓弧會蓋住這一排的上半
    let j = Math.floor(y / th), v0 = y - j * th; const loc = jj => { const o = mod(jj, 2) ? sx / 2 : 0, i = Math.floor((x - o) / sx); return [i, (x - o) - i * sx]; };
    let [i, u] = loc(j); const c = (u + .5) / sx * 2 - 1, drop = square ? th - .5 : th - Math.pow(Math.abs(c), 2.4) * 3.6; let shadow = false;
    if (v0 + .5 > drop) { j += 1; v0 -= th; [i, u] = loc(j); shadow = true; }
    const h = at(i, j), t = 2.1 + h * 1.5; let v = t; const cc = (u + .5) / sx * 2 - 1;
    if (shadow) v = v0 > -1.6 ? 0 : 1; else { if (Math.abs(cc) > .84) v = t - 1.4; else if (cc < -.35 && v0 > 1) v = t + .8; else if (cc > .5) v = t - .6; if (v0 + 1.6 > drop) v = t + 1.4; if (v0 === 0) v = t - 1.2; if (hash(x, y, seed) > .93) v -= 1; }
    let col = pickR(R, v); if (h > .9) col = mixc(col, 0x5a6b4a, .35); if (h < .1) col = mixc(col, 0x2a1c30, .28);
    if (moss && noise(x, y, 32, N / 32, seed + 4) < moss && hash(i, j, 6) > .35 && !shadow) col = pickR(RAMP.grass, 1 + (v0 > 4 ? 2 : 1) - (hash(x, y, 1) > .7 ? 1 : 0));
    return col;
  });
  return p;
}
export function thatchPx(R = RAMP.straw, seed = 9, N = 128) {
  const p = new Px(N, N, true); const L = 21.3334;
  p.each((x, y) => { const e = noise(x, 0, 5, 0, seed) * 6; const j = Math.floor((y + e) / L), v0 = (y + e) - j * L; const g = noise(x * 3, y * .5 + j * 50, 9, 0, seed + j); let v = 2.6 + (g > .62 ? 1 : g < .34 ? -1 : 0) + (hash(x, (y / 7) | 0, seed) > .82 ? 1 : 0); if (v0 < 2.4) v = .6; else if (v0 < 5) v -= 1; if (v0 > L - 4) v += .9; return pickR(R, v); });
  return p;
}
export function cliffPx(R = RAMP.stoneWarm, seed = 12, moss = .25) { return stonesPx({ R, N: 256, M: 128, cw: 26, ch: 21, seed, jit: 1, gap: .7, moss, crack: .35, tone: 1.8, mortar: mixc(R[0], 0x1a1426, .35) }); }
export function brickPx(R = ramp('#4a2a30', '#6d3f3b', '#8a5446', '#a66b55', '#bf866a', '#d5a585'), seed = 3, N = 64) {
  return new Px(N, N, true).each((x, y) => { const j = y >> 3, o = j % 2 ? 8 : 0, i = ((x + o) >> 4), u = (x + o) & 15, v0 = y & 7, h = hash(i % (N / 16), j, seed); if (v0 === 7 || u === 15) return mixc(R[0], 0x8f7f7c, .35); let v = 2 + h * 1.4; if (v0 === 0) v += 1; if (v0 === 6 || u === 14) v -= 1; if (hash(x, y, 4) > .9) v -= 1; return pickR(R, v); });
}
// 條紋布（攤子的棚子、旗子）
export const clothPx = (a, b, N = 64, w = 16) => new Px(N, N, true).each((x, y) => { const R = Math.floor(x / w) % 2 ? b : a, u = x % w, f = noise(x, y >> 3, 5, 0, 3); return R[u === w - 1 ? 0 : f > .7 && y % 16 > 3 ? 3 : f < .26 || y % 16 === 15 ? 1 : 2]; });
export const barrelPx = () => new Px(64, 32, true).each((x, y) => { const R = RAMP.wood; if (y < 3 || y > 28 || (y > 9 && y < 13) || (y > 18 && y < 22)) { const t = y % 9; void t; const M = RAMP.stoneBlue; return y === 0 || y === 10 || y === 19 || y === 29 ? M[3] : y === 2 || y === 12 || y === 21 || y === 31 ? M[0] : M[hash(x >> 2, y, 1) > .6 ? 2 : 1]; } const u = x % 8, i = x >> 3; return pickR(R, u === 7 ? 0 : 1.6 + hash(i, 0, 3) * 1.6 + (u === 0 ? 1 : 0) - (hash(x, y >> 2, 5) > .8 ? 1 : 0)); });
export const cratePx = (R = RAMP.wood) => new Px(32, 32, true).each((x, y) => { const b = 5, e = x < b || y < b || x >= 32 - b || y >= 32 - b, d = Math.abs(x - y) < 3 || Math.abs(31 - x - y) < 0; if (x === 0 || y === 31 || x === 31) return R[0]; if (y === 0) return R[5]; if (e) { if ((x === 2 || x === 29) && (y === 2 || y === 29)) return R[0]; const inn = x === b - 1 || y === b - 1; return R[inn ? 1 : hash(x >> 2, y >> 2, 1) > .7 ? 4 : 3]; } if (x === b || y === b) return R[0]; if (d) return R[Math.abs(x - y) === 2 && x < y ? 1 : 4]; return y % 7 === 0 ? R[0] : R[hash(x >> 2, y, 2) > .75 ? 1 : 2]; });
// 會發光的窗（十字窗格），亮的部分另外當自發光
export function windowPx(w = 26, h = 34, { arch = false, lit = true } = {}) {
  const p = new Px(w, h), F = RAMP.timber, G = lit ? ramp('#a8481f', '#d8742c', '#f7a23e', '#ffc566', '#ffe6a0') : ramp('#2a3450', '#3b4a6c', '#54688a', '#7a90a8', '#a9bcc4');
  p.each((x, y) => { if (arch) { const c = (x + .5 - w / 2) / (w / 2), top = (1 - Math.sqrt(Math.max(0, 1 - c * c))) * w * .42; if (y < top) return null; if (y < top + 2.2) return F[3]; } if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) return F[(x === 0 || y === 0) ? 4 : x === w - 1 || y === h - 1 ? 1 : 3]; if (Math.abs(x + .5 - w / 2) < 1 || y === Math.round(h * .42) || y === Math.round(h * .42) + 1) return F[1]; const sd = Math.min(x, w - 1 - x), cur = 2 + w * .27 * (1 - Math.min(1, (y - 2) / (h * .72))) ** .6; // 兩邊的窗簾
    if (sd < cur) { const f = (sd + (y >> 3)) % 3; return lit ? [0xb5552c, 0xe08a48, 0xc86c38][f] : [0x55607c, 0x7c8aa2, 0x66738e][f]; }
    if (!lit) { const g = x - y * .7 + w; return G[g % 17 < 4 ? 3 : g % 17 < 6 ? 4 : y > h * .6 ? 1 : 2]; }
    const n = noise(x, y, 6, 0, w) * .5 + (1 - Math.abs(x / w - .5) * 2) * .5 + (1 - Math.abs(y / h - .45) * 1.6) * .25; return G[n > .86 ? 4 : n > .6 ? 3 : n > .36 ? 2 : 1]; });
  return p;
}

// ---------- 森林 ----------
// 老樹皮：直的深溝、一片一片翹起來的皮。顏色偏灰，樹幹的棕和青苔的綠由頂點顏色染上去
export const barkPx = (R = ramp('#2b2629', '#4a4342', '#6f665e', '#938a7b', '#b6ad98', '#d8d1ba'), seed = 7) => { const W = 128, H = 256, n = 8, p = new Px(W, H, true), per = (x, y, c, cy, s) => noise(x, y * c / cy, c, Math.round(W / c), s); return p.each((x, y) => { const wob = Math.sin(y / H * 6.283 * 2 + 1) * 3 + Math.sin(y / H * 6.283 * 5 + x * .05) * 1.6, u = mod((x + wob) / (W / n), n), i = u | 0, f = u - i, e = Math.abs(f - .5) * 2, brk = mod(y + hash(i, 1, seed) * H + Math.sin(f * 4) * 5, H / 6), j = ((y + hash(i, 1, seed) * H) / (H / 6)) | 0, t = 2.5 + (hash(i, j % 6, seed) - .5) * 1.3; let v = t + (f < .42 ? .7 : -.35) + (per(x, y, 8, 26, seed) - .5) * 2.2; if (e > .84) v = .2; else if (e > .66) v = f > .5 ? t - 1.5 : t + 1.1; if (brk < 2) v = Math.min(v, .6); else if (brk < 5) v += .9; else if (brk > 38) v -= .8; return pickR(R, v); }); };
// 精靈的白木頭：很細的直紋，偶爾一個年輪
export const whiteWoodPx = (R = ramp('#8d8aa0', '#b3b0bb', '#d3cfcd', '#e9e5da', '#f6f3e8', '#fffdf6'), seed = 5) => new Px(64, 128, true).each((x, y) => { const k = Math.sin(y / 128 * 6.283 + x * .1) * 2, g = hash(mod(x + k, 64) | 0, (y / 23) | 0, seed), l = mod(x + k, 16); let v = 3 + (g > .72 ? .9 : g < .2 ? -.9 : 0); if (l < 1) v = 1.2; else if (l < 3) v += .8; if (Math.hypot((mod(x, 32) - 15) * 1.6, mod(y, 128) - 60 - (x > 32 ? 30 : 0)) < 5 && Math.hypot((mod(x, 32) - 15) * 1.6, mod(y, 128) - 60 - (x > 32 ? 30 : 0)) > 3) v = 1.4; return pickR(R, v); });
// 蕈傘的皮：淡淡的放射紋和斑點（顏色由頂點染）
export const capSkinPx = () => new Px(64, 64, true).each((x, y) => { const v = noise(x, y, 8, 8, 3) * .6 + noise(x, y, 16, 4, 9) * .4; return pickR(ramp('#9a94a8', '#bdb8c8', '#dcd8e2', '#f4f2f8', '#ffffff'), 1 + v * 3); });
// ---------- 哥布林市集 ----------
// 拼布：一塊一塊顏色不同的布縫在一起，看得到縫線；Rs 是幾組色階（每組 4 色）
export const patchPx = (Rs, seed = 3, N = 128, n = 4) => { const s = N / n; return new Px(N, N, true).each((x, y) => { const i = x / s | 0, j = y / s | 0, u = x % s, v = y % s, h = hash(i, j, seed), R = Rs[(h * Rs.length) | 0], st = hash(i, j, seed + 5), e = Math.min(u, v, s - 1 - u, s - 1 - v); if (e < 1) return R[0]; if (e < 3 && ((u + v) >> 1) % 4 < 2 && e >= 2) return 0xf0dcae; let t = 2 + (noise(x, y >> 1, 7, 0, seed) - .5) * 2.2; if (st > .72) t += (u >> 2) % 2 ? .9 : -.9; else if (st > .5) { if (Math.hypot(u % 10 - 5, v % 10 - 5) < 2.4) return R[3]; } else if (st > .36) t += ((u >> 2) + (v >> 2)) % 2 ? 1 : -.7; return pickR(R, t); }); };
// 地毯：三張排在一起（每張 64×96），有邊框、菱形、流蘇
export const rugPx = () => { const S = [[ramp('#4a1428', '#7e2236', '#ad3a3e', '#d4624a'), ramp('#a8762c', '#dca63e', '#ffd878')], [ramp('#1c2a5c', '#2c4488', '#4468b0', '#7aa0d8'), ramp('#b85a34', '#e8894a', '#ffc27a')], [ramp('#3c2058', '#5e3488', '#8250ac', '#ac80d0'), ramp('#3e8a6a', '#66ba80', '#b4e8a0')]], p = new Px(192, 96); p.each((x, y) => { const k = x / 64 | 0, u = x % 64, [A, B] = S[k], e = Math.min(u, 63 - u), f = Math.min(y - 5, 90 - y); if (e < 2) return null; if (f < 0) return u % 4 < 2 ? 0xe8d2a0 : null; const d = Math.min(e - 2, f), n = (noise(x, y, 5, 0, 9) - .5) * 1.4; if (d < 3) return pickR(A, .4 + n); if (d < 5) return pickR(B, 1 + n); if (d < 11) return ((u + y) >> 2) % 3 === 0 ? pickR(B, 1.6 + n) : pickR(A, 1 + n); if (d < 13) return pickR(B, .6 + n); const cx = Math.abs(u - 31.5), cy = Math.abs(((y - 5) % 29) - 14), q = cx * 1.1 + cy; if (q < 5) return pickR(B, 2 + n); if (q < 8) return pickR(A, .2 + n); if (q < 15) return pickR(B, .8 + n); return pickR(A, 2 + n + (((u >> 2) + (y >> 2)) % 5 === 0 ? 1 : 0)); }); return p.bleed(); };
// 已經畫得很細的圖（用畫布畫的）：不經過油畫濾鏡，直接變成平滑的貼圖
export const rawTex = (p, { aniso = 4 } = {}) => { const row = p.w * 4, f = new Uint8Array(p.d.length); for (let y = 0; y < p.h; y++) f.set(p.d.subarray((p.h - 1 - y) * row, (p.h - y) * row), y * row); const t = new THREE.DataTexture(f, p.w, p.h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
