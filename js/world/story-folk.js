// 繪本風村民的共用工具箱：一副人的骨架、一套動作、一組共用的零件（眼睛、眉毛、嘴、手、袖子、腿、鞋）。
// 每個人只要在 story-folk-people.js 寫：身材、臉的形狀、頭髮鬍子帽子、衣服、手上拿的東西。
//   make(id) → 跟 story-mage.js 一樣的 { PARTS, HIDE, K, FOOT, H, W, VIEW, BONES, SKIN, WARP, SPRING, BLEND, pose, show, SCALE, AW }
// 座標：身體用「原稿座標」——腳底中間在 (500,1500)，往上是負的方向；頭用「頭座標」——臉中間是 (0,0)，下巴約 y=190，成人頭寬約 330。
// 人一律畫成面向右邊的四分之三側面；L＝靠近我們的手腳（畫面左），R＝遠的那邊（畫面右）。
import { INK, mix } from './story-paint.js';
import { PEOPLE } from './story-folk-people.js';

const cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); }, L = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;

// ---------- 顏色 ----------
// 一塊布的四個顏色：m 本色、l 亮、d 暗、x 更暗、k 線
export const tone = (m, l = .3, d = .3) => ({ m, l: mix(m, '#ffe9bd', l), d: mix(m, '#45264e', d), x: mix(m, '#34203f', Math.min(.8, d * 1.75)), k: mix(m, '#3c1f1c', .74) });
export const SKINS = {
  fair: { m: '#ffcaa0', s: '#f3a377', d: '#dc8561', l: '#ffe9cc', b: '#f98f6c', k: '#6b3524', c: '#b9623f' },
  old: { m: '#fcc8a4', s: '#e59d74', d: '#c67f5e', l: '#ffe6c6', b: '#ee8a6c', k: '#67362a', c: '#a85c43' },
  peach: { m: '#ffc398', s: '#ee9a6c', d: '#d47c55', l: '#ffe3bf', b: '#f58362', k: '#6b3524', c: '#b2583a' },
  ruddy: { m: '#f3b088', s: '#d98f66', d: '#bb6e4c', l: '#ffdcb6', b: '#e56f55', k: '#5f3024', c: '#9c5039' },
  tan: { m: '#efb283', s: '#d88c60', d: '#b96b48', l: '#ffd3a6', b: '#e67a55', k: '#5f3022', c: '#a05336' },
};
const LASH = '#3d241b';

// 把一段畫法搬到別的位置（頭座標、手的座標 → 原稿座標）
const moved = (draw, x, y, s = 1) => b => { for (const c of [b.a, b.b]) { c.save(); c.translate(x, y); c.scale(s, s); } b.cur = null; draw(b); b.cur = null; for (const c of [b.a, b.b]) c.restore(); };
const P2 = a => a.map(p => `${(+p[0]).toFixed(1)},${(+p[1]).toFixed(1)}${p[2] ? '!' : ''}`).join(' ');

// ---------- 眼睛 ----------
// e：{ x, y, w, h（半寬半高）, iris:[深,中,亮,最亮], rx, ry（眼珠）, style:'anime'|'old'|'dot', lash:睫毛粗細, flick:外側翹起幾根, lid:眼皮蓋住多少 }；o＝外側方向（近眼 -1、遠眼 1）
const eyeWhite = (e, o) => b => {
  const { w, h } = e; b.shape(P2([[o * w, h * .12], [o * w * .84, -h * .56], [0, -h], [-o * w * .84, -h * .55], [-o * w, h * .08], [-o * w * .66, h * .74], [0, h], [o * w * .68, h * .72]]), e.white || '#fff5e4', { ink: e.style === 'old' ? 2.4 : 0, inkC: '#8a4a34', line: e.style === 'old' });
  b.sh(P2([[-w * 1.1, -h * 1.1], [w * 1.1, -h * 1.1], [w * 1.05, -h * .1], [w * .5, -h * .5], [0, -h * .56], [-w * .5, -h * .5], [-w * 1.05, -h * .1]]), '#cbb4b2', .8, 0);
};
const eyeIris = e => b => {
  const { rx, ry, iris: [c0, c1, c2, c3] } = e; b.shape(P2([[-rx, 0], [-rx * .72, -ry * .72], [0, -ry], [rx * .72, -ry * .72], [rx, 0], [rx * .72, ry * .72], [0, ry], [-rx * .72, ry * .72]]), c1, { line: false });
  b.grad(0, -ry, 0, ry, [[0, c0], [.45, c1], [.78, c2], [1, c3]]).dot(0, ry * .62, rx * .5, c3, { ry: ry * .26, alpha: .8 }).dot(0, ry * .08, rx * .36, c0, { ry: ry * .38 });
  b.clip(b.a, c => { c.strokeStyle = c0; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.stroke(); });
  b.dot(-rx * .34, -ry * .4, rx * .33, '#ffffff', { ry: rx * .36 }).dot(rx * .4, ry * .42, rx * .14, '#ffffff', { alpha: .9 });
};
const eyeTop = (e, o, S) => b => {
  const { w, h } = e, k = e.lash ?? 1;
  if (e.lid) { const y = -h + 2 * h * e.lid; b.shape(P2([[-w * 1.16, y - 1, 1], [-w * .9, -h * 1.0], [0, -h * 1.42], [w * .9, -h * 1.0], [w * 1.16, y - 1, 1], [w * .5, y + 3], [0, y + 4], [-w * .5, y + 3]]), S.m, { line: false }); b.sh(P2([[-w * 1.2, y - 7], [0, y - 5], [w * 1.2, y - 7], [w * 1.2, y + 8], [-w * 1.2, y + 8]]), S.s, .9, 0); b.ln(P2([[-w * 1.14, y + 1], [-w * .5, y + 2], [0, y + 4], [w * .5, y + 2], [w * 1.14, y + 1]]), 6.5 * k, LASH, { free: true, taper: 0 }).ln(P2([[-w * .92, -h * .84], [0, -h * 1.3], [w * .92, -h * .84]]), 3, S.c, { free: true }); return; }
  b.ln(P2([[-w * .74, -h * 1.12], [0, -h * 1.44], [w * .74, -h * 1.12]]), 2.6, S.c, { free: true });
  b.shape(P2([[o * w * 1.16, h * .16, 1], [o * w * 1.0, -h * .5], [o * w * .52, -h * 1.02], [0, -h * 1.2], [-o * w * .56, -h * 1.0], [-o * w * 1.08, -h * .16, 1], [-o * w * .66, -h * .68], [0, -h * (1.2 - .31 * k)], [o * w * .56, -h * .74], [o * w * .84, -h * .3]]), LASH, { ink: 0 });
  for (let i = 0; i < (e.flick || 0); i++) b.shape(P2([[o * w * (.9 - i * .22), -h * (.42 + i * .3)], [o * w * (1.3 - i * .16), -h * (.62 + i * .44), 1], [o * w * (1.0 - i * .2), -h * (.12 + i * .4)]]), LASH, { ink: 0 });
  b.ln(P2([[o * w * .62, h * .9], [0, h * 1.1], [-o * w * .3, h * 1.06]]), 2.2, S.c, { free: true });
};
// 遠看用的眼睛（一塊就好）：粗睫毛＋深色眼珠＋白光
const eyeFar = (e, o, S) => b => {
  const { w, h, iris: [c0, c1, c2] } = e;
  if (e.style === 'old') { const y = -h + 2 * h * (e.lid || 0); b.shape(P2([[-w, y], [w, y], [w * .8, h * .7], [0, h], [-w * .8, h * .7]]), '#fff5e4', { line: false }).dot(w * .25, y + (h - y) * .42, w * .42, c0, { ry: (h - y) * .62 }); b.cur = null; b.ln(P2([[-w * 1.15, y + 4], [0, y - 2], [w * 1.15, y + 4]]), 10, LASH, { free: true, taper: 0 }); return; }
  b.shape(P2([[-w * .8, -h * .3], [-w * .4, -h * .9], [w * .4, -h * .9], [w * .8, -h * .3], [w * .72, h * .5], [0, h], [-w * .72, h * .5]]), c0, { ink: 0 }).sh(P2([[-w * .7, h * .1], [0, -h * .05], [w * .7, h * .1], [w * .5, h * .8], [0, h], [-w * .5, h * .8]]), c2, 1, 0).dot(-w * .3, -h * .32, w * .3, '#ffffff', { ry: h * .3 }).dot(w * .34, h * .45, w * .15, '#ffffff', { ry: h * .13 }); b.cur = null;
  b.shape(P2([[o * w * 1.2, h * .1, 1], [o * w * .95, -h * .55], [o * w * .4, -h * 1.12], [-o * w * .4, -h * 1.1], [-o * w * 1.1, -h * .3, 1], [-o * w * .5, -h * .68], [o * w * .4, -h * .7]]), LASH, { ink: 0 }); void c1; void S;
};
// 兩隻眼睛一起畫的表情
const both = (E, f) => b => { f(b, E[0], -1); f(b, E[1], 1); };
const eyeShut = E => both(E, (b, e, o) => { const { x, y, w, h } = e; b.ln(P2([[x - w, y + h * .1], [x - w * .5, y + h * .4], [x, y + h * .5], [x + w * .5, y + h * .4], [x + w, y + h * .06]]), 9, LASH, { free: true, taper: 0 }); for (let i = 0; i < (e.flick || 0) + 1; i++) b.ln(P2([[x + o * w * (.86 - i * .4), y + h * (.2 + i * .16)], [x + o * w * (1.1 - i * .34), y + h * (.46 + i * .2)]]), 3, LASH, { free: true, taper: 3 }); });
const eyeHappy = E => both(E, (b, e) => { const { x, y, w, h } = e, q = Math.min(h, w * .8); b.ln(P2([[x - w, y + q * .4], [x - w * .62, y - q * .3], [x, y - q * .62], [x + w * .62, y - q * .3], [x + w, y + q * .4]]), 10, LASH, { free: true, taper: 0 }); });
const eyeHurt = E => both(E, (b, e, o) => { const { x, y, w, h } = e, q = Math.min(h, w * .8) * .72; b.ln(P2([[x + o * w * .9, y - q], [x - o * w * .72, y, 1], [x + o * w * .9, y + q]]), 9.5, LASH, { free: true, taper: 0 }); });
const eyeDizzy = E => both(E, (b, e, o) => { const { x, y, w } = e, r = Math.min(w, 26), pts = []; for (let i = 0; i <= 22; i++) { const a = i * .52 * o, q = r * (.12 + i / 25); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } b.ln(P2(pts), 6.4, LASH, { free: true, taper: 0 }); });

// ---------- 眉毛、嘴 ----------
const BROW = {
  plain: (c, w, o) => b => b.shape(P2([[-o * w, 5, 1], [-o * w * .5, -5], [o * w * .1, -9], [o * w * .7, -5], [o * w * 1.05, 6, 1], [o * w * .5, 3], [-o * w * .3, 3]]), c, { ink: 1.6, inkC: mix(c, '#3c1f1c', .5) }),
  thick: (c, w, o) => b => b.shape(P2([[-o * w, 9, 1], [-o * w * .9, -6], [-o * w * .2, -13], [o * w * .6, -9], [o * w * 1.1, 6, 1], [o * w * .5, 4], [-o * w * .3, 6]]), c, { ink: 2, inkC: mix(c, '#3c1f1c', .5) }),
  // 老人的長眉：一撮一撮往外翹
  bushy: (c, w, o) => b => b.shape(P2([[-o * w, 10], [-o * w * .8, -8], [-o * w * .3, -16], [o * w * .4, -15], [o * w * 1.05, -8], [o * w * 1.5, 10, 1], [o * w * 1.1, 6], [o * w * 1.2, 22, 1], [o * w * .72, 10], [o * w * .6, 20, 1], [o * w * .2, 9], [-o * w * .1, 15, 1], [-o * w * .5, 9]]), c, { ink: 2.8, inkC: '#6d6470' }).sh(P2([[-o * w, 12], [0, 3], [o * w * 1.4, 6], [o * w * 1.2, 24], [-o * w, 20]]), mix(c, '#7b7694', .45), .7, 0),
};
const RED = '#a23d35', TON = '#f08a78', TEETH = '#fff5e2';
// q：嘴的寬度倍率；gap：缺一顆牙；old：老人
const MOUTH = {
  smile: ({ q = 1 }) => b => { b.ln(P2([[-24 * q, -3], [-10 * q, 5], [4, 7], [16 * q, 3], [26 * q, -8]]), 5.6, '#8a3f28', { free: true, taper: 0 }).ln(P2([[-27 * q, -7], [-22 * q, -1]]), 3, '#8a3f28', { free: true }); },
  grin: ({ q = 1, gap }) => b => { b.shape(P2([[-30 * q, -7, 1], [-8, -2], [12, -3], [33 * q, -13, 1], [28 * q, 8], [12, 21], [-8, 21], [-24 * q, 9]]), RED, { ink: 3.6, inkC: '#6b2c20' }).sh(P2([[-31 * q, -10], [-8, -3], [12, -4], [34 * q, -15], [30 * q, 1], [12, 7], [-8, 7], [-28 * q, 1]]), TEETH, 1, 0); if (gap) b.sh('2,-5 14,-6 13,9 3,9', '#7a2a28', 1, 0); b.sh(P2([[-14, 18], [0, 12], [16, 14], [12, 24], [-8, 24]]), TON, 1, 0); },
  open: ({ q = 1, gap }) => b => { b.shape(P2([[-24 * q, -6, 1], [-6, -2], [10, -3], [26 * q, -11, 1], [24 * q, 10], [10, 24], [-8, 24], [-19 * q, 12]]), RED, { ink: 3.6, inkC: '#6b2c20' }).sh(P2([[-12, 20], [2, 10], [18, 12], [12, 28], [-8, 28]]), TON, 1, 0).sh(P2([[-25 * q, -9], [-6, -3], [10, -4], [27 * q, -13], [22 * q, -1], [10, 4], [-6, 4], [-20 * q, 0]]), TEETH, 1, 0); if (gap) b.sh('0,-5 11,-6 10,6 1,6', '#7a2a28', 1, 0); },
  shout: ({ q = 1 }) => b => { b.shape(P2([[-22 * q, 2], [-14 * q, -16], [4, -20], [21 * q, -14], [26 * q, 6], [18 * q, 27], [2, 33], [-15 * q, 25]]), RED, { ink: 4, inkC: '#6b2c20' }).sh(P2([[-15, 24], [0, 12], [18, 13], [20, 28], [2, 36]]), TON, 1, 0).sh(P2([[-16 * q, -17], [4, -21], [22 * q, -15], [20 * q, -7], [4, -11], [-14 * q, -7]]), TEETH, 1, 0); },
  // 咬牙用力（mouth.grit 才畫）
  grit: ({ q = 1 }) => b => { b.shape(P2([[-30 * q, 2], [-22 * q, -12], [4, -15], [28 * q, -14], [35 * q, 0], [28 * q, 17], [4, 20], [-22 * q, 17]]), TEETH, { ink: 4.6, inkC: '#6b2c20' }).sh(P2([[-32 * q, 8], [4, 10], [36 * q, 6], [30 * q, 22], [-26 * q, 22]]), '#dcbfa6', .7, 0).ln([P2([[-29 * q, 2], [4, 3], [33 * q, 1]]), ...[-15, 1, 17].map(x => P2([[x * q, -14], [x * q + 1, 18]]))], 3, '#9a5a44', { taper: 0 }); },
  hurt: ({ q = 1 }) => b => { b.ln(P2([[-24 * q, 6], [-15 * q, -3], [-6 * q, 6], [4 * q, -3], [13 * q, 5], [24 * q, -4]]), 5.6, '#8a3f28', { free: true, taper: 0 }); },
  faint: ({ q = 1 }) => b => { b.shape(P2([[-13 * q, 0], [0, -8], [14 * q, -1], [12 * q, 14], [0, 19], [-11 * q, 13]]), RED, { ink: 3.4, inkC: '#6b2c20' }); },
};
const sweat = b => { b.shape('0,-24 13,-1 11,12 0,17 -11,11 -12,-2', '#a8d3ee', { ink: 3, inkC: '#3e4f78' }).sh('-5,-6 0,-13 0,6 -6,8', '#ffffff', .9, 0); };

// ---------- 手（手腕在 0,0，手指朝下；拇指朝右） ----------
const HAND = {
  rest: S => b => { b.shape('-24,-12 24,-12 30,8 42,20 46,38 36,46 27,34 24,30 26,52 20,72 6,80 -10,78 -22,66 -28,42 -28,12', S.m, { ink: 4.6, inkC: S.k }).sh('-28,20 -14,34 -6,58 4,76 -14,82 -26,66 -32,40', S.s, .55, .1).sh('-26,-14 26,-14 27,-2 -26,2', S.s, .8, 0).ln(['24,30 20,20 22,10', '-8,52 -6,68 -2,78', '8,52 9,66 10,78'], 3, S.c); },
  fist: S => b => { b.shape('-24,-12 24,-12 32,6 38,24 34,44 22,56 0,60 -20,56 -32,40 -33,20 -28,2', S.m, { ink: 4.6, inkC: S.k }).sh('-34,24 -20,38 0,46 24,46 36,34 30,58 -10,64 -32,50', S.s, .6, .1).sh('-26,-14 26,-14 28,-2 -26,2', S.s, .8, 0).ln(['-18,30 -20,44 -16,56', '-3,32 -4,46 -2,59', '12,32 12,46 12,58', '30,14 14,22 -2,20 -8,28'], 3, S.c).dot(8, 12, 10, S.l, { alpha: .6 }); },
  point: S => b => { b.shape('-24,-12 24,-12 31,8 33,30 22,42! 14,44 13,80 4,92 -6,82 -9,48! -24,44 -33,28 -30,6', S.m, { ink: 4.6, inkC: S.k }).sh('-34,20 -20,34 -10,42 -24,50 -36,34', S.s, .7, .1).sh('-26,-14 26,-14 28,-2 -26,2', S.s, .8, 0).ln(['30,14 16,20 4,18 -2,26', '-9,46 -18,36 -20,26', '14,44 22,34'], 3, S.c); },
  open: S => b => { b.shape('-23,-12 23,-12 28,8 44,10 58,2 63,12 52,26 32,38 32,46 42,70 34,78 22,62 20,54! 20,84 10,90 3,82 3,56! -6,84 -16,86 -20,76 -14,52! -30,66 -39,60 -34,46 -28,30 -30,8', S.m, { ink: 4.6, inkC: S.k }).sh('-22,14 0,8 22,16 24,34 4,44 -18,36', S.s, .4, .1).sh('-26,-14 26,-14 26,-3 -26,1', S.s, .8, 0).ln(['-16,18 0,24 18,20'], 2.6, S.c); },
};

// ---------- 袖子、褲腿、鞋（都從上面的關節往下畫） ----------
// a：{ u, f（上臂、前臂長）, w:[肩,肘,袖口], c:布的顏色, cuff:'plain'|'roll'|'bell'|'fur', cut:袖子到哪裡（0~1，後面露出手臂）, trim:袖口花邊色, bare:手臂粗細 }
const armBox = a => { const m = Math.max(...a.w, a.bw || 0) + 20; return [-m, -a.w[0] - 6, m, a.u + a.f + 24]; };
const armDraw = (a, S) => b => {
  const [w0, w1, w2] = a.w, T = a.u + a.f, C = a.c, n = a.cut ? T * a.cut : T - 4;
  if (a.cut) { const q = a.bare || 27; b.shape(P2([[-q * 1.1, n - 40, 1], [q * 1.1, n - 40, 1], [q * 1.04, a.u], [q * .92, T - 20], [q * .84, T + 12, 1], [-q * .84, T + 12, 1], [-q * .98, T - 24], [-q * 1.1, a.u]]), S.m, { ink: 4.6, inkC: S.k }).sh(P2([[-q * 1.4, n - 30], [-q * .3, n - 20], [-q * .3, T - 10], [-q * .4, T + 20], [-q * 1.4, T + 20]]), S.s, .7, .1).sh(P2([[-q * 1.4, n - 10], [q * 1.4, n - 14], [q * 1.4, n + 16], [-q * 1.4, n + 22]]), S.s, .9, .1); }
  const at = k => (k < a.u ? L(w0, w1, sm(k / a.u)) : L(w1, w2, sm((k - a.u) / a.f))), pts = [[-w0 * .92, w0 * .1], [-w0 * .74, -w0 * .58], [0, -w0 * .86], [w0 * .74, -w0 * .58], [w0 * .94, w0 * .1]], R = [], Q = []; for (const k of [.28, .5, .72, .9]) { const y = n * k; if (y > w0 * .4) { R.push([at(y), y]); Q.unshift([-at(y) * 1.03, y]); } }
  b.shape(P2([...pts, ...R, [at(n), n, 1], [0, n + 7], [-at(n), n, 1], ...Q]), C.m, { ink: 5, inkC: C.k });
  b.sh(P2([[-w0 * 1.1, -w0 * .2], [-w0 * .6, w0 * .2], [-w1 * .52, a.u * .8], [-w1 * .3, a.u * 1.1], [-w2 * .35, n], [-w2 * 1.4, n + 14], [-w1 * 1.4, a.u]]), C.d, .75, .2).sh(P2([[w0 * .1, -w0 * .66], [w0 * .66, -w0 * .3], [w1 * .72, a.u * .6], [w1 * .5, a.u * .84], [w0 * .3, a.u * .3]]), C.l, .3, 0).soft(w0 * .2, -w0 * .3, w0 * .8, w0 * .6, C.l, .5);
  if (n > a.u) b.sh(P2([[w1 * 1.1, a.u - 20], [w1 * .1, a.u - 4], [-w1 * .5, a.u - 16], [w1 * .1, a.u + 12], [w1 * 1.1, a.u + 6]]), C.d, .6, .1).ln([P2([[w1, a.u - 14], [w1 * .3, a.u], [-w1 * .3, a.u - 6]]), P2([[w1, a.u + 10], [w1 * .4, a.u + 16]])], 2.8, C.x, { alpha: .8 });
  if (a.paint) a.paint(b, { T, n, at });
  if (a.cuff === 'roll') { const q = at(n) * 1.16; b.shape(P2([[-q, n - 30], [0, n - 25], [q, n - 30], [q * 1.06, n - 8], [q, n + 10], [0, n + 16], [-q, n + 10], [-q * 1.06, n - 8]]), a.cc?.m || C.m, { ink: 4.6, inkC: C.k }).sh(P2([[-q * 1.2, n - 8], [0, n + 2], [q * 1.2, n - 8], [q * 1.2, n + 20], [-q * 1.2, n + 20]]), (a.cc || C).d, .7, .1).st(P2([[-q * .8, n - 20], [0, n - 15], [q * .8, n - 20]]), 4, (a.cc || C).l, { alpha: .7 }); }
  if (a.cuff === 'bell' || a.cuff === 'band') { const q = at(n) + 1; b.sh(P2([[-q * 1.2, n - 26], [0, n - 20], [q * 1.2, n - 26], [q * 1.2, n - 8], [0, n - 2], [-q * 1.2, n - 8]]), a.trim, 1, .25).ln([P2([[-q, n - 26], [0, n - 20], [q, n - 26]]), P2([[-q, n - 8], [0, n - 2], [q, n - 8]])], 2.4, C.k, { alpha: .7 }); }
};
// g：{ t, s（大腿、小腿長）, w:[胯,膝,腳踝], c:布的顏色, short:褲管到哪（0~1）, bare:光腿粗細, patch }
const legBox = g => { const m = Math.max(...g.w) + 14; return [-m, -34, m, g.t + g.s + 26]; };
const legDraw = (g, S) => b => {
  const [w0, w1, w2] = g.w, T = g.t + g.s, C = g.c, n = g.short ? T * g.short : T + 14;
  if (g.short) { const q = g.bare || 30; b.shape(P2([[-q, n - 40, 1], [q, n - 40, 1], [q * .98, g.t], [q * .8, T], [q * .76, T + 22, 1], [-q * .76, T + 22, 1], [-q * .92, T - 6], [-q * 1.12, g.t + g.s * .4]]), S.m, { ink: 4.6, inkC: S.k }).sh(P2([[-q * 1.4, n - 20], [-q * .3, n], [-q * .2, T - 20], [-q * .4, T + 26], [-q * 1.4, T + 26]]), S.s, .7, .1).sh(P2([[-q * 1.4, n - 10], [q * 1.4, n - 10], [q * 1.4, n + 14], [-q * 1.4, n + 20]]), S.s, .9, .1).ln(P2([[-q * .1, g.t + 6], [q * .4, g.t + 12], [q * .8, g.t + 4]]), 2.8, S.c); }
  b.shape(P2([[-w0, -28, 1], [w0, -28, 1], [w0 * 1.02, g.t * .3], [L(w0, w1, .7), Math.min(g.t * .8, n * .7)], ...(g.short ? [[w1, n, 1], [0, n + 8], [-w1, n, 1]] : [[w1, g.t], [w2, T], [w2, n, 1], [-w2, n, 1], [-w2, T], [-w1 * 1.05, g.t]]), [-w0 * 1.02, g.t * .4]]), C.m, { ink: 5, inkC: C.k });
  b.sh(P2([[-w0 * 1.2, -30], [-w0 * .4, 0], [-w1 * .3, g.t], [-w2 * .2, T + 20], [-w2 * 1.6, T + 20], [-w1 * 1.4, g.t]]), C.d, .72, .2).sh(P2([[w0 * .3, 10], [w0 * .75, 20], [w1 * .7, g.t * .8], [w1 * .3, g.t * .9]]), C.l, .5, .1);
  if (!g.short) b.ln([P2([[w1, g.t - 10], [w1 * .2, g.t + 2], [-w1 * .4, g.t - 4]]), P2([[w1 * .9, g.t + 12], [w1 * .3, g.t + 18]]), P2([[-w2, T - 12], [0, T - 4], [w2, T - 14]])], 2.8, C.x, { alpha: .8 }); else b.st(P2([[-w1 * 1.1, n - 12], [0, n - 5], [w1 * 1.1, n - 12]]), 3, C.l, { alpha: .7, taper: 0 });
  g.paint?.(b, { T, n });
};
// 鞋：腳踝在 0,0，鞋底在 h；頭朝右
const FOOT = {
  boot: (c, h, z = 1) => b => { const s = z; b.shape(P2([[-41 * s, -30, 1], [40 * s, -30, 1], [41 * s, -4], [46 * s, h * .3], [72 * s, h * .42], [98 * s, h * .62], [104 * s, h * .9], [94 * s, h], [-42 * s, h], [-51 * s, h * .72], [-45 * s, h * .3]]), c.m, { ink: 5.2, inkC: c.k }); b.sh(P2([[-60 * s, -34], [-14 * s, -20], [-16 * s, h * .4], [-28 * s, h * .8], [-60 * s, h]]), c.d, .7, .15).sh(P2([[-60 * s, h * .78], [0, h * .84], [110 * s, h * .8], [110 * s, h + 8], [-60 * s, h + 8]]), c.x, .8, .1).sh(P2([[30 * s, h * .42], [66 * s, h * .46], [92 * s, h * .66], [60 * s, h * .68], [30 * s, h * .6]]), c.l, .75, .1).shape(P2([[-46 * s, -36], [0, -30], [46 * s, -36], [48 * s, -12], [0, -5], [-48 * s, -12]]), c.l, { ink: 4.4, inkC: c.k }).sh(P2([[-50 * s, -20], [0, -13], [50 * s, -20], [50 * s, 0], [-50 * s, 0]]), c.m, .9, .1); b.cur = null; b.ln([P2([[2 * s, h * .1], [38 * s, h * .02]]), P2([[8 * s, h * .34], [46 * s, h * .24]])], 5, c.x, { free: true, taper: 0 }); },
  shoe: (c, h, z = 1) => b => { const s = z; b.shape(P2([[-34 * s, h * .3], [-10 * s, h * .16], [20 * s, h * .22], [52 * s, h * .3], [88 * s, h * .5], [100 * s, h * .84], [92 * s, h], [-42 * s, h], [-50 * s, h * .66]]), c.m, { ink: 5, inkC: c.k }).sh(P2([[-60 * s, h * .76], [0, h * .84], [110 * s, h * .8], [110 * s, h + 8], [-60 * s, h + 8]]), c.x, .8, .1).sh(P2([[34 * s, h * .36], [70 * s, h * .44], [88 * s, h * .64], [50 * s, h * .6]]), c.l, .8, .1).ln(P2([[-34 * s, h * .4], [0, h * .5], [34 * s, h * .36]]), 3, c.x); },
  // 光腳：五根腳趾
  bare: (S, h, z = 1) => b => { const s = z; b.shape(P2([[-24 * s, -16, 1], [24 * s, -16, 1], [30 * s, h * .3], [60 * s, h * .5], [88 * s, h * .66], [92 * s, h * .9], [80 * s, h], [-28 * s, h], [-38 * s, h * .7], [-28 * s, h * .2]]), S.m, { ink: 4.6, inkC: S.k }).sh(P2([[-44 * s, -20], [-10 * s, 0], [-12 * s, h * .6], [20 * s, h * .84], [96 * s, h * .88], [96 * s, h + 6], [-44 * s, h + 6]]), S.s, .7, .1).ln([P2([[72 * s, h * .66], [70 * s, h * .84]]), P2([[60 * s, h * .64], [57 * s, h * .82]]), P2([[82 * s, h * .72], [81 * s, h * .88]])], 2.6, S.c); b.b.clearRect(-20 * s, -24, 40 * s, 22); },
};
const footBox = (h, z = 1) => [-58 * z, -44, 112 * z, h + 6];

// ---------- 身材：關節的位置 ----------
// hip 骨盆、neck 頭轉動的點、head 臉中間、hs 頭的大小、shL/shR 肩、u/f 上臂前臂、legL/legR 胯、t/s 大腿小腿、ankle 到地面的高度 fh
export const BODY = {
  adult: { hip: [500, 1050], neck: [512, 736], head: [520, 530], hs: .97, shL: [408, 772], shR: [590, 764], u: 128, f: 126, legL: [452, 1058], legR: [548, 1052], t: 186, s: 178, fh: 80, back: 175 },
  stout: { hip: [500, 1070], neck: [508, 772], head: [520, 594], hs: .94, shL: [374, 822], shR: [628, 812], u: 118, f: 112, legL: [446, 1090], legR: [558, 1086], t: 170, s: 164, fh: 78, back: 200 },
  old: { hip: [500, 1080], neck: [540, 738], head: [566, 520], hs: .96, shL: [398, 796], shR: [626, 792], u: 118, f: 112, legL: [448, 1108], legR: [562, 1104], t: 158, s: 160, fh: 76, back: 175 },
  child: { hip: [500, 1180], neck: [506, 930], head: [512, 754], hs: .9, shL: [424, 956], shR: [572, 950], u: 92, f: 88, legL: [460, 1186], legR: [538, 1182], t: 122, s: 122, fh: 72, back: 168 },
};

const memo = new Map();
// who：別的檔案寫的長相（story-goblin.js）；沒給就找村民
export function make(id, who = PEOPLE[id]) {
  if (memo.has(id)) return memo.get(id);
  const P = who(), B = { ...BODY[P.body], ...P.joints }, S = typeof P.skin === 'string' ? SKINS[P.skin] : P.skin, [hx, hy] = B.head, hs = B.hs, F = P.face, parts = [];
  const add = (name, box, draw, s = 1, o = {}) => parts.push({ name, box, draw, tint: 0, s, ...o });
  const H = (name, [x0, y0, x1, y1], draw, s = 1) => add(name, [hx + x0 * hs, hy + y0 * hs, hx + x1 * hs, hy + y1 * hs], moved(draw, hx, hy, hs), s);
  const hp = (x, y) => [hx + x * hs, hy + y * hs], paint = n => { for (const [name, box, draw, s, o] of [].concat(P[n] ? (typeof P[n][0] === 'string' ? [P[n]] : P[n]) : [])) (o?.head || n === 'hairB' || n === 'hairF' || n === 'headTop' || n === 'beard' ? H(name, box, draw, s) : add(name, box, draw, s)); };
  const ctx = { S, B, P }; P.init?.(ctx);
  // ---- 後面 → 前面 ----
  paint('hairB'); paint('back');
  const arm = { ...P.arm, u: B.u, f: B.f }, leg = P.leg && { ...P.leg, t: B.t, s: B.s }, ab = armBox(arm), T = B.u + B.f, shift = ([a, b2, c, d], x, y) => [a + x, b2 + y, c + x, d + y];
  // 遠的那隻手腳借用近的那隻的圖
  const twin = (name, use, dx, dy) => { const src = parts.find(p => p.name === use) || { box: [0, 0, 0, 0] }; parts.push({ name, use, box: src.box, dx, dy, tint: 0 }); }, late = [], dX = B.shR[0] - B.shL[0], dY = B.shR[1] - B.shL[1], gX = B.legR[0] - B.legL[0], gY = B.legR[1] - B.legL[1];
  late.push(['armR', 'armL', dX, dY]); parts.push({ name: 'armR' }); const mark = n => parts.push({ name: n });
  // P.farLeg／P.farFoot（布的顏色）：遠的那隻腳自己畫一張，暗一點、補丁不一樣，才不會像影印的
  const anR = [B.legR[0], B.legR[1] + B.t + B.s]; if (P.farLeg) add('legR', shift(legBox(leg), ...B.legR), moved((leg.draw || legDraw)({ ...leg, paint: null, c: P.farLeg, ...P.farLegO }, S), ...B.legR)); else mark('legR'); if (P.farFoot) add('footR', shift(footBox(B.fh, P.foot.z || 1), ...anR), moved(FOOT[P.foot.kind](P.farFoot, 1500 - anR[1], P.foot.z || 1), ...anR)); else mark('footR');
  add('legL', shift(legBox(leg), ...B.legL), moved((leg.draw || legDraw)(leg, S), ...B.legL)); const an = [B.legL[0], B.legL[1] + B.t + B.s], fz = P.foot.z || 1; add('footL', shift(footBox(B.fh, fz), ...an), moved(FOOT[P.foot.kind](P.foot.c || S, 1500 - an[1], fz), ...an));
  if (!P.farLeg) late.push(['legR', 'legL', gX, gY]); if (!P.farFoot) late.push(['footR', 'footL', gX, 0]);
  paint('torso'); paint('skirt'); mark('legF'); mark('footF'); late.push(['legF', 'legL', 0, 0], ['footF', 'footL', 0, 0]); paint('front');
  const wL = [B.shL[0], B.shL[1] + T], wR = [B.shR[0], B.shR[1] + T], hands = ['rest', 'fist', 'point', 'open'], hk = P.handK || 1;
  if (P.held?.side === 'R') { const [x0, y0, x1, y1] = P.held.box; add('held', [wR[0] + x0, wR[1] + 34 + y0, wR[0] + x1, wR[1] + 34 + y1], moved(P.held.draw, wR[0], wR[1] + 34)); }
  for (const h of hands) { mark('hR' + h); late.push(['hR' + h, 'hL' + h, wR[0] - wL[0], wR[1] - wL[1]]); }
  // ---- 頭 ----
  if (F.ear) H('ear', [F.ear[0] - 46, F.ear[1] - 60, F.ear[0] + 46, F.ear[1] + 60], moved(b => { const k = F.earK || 1; for (const c of [b.a, b.b]) c.scale(k, k); b.shape('30,-34 8,-46 -20,-38 -34,-10 -28,20 -8,42 16,44 34,20', S.m, { inkC: S.k, ink: 4 }).sh('22,-24 0,-32 -18,-18 -20,6 -6,22 8,20 4,4 14,-8', S.s, .9, .15).ln(['24,-22 4,-34 -16,-22', '-14,6 -2,-8 12,-6'], 2.8, S.c); }, F.ear[0], F.ear[1]));
  H('face', F.box || [-210, -270, 200, 215], b => { b.shape(F.shape, S.m, { ink: 5, inkC: S.k }); for (const [x, k] of [[-150, .5], [176, .3]]) b.soft(x, 50, 46, 130, S.s, k); b.soft(20, 190, 120, 34, S.s, .55); F.paint?.(b, S); if (F.blush !== 0) for (const [x, y, r] of F.cheeks) b.soft(x, y, r, r * .55, S.b, F.blush || .8); }, 1.15);
  if (F.under) H(...F.under);
  paint('beard');
  const E = F.eyes, near = { ...E, ...E.n }, far = { ...E, ...E.f }, EE = [near, far], eb = e => [e.x - e.w * 1.5 - 6, e.y - e.h * 1.75 - 6, e.x + e.w * 1.5 + 6, e.y + e.h * 1.3 + 8];
  for (const [n, e, o] of [['L', near, -1], ['R', far, 1]]) { H('ew' + n, eb(e), moved(eyeWhite(e, o), e.x, e.y), 1.4); H('ei' + n, [e.x - e.rx - 4, e.y - e.ry - 4, e.x + e.rx + 4, e.y + e.ry + 4], moved(eyeIris(e), e.x, e.y + (e.iy || 0)), 1.4); H('et' + n, eb(e), moved(eyeTop(e, o, S), e.x, e.y), 1.4); H('es' + n, eb(e), moved(eyeFar(e, o, S), e.x, e.y), .8); }
  const x0 = near.x - near.w * 1.4 - 8, x1 = far.x + far.w * 1.4 + 8, y0 = Math.min(near.y - near.h, far.y - far.h) - 8, y1 = Math.max(near.y + near.h, far.y + far.h) + 14; for (const [n, f] of [['eShut', eyeShut], ['eHappy', eyeHappy], ['eHurt', eyeHurt], ['eDizzy', eyeDizzy]]) H(n, [x0, y0, x1, y1], f(EE), 1.1);
  const m = F.mouth, mb = 34 * (m.q || 1) + 8, MO = m.kinds ? { ...MOUTH, ...m.kinds } : MOUTH, mq = m.box || [-mb, -28, mb, 40]; /* m.kinds：自己的嘴；m.box：嘴的範圍 */ for (const n in MOUTH) { if ((n === 'grin' && m.rest !== 'grin') || (n === 'grit' && !m.grit)) continue; H('m' + n, [m.x + mq[0], m.y + mq[1], m.x + mq[2], m.y + mq[3]], moved(MO[n](m), m.x, m.y), 1.3); }
  if (F.over) H(...F.over);
  const br = F.brow, bb = br.w * 1.6 + 6; H('brL', [near.x + (br.dx || 0) - bb, near.y + br.y - 22, near.x + (br.dx || 0) + bb, near.y + br.y + 28], moved(BROW[br.kind](br.c, br.w, -1), near.x + (br.dx || 0), near.y + br.y), 1.2); H('brR', [far.x - bb, far.y + br.y - 22, far.x + bb, far.y + br.y + 28], moved(BROW[br.kind](br.c, br.w * (br.fk || .8), 1), far.x, far.y + br.y), 1.2);
  paint('hairF'); paint('headTop'); const sw = F.sweat || [150, -110]; H('sweat', [sw[0] - 20, sw[1] - 30, sw[0] + 20, sw[1] + 24], moved(sweat, ...sw));
  // ---- 近的手 ----
  paint('chest'); if (P.held?.side === 'L') { const q = P.held.at === 'el' ? [B.shL[0], B.shL[1] + B.u + B.f * .45] : [wL[0], wL[1] + 34], [a0, b0, a1, b1] = P.held.box; add('held', [q[0] + a0, q[1] + b0, q[0] + a1, q[1] + b1], moved(P.held.draw, ...q)); P.held.p = q; }
  add('armL', shift(ab, ...B.shL), moved((arm.draw || armDraw)(arm, S), ...B.shL)); for (const h of hands) add('hL' + h, [wL[0] - 48 * hk, wL[1] - 18 * hk, wL[0] + 70 * hk, wL[1] + 98 * hk], moved(b => { HAND[h](P.glove || S)(b); b.b.clearRect(-20, -22, 40, 18); if (arm.cut) { b.cur = null; b.dot(0, -9, 21, (P.glove || S).m, { ry: 11, free: true }); } }, ...wL, hk), .95); // 手腕的線擦掉，跟手臂連在一起
  paint('over');
  for (const [n, use, dx, dy] of late) { const i = parts.findIndex(p => p.name === n), src = parts.find(p => p.name === use); parts[i] = { name: n, use, box: src.box, dx, dy, tint: 0 }; }

  // ---------- 骨架 ----------
  const bonesHead = { eyeL: ['head', ...hp(near.x, near.y)], eyeR: ['head', ...hp(far.x, far.y)], lookL: ['eyeL', ...hp(near.x, near.y)], lookR: ['eyeR', ...hp(far.x, far.y)], browL: ['head', ...hp(near.x, near.y + br.y)], browR: ['head', ...hp(far.x, far.y + br.y)], mouth: ['head', ...hp(m.x, m.y)] };
  const BONES = {
    root: [null, 500, 1500], hip: ['root', ...B.hip], torso: ['hip', B.hip[0], B.hip[1] - 60], head: ['torso', ...B.neck], ...bonesHead,
    shL: ['torso', ...B.shL], elL: ['shL', B.shL[0], B.shL[1] + B.u], haL: ['elL', ...wL], shR: ['torso', ...B.shR], elR: ['shR', B.shR[0], B.shR[1] + B.u], haR: ['elR', ...wR],
    legL: ['hip', ...B.legL], knL: ['legL', B.legL[0], B.legL[1] + B.t], ftL: ['knL', B.legL[0], B.legL[1] + B.t + B.s], legR: ['hip', ...B.legR], knR: ['legR', B.legR[0], B.legR[1] + B.t], ftR: ['knR', B.legR[0], B.legR[1] + B.t + B.s], skirt: ['hip', ...B.hip],
  };
  if (P.held) BONES.held = P.held.side === 'R' ? ['haR', wR[0], wR[1] + 34] : P.held.at === 'el' ? ['elL', ...P.held.p] : ['haL', wL[0], wL[1] + 34];
  for (const n in P.bones || {}) { const [par, x, y, h] = P.bones[n]; BONES[n] = [par, ...(h === 'head' ? hp(x, y) : [x, y])]; }
  const SKIN = { ear: 'head', face: 'head', sweat: 'head', eShut: 'head', eHappy: 'head', eHurt: 'head', eDizzy: 'head', brL: 'browL', brR: 'browR', held: 'held' };
  for (const s of ['L', 'R']) { const sh = B['sh' + s], lg = B['leg' + s]; Object.assign(SKIN, { ['arm' + s]: { b: ['sh' + s, 'el' + s], end: [sh[0], sh[1] + T], k: .5 }, ['leg' + s]: { b: ['leg' + s, 'kn' + s], end: [lg[0], lg[1] + B.t + B.s], k: .42 }, ['foot' + s]: 'ft' + s, ['ew' + s]: 'eye' + s, ['ei' + s]: 'look' + s, ['et' + s]: 'eye' + s, ['es' + s]: 'eye' + s }); for (const h of hands) SKIN['h' + s + h] = 'ha' + s; }
  SKIN.legF = SKIN.legL; SKIN.footF = 'ftL'; for (const n in MOUTH) SKIN['m' + n] = 'mouth';
  for (const p of parts) if (!(p.name in SKIN)) SKIN[p.name] = 'torso'; for (const l of ['hairB', 'hairF', 'headTop', 'beard']) for (const q of [].concat(P[l] ? (typeof P[l][0] === 'string' ? [P[l]] : P[l]) : [])) SKIN[q[0]] = 'head'; for (const q of [F.under, F.over]) if (q) SKIN[q[0]] = 'head';
  for (const [n, k] of Object.entries(P.rig || {})) SKIN[n] = k.h ? { ...k, end: hp(...k.end) } : k;
  // 袍子、裙子：下襬左右擺、有波浪
  const WARP = {}, sk = P.cloth; if (sk) { const { y0, y1, cx = 500 } = sk, len = y1 - y0; const f = (x, y, ch, A) => { const t = cl((y - y0) / len, 0, 1.1), s = (A.spr.skirt?.x || 0) * len, w = ch.wave || 0, ph = (ch.wph || 0) - x * .013, q = t * t; return [x + s * Math.pow(t, 1.5) + (x - cx) * t * (ch.spread || 0) + Math.sin(ph) * q * w * 11 + (ch.hem || 0) * q, y + Math.cos(ph * 1.3 + 1) * q * w * 7 - Math.abs(s) * q * .1]; }; for (const n of sk.parts) { WARP[n] = f; SKIN[n] = 'skirt'; } }
  const SPRING = { ...(sk ? { skirt: { w: 9, z: .32, g: .5, v: .00016, max: .36, wind: .012, shear: 1 } } : {}), ...P.spring }, h = P.H, hw = h * .62;
  return memo.set(id, { PARTS: parts, HIDE: parts.filter(p => /^(es|e[SH]|eDizzy|hR|hL|legF|footF|sweat)/.test(p.name) || (/^m[a-z]/.test(p.name) && p.name !== 'm' + (m.rest || 'smile'))).map(p => p.name).filter(n => !/^h[LR]rest$/.test(n)), K: .00121 * (P.tall || h) / h, FOOT: [500, 1500], H: h, W: P.W, VIEW: [Math.round(500 - hw - 90), Math.round(1500 - h - 260 - (P.reach || 0) * .4), Math.round(500 + hw + 90 + (P.reach || 0)), 1600], SCALE: P.scale || .7, AW: 1024, BONES, SKIN, WARP, SPRING, BLEND, pose: mkPose(P, B), show: mkShow(P, new Set(parts.map(p => p.name))) }).get(id);
}

const BLEND = { hurt: .05, attack: .07, down: .1, fall: .08, prone: .08, shock: .06, walk: .14, idle: .2 };
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };

// ---------- 動作（所有人共用） ----------
// 角度：0 是垂下來，負的往前（右）抬，正的往後（左）抬。P.rest = { L:[肩,肘,腕], R:[…] } 是這個人平常的手勢；P.style 是個性（老人步子小、小孩跳得高）
const mkPose = (P, B) => function pose(p, f, { anim, u, t, clock, small, blink, actor }) {
  const st = { step: 1, bob: 1, zip: 1, lean: 0, ...P.style }, br = Math.sin(clock * 2.1 * st.zip), R = P.rest, w = (n, v) => { p[n] = (p[n] || 0) + v; };
  Object.assign(p, { 'torso.sy': 1 + br * .007, 'torso.r': st.lean, 'head.y': -br * 2, 'head.r': Math.sin(clock * 1.05) * .014 - st.lean * .6, wave: .5, wph: clock * 1.6 });
  const arm = (s, sh, el, ha = 0, k = 1) => { const q = R[s], n = ['sh', 'el', 'ha'], v = [sh, el, ha]; n.forEach((a, i) => { p[a + s + '.r'] = L(p[a + s + '.r'] ?? q[i] ?? 0, v[i], k); }); };
  arm('L', ...R.L); arm('R', ...R.R); p['shL.r'] += br * .016; p['shR.r'] -= br * .014;
  f.far = small > .55; f.hL = P.hand?.L || 'rest'; f.hR = P.hand?.R || 'rest'; f.mouth = P.face.mouth.rest || 'smile'; let look = [0, 0], tilt = P.held?.up ? 0 : P.held?.tilt || 0, held = 0; // held=1：tilt 是絕對角度
  const e = 1 + small * .2; for (const n of ['eyeL', 'eyeR', 'mouth']) { p[n + '.sx'] = e; p[n + '.sy'] = e; } p['browL.sx'] = p['browR.sx'] = p['browL.sy'] = p['browR.sy'] = 1 + small * .25; p['head.sx'] = p['head.sy'] = 1 + small * .06;
  if (blink) f.eyes = 'shut';
  // 腿：大腿、膝蓋（正的往後彎）、腳掌（預設盡量踩平）；最後算骨盆高度，讓比較低的那隻腳剛好踩在地上
  const G = { L: [0, 0], R: [0, 0], lift: 0, sit: null }, leg = (s, a, k = 0, ft = null, lift = 0) => { G[s] = [a, k, ft, lift]; };
  const sp = st.stance ?? .08; leg('L', sp, .02); leg('R', -sp, .03);
  switch (anim) {
    case 'walk': case 'run': case 'panic': {
      const run = anim !== 'walk', a = u * TAU, len = (run ? .66 : .44) * st.step, s = Math.sin(a), one = (S, ph) => { const q = Math.sin(ph), c = Math.cos(ph); leg(S, -q * len - (run ? .12 : 0), Math.max(0, c) * (run ? 1.35 : .85) * (.5 + st.step * .5) + (run ? .25 : .08), q > .5 && c < .6 ? -.16 : null); };
      one('L', a); one('R', a + Math.PI); const b = Math.abs(Math.cos(a)); G.lift = b * (run ? 34 : 9) * st.bob; w('torso.r', (run ? .14 : .045) + s * .03); w('head.r', -(run ? .1 : .03) - s * .03 + Math.cos(a * 2) * .025); w('head.y', Math.cos(a * 2 - .9) * 4);
      p.wave = run ? 1.4 : 1; p.wph = -a + 1; p.hem = -s * (run ? 22 : 14) - 10; p.spread = run ? .1 : .05;
      const z = P.walkArms ?? 1, sw = (run ? .85 : .5) * z; if (P.held?.side !== 'L') arm('L', s * sw + (run ? .1 : .04), run ? -1.35 : -.3 - Math.max(0, -s) * .35, 0, z); else w('shL.r', s * .12); if (P.held?.side !== 'R') arm('R', -s * sw - .05, run ? -1.35 : -.3 - Math.max(0, s) * .35, 0, z); else { w('shR.r', -s * .16 - (run ? .2 : 0)); w('elR.r', Math.max(0, -s) * -.1); tilt += s * .14 - (run ? 1.1 : 0); }
      if (run) { f.brow = -3; f.browA = .1; f.mouth = 'open'; if (P.held?.side !== 'L') f.hL = 'fist'; f.hR = 'fist'; }
      if (anim === 'panic') { f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = true; const q = Math.sin(clock * 30) * .16; arm('L', 2.35 + q, .5); if (P.held?.side !== 'R') arm('R', -2.35 + q, -.4); else arm('R', -1.8 + q, -.3); f.hL = 'open'; if (P.held?.side !== 'R') f.hR = 'open'; w('torso.r', -.1); if (P.held?.side === 'R') tilt = -1.2; } break; }
    case 'attack': { // 往後拉 → 揮 → 收
      const k = seg(u, 0, 0, .3, -1, .5, 1, .68, 1.05, 1, .1), q = seg(u, 0, 0, .15, 1, .8, 1, 1, 0); w('torso.r', k * .2); w('hip.x', k * 32); w('head.r', -k * .1); arm('R', seg(u, 0, R.R[0], .3, -2.5, .5, -1.15, .7, -.9, 1, R.R[0]), seg(u, 0, R.R[1], .3, -.9, .5, -.1, .7, 0, 1, R.R[1]), 0, q); arm('L', seg(u, 0, R.L[0], .3, -.5, .5, .9, .8, .8, 1, R.L[0]), -.5, 0, q * .9); if (P.held?.side === 'R') held = 1; if (held) tilt = L(P.held.tilt || 0, seg(u, 0, 0, .3, -2.9, .5, -1.5, .75, -1.25, 1, P.held?.tilt || 0), q); f.hR = 'fist'; f.hL = P.held?.side === 'L' ? f.hL : 'fist';
      leg('L', .08 + Math.max(0, k) * .32, .06); leg('R', -.12 - Math.max(0, k) * .34, .22 * Math.max(0, k) + .04); f.browA = .24; f.brow = 5; f.mouth = u > .25 && u < .8 ? 'shout' : 'hurt'; break; }
    case 'cast': case 'sing': {
      const k = anim === 'sing' ? .8 + .2 * Math.sin(t * 5) : seg(u, 0, 0, .3, 1, .82, 1.02, 1, .3); if (P.held?.side === 'R') { arm('R', -2.05, -.35, 0, k); tilt = L(tilt, .12 + Math.sin(clock * 8) * .05, k); } else { arm('R', -1.9, -.5, 0, k); f.hR = 'open'; } if (P.held?.side !== 'L') { arm('L', anim === 'sing' ? -.75 : 1.5, anim === 'sing' ? -1.35 : .9, 0, k); f.hL = 'open'; }
      w('torso.y', -8 * k); w('torso.r', -.06 * k); w('head.r', -.08 * k + (anim === 'sing' ? Math.sin(t * 5) * .06 : 0)); G.lift = 0; p.wave = 1 + k; p.wph = clock * 8; p.spread = .06 * k; f.mouth = 'open'; f.brow = -4 * k; if (anim === 'sing') f.eyes = 'happy'; break; }
    case 'guard': { leg('L', .2, .34); leg('R', -.4, .5); w('torso.r', .1); w('head.r', -.1); arm('L', -.55, -1.7); if (P.held?.side === 'R') { arm('R', -.9, -.7); tilt = -.5; } else arm('R', -.8, -1.5); f.hL = f.hR = 'fist'; f.browA = .22; f.brow = 4; f.mouth = 'hurt'; w('hip.y', br * 2); break; }
    case 'point': case 'give': case 'shoot': {
      // 拿拐杖、木劍的人直接用它指
      if (P.held?.side === 'R' && anim !== 'give') { const k = anim === 'point' ? seg(t, 0, 0, .16, 1.08, .24, 1) : seg(u, 0, 0, .4, 1, .75, 1, 1, .2); arm('R', -1.25, -.2, 0, k); tilt = L(tilt, -1.72 + Math.sin(clock * 5) * .03, k); held = 1; arm('L', .45, -1.5, 0, k); f.hL = 'fist'; w('torso.r', .06 * k); w('hip.x', 10 * k); leg('R', -.05 - .16 * k, .06 * k); f.mouth = 'open'; f.brow = 2; f.browA = .16; break; }
      const k = anim === 'point' ? seg(t, 0, 0, .16, 1.08, .24, 1) : seg(u, 0, 0, .4, 1, .75, 1, 1, .2), give = anim === 'give'; const s = P.held?.side === 'R' ? 'L' : 'R'; arm(s, give ? -1.05 : -1.55, give ? -.45 : -.04, give ? -.3 : 0, k); f['h' + s] = give ? 'open' : 'point'; if (P.held?.side !== 'R' && !give && P.held?.side !== 'L') { arm('L', .42, -1.5, 0, k * .9); f.hL = 'fist'; }
      w('torso.r', .08 * k); w('hip.x', 14 * k); w('head.r', -.03 * k); leg('R', -.05 - .16 * k, .06 * k); leg('L', .05 + .12 * k, .04); f.mouth = 'open'; f.brow = -2; if (anim === 'point') f.browA = .1; break; }
    case 'hurt': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('torso.r', -.24 * k); w('head.r', -.16 * k); w('hip.x', -26 * k); arm('L', .9, -.6, 0, k); arm('R', -.7, -1.2, 0, k); leg('R', -.34 * k, .16 * k, .2 * k); leg('L', .16, .24 * k); f.hL = f.hR = 'open'; if (P.held?.side === 'R') f.hR = 'fist'; f.eyes = 'hurt'; f.mouth = 'hurt'; f.brow = 2; f.browA = -.22; tilt += -.5 * k; p.spread = .05; break; }
    case 'shock': { const k = seg(t, 0, 0, .07, 1.2, .16, 1); w('torso.y', -14 * k); w('head.y', -12 * k); w('torso.r', -.07 * k); arm('L', 1.15, .95, 0, k); if (P.held?.side === 'R') { arm('R', -1.0, -.9, 0, k); tilt = -.25 * k; } else { arm('R', -1.25, -.95, 0, k); f.hR = 'open'; } if (P.held?.side !== 'L') f.hL = 'open'; for (const n of ['eyeL', 'eyeR']) { p[n + '.sx'] *= 1.1; p[n + '.sy'] *= 1.16; } leg('L', .14, .05); leg('R', -.16, .05); f.brow = -13; f.browA = -.1; f.mouth = 'shout'; f.sweat = true; f.wide = !!P.face.eyes.lid; w('torso.x', Math.sin(clock * 38) * 3); break; }
    case 'jump': case 'fly': { const k = anim === 'fly' ? 1 : seg(u, 0, -.6, .3, 1, .75, 1, 1, -.3), h = Math.max(0, k), d = Math.max(0, -k); leg('L', .35 * h - .5 * d, .9 * h + .9 * d); leg('R', -.75 * h - .5 * d, 1.1 * h + .9 * d); G.lift = 0; arm('L', 2.1, .5, 0, h); arm('R', -2.1, -.4, 0, h); f.hL = f.hR = 'open'; if (P.held?.side === 'R') f.hR = 'fist'; p.spread = .12 * h; p.wave = 1.3; p.wph = clock * 7; tilt -= .4 * h; f.mouth = 'open'; f.brow = -5; if (anim === 'fly') { f.eyes = 'hurt'; f.mouth = 'shout'; } break; }
    case 'cheer': case 'happy': {
      const big = anim === 'cheer', c = clock * 6.2 * (st.zip * .5 + .5), b = Math.abs(Math.sin(c)), k = big ? 1 : .6; G.lift = b * (big ? 34 : 14) * st.bob; const d = (1 - b) * .3 * k; leg('L', .1 - d, d * 2); leg('R', -.12 - d, d * 2);
      if (big) { arm('L', 2.45 + Math.sin(c * 2) * .16, .35); arm('R', -2.4 - Math.sin(c * 2) * .16, -.3); f.hL = 'open'; f.hR = P.held?.side === 'R' ? 'fist' : 'open'; tilt = P.held?.side === 'R' ? .25 : tilt; } else { arm('L', -.35, -1.75 - Math.sin(c * 2) * .1, 0, P.held?.side === 'L' ? 0 : 1); arm('R', -.55, -1.5 - Math.sin(c * 2) * .1, 0, P.held?.side === 'R' ? 0 : 1); f.hL = 'fist'; f.hR = 'fist'; }
      if (P.held?.side === 'L' && !big) f.hL = P.hand?.L || 'fist'; w('head.r', Math.sin(c) * .07); w('torso.r', Math.sin(c) * .025); p.wave = 1.4; p.wph = clock * 7; p.spread = .05; f.eyes = 'happy'; f.mouth = big || P.face.mouth.rest === 'grin' ? 'open' : 'open'; f.brow = -6; break; }
    case 'sit': case 'rest': { // 坐在地上，膝蓋立起來
      const tired = anim === 'rest'; leg('L', -2.5, 2.42, 0); leg('R', -2.32, 2.28, 0); G.sit = 'L'; w('torso.r', tired ? .12 : -.1); w('head.r', tired ? .16 : .06); arm('L', tired ? -.7 : .45, tired ? -.5 : -.1); arm('R', -.75, -.3); f.sit = true; p['skirt.sy'] = P.cloth?.sit || .5; p.spread = .3; p.wave = .2; tilt = P.held?.side === 'R' ? -.5 : tilt; if (tired) { f.eyes = 'shut'; f.mouth = 'hurt'; f.sweat = true; w('torso.y', br * 4); } break; }
    case 'kneel': { leg('L', .12, 1.5, .5); leg('R', -1.72, 1.72, 0); G.sit = 'R'; w('torso.r', .16); w('head.r', .1); w('hip.x', -10); if (P.held?.side !== 'L') arm('L', -.55, -.6); arm('R', -.7, -.9); f.sit = !!P.cloth; p['skirt.sy'] = P.cloth ? .66 : 1; p.spread = .2; p.wave = .2; tilt = P.held?.side === 'R' ? -.1 : tilt; f.eyes = 'shut'; f.mouth = 'hurt'; f.browA = -.2; f.sweat = true; w('torso.y', br * 5); break; }
    case 'pull': { const k = Math.sin(u * TAU); w('torso.r', -.26 - k * .06); w('hip.x', -24 - k * 8); leg('L', -.1, .5); leg('R', -.62, .32, .12); arm('L', -1.1 + k * .06, -.5 - k * .2); arm('R', -1.0 + k * .06, -.4 - k * .2); f.hL = f.hR = 'fist'; f.eyes = 'hurt'; f.mouth = 'hurt'; f.browA = .22; break; }
    case 'sad': { w('head.r', .16); w('head.y', 10); w('torso.r', .08); w('torso.y', 5); if (P.held?.side !== 'L') arm('L', .02, -.12); if (P.held?.side !== 'R') arm('R', -.12, -.1); f.eyes = 'shut'; f.mouth = 'hurt'; f.browA = -.3; f.brow = -3; f.hL = P.held?.side === 'L' ? f.hL : 'rest'; break; }
    case 'down': case 'prone': case 'fall': { // 往後倒
      const k = sm(Math.min(1, t / .34)), z = t > .34 ? Math.exp(-(t - .34) * 9) * Math.sin((t - .34) * 26) * .05 : 0; w('root.r', -1.46 * k + z); w('root.x', P.H * .42 * k); w('root.y', -B.back * k - Math.sin(k * Math.PI) * 50); G.lift = 0; leg('L', -.12 * k, .3 * k, 0); leg('R', -.34 * k, .5 * k, 0); w('head.r', -.06 * k); w('head.x', -10 * k); arm('L', .5, .3, 0, k); arm('R', -.12, -.06, 0, k); f.hL = f.hR = 'open'; if (P.held) { held = 1; tilt = L(P.held.tilt || 0, P.held.side === 'R' ? (P.held.box[3] - P.held.box[1] > 400 ? .06 : 1.2) : 1.4, k); if (P.held.side === 'R') f.hR = 'fist'; } p.wave = .2; f.eyes = 'dizzy'; f.mouth = 'faint'; f.browA = -.24; f.down = true; break; }
    default: { // 站著：每個人有自己的小動作
      P.idle?.({ p, f, w, arm, leg, clock, seg, look: v => { look = v; } });
      const c = (clock * .11) % 1, q = seg(c, 0, 0, .1, 0, .13, 1, .24, 1, .27, 0, .55, 0, .58, -1, .66, -1, .69, 0, 1, 0); if (!look[0]) look = [q * (P.look || 5), 0]; w('head.r', q * .015); }
  }
  // 骨盆高度：兩隻腳踝比較低的那隻踩到地
  const low = s => { const [a, k, , l] = G[s]; return B.t * Math.cos(a) + B.s * Math.cos(a + k) - (l || 0) + (B['leg' + s][1] - B.legL[1]); }, full = B.t + B.s; let dy = full - Math.max(low('L'), low('R')); if (G.sit) { dy = full - low(G.sit); if (P.cloth) dy = 1494 - B.hip[1] - (P.cloth.y1 - B.hip[1]) * p['skirt.sy']; } w('hip.y', dy - G.lift);
  for (const s of ['L', 'R']) { const [a, k, ft] = G[s]; p['leg' + s + '.r'] = a; p['kn' + s + '.r'] = k; const flat = -(a + k), lifted = cl((dy - (full - low(s))) / -40, 0, 1); p['ft' + s + '.r'] = ft != null ? flat + ft : flat * (1 - .62 * lifted); }
  // 手上的東西不跟著手轉：拐杖、籃子保持直立，tilt 是要歪多少；up：往上拿的東西（木劍），平常的角度是 held.tilt
  if (P.held) { const s = P.held.side, sum = (p['torso.r'] || 0) + (p['hip.r'] || 0) + p['sh' + s + '.r'] + p['el' + s + '.r'] + (P.held.at === 'el' ? 0 : p['ha' + s + '.r']); p['held.r'] = -sum + (P.held.up && !held ? P.held.tilt + tilt * .4 : tilt); }
  P.after?.({ p, f, w, anim, clock, t, u, actor, B, P });
  p['lookL.x'] = look[0]; p['lookR.x'] = look[0] * .8; p['lookL.y'] = p['lookR.y'] = look[1];
  w('browL.y', f.brow); w('browR.y', f.brow); w('browL.r', f.browA); w('browR.r', -f.browA);
};
const cap = s => s[0].toUpperCase() + s.slice(1);
const mkShow = (P, has) => f => {
  const h = {}, on = n => { h[n] = 0; }; for (const n of has) if (/^(e[wits][LR]|e[SHD][a-z]+|m(smile|grin|grit|open|shout|hurt|faint)|h[LR](rest|fist|point|open)|sweat|legF|footF)$/.test(n)) h[n] = 1;
  if (f.eyes === 'open') for (const s of ['L', 'R']) { if (f.wide) { on('ew' + s); on('ei' + s); } else if (f.far) on('es' + s); else { on('ew' + s); on('ei' + s); on('et' + s); } } else on('e' + cap(f.eyes));
  on('m' + (has.has('m' + f.mouth) ? f.mouth : 'smile')); on('hL' + f.hL); on('hR' + f.hR); if (f.sweat) on('sweat');
  // 坐下時近的那隻腳畫在身體前面；穿長袍的人把腿收進袍子裡
  if (f.sit) { if (P.cloth) h.legL = h.legR = h.footL = h.footR = 1; else { on('legF'); on('footF'); h.legL = h.footL = 1; } }
  P.hide?.(h, f); return h;
};
export { INK, mix, P2 };
