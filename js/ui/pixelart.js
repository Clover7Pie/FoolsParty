// v0.11.0：HD-2D 棋盤用的像素圖，全部用程式畫（沒有圖檔）。
// 角色一張 32×48，7 格：0-1 待機、2-5 走路、6 跳。面向右邊，左邊用翻面。
// 每個職業有一個「隊伍色」的部位（披風、圍巾、帽子…），染成玩家自己選的顏色。

const OUT = '#1c1219';
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = a => a[(rnd() * a.length) | 0];

export function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 顏色：#rrggbb 變亮／變暗
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function shade(hex, f) {
  let [r, g, b] = hexRgb(hex);
  const m = v => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))));
  return '#' + [m(r), m(g), m(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}
// 把任何 CSS 顏色變成 #rrggbb（玩家顏色可能是 hsl 或名稱）
export function toHex(css) {
  if (/^#[0-9a-f]{6}$/i.test(css)) return css;
  try { const c = mkCanvas(1, 1).getContext('2d'); c.fillStyle = '#000'; c.fillStyle = css; const v = c.fillStyle; if (/^#[0-9a-f]{6}$/i.test(v)) return v; } catch { /* */ }
  return '#c0392b';
}

function grid(W, H) {
  const a = new Array(W * H).fill(null);
  const g = {
    W, H, a,
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && x < W && y >= 0 && y < H) a[y * W + x] = c; },
    get(x, y) { return x >= 0 && x < W && y >= 0 && y < H ? a[y * W + x] : null; },
    rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g.set(x + i, y + j, c); },
    disc(cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) g.set(x, y, c); },
    outline(col = OUT, skip = []) {
      const b = a.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (b[y * W + x]) continue;
        const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const v = (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H) ? b[(y + dy) * W + x + dx] : null;
          return v && !skip.includes(v);
        });
        if (n) a[y * W + x] = col;
      }
    },
    draw(ctx, ox = 0, oy = 0) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = a[y * W + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, 1, 1); } } },
  };
  return g;
}

// ---------- 角色 ----------
const SKIN = ['#f2c7a0', '#d99f7a'];
const BASE = {
  warrior: { hair: ['#6a3a22', '#45251a'], body: ['#8e2b2b', '#5e1c22'], arm: ['#8b95a3', '#5a6270', '#c9d3de'], legs: ['#4b3a32', '#33271f'], boots: ['#3b2418', '#26160f'] },
  knight: { hair: ['#c9a24a', '#8e6e2a'], body: ['#8b95a3', '#5a6270', '#c9d3de'], arm: ['#8b95a3', '#5a6270', '#c9d3de'], legs: ['#6f7886', '#4c5360'], boots: ['#4c5360', '#33383f'] },
  mage: { hair: ['#d6d3e6', '#9e9ab8'], body: ['#2d4c90', '#1c3164', '#4f72bf'], legs: ['#2d4c90', '#1c3164'], boots: ['#3b2a40', '#241a28'], trim: '#e0b850' },
  monk: { hair: ['#7a4b26', '#52301a'], body: ['#ebe2c8', '#b9ac8c', '#fff8e4'], legs: ['#ebe2c8', '#b9ac8c'], boots: ['#6b4a2e', '#4a311e'], trim: '#d9a83e' },
  ranger: { hair: ['#d9b04a', '#a07a2a'], body: ['#5d6b34', '#3f4a22'], legs: ['#5a4632', '#3e3022'], boots: ['#3b2418', '#26160f'] },
  rogue: { hair: ['#2f2a33', '#1d1a22'], body: ['#6d4a2e', '#4a311e'], legs: ['#3d3c4a', '#28272f'], boots: ['#3b2418', '#26160f'] },
};
// 同一局第二個選同職業的人：換髮色和衣服色
const ALT = {
  warrior: { hair: ['#2e2a2a', '#181414'], body: ['#2d5a8e', '#1d3c62'] },
  knight: { hair: ['#4a2e1e', '#2e1c12'], body: ['#a8915a', '#7a6838', '#e2cf96'], arm: ['#a8915a', '#7a6838', '#e2cf96'], legs: ['#7a6838', '#574a28'] },
  mage: { hair: ['#c0553a', '#8a3826'], body: ['#6b2d6e', '#48204a', '#93509a'], legs: ['#6b2d6e', '#48204a'] },
  monk: { hair: ['#2e2a2a', '#181414'], body: ['#d8e0e8', '#a4aebb', '#ffffff'], legs: ['#d8e0e8', '#a4aebb'] },
  ranger: { hair: ['#6a3a22', '#45251a'], body: ['#7a5a34', '#55401f'] },
  rogue: { hair: ['#a8a8b8', '#787888'], body: ['#3a3a4e', '#25253a'] },
};
const JOBS_OK = Object.keys(BASE);

function charFrame(job, f, team, alt) {
  const P = { ...BASE[job], ...(alt ? ALT[job] : {}) };
  const T = [team, shade(team, -0.35), shade(team, 0.35)];
  const g = grid(32, 48);
  const walk = f >= 2 && f <= 5, hop = f === 6;
  const ph = walk ? [2, 0, -2, 0][f - 2] : 0;
  const bob = (f === 1) ? 1 : walk ? [0, -1, 0, -1][f - 2] : hop ? -1 : 0;
  const swing = walk ? [-2, 0, 2, 0][f - 2] : 0;
  const robe = job === 'mage' || job === 'monk';
  const armored = job === 'warrior' || job === 'knight';
  const cx = 16, hip = 32 + bob, foot = 46;
  const slim = job === 'rogue' || job === 'ranger' ? 1 : 0;

  // 最後面：披風、背上的東西
  if (job === 'warrior' || job === 'ranger') {
    const fl = walk ? [1, 0, 2, 0][f - 2] : hop ? 3 : (f === 1 ? 1 : 0);
    const len = job === 'ranger' ? 16 : 20;
    for (let y = 21 + bob; y < 21 + len + bob; y++) {
      const t = (y - 21 - bob) / len, w = 3 + Math.round(t * (3 + fl));
      g.rect(12 + slim - w, y, w + 1, 1, t > .55 ? T[1] : T[0]);
    }
  }
  if (job === 'ranger') { // 背上的弓和箭袋
    for (let i = 0; i < 18; i++) g.set(9 + Math.round(Math.sin(i / 17 * Math.PI) * -3), 16 + i + bob, '#7a5230');
    for (let i = 0; i < 18; i++) g.set(12 - Math.round(i * 0.1), 16 + i + bob, '#e8e0c8');
    g.rect(13, 18 + bob, 3, 8, '#6b4a2e'); g.set(13, 17 + bob, '#f2f2f2'); g.set(15, 17 + bob, '#f2f2f2');
  }
  if (job === 'mage') { g.rect(10, 15 + bob, 3, 12, P.hair[1]); g.rect(11, 15 + bob, 2, 10, P.hair[0]); }
  if (job === 'knight') { // 背上的盾（隊伍色）
    g.rect(7, 22 + bob, 6, 10, T[0]); g.rect(7, 22 + bob, 6, 1, T[2]); g.rect(7, 22 + bob, 1, 10, T[1]);
    g.rect(9, 26 + bob, 2, 2, '#e0b850'); g.rect(8, 32 + bob, 4, 1, T[1]); g.rect(9, 33 + bob, 2, 1, T[1]);
  }

  // 腿
  const leg = (bx, dx, cA, cB) => {
    for (let y = hip; y <= foot; y++) {
      const t = hop ? 0 : (y - hip) / (foot - hip);
      let x = bx + Math.round(dx * t);
      if (hop) { if (y > foot - 3) continue; x = bx + (bx > cx ? 1 : -1); }
      const boot = y >= foot - 3 - (hop ? 3 : 0);
      g.rect(x, y, 3, 1, boot ? cB[0] : cA[0]);
      g.set(x, y, boot ? cB[1] : cA[1]);
      if (boot && y >= foot - 1 - (hop ? 3 : 0)) g.set(x + 3, y, cB[0]);
    }
  };
  leg(13 + slim, -ph, P.legs, P.boots);
  for (let y = hip; y <= foot; y++) for (let x = 10; x < 17; x++) if (g.get(x, y) === P.legs[0]) g.set(x, y, P.legs[1]);
  leg(16, ph, P.legs, P.boots);

  // 後手
  const shoulder = 22 + bob;
  const armC = armored ? P.arm[1] : P.body[1];
  for (let y = 0; y < 9; y++) g.rect(11 + slim - Math.round(-swing * y / 8), shoulder + y, 2, 1, armC);
  g.rect(11 + slim + Math.round(swing), shoulder + 9, 2, 2, job === 'knight' ? P.arm[1] : SKIN[1]);

  // 身體
  const top = 21 + bob, tw = 9 - slim, tx = 12 + slim;
  g.rect(tx, top, tw, hip - top + 1, P.body[0]);
  g.rect(tx, top, 2, hip - top + 1, P.body[1]);
  if (P.body[2]) g.rect(tx + 2, top, tw - 3, 1, P.body[2]);
  if (robe) {
    for (let y = hip; y < foot - 2; y++) {
      const t = (y - hip) / (foot - hip), w = tw + Math.round(t * 4);
      const sway = walk ? Math.round(ph * t * 0.5) : 0;
      g.rect(tx - Math.round(t * 2) + sway, y, w, 1, P.body[0]);
      g.rect(tx - Math.round(t * 2) + sway, y, 2, 1, P.body[1]);
    }
    const hemY = foot - 3;
    g.rect(tx - 2 + (walk ? Math.round(ph * .5) : 0), hemY, tw + 4, 1, P.trim);
    g.rect(tx + 3, top, 1, hemY - top, P.trim);
  }
  if (job === 'warrior') {
    g.rect(tx, top + 1, tw, 6, P.arm[0]); g.rect(tx, top + 1, 2, 6, P.arm[1]); g.rect(tx + 3, top + 2, tw - 5, 1, P.arm[2]);
    g.rect(tx + 1, top, tw - 2, 1, P.body[1]);
    g.rect(tx, hip - 3, tw, 2, '#3b2418'); g.set(tx + 5, hip - 3, '#e0b850');
  }
  if (job === 'knight') {
    g.rect(tx + 3, top + 2, tw - 5, 1, P.arm[2]); g.rect(tx, hip - 3, tw, 2, T[1]); g.set(tx + 5, hip - 3, '#e0b850');
    g.rect(tx - 1, hip - 1, tw + 2, 3, P.body[1]); // 裙甲
  }
  if (job === 'rogue') {
    g.rect(tx, hip - 3, tw, 2, '#2a1c14'); g.rect(tx + 1, top, tw - 1, 4, T[0]); g.rect(tx, top, 2, 4, T[1]);
    g.rect(tx - 3, top + 2, 4, 2, T[1]);
    g.rect(tx - 2, hip - 2, 2, 4, '#8a8f99');
  }
  if (job === 'ranger') { g.rect(tx, hip - 3, tw, 2, '#3b2418'); g.rect(tx, top, tw, 3, T[0]); g.rect(tx, top, 2, 3, T[1]); }
  if (job === 'monk') { g.rect(tx, hip - 4, tw, 3, T[0]); g.rect(tx, hip - 4, 2, 3, T[1]); g.rect(tx - 1, hip - 2, 2, 6, T[1]); }
  if (job === 'mage') g.rect(tx, hip - 3, tw, 2, '#3b2a40');

  // 頭
  const hy = 12 + bob, hx = 12;
  g.rect(hx + 1, hy, 8, 9, SKIN[0]);
  g.rect(hx + 1, hy + 6, 3, 3, SKIN[1]);
  g.rect(hx + 8, hy + 7, 1, 1, SKIN[1]);
  g.rect(hx + 1, hy + 9, 5, 1, SKIN[1]);
  g.set(hx + 7, hy + 4, '#2a1a22'); g.set(hx + 7, hy + 5, '#2a1a22'); g.set(hx + 6, hy + 4, '#ffffff');
  if (job === 'warrior') {
    g.rect(hx, hy - 1, 9, 3, P.hair[0]); g.rect(hx, hy, 4, 6, P.hair[0]); g.rect(hx, hy + 2, 2, 5, P.hair[1]);
    [[hx + 1, hy - 2], [hx + 3, hy - 3], [hx + 5, hy - 2], [hx + 7, hy - 2], [hx - 1, hy]].forEach(([x, y]) => g.set(x, y, P.hair[0]));
    g.rect(hx + 8, hy + 1, 2, 1, P.hair[0]);
    g.rect(hx + 2, hy + 2, 7, 1, '#c8a040');
  }
  if (job === 'knight') { // 頭盔＋隊伍色羽毛
    const A = BASE.knight.arm;
    g.rect(hx, hy - 1, 10, 6, A[0]); g.rect(hx, hy - 1, 3, 9, A[1]); g.rect(hx + 1, hy - 1, 8, 1, A[2]);
    g.rect(hx + 5, hy + 3, 4, 1, '#2a1a22'); g.set(hx + 7, hy + 4, '#2a1a22');
    for (let i = 0; i < 6; i++) g.rect(hx - 1 - Math.round(i * .6), hy - 3 + Math.round(i * .5), 4, 1, i > 3 ? T[1] : T[0]);
  }
  if (job === 'mage') {
    const H = [T[0], T[1]];
    g.rect(hx, hy, 4, 7, P.hair[0]); g.rect(hx + 1, hy, 8, 2, P.hair[0]); g.rect(hx, hy + 3, 2, 5, P.hair[1]);
    g.rect(hx - 3, hy - 1, 16, 2, H[0]); g.rect(hx - 3, hy, 16, 1, H[1]);
    for (let i = 0; i < 9; i++) { const w = 9 - i, x = hx + Math.round(i * 0.35) - Math.round(i * i * 0.05); g.rect(x, hy - 2 - i, w, 1, H[0]); g.set(x, hy - 2 - i, H[1]); }
    g.rect(hx - 1, hy - 3, 10, 1, P.trim);
  }
  if (job === 'rogue') {
    g.rect(hx - 1, hy - 1, 10, 3, P.hair[0]); g.rect(hx - 1, hy, 4, 9, P.hair[0]); g.rect(hx - 1, hy + 2, 2, 7, P.hair[1]);
    g.rect(hx + 8, hy + 1, 1, 7, P.hair[0]);
    g.rect(hx + 4, hy + 2, 4, 2, SKIN[1]);
    g.set(hx + 7, hy + 4, '#2a1a22'); g.set(hx + 6, hy + 4, '#fff6c0');
    g.rect(hx + 4, hy + 7, 4, 2, T[0]);
  }
  if (job === 'ranger') {
    g.rect(hx, hy - 1, 9, 3, P.hair[0]); g.rect(hx, hy, 4, 7, P.hair[0]); g.rect(hx, hy + 2, 2, 6, P.hair[1]);
    g.rect(hx - 2, hy + 1, 3, 2, P.hair[0]); // 馬尾
    g.rect(hx - 1, hy + 8, 6, 2, T[0]); // 兜帽放下來
  }
  if (job === 'monk') {
    g.rect(hx, hy - 1, 9, 2, P.hair[0]); g.rect(hx, hy, 3, 5, P.hair[0]); g.rect(hx, hy + 2, 2, 3, P.hair[1]);
    g.rect(hx - 2, hy + 1, 3, 3, P.hair[0]); g.set(hx - 2, hy + 2, P.hair[1]);
  }

  // 前手
  const hand = [17 + Math.round(swing * .8), shoulder + 9];
  for (let y = 0; y < 9; y++) g.rect(17 + Math.round(swing * y / 8 * .8), shoulder + y, 2, 1, armored ? P.arm[0] : P.body[0]);
  if (armored) { g.rect(16, shoulder, 4, 3, P.arm[0]); g.rect(17, shoulder, 2, 1, P.arm[2]); }
  g.rect(hand[0], hand[1], 2, 2, job === 'knight' ? P.arm[1] : SKIN[0]);

  // 武器
  const [hX, hY] = hand;
  if (job === 'warrior') {
    g.rect(hX - 1, hY, 4, 1, '#e0b850');
    for (let i = 1; i < 14; i++) { g.rect(hX + 2 + Math.round(i * .35), hY + i - 1, 2, 1, '#c9d2dc'); g.set(hX + 2 + Math.round(i * .35), hY + i - 1, '#ffffff'); }
  }
  if (job === 'knight') { // 長槍往上
    for (let y = hY - 20; y < hY + 12; y++) g.set(hX + 2, y, '#7a5230');
    g.rect(hX + 1, hY - 24, 3, 4, '#c9d2dc'); g.set(hX + 2, hY - 25, '#ffffff');
  }
  if (job === 'mage') {
    for (let y = hY - 19; y < hY + 12; y++) g.set(hX + 2, y, '#7a5230');
    g.disc(hX + 2, hY - 22, 2, '#bff8ff'); g.set(hX + 1, hY - 23, '#ffffff');
  }
  if (job === 'rogue') { g.rect(hX + 2, hY, 4, 1, '#d6dce4'); g.set(hX + 6, hY, '#ffffff'); g.set(hX + 1, hY, '#3b2418'); }
  if (job === 'ranger') { g.rect(hX + 2, hY - 1, 1, 4, '#7a5230'); }
  if (job === 'monk') {
    for (let y = hY - 18; y < hY + 12; y++) g.set(hX + 2, y, '#8a6a3a');
    for (let a = 0; a < 12; a++) g.set(hX + 2 + Math.round(Math.cos(a / 12 * 6.28) * 2.5), hY - 21 + Math.round(Math.sin(a / 12 * 6.28) * 2.5), P.trim);
  }

  g.outline(OUT, ['#bff8ff']);
  return g;
}

export const FRAMES = 7;
export function charSheet(job, teamCss, alt) {
  if (!JOBS_OK.includes(job)) job = 'warrior';
  const team = toHex(teamCss || '#c0392b');
  const c = mkCanvas(32 * FRAMES, 48), x = c.getContext('2d');
  for (let f = 0; f < FRAMES; f++) charFrame(job, f, team, alt).draw(x, f * 32, 0);
  return c;
}

// ---------- 樹、草叢 ----------
const TREE_PAL = {
  oak: ['#1f4a2c', '#2f6b38', '#4f8f40', '#8cbf55'],
  autumn: ['#6b2a1c', '#a8482a', '#d9772f', '#f2b154'],
  pine: ['#173a2e', '#22553d', '#357048', '#5e9a5c'],
  dead: ['#2e2420', '#4a3a30', '#6b5444', '#8a7060'],
  blossom: ['#8a3a5a', '#c0608a', '#e894b4', '#ffd0e2'],
  palm: ['#1f4a2c', '#2f7a3a', '#55a040', '#9ad060'],
};
export function treeCanvas(kind, s = 1) {
  seed = s * 977 + 13;
  const W = 48, H = 72, g = grid(W, H);
  const pal = TREE_PAL[kind] || TREE_PAL.oak;
  const tr = ['#3d2617', '#5c3b22', '#7a5233'];
  for (let y = 44; y < H - 1; y++) { const w = y > H - 5 ? 7 : 5; const x0 = 24 - (w >> 1); g.rect(x0, y, w, 1, tr[1]); g.set(x0, y, tr[0]); g.set(x0 + w - 2, y, tr[2]); }
  g.rect(19, H - 2, 11, 1, tr[0]);
  const L = [-0.55, -0.83];
  if (kind === 'pine') {
    for (let k = 0; k < 4; k++) { const yb = 50 - k * 11, w = 20 - k * 4; for (let y = 0; y < 14; y++) { const ww = Math.round(w * y / 14); for (let x = -ww; x <= ww; x++) { const sh = (x / (w + 1)) * L[0] + (y / 14 - 0.6) * -L[1] * 0.6 + rnd() * .25; g.set(24 + x, yb - 14 + y, pal[Math.max(0, Math.min(3, Math.round(1.6 - sh * 2.2)))]); } } }
    g.outline(); return toCanvas(g);
  }
  if (kind === 'dead') { // 枯樹：只有樹枝
    for (let k = 0; k < 6; k++) { let x = 24, y = 46; const dx = (rnd() - .5) * 1.6; for (let i = 0; i < 20; i++) { x += dx; y -= 1; g.set(x, y, pal[1 + (i % 2)]); g.set(x + 1, y, pal[0]); } }
    g.outline(); return toCanvas(g);
  }
  const blobs = [];
  for (let k = 0; k < 9; k++) blobs.push([24 + (rnd() - .5) * 24, 30 + (rnd() - .5) * 22, 8 + rnd() * 5]);
  blobs.push([24, 30, 14]);
  for (let y = 0; y < 54; y++) for (let x = 0; x < W; x++) {
    let best = null, bd = 1e9;
    for (const b of blobs) { const d = Math.hypot(x - b[0], y - b[1]); if (d < b[2] && d - b[2] < bd) { bd = d - b[2]; best = b; } }
    if (!best) continue;
    const nx = (x - best[0]) / best[2], ny = (y - best[1]) / best[2];
    const l = -(nx * L[0] + ny * L[1]) * 0.9 + 0.35 + (rnd() - .5) * 0.35 - (y / 54) * .35;
    g.set(x, y, pal[Math.max(0, Math.min(3, Math.floor(l * 3 + 1)))]);
  }
  g.outline();
  return toCanvas(g);
}
export function bushCanvas(s, pal = TREE_PAL.oak) {
  seed = s * 331 + 5;
  const g = grid(28, 16);
  const blobs = [[8, 10, 6], [15, 8, 7], [21, 11, 5]];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 28; x++) for (const b of blobs) { const d = Math.hypot(x - b[0], y - b[1]); if (d < b[2]) { const l = -((x - b[0]) / b[2] * -0.6 + (y - b[1]) / b[2] * -0.8) * .9 + .3 + (rnd() - .5) * .3; g.set(x, y, pal[Math.max(0, Math.min(3, Math.floor(l * 3 + 1)))]); break; } }
  if (s % 2) for (let i = 0; i < 4; i++) g.set(4 + rnd() * 20, 4 + rnd() * 8, pick(['#ffd6e8', '#fff2a8', '#ffffff']));
  g.outline();
  return toCanvas(g);
}
function toCanvas(g) { const c = mkCanvas(g.W, g.H); g.draw(c.getContext('2d')); return c; }

// ---------- 地面貼圖 ----------
function tex(W, H, fn) { const c = mkCanvas(W, H), x = c.getContext('2d'); fn(x, W, H); return c; }
function noiseFill(x, W, H, cols, wts) {
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let r = rnd(), k = 0; while (k < wts.length - 1 && r > wts[k]) { r -= wts[k]; k++; } x.fillStyle = cols[k]; x.fillRect(i, j, 1, 1); }
}
// pal：[底色, 暗, 亮, 更暗, 草尖, 草根]；flowers：小花顏色（空陣列就沒有花）
export function groundTex(pal, flowers, s = 101) {
  seed = s;
  return tex(128, 128, (x, W, H) => {
    noiseFill(x, W, H, [pal[0], pal[1], pal[2], pal[3]], [.45, .3, .15, .1]);
    for (let k = 0; k < 9; k++) { const cx = rnd() * W, cy = rnd() * H, r = 6 + rnd() * 10; x.fillStyle = rnd() > .5 ? pal[3] : pal[2]; for (let j = -r; j < r; j++) for (let i = -r; i < r; i++) if (i * i + j * j < r * r && rnd() > .35) x.fillRect((cx + i + W) % W, (cy + j + H) % H, 1, 1); }
    for (let k = 0; k < 140; k++) { const cx = (rnd() * W) | 0, cy = (rnd() * H) | 0; x.fillStyle = pal[4]; x.fillRect(cx, cy, 1, 2); x.fillStyle = pal[5]; x.fillRect(cx + 1, cy + 1, 1, 1); }
    for (let k = 0; k < (flowers.length ? 26 : 0); k++) { const cx = (rnd() * W) | 0, cy = (rnd() * H) | 0; x.fillStyle = pick(flowers); x.fillRect(cx, cy, 1, 1); }
  });
}
export function cliffTex(pal = ['#6b4a33', '#5c3f2b', '#7a573c', '#4a3121']) {
  seed = 202;
  return tex(64, 64, (x, W, H) => {
    noiseFill(x, W, H, [pal[0], pal[1], pal[2]], [.5, .3, .2]);
    for (let y = 0; y < H; y += 8 + ((rnd() * 4) | 0)) { x.fillStyle = pal[3]; x.fillRect(0, y, W, 1); }
    for (let k = 0; k < 14; k++) { const sx = (rnd() * W) | 0, sy = (rnd() * H) | 0, w = 4 + (rnd() * 6 | 0), h = 3 + (rnd() * 3 | 0); x.fillStyle = '#857a6c'; x.fillRect(sx, sy, w, h); x.fillStyle = '#a99d8c'; x.fillRect(sx, sy, w, 1); x.fillStyle = '#5c5248'; x.fillRect(sx, sy + h - 1, w, 1); }
  });
}
export function stoneTex() {
  seed = 303;
  return tex(32, 32, (x, W, H) => {
    noiseFill(x, W, H, ['#9a9184', '#8a8174', '#a9a093'], [.5, .3, .2]);
    x.fillStyle = '#6a6258'; x.fillRect(0, 31, 32, 1); x.fillRect(31, 0, 1, 32); x.fillRect(15, 0, 1, 16); x.fillRect(0, 15, 32, 1); x.fillRect(7, 16, 1, 16); x.fillRect(23, 16, 1, 16);
    x.fillStyle = '#bdb4a6'; x.fillRect(0, 0, 32, 1); x.fillRect(0, 16, 32, 1);
  });
}
export function dirtTex(pal = ['#a9875c', '#9a7a51', '#b89668', '#8a6c46']) {
  seed = 404;
  return tex(32, 32, (x, W, H) => { noiseFill(x, W, H, pal, [.45, .3, .15, .1]); for (let k = 0; k < 8; k++) { x.fillStyle = '#7b6a58'; x.fillRect(rnd() * W | 0, rnd() * H | 0, 2, 1); } });
}
export function woodTex() {
  seed = 505;
  return tex(32, 32, (x, W) => { for (let p = 0; p < 4; p++) { noiseFill(x, W, 8, ['#8a5a34', '#7a4e2c', '#9a6a3e'], [.5, .3, .2]); x.drawImage(x.canvas, 0, 0, W, 8, 0, p * 8, W, 8); } for (let p = 0; p < 4; p++) { x.fillStyle = '#4a2e1a'; x.fillRect(0, p * 8 + 7, W, 1); x.fillStyle = '#b07c4a'; x.fillRect(0, p * 8, W, 1); } });
}
export function plasterTex() {
  seed = 606;
  return tex(64, 64, (x, W, H) => {
    noiseFill(x, W, H, ['#e9dcc0', '#dccdae', '#f2e8d2'], [.55, .3, .15]);
    x.fillStyle = '#5a3a24'; x.fillRect(0, 0, 4, 64); x.fillRect(60, 0, 4, 64); x.fillRect(0, 0, 64, 3); x.fillRect(0, 30, 64, 3); x.fillRect(0, 61, 64, 3);
    for (let i = 0; i < 26; i++) { x.fillRect(6 + i, 4 + i, 3, 1); x.fillRect(57 - i, 4 + i, 3, 1); }
  });
}
export function roofTex(c1, c2, c3) {
  seed = 707;
  return tex(64, 64, (x) => {
    for (let r = 0; r < 8; r++) { const off = (r % 2) * 4; for (let i = -1; i < 9; i++) { const sx = i * 8 + off, sy = r * 8; x.fillStyle = c1; x.fillRect(sx, sy, 8, 8); x.fillStyle = c3; x.fillRect(sx, sy + 6, 8, 2); x.fillStyle = c2; x.fillRect(sx, sy, 8, 1); x.fillRect(sx, sy, 1, 6); if (rnd() > .7) { x.fillStyle = c3; x.fillRect(sx + 3, sy + 2, 2, 1); } } }
  });
}
export function waterTex(lava) {
  seed = 808;
  const P = lava ? ['#c8401a', '#a8300f', '#e8641e', '#ffd070', '#fff2c0'] : ['#2f6f9a', '#2a628a', '#3b82ad', '#9fd6f0', '#e6f6ff'];
  return tex(32, 32, (x, W, H) => { noiseFill(x, W, H, P.slice(0, 3), [.5, .3, .2]); for (let k = 0; k < 10; k++) { const sx = rnd() * W | 0, sy = rnd() * H | 0; x.fillStyle = P[3]; x.fillRect(sx, sy, 3, 1); x.fillStyle = P[4]; x.fillRect(sx + 1, sy, 1, 1); } });
}
export function fallsTex(lava) {
  seed = 909;
  const P = lava ? ['#fff0b0', '#ff9a40', '#c8401a'] : ['#e8f8ff', '#8fcbe8', '#3f86b5'];
  return tex(16, 64, (x, W, H) => { for (let i = 0; i < W; i++) { const b = rnd(); for (let j = 0; j < H; j++) { const v = (Math.sin(j * .35 + b * 6.28) + 1) / 2; x.fillStyle = v > .8 ? P[0] : v > .45 ? P[1] : P[2]; x.fillRect(i, j, 1, 1); } } });
}
// 棋盤格子的上面：底色、框、字（有八卦耳朵時，事件格改畫事件的圖示）
const SQ = {
  start: { c: ['#3f6fb0', '#2a4c80', '#7aa8e6'], t: '起' },
  event: { c: ['#b0473a', '#7a2c25', '#e88a6e'], t: '！' },
  lucky: { c: ['#4f9a3a', '#2f6a24', '#8fd06e'], t: '運' },
  shop: { c: ['#c9962f', '#8a6418', '#f2cd6e'], t: '店' },
  goal: { c: ['#6b4ea8', '#47337a', '#a98ae0'], t: '終' },
};
export function squareTop(type, glyph) {
  const s = SQ[type] || SQ.event;
  return tex(48, 48, (x, W, H) => {
    x.fillStyle = '#6a6258'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#b8ae9f'; x.fillRect(1, 1, W - 2, H - 2);
    x.fillStyle = '#8a8174'; x.fillRect(3, 3, W - 5, H - 5);
    x.fillStyle = s.c[1]; x.fillRect(6, 6, W - 12, H - 12);
    x.fillStyle = s.c[0]; x.fillRect(7, 7, W - 14, H - 14);
    x.fillStyle = s.c[2]; x.fillRect(7, 7, W - 14, 1); x.fillRect(7, 7, 1, H - 14);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (glyph) { x.font = '22px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.fillText(glyph, 24, 26); return; }
    x.font = 'bold 22px "PingFang TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
    x.fillStyle = s.c[1]; x.fillText(s.t, 25, 26);
    x.fillStyle = '#fff6e0'; x.fillText(s.t, 24, 25);
  });
}
export function glowDot() { return tex(32, 32, (x, W, H) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,240,200,.6)'); g.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }); }
export function shaftTex() { return tex(8, 64, (x, W, H) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,230,180,0)'); g.addColorStop(.35, 'rgba(255,230,180,.9)'); g.addColorStop(1, 'rgba(255,230,180,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); const h = x.createLinearGradient(0, 0, W, 0); x.globalCompositeOperation = 'destination-in'; h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.fillRect(0, 0, W, H); }); }
export function windowTex() { return tex(8, 8, (x) => { x.fillStyle = '#ffd890'; x.fillRect(0, 0, 8, 8); x.fillStyle = '#ffb860'; x.fillRect(4, 0, 4, 4); x.fillRect(0, 4, 4, 4); x.fillStyle = '#4a2e1a'; x.fillRect(0, 3, 8, 1); x.fillRect(3, 0, 1, 8); x.fillRect(0, 0, 8, 1); x.fillRect(0, 7, 8, 1); x.fillRect(0, 0, 1, 8); x.fillRect(7, 0, 1, 8); }); }
export { TREE_PAL };
