// 主角的共用部分：把「量好的外形」（story-*-art.js）畫進圖集，還有站立、走路、打鬥的動作。
// 每位主角的外形、臉、頭髮、衣服、武器都是照自己的立繪一個一個量的，這裡只有畫法和骨架。
import { parse } from './story-paint.js';

// ---------- 座標解碼：第一點是絕對座標（1/4 px），後面每兩個字是一步 ----------
const CH = {}; { let k = 0; for (let i = 35; i < 127; i++) if (!'"\'\\`'.includes(String.fromCharCode(i))) CH[String.fromCharCode(i)] = k++; } const MID = Object.keys(CH).length >> 1;
export function decode(s) { return s ? s.split('  ').map(t => { const i = t.indexOf(' '), [x0, y0] = t.slice(0, i).split(',').map(Number), p = [{ x: x0 / 4, y: y0 / 4 }]; let x = x0, y = y0; for (let j = i + 1; j < t.length; j += 2) { x += CH[t[j]] - MID; y += CH[t[j + 1]] - MID; p.push({ x: x / 4, y: y / 4 }); } return p; }) : []; }
const trace = (c, P) => { c.beginPath(); for (const p of P) { const n = p.length, a = p[n - 1], b = p[0]; c.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); for (let i = 0; i < n; i++) { const q = p[(i + 1) % n], o = p[i]; Math.hypot(q.x - o.x, q.y - o.y) > 14 ? (c.lineTo(o.x, o.y), c.lineTo((o.x + q.x) / 2, (o.y + q.y) / 2)) : c.quadraticCurveTo(o.x, o.y, (o.x + q.x) / 2, (o.y + q.y) / 2); } c.closePath(); } };
// 一個零件：底色 → 一塊塊顏色 → 線稿
export const art = d => b => {
  const S = decode(d.s), { a, b: k } = b; a.save(); trace(a, S); a.fillStyle = a.strokeStyle = d.f; a.lineWidth = .8; a.fill('evenodd'); a.stroke(); a.clip('evenodd');
  for (const [h, s] of d.c) { trace(a, decode(s)); a.fillStyle = a.strokeStyle = h; a.lineWidth = .7; a.fill('evenodd'); a.stroke(); } a.restore();
  k.save(); k.globalCompositeOperation = 'destination-out'; trace(k, S); k.fillStyle = '#000'; k.fill('evenodd'); k.restore(); k.save(); trace(k, decode(d.i[1])); k.fillStyle = d.i[0]; k.fill('evenodd'); k.restore(); b.cur = null;
};

// ---------- 畫表情（閉眼、笑眼、痛、暈、其他嘴型）：位置、大小、傾斜照每張臉自己的眼睛 ----------
const at = (x, y, w, h, r) => (u, v) => { const X = u * w, Y = v * h, c = Math.cos(r), s = Math.sin(r); return `${(x + X * c - Y * s).toFixed(1)},${(y + X * s + Y * c).toFixed(1)}`; };
const J = (q, L) => L.map(([u, v, e]) => q(u, v) + (e ? '!' : '')).join(' ');
export function faces({ L, R, M, lash = '#3d241b', lid = '#b9623f', in: inn = '#8a3230', tongue = '#f0907c', tooth = 1 }) {
  const l = at(...L), r = at(...R), m = at(...M), wl = L[2], wr = R[2], o = { free: true }, two = (b, P, w, k = 1, opt = o) => b.ln(J(l, P), w * wl / 40, lash, opt).ln(J(r, P.map(([u, v, e]) => [u * k, v, e])), w * .92 * wl / 40, lash, opt), lids = b => b.ln(J(l, [[-.5, -.62], [0, -.78], [.55, -.6]]), 2.3, lid, o).ln(J(r, [[-.5, -.62], [0, -.76], [.5, -.62]]), 2.1, lid, o), Z = [Math.min(L[0] - wl, R[0] - wr) - 14, Math.min(L[1] - L[3], R[1] - R[3]) - 14, Math.max(L[0] + wl, R[0] + wr) + 14, Math.max(L[1] + L[3], R[1] + R[3]) + 14], mw = M[2], ZM = [M[0] - mw - 16, M[1] - mw - 16, M[0] + mw + 16, M[1] + mw * 1.2 + 16];
  const mouth = (P, up, lo) => b => { b.shape(J(m, P), inn, { ink: 3.8, inkC: '#5e251c' }).sh(J(m, lo), tongue, 1, 0); if (up && tooth) b.sh(J(m, up), '#fff3e0', 1, 0); };
  return {
    eyeShut: [Z, b => { two(b, [[-.95, -.1], [-.5, .26], [0, .38], [.5, .26], [.9, -.05]], 6.2); b.ln([J(l, [[-.8, .04], [-1.05, .2]]), J(l, [[-.45, .28], [-.62, .5]]), J(r, [[.78, .08], [1.05, .22]])], 3, lash, { free: true, taper: 3 }); lids(b); }],
    eyeHappy: [Z, b => { two(b, [[-.95, .34], [-.55, -.18], [0, -.38], [.55, -.16], [.95, .34]], 7.4); b.ln([J(l, [[-.9, .2], [-1.2, .02]]), J(r, [[.9, .2], [1.2, .02]])], 3.6, lash, { free: true, taper: 3 }); }],
    eyeHurt: [Z, b => { b.ln(J(l, [[-.8, -.5], [.1, -.12], [.8, .1, 1], [.1, .28], [-.75, .55]]), 6.6 * wl / 40, lash, { free: true, taper: 0 }).ln(J(r, [[.8, -.5], [-.1, -.12], [-.8, .1, 1], [-.1, .28], [.75, .55]]), 6 * wl / 40, lash, { free: true, taper: 0 }); }],
    eyeDizzy: [Z, b => { for (const [q, w] of [[l, 5], [r, 4.4]]) b.ln(J(q, Array.from({ length: 17 }, (_, i) => { const a = i * .78, k = .06 + i * .043; return [Math.cos(a) * k, Math.sin(a) * k]; })), w * wl / 40, lash, { free: true, taper: 0 }); }],
    mSmile: [ZM, b => b.ln(J(m, [[-.95, -.2], [-.5, .16], [0, .28], [.5, .14], [.95, -.24]]), 4.4, '#7a3324', { free: true, taper: 0 }).ln(J(m, [[-1.06, -.3], [-.88, -.12]]), 3.6, '#7a3324', o)],
    mGrit: [ZM, b => { b.shape(J(m, [[-.95, -.2, 1], [-.3, -.02], [.4, -.05], [1, -.34, 1], [.86, .3], [.3, .5], [-.4, .48], [-.86, .24]]), '#fff3e0', { ink: 3.8, inkC: '#5e251c' }).ln([J(m, [[-.9, .06], [-.2, .24], [.4, .2], [.95, -.02]]), J(m, [[-.4, 0], [-.38, .46]]), J(m, [[.18, 0], [.2, .48]]), J(m, [[.62, -.12], [.6, .4]])], 2.2, '#a5786a', { taper: 0 }); }],
    mShout: [ZM, mouth([[-.72, -.7], [0, -.82], [.76, -.76], [.98, -.1], [.62, .86], [-.06, 1.06], [-.66, .8], [-.92, -.04]], [[-.7, -.72], [0, -.84], [.78, -.78], [.76, -.5], [0, -.44], [-.72, -.42]], [[-.7, .72], [-.2, .3], [.4, .28], [.72, .66], [.2, 1.1], [-.3, 1.06]])],
    mTalk: [ZM, mouth([[-.62, -.22, 1], [0, -.08], [.66, -.26, 1], [.5, .34], [.02, .56], [-.46, .34]], 0, [[-.4, .36], [0, .14], [.44, .3], [.1, .62], [-.3, .56]])],
    mHurt: [ZM, b => b.ln(J(m, [[-.8, .2], [-.5, -.06], [-.2, .2], [.1, -.06], [.4, .18], [.8, -.06]]), 4.4, '#7a3324', { free: true, taper: 0 })],
    mFaint: [ZM, mouth([[-.36, -.1], [0, -.24], [.38, -.12], [.42, .3], [0, .5], [-.38, .32]], 0, [[-.3, .3], [0, .14], [.32, .28], [0, .56]])],
    sweat: [[R[0] + wr - 8, R[1] - 84, R[0] + wr + 40, R[1] - 16], b => { const x = R[0] + wr + 14, y = R[1] - 78; b.shape(`${x},${y} ${x + 13},${y + 25} ${x + 10},${y + 41} ${x},${y + 46} ${x - 11},${y + 40} ${x - 11},${y + 25}`, '#a8d3ee', { ink: 3, inkC: '#3e4f78' }).sh(`${x - 5},${y + 20} ${x},${y + 14} ${x},${y + 34} ${x - 6},${y + 35}`, '#ffffff', .9, 0); }],
  };
}
export const FACE_ALT = ['eyeShut', 'eyeHappy', 'eyeHurt', 'eyeDizzy', 'mSmile', 'mGrit', 'mShout', 'mTalk', 'mHurt', 'mFaint', 'sweat'];

// ---------- 動作 ----------
const TAU = Math.PI * 2, L = (a, b, k) => a + (b - a) * k, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ss = sm;
const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };
export const BLEND = { hurt: .05, attack: .07, down: .1, fall: .08, shock: .06, walk: .14, idle: .2 };
// R：這一位的關節。hip/knee/ankle（左右腳）、armL／armR＝[肩, 肘, 腕]（原圖座標）、fit：各動作的微調
export function poser(R) {
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const leg = s => { const [h, k, a] = R[s]; return { h, k, a, l1: dist(h, k), l2: dist(k, a), a1: ang(h, k), a2: ang(k, a) }; }, G = { L: leg('legL'), R: leg('legR') }, U = { u: ang(R.armL[0], R.armL[1]), f: ang(R.armL[1], R.armL[2]) }, V = { u: ang(R.armR[0], R.armR[1]), f: ang(R.armR[1], R.armR[2]) };
  return function pose(p, f, { anim, u, t, clock, small, blink }) {
    const br = Math.sin(clock * 2.1), w = (n, v) => { p[n] = (p[n] || 0) + v; }, foot = { L: [0, 0, 0], R: [0, 0, 0] }; let W = 0, wk = 0, up = 0; // W：武器的角度（0＝照原圖、刀尖朝下；-1.57 朝前；-3.14 朝上），wk：多聽 W 的話
    Object.assign(p, { 'torso.sy': 1 + br * .006, 'head.y': -br * 2, 'head.r': Math.sin(clock * 1.05) * .012, 'shR.r': -br * .008, 'elL.r': br * .008, wave: .35, wph: clock * 1.6 }); f.mouth = 'rest';
    const e = 1 + small * (R.farEye ?? .2); for (const n of ['eyeL', 'eyeR', 'mouth']) { p[n + '.sx'] = e; p[n + '.sy'] = e; } p['head.sx'] = p['head.sy'] = 1 + small * .05; if (blink) f.eyes = 'shut';
    // 左手：上臂、前臂要指到的角度（0 朝右、1.57 朝下），k 是多少；arm(…, 0) 就是原圖插腰
    const armL = (a, b, k = 1) => { const da = (a - U.u) * k, db = (b - U.f) * k; p['shL.r'] = (p['shL.r'] || 0) + da; p['elL.r'] = (p['elL.r'] || 0) + db - da; }, armR = (a, b, k = 1) => { const da = (a - V.u) * k, db = (b - V.f) * k; p['shR.r'] = (p['shR.r'] || 0) + da; p['elR.r'] = (p['elR.r'] || 0) + db - da; }, wpn = (a, k = 1) => { W = a; wk = k; }, raise = (bend = .6) => { up = 1; W = bend; }; // raise：正握（拇指和食指靠護手、劍往上或往前），bend：手腕往前壓多少，0＝劍跟前臂垂直
    switch (anim) {
      case 'walk': case 'run': case 'panic': {
        const run = anim !== 'walk', a = u * TAU, len = (run ? 165 : 122) * (R.stride || 1), lift = run ? 110 : 62, s = Math.sin(a), b = Math.abs(Math.cos(a)); f.side = true; const st = ph => { const S = Math.sin(ph), C = Math.cos(ph); return [S * len, -Math.max(0, C) * lift, -S * .1 + Math.max(0, C) * (run ? .75 : .4)]; };
        const mid = (G.L.h[0] + G.R.h[0]) / 2; foot.R = st(a + Math.PI); foot.W = st(a); foot.R[0] += mid - G.R.a[0] + 24; foot.W[0] += mid - G.R.a[0] - 24; w('hip.y', (run ? 34 : 16) - b * (run ? 40 : 22)); w('hip.r', run ? .06 : .02); w('torso.r', (run ? .1 : .03) + s * .03); w('head.r', -(run ? .1 : .03) - s * .02 + Math.cos(a * 2) * .02); w('head.y', Math.cos(a * 2 - .9) * 4);
        p.wave = run ? 1.4 : .9; p.wph = -a + 1; p.hem = -s * (run ? 22 : 12); p.spread = run ? .06 : .02; p.lift = run ? .1 : .03;
        if (run) armL(1.75 + s * .75, 1.0 + s * .9); else armL(1.75 + s * .42, 1.35 + s * .5); if (run) { armR(1.75 - s * .28, .25 - s * .25); raise(.55); } else { armR(1.36 - s * .1, .1 - s * .1); w('hand.y', -12); wpn(-.16 + s * .05); }
        if (run) { f.brow = -2; f.mouth = 'talk'; } if (anim === 'panic') { f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = true; p['shL.r'] = p['elL.r'] = 0; armL(4.1 + Math.sin(clock * 30) * .15, 4.9); } break; }
      case 'attack': { const k = seg(u, 0, 0, .3, -1, .5, 1, .7, 1.05, 1, .1), d = R.hit || {}; w('torso.r', k * .16); w('hip.x', k * 40); w('hip.y', Math.abs(k) * 26); w('hip.r', k * .05); w('head.r', -k * .09); foot.R[0] = Math.max(0, k) * 70; foot.L[0] = -Math.abs(k) * 26;
        armR(seg(u, 0, .9, .3, -.72, .5, .5, .7, .8, 1, 1.0), seg(u, 0, -.2, .3, -1.12, .5, .45, .7, .8, 1, -.1)); raise(seg(u, 0, .5, .3, .3, .5, .75, .7, .75, 1, .5)); armL(2.1, 1.7, seg(u, 0, 0, .34, 0, .52, 1, .78, 1, 1, 0)); f.browA = .1; f.brow = 3; f.mouth = u > .22 && u < .8 ? 'shout' : 'rest'; p.spread = .05; break; }
      case 'cast': case 'sing': { const k = anim === 'sing' ? .75 + .25 * Math.sin(u * TAU) : seg(u, 0, 0, .35, 1, .8, 1.05, 1, .5); armR(L(.7, -.5, k), L(-.1, -.72, k)); raise(.68 + Math.sin(clock * 9) * .03); armL(L(U.u, 2.9, k), L(U.f, 3.7, k)); w('torso.y', -10 * k); w('torso.r', -.04 * k); w('head.r', -.06 * k); p.wave = 1 + k; p.wph = clock * 9; p.lift = .05 * k; f.mouth = 'talk'; f.brow = -4 * k; if (anim === 'sing') f.eyes = 'happy'; break; }
      case 'guard': w('hip.y', 36 + br * 4); w('hip.x', -8); w('torso.r', .06); w('head.r', -.07); foot.R[0] = 46; foot.L[0] = -22; armR(.95, -.3 + br * .02); raise(.62); armL(1.95, .75 + br * .02); f.browA = .06; f.brow = 3; break;
      case 'shoot': case 'give': case 'point': { const k = anim === 'point' ? seg(t, 0, 0, .16, 1) : seg(u, 0, 0, .4, 1, .75, 1, 1, .1); if (anim === 'give') { armL(L(U.u, 1.05, k), L(U.f, .1, k)); w('torso.r', .07 * k); w('hip.x', 14 * k); } else { armR(L(.9, .3, k), L(.1, .1, k)); raise(.75); w('torso.r', .06 * k); w('hip.x', 12 * k); } w('head.r', -.03 * k); f.mouth = 'talk'; f.brow = -2; break; }
      case 'hurt': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('torso.r', -.17 * k); w('head.r', -.12 * k); w('hip.x', -30 * k); w('hip.y', 26 * k); foot.R[0] = 24 * k; foot.L[0] = -40 * k; armL(2.5, 1.7, k); armR(1.0, -.5, k); wpn(-.5, k); f.eyes = 'hurt'; f.mouth = 'grit'; f.brow = 2; f.browA = -.16; break; }
      case 'shock': { const k = seg(t, 0, 0, .07, 1.2, .16, 1); w('torso.y', -14 * k); w('head.y', -9 * k); armL(2.7, 3.9, k); armR(.95, -.2, k); wpn(-.3, k); for (const n of ['eyeL', 'eyeR']) { p[n + '.sx'] *= 1.1; p[n + '.sy'] *= 1.14; } f.brow = -9; f.browA = -.25; f.mouth = 'shout'; f.sweat = true; w('torso.x', Math.sin(clock * 38) * 3); break; }
      case 'jump': case 'fly': { const k = anim === 'fly' ? 1 : seg(u, 0, -.6, .3, 1, .75, 1, 1, -.3), h = Math.max(0, k); w('hip.y', -k * 26 + (k < 0 ? 20 : 0)); foot.L = [-34 * h, -70 * h, .5 * h]; foot.R = [30 * h, -120 * h, .25 * h]; armL(3.3, 4.2, h); armR(L(.8, .0, h), L(-.1, -.5, h)); raise(.6); p.lift = .1 * h; p.wave = 1.2; p.wph = clock * 7; f.mouth = 'shout'; f.brow = -4; if (anim === 'fly') f.eyes = 'hurt'; break; }
      case 'cheer': case 'happy': { const b = Math.abs(Math.sin(clock * 6.2)), k = anim === 'cheer' ? 1 : .6; w('hip.y', -b * 50 * k + 18); foot.L = [0, -Math.max(0, b - .35) * 66 * k, .2 * b]; foot.R = [10, -Math.max(0, b - .35) * 66 * k, .2 * b]; armR(L(.7, -.55, k), L(-.1, -.78, k) + Math.sin(clock * 6.2) * .08); raise(.66); if (anim === 'cheer') armL(3.75, 4.6 + Math.sin(clock * 12.4) * .12); w('head.r', Math.sin(clock * 6.2) * .05); p.wave = 1.2; p.wph = clock * 7; p.lift = .06 * b; f.eyes = 'happy'; f.mouth = 'rest'; f.brow = -5; break; }
      case 'sit': case 'rest': case 'kneel': { const tired = anim !== 'sit', D = R.sit ?? 330; w('hip.y', D + (tired ? br * 4 : 0)); f.sit = true; foot.L = [70, 0, 0]; foot.R = [150, 0, 0]; w('torso.r', tired ? .12 : -.02); w('head.r', tired ? .1 : 0); armR(1.0, .1); wpn(tired ? -.25 : -.2); w('hand.y', 0); p.spread = .34; p.squash = .3; if (tired) { f.eyes = 'shut'; f.mouth = 'hurt'; f.sweat = true; } break; }
      case 'pull': { const k = Math.sin(u * TAU); w('torso.r', -.2 - k * .05); w('hip.x', -24 - k * 8); w('hip.y', 34); foot.R[0] = 60; foot.L[0] = -40; armR(.7, .1); raise(.6); armL(.9, .3); f.eyes = 'hurt'; f.mouth = 'grit'; break; }
      case 'sad': w('head.r', .1); w('head.y', 8); w('torso.r', .04); armL(1.75, 1.35); f.eyes = 'shut'; f.mouth = 'hurt'; f.browA = -.3; f.brow = -3; break;
      case 'down': case 'prone': case 'fall': { const k = sm(Math.min(1, t / .34)), z = t > .34 ? Math.exp(-(t - .34) * 9) * Math.sin((t - .34) * 26) * .05 : 0; w('root.r', -1.44 * k + z); w('root.x', 600 * k); w('root.y', (R.lie ?? -250) * k - Math.sin(k * Math.PI) * 60); w('head.r', -.1 * k); armL(2.35, 2.0, k); armR(1.0, .6, k); wpn(-.55, k); foot.R = [30 * k, -20 * k, -.1 * k]; f.eyes = 'dizzy'; f.mouth = 'faint'; f.browA = -.2; break; }
    }
    // 腳踩在地上：髖動了就彎膝蓋（往前彎）
    const hx = p['hip.x'] || 0, hy = p['hip.y'] || 0; for (const s of ['L', 'R', 'W']) { const g = G[s === 'W' ? 'R' : s], o = foot[s]; if (!o) continue; const dx = s === 'W' ? 0 : 0, h = [g.h[0] + hx + (f.side ? (G.L.h[0] + G.R.h[0]) / 2 - g.h[0] + (s === 'W' ? -26 : 26) : 0) + dx, g.h[1] + hy], a = [g.a[0] + o[0], g.a[1] + o[1]]; let d = Math.hypot(a[0] - h[0], a[1] - h[1]); const M = (g.l1 + g.l2) * .9995; if (d > M) d = M; const A = Math.atan2(a[1] - h[1], a[0] - h[0]), rest = dist(g.h, g.a), bend = Math.acos(cl((g.l1 * g.l1 + d * d - g.l2 * g.l2) / (2 * g.l1 * d), -1, 1)), rb = Math.acos(cl((g.l1 * g.l1 + rest * rest - g.l2 * g.l2) / (2 * g.l1 * rest), -1, 1)), A0 = ang(g.h, g.a), sg = Math.sign(Math.sin(A0 - g.a1)) || 1;
      // 站直時照原圖；彎的時候膝蓋朝前（或朝外）
      const side = f.side || f.sit || s === 'R' ? 1 : -1, kq = sm((bend - rb) / .25), q = L(sg * rb, side * bend, Math.max(kq, f.side ? 1 : 0)), th = A - q, kx = h[0] + Math.cos(th) * g.l1, ky = h[1] + Math.sin(th) * g.l1, sh = Math.atan2(a[1] - ky, a[0] - kx), n = s;
      p['th' + n + '.x'] = h[0] - g.h[0]; p['th' + n + '.y'] = h[1] - g.h[1]; p['th' + n + '.r'] = th - g.a1; p['kn' + n + '.r'] = sh - g.a2 - (th - g.a1); p['ft' + n + '.r'] = o[2] - (sh - g.a2) * (R.ankle ?? .85); }
    // 武器：手腕分一部分角度，其他由武器自己轉
    const arm = (p['hip.r'] || 0) + (p['torso.r'] || 0) + (p['shR.r'] || 0) + (p['elR.r'] || 0), rel = (W - arm) * (wk || (Math.abs(arm) > .02 ? 1 : 0)); if (up && !R.pole) { p['hand.r'] = W; p['weapon.r'] = -Math.PI; p['weapon.y'] = R.choke ?? 34; } else { p['hand.r'] = (p['hand.r'] || 0) + cl(rel * .4, -(R.wrist ?? .55), R.wrist ?? .55); p['weapon.r'] = rel - p['hand.r']; } f.palm = Math.sin(U.f + (p['hip.r'] || 0) + (p['torso.r'] || 0) + (p['shL.r'] || 0) + (p['elL.r'] || 0)) < -.12; p['haL.r'] = (R.wristL ?? .42) * cl((Math.abs(p['shL.r'] || 0) + Math.abs(p['elL.r'] || 0)) / .5, 0, 1); // 右手舉高時看到的是手心 p['paul.r'] = -(p['shL.r'] || 0) * (R.paul ?? .55);
    w('browL.y', f.brow); w('browR.y', f.brow); w('browL.r', f.browA); w('browR.r', -f.browA); R.after?.(p, f, anim);
  };
}
// 裙子、下襬：左右擺、波浪、坐下時壓扁
export const cloth = (y0, y1, cx) => (x, y, ch, A) => { const t = Math.max(0, Math.min(1.1, (y - y0) / (y1 - y0))), s = (A.spr.skirt?.x || 0) * 300, q = t * t, wv = ch.wave || 0, ph = (ch.wph || 0) - x * .014; return [x + s * Math.pow(t, 1.4) + (x - cx) * t * (ch.spread || 0) + Math.sin(ph) * q * wv * 7 + (ch.hem || 0) * q, y - (y - y0) * ((ch.lift || 0) + (ch.squash || 0)) * Math.min(1, t * 1.5) + Math.cos(ph * 1.3 + 1) * q * wv * 5]; };
// 手心那面的拳頭：手腕在 (0,0)、往上舉、拇指在右（人物的右手，靠頭那邊）；at＝手腕在原圖的位置，dir＝前臂在原圖裡的方向
export const placed = (x, y, dir, k = 1) => { const r = dir + Math.PI / 2, c = Math.cos(r) * k, n = Math.sin(r) * k; return p => p.trim().split(/\s+/).map(t => { const e = t.endsWith('!') ? '!' : '', [u, v] = (e ? t.slice(0, -1) : t).split(',').map(Number); return `${(x + u * c - v * n).toFixed(1)},${(y + u * n + v * c).toFixed(1)}${e}`; }).join(' '); };
// 零件表＋哪些先藏起來
export function parts(D, order, F, o = {}) {
  const P = []; for (const [n, x = {}] of order.map(q => [].concat(q))) { if (n === 'FACES') { for (const k of FACE_ALT) P.push({ name: k, box: F[k][0], draw: F[k][1], tint: 0, s: 1.2 }); continue; } if (x.use) { P.push({ name: n, use: x.use, box: D[x.use].b, dx: x.dx || 0, dy: x.dy || 0, tint: 0 }); continue; } if (x.box) { P.push({ name: n, box: x.box, draw: x.draw, tint: 0, s: x.s || 1 }); continue; } P.push({ name: n, box: D[n].b, draw: art(D[n]), tint: x.tint || 0, s: x.s || 1 }); } void o; return P;
}
export function shower({ palm, L: legL = ['pantsL', 'bootL'], W: legW = ['pantsW', 'bootW'] } = {}) { return f => { const h = {}; for (const n of FACE_ALT) h[n] = 1; h.sweat = f.sweat ? 0 : 1; if (palm) { h[palm[0]] = f.palm ? 1 : 0; h[palm[1]] = f.palm ? 0 : 1; } h.eyeL = h.eyeR = f.eyes === 'open' ? 0 : 1; if (f.eyes !== 'open') h['eye' + f.eyes[0].toUpperCase() + f.eyes.slice(1)] = 0; h.mouth = f.mouth === 'rest' ? 0 : 1; if (f.mouth !== 'rest') h['m' + f.mouth[0].toUpperCase() + f.mouth.slice(1)] = 0; for (const n of legL) h[n] = f.side ? 1 : 0; for (const n of legW) h[n] = f.side ? 0 : 1; return h; }; }
void parse;
