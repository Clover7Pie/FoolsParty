// 鎮上的人和海盜共用的身體：站著時是原圖的樣子；做動作時兩手改用「動作手臂」（拿原圖裡垂著的那隻手臂當樣板，左右各一隻），手放到哪裡由程式反推手肘。
// 每個人的檔（story-miner.js …）只寫：關節、零件的前後、手怎麼拿東西、自己獨有的動作。人都面向右。
// 手的位置：以兩肩中間為 0，往右、往下為正，一個手臂長為 1。
import { rig, parts, mixS, art, softArm, palmFist, palmBox, backFist, gripBack, gripFront, gripBox, gripC, placed } from './story-ink.js';
export const PI = Math.PI, TAU = PI * 2, cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), L = (a, b, k) => a + (b - a) * k, sm = t => { t = cl(t); return t * t * (3 - 2 * t); };
export const seg = (u, ...k) => { for (let i = 0; i < k.length - 2; i += 2) if (u <= k[i + 2]) return L(k[i + 1], k[i + 3], sm((u - k[i]) / (k[i + 2] - k[i] || 1))); return k[k.length - 1]; };
export const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), wrap = r => Math.atan2(Math.sin(r), Math.cos(r));
// 把量好的零件搬到別的地方：from → to，轉 rot，flip＝左右翻
export const mv = (d, from, to, rot = 0, flip = 0) => { const c = Math.cos(rot), n = Math.sin(rot), q = ([x, y]) => { const u = (x - from[0]) * (flip ? -1 : 1), v = y - from[1]; return [to[0] + u * c - v * n, to[1] + u * n + v * c]; }, [x0, y0, x1, y1] = d.b, P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q), X = P.map(p => p[0]), Y = P.map(p => p[1]), f = art(d); return { box: [Math.floor(Math.min(...X)) - 4, Math.floor(Math.min(...Y)) - 4, Math.ceil(Math.max(...X)) + 4, Math.ceil(Math.max(...Y)) + 4], draw: b => { for (const c2 of [b.a, b.b]) { c2.save(); c2.translate(...to); c2.rotate(rot); c2.scale(flip ? -1 : 1, 1); c2.translate(-from[0], -from[1]); } f(b); b.cur = null; for (const c2 of [b.a, b.b]) c2.restore(); } }; };
const inv = (m, x, y) => { const d = m[0] * m[3] - m[1] * m[2], X = x - m[4], Y = y - m[5]; return [(m[3] * X - m[2] * Y) / d, (m[0] * Y - m[1] * X) / d]; }, ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], rotOf = m => Math.atan2(m[1], m[0]);
// 手腕放到 (x,y)；side 1／-1＝手肘在哪一側。回傳［肩, 肘］要轉多少
const reach = (J, x, y, side) => { const a = dist(J[0], J[1]), b = dist(J[1], J[2]), dx = x - J[0][0], dy = y - J[0][1], d = cl(Math.hypot(dx, dy), Math.abs(a - b) + 12, a + b - 2), q = Math.atan2(dy, dx), A = Math.acos(cl((a * a + d * d - b * b) / (2 * a * d), -1, 1)), B = Math.acos(cl((b * b + d * d - a * a) / (2 * b * d), -1, 1)), u = wrap(q + A * side - ang(J[0], J[1])), f = q - B * side - ang(J[1], J[2]); return [u, wrap(f - u)]; };
const near = r => { while (r < -PI) r += TAU; while (r > PI) r -= TAU; return r; }, cap = s => s[0].toUpperCase() + s.slice(1);
const ALT = ['eyeShut', 'eyeHappy', 'eyeHurt', 'eyeDizzy', 'mSmile', 'mGrit', 'mShout', 'mTalk', 'mHurt', 'mFaint', 'sweat'];
export const BLEND = { hurt: .05, attack: .08, down: .1, shock: .06, idle: .22, walk: .12, hammer: .1 };
/* c：D 外形　F 臉　foot hip tor head legL legR armL armR neckY　order 零件前後（字串或 [名字, 設定]；'ARMS' 是遠的動作手臂的位置）
   orig：{ A: 左手原圖的零件, B: 右手原圖的零件 }　arm：{ from:'L'|'R' 哪一隻當樣板, J:[肩,肘,腕], up:[零件…], own 手的零件, W 接縫寬 }　shA shB 動作手臂的肩
   hand：{ S 手的顏色, k 大小 }　held：{ part, by:'A'|'B', at:[握的地方], tip 原圖裡朝上那頭的方向, hang 掛著的東西 }　legs：{ y0:[左,右], s:… }　skin bones spring　acts：自己的動作 */
export function body(c) {
  const T = c.arm.make ? { ...c.arm, from: 'A', J: [c.shA, [c.shA[0] - 14, c.shA[1] + c.arm.len[0]], [c.shA[0] - 8, c.shA[1] + c.arm.len[0] + c.arm.len[1]]] } : c.arm, { D, hip: HIP, tor: TOR, legL, legR, armL, armR, held: HD } = c, S = c.hand.S, GK = c.hand.k, jl = [dist(T.J[0], T.J[1]), dist(T.J[1], T.J[2])], U = jl[0] + jl[1], C0 = [(c.shA[0] + c.shB[0]) / 2, (c.shA[1] + c.shB[1]) / 2];
  // 樣板手臂搬到兩邊
  const side = (id, sh) => { const flip = T.make ? id === 'B' : (T.from === 'L') === (id === 'B'), J = T.J.map(([x, y]) => [sh[0] + (x - T.J[0][0]) * (flip ? -1 : 1), sh[1] + y - T.J[0][1]]), dir = ang(J[1], J[2]), put = n => (flip ? mv(D[n], T.J[0], sh, 0, 1) : { use: n, dx: Math.round(sh[0] - T.J[0][0]), dy: Math.round(sh[1] - T.J[0][1]) }); return { id, sh, J, dir, flip, put, G: gripC(...J[2], dir, GK), gs: dir - 1.15 }; };
  const SD = { A: side('A', c.shA), B: side('B', c.shB) }, P = {}, wr = (a, f) => { const d = f(...a, S); if (!c.hand.bare) return d; const q = placed(...a); return b => { d(b); b.cur = null; { const g = b.b, P2 = q('-26,3 26,3 26,30 -26,30').split(' ').map(s => s.split(',').map(Number)); g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); P2.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = '#000'; g.fill(); g.restore(); } b.sh(q('-26,2 26,2 27,26 -27,26'), S.m, 1, 0); b.cur = null; }; }, /* 光手臂：把手腕那條線抹掉，跟前臂連成一條 */ by = HD?.by, Q = by && SD[by];
  for (const id of ['A', 'B']) {
    const s = SD[id], a = [...s.J[2], s.dir, GK]; if (T.make) { T.made = T.make(s.J, s.dir); T.up = T.made.map(q => q[0]); } P[id] = T.up.map((n, i) => [`up${id}${i}`, T.make ? T.made[i][1] : { ...s.put(n), s: 1.05 }]);
    P[id + 'h'] = [['own' + id, T.own ? { ...s.put(T.own), s: 1.15 } : { box: palmBox(...a), draw: wr(a, backFist), s: 1.15 }], ['fist' + id, { box: palmBox(...a), draw: wr(a, palmFist), s: 1.15 }], ['back' + id, { box: palmBox(...a), draw: wr(a, backFist), s: 1.15 }]]; P[id + 'b'] = [['gb' + id, { box: gripBox(...a), draw: wr(a, gripBack), s: 1.1 }]]; P[id + 'f'] = [['gf' + id, { box: gripBox(...a), draw: gripFront(...a, S), s: 1.15 }]];
    if (T.open) { const o = T.open, d0 = ang(o.wr, o.tip), fl = o.of !== id; P[id + 'h'].push(['open' + id, { ...mv(D[o.part], o.wr, s.J[2], fl ? s.dir - (PI - d0) : s.dir - d0, fl), s: 1.15 }]); }
  }
  const front = [...P.B.map(([n, o]) => [n + 'f', { use: o.use || n, dx: o.dx, dy: o.dy }]), ...P.A, ...(c.top || []), ...P.Ab, ...P.Bb, ...(HD ? [['heldG', { use: HD.part, dx: Math.round(Q.G[0] - HD.at[0]), dy: Math.round(Q.G[1] - HD.at[1]) }]] : []), ...P.Af, ...P.Bf, ...P.Ah, ...P.Bh, ...(HD ? [['heldF', { use: HD.part }]] : [])];
  const PARTS = parts(D, [...c.order.flatMap(o => (o === 'ARMS' ? P.B : [typeof o === 'string' ? [o] : o])), ...front], c.F, { sweat: c.sweat });
  if (c.sweat) PARTS.push(...parts({}, [['sweat', { box: c.sweat[0], draw: c.sweat[1], s: 1.2 }]], c.F));
  const TOP = (c.top || []).map(o => o[0]), EXTRA = front.map(o => o[0]).filter(n => !TOP.includes(n)).concat(P.B.map(o => o[0])), leg = (s, [, k], y0) => (x, y) => { const b = sm((y - (k[1] - 95)) / 190), a = sm((y - y0) / 70); return [['hip', 1 - a], ['th' + s, a * (1 - b)], ['kn' + s, a * b]].filter(q => q[1] > .01); }, skin = {};
  for (const id of ['A', 'B']) { const w = softArm('sh' + id, 'el' + id, SD[id].J, T.W || 100); T.up.forEach((n, i) => { const v = T.make ? T.made[i][2] + id : T.hard?.includes(n) ? 'el' + id : w; skin[`up${id}${i}`] = v; if (id === 'B') skin[`upB${i}f`] = v; }); for (const n of ['own', 'fist', 'back', 'gb', 'gf', 'open']) skin[n + id] = 'ha' + id; }
  const R = rig({
    foot: c.foot, hip: HIP, torso: TOR, head: c.head, legL, legR, armL, armR, eyes: c.eyes, neckY: c.neckY, hand: armR[2], weapon: armR[2], wpn: 'none',
    bones: { shA: ['torso', ...SD.A.J[0]], elA: ['shA', ...SD.A.J[1]], haA: ['elA', ...SD.A.J[2]], shB: ['torso', ...SD.B.J[0]], elB: ['shB', ...SD.B.J[1]], haB: ['elB', ...SD.B.J[2]], ...(HD ? { held: ['ha' + by, ...Q.G], heldF: ['root', ...HD.at], ho: [by === 'A' ? 'haL' : 'hand', ...HD.at] } : {}), ...c.bones },
    skin: { pantsL: leg('L', legL, c.legY[0]), pantsR: leg('R', legR, c.legY[1]), ...skin, ...(HD ? { heldG: 'held', heldF: 'heldF', [HD.part]: 'ho' } : {}), ...c.skin }, spring: c.spring || {},
  }), { BONES } = R;
  const MB = (p, n, M) => { const [, x, y] = BONES[n], r = p[n + '.r'] || 0, sx = p[n + '.sx'] ?? 1, sy = p[n + '.sy'] ?? 1, jx = x + (p[n + '.x'] || 0), jy = y + (p[n + '.y'] || 0), k = Math.cos(r), s = Math.sin(r), A = k * sx, B = s * sx, C = -s * sy, E = k * sy, X = jx - (A * x + C * y), Y = jy - (B * x + E * y), q = M || [1, 0, 0, 1, 0, 0]; return [q[0] * A + q[2] * B, q[1] * A + q[3] * B, q[0] * C + q[2] * E, q[1] * C + q[3] * E, q[0] * X + q[2] * Y + q[4], q[1] * X + q[3] * Y + q[5]]; };
  const other = by === 'A' ? 'B' : 'A', LG = { L: legL, R: legR }, up = c.tipUp ?? -PI / 2;

  function pose(p, f, { anim, u, t, clock, blink, actor }) {
    const w = (n, v) => { p[n] = (p[n] || 0) + v; }, S1 = (k, d = 0) => Math.sin(clock * k + d), br = S1(1.9), px = (actor?.px || 300) * (actor?.root?.scale?.y || 1), small = cl((230 - px) / 130);
    const G = { L: [legL[2][0], legL[2][1], 0], R: [legR[2][0], legR[2][1], 0] }, H = { A: null, B: null }, rest = { A: [0, 0, 0], B: [0, 0, 0] }, plant = { A: c.plant === 'A', B: c.plant === 'B' };
    // hand(哪隻, x, y, 手勢, {s 手肘側, hr 手腕, tip 東西朝上那頭的方向})；hold＝拿東西的手；free＝空的手
    const hand = (id, x, y, h, o = {}) => { H[id] = { x: C0[0] + x * U, y: C0[1] + y * U, h, s: y < -.1 ? (id === 'A' ? -1 : 1) : 1, hr: 0, ...o }; }, hold = (x, y, tip = up, o = {}) => { if (HD) hand(by, x, y, 'grip', { tip, ...o }); else hand(other === 'A' ? 'B' : 'A', x, y, 'fist', o); }, free = (x, y, h = 'fist', o = {}) => hand(other, x, y, h, o), crouch = d => w('hip.y', d);
    Object.assign(f, { eyes: 'open', mouth: 'rest', brow: 0, browA: 0, sweat: 0, no: 0, lay: null, frontB: 0, ground: 0, front: 0 }); if (blink) f.eyes = 'shut';
    Object.assign(p, { 'torso.sy': 1 + br * .006, 'head.y': -br * 2, 'head.r': S1(.9) * .012 }); const e = 1 + small * .2; for (const n of ['eyeL', 'eyeR', 'mouth']) p[n + '.sx'] = p[n + '.sy'] = e; p['browL.sx'] = p['browR.sx'] = p['browL.sy'] = p['browR.sy'] = 1 + small * .2;
    const X = { p, f, w, anim, u, t, clock, S1, br, G, H, rest, plant, hand, hold, free, crouch, U, by, other, up, legL, legR, walkTip: c.walkTip, wideX: c.wideX };
    if (!c.acts?.(X)) generic(X); c.after?.(X);
    // 腳踩在地上
    const hx = p['hip.x'] || 0, hy = p['hip.y'] || 0;
    for (const s of ['L', 'R']) { const J = LG[s], g = G[s], h = [J[0][0] + hx, J[0][1] + hy], l1 = dist(J[0], J[1]), l2 = dist(J[1], J[2]), a1 = ang(J[0], J[1]), a2 = ang(J[1], J[2]), d = cl(Math.hypot(g[0] - h[0], g[1] - h[1]), 60, (l1 + l2) * .9995), q = Math.atan2(g[1] - h[1], g[0] - h[0]), bend = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), th = q - bend, sh = Math.atan2(g[1] - h[1] - Math.sin(th) * l1, g[0] - h[0] - Math.cos(th) * l1), r1 = near(th - a1), r2 = near(sh - a2); p[`th${s}.x`] = hx; p[`th${s}.y`] = hy; p[`th${s}.r`] = r1; p[`kn${s}.r`] = r2 - r1; p[`ft${s}.r`] = g[2] - r2; }
    // 手
    const Mr = MB(p, 'root'), Mt = MB(p, 'torso', MB(p, 'hip', Mr)), tr = rotOf(Mt);
    if (HD && f.lay) { const [x, y] = inv(Mr, f.lay[0], f.lay[1]); p['heldF.x'] = x - HD.at[0]; p['heldF.y'] = y - HD.at[1]; p['heldF.r'] = f.lay[2] - rotOf(Mr); }
    for (const id of ['A', 'B']) {
      const o = H[id], O = id === 'A' ? ['shL', 'elL', 'haL', armL] : ['shR', 'elR', 'hand', armR];
      if (plant[id] && !o) { const a0 = O[3], q = inv(Mt, ...ap(Mr, a0[2][0] + rest[id][0], a0[2][1] + rest[id][1])), sd = Math.sign(wrap(ang(a0[0], a0[1]) - ang(a0[0], a0[2]))) || 1, [a, b] = reach(a0, q[0], q[1], sd); p[O[0] + '.r'] = a; p[O[1] + '.r'] = b; p[O[2] + '.r'] = -(tr - rotOf(Mr)) - a - b; } else { p[O[0] + '.r'] = rest[id][0]; p[O[1] + '.r'] = rest[id][1]; p[O[2] + '.r'] = rest[id][2]; }
      if (!o) { if (HD?.hang && by === id) p['ho.r'] = -(tr + rest[id][0] + rest[id][1] + rest[id][2]) + (p.swing || 0); continue; }
      if (o.join) continue; const s = SD[id], W1 = o.sp === 'r' ? ap(Mr, o.x, o.y) : ap(Mt, o.x, o.y), q = inv(Mt, ...W1), [a, b] = reach(s.J, q[0], q[1], o.s), arm = tr + a + b; p[`sh${id}.r`] = a; p[`el${id}.r`] = b;
      if (o.h === 'grip') { const k = id === by, d0 = k ? HD.tip : 0, tip = HD.hang ? HD.tip + tr * 0 + (p.swing || 0) : o.tip, d = wrap(tip - (s.gs + arm)), hr = cl(d, -.8, .8), d2 = Math.abs(d) > PI / 2 ? wrap(d + PI) : d, hr2 = cl(d2, -.8, .8); p[`ha${id}.r`] = hr2; if (k) p['held.r'] = wrap(tip - d0 - arm - hr2); void hr; } else p[`ha${id}.r`] = o.a != null ? wrap(o.a - arm) : o.hr || 0;
    }
    // 兩手一起握：另一隻手握在同一根柄上（離第一隻手多遠）
    const jn = H[other]?.join; if (jn && H[by]) { const Mh = MB(p, 'held', MB(p, 'ha' + by, MB(p, 'el' + by, MB(p, 'sh' + by, Mt)))), a = rotOf(Mh) + HD.tip, g = ap(Mh, ...Q.G), s = SD[other], ga = ang(s.J[2], s.G), gd = dist(s.J[2], s.G); let hd = a - s.gs; /* 手掌要轉到虎口朝著柄 */ const tx = g[0] + Math.cos(a) * jn * U, ty = g[1] + Math.sin(a) * jn * U; if (H[other].flip) hd += PI; const wx = tx - Math.cos(ga + hd) * gd, wy = ty - Math.sin(ga + hd) * gd, q = inv(Mt, wx, wy), [x, y] = reach(s.J, q[0], q[1], H[other].s); p[`sh${other}.r`] = x; p[`el${other}.r`] = y; p[`ha${other}.r`] = wrap(hd - tr - x - y); }
    f.H = { A: H.A?.h, B: H.B?.h }; w('browL.y', f.brow); w('browR.y', f.brow); w('browL.r', f.browA); w('browR.r', -f.browA);
  }
  function show(f) {
    const o = {}, on = n => { o[n] = 0; }, off = n => { o[n] = 1; }; for (const n of [...EXTRA, ...ALT, ...(c.hide || [])]) o[n] = 1;
    if (f.eyes !== 'open') { off('eyeL'); off('eyeR'); on('eye' + cap(f.eyes)); } if (f.mouth !== 'rest') { off('mouth'); on('m' + cap(f.mouth)); } if (f.sweat) on('sweat');
    for (const id of ['A', 'B']) { const h = f.H?.[id]; if (!h) continue; for (const n of c.orig[id]) off(n); T.up.forEach((_, i) => on(`up${id}${i}` + (id === 'B' && f.frontB ? 'f' : ''))); if (h === 'grip') { on('gb' + id); on('gf' + id); if (id === by) { off(HD.part); if (!f.no && !f.lay) on('heldG'); } } else if (h !== 'none') on(h + id); if (id === by && h !== 'grip') off(HD.part); }
    if (HD && f.lay) { off(HD.part); on('heldF'); } if (HD && f.no) off(HD.part); c.show?.(f, on, off); return o;
  }
  return { ...R, PARTS, pose, show, HIDE: [...EXTRA, ...ALT, ...(c.hide || [])], BLEND, WARP: {}, K: c.K, FOOT: c.foot, H: c.H, W: c.W, VIEW: c.VIEW };
}
// ---------- 大家都會的動作 ----------
function generic({ p, f, w, anim, u, t, clock, S1, G, H, rest, plant, hand, hold, free, crouch, up, other, by, legL, legR, walkTip, wideX }) {
  const swingB = (k, a = .1) => { if (by !== 'B' && !H.B) { rest.B[0] = S1(k) * a; rest.B[1] = S1(k, -.5) * a * .7; } if (by !== 'A' && !H.A && !plant.A) { rest.A[0] = S1(k, 1) * a; rest.A[1] = S1(k, .5) * a * .7; } };
  switch (anim) {
    case 'walk': case 'run': case 'panic': {
      const run = anim !== 'walk', a = clock * (anim === 'panic' ? 15 : run ? 12 : 8), k = run ? 130 : 84, h = run ? 80 : 46, b = Math.abs(Math.cos(a)), st = (q, x, y) => [x + Math.cos(q) * k, y - Math.max(0, Math.sin(q)) * h, Math.max(0, Math.sin(q)) * .3]; const m = (legL[2][0] + legR[2][0]) / 2; G.L = st(a, L(m, legL[2][0], .4), legL[2][1]); G.R = st(a + PI, L(m, legR[2][0], .4), legR[2][1]);
      w('hip.y', (run ? 26 : 12) - b * (run ? 22 : 12)); w('torso.r', run ? .1 : .03); w('head.r', -.04); w('torso.y', -b * 3);
      if (anim === 'panic') { hand('A', -.62, -.62 + S1(15) * .06, 'fist'); hand('B', .72, -.62 - S1(15) * .06, 'fist'); f.no = 1; f.eyes = 'hurt'; f.mouth = 'shout'; f.sweat = 1; f.browA = -.16; f.brow = -4; break; }
      hold(by === 'A' ? L(-.62, -.4, (Math.sin(a) + 1) / 2) : (wideX || .56) + Math.sin(a) * .12, run ? .42 : .55, up + (walkTip ?? (run ? .3 : .12)) + Math.sin(a) * .06); free(by === 'A' ? .42 - Math.cos(a) * (run ? .36 : .24) : -.34 + Math.cos(a) * (run ? .36 : .24), run ? .5 - Math.abs(Math.cos(a)) * .1 : .82, run ? 'back' : 'own', { s: by === 'A' ? 1 : 1 }); if (run) f.mouth = 'talk'; break; }
    case 'talk': case 'sing': { const s = S1(9), sing = anim === 'sing'; f.mouth = s > -.1 ? 'rest' : 'talk'; w('head.r', S1(3.1) * .04); w('head.y', -Math.abs(s) * 3); w('torso.r', S1(1.6) * .02); swingB(2.4, .1); f.brow = S1(1.7) * 3; if (sing) { f.eyes = 'happy'; w('hip.x', S1(3) * 14); w('torso.r', S1(3) * .05); } break; }
    case 'laugh': case 'happy': { const q = Math.abs(S1(11)); w('torso.r', -.07); w('head.r', -.08); w('torso.y', -q * 8); w('head.y', -q * 6); f.eyes = 'happy'; f.mouth = anim === 'laugh' ? 'shout' : 'smile'; f.brow = -4; swingB(11, .05); break; }
    case 'cheer': { const q = Math.abs(S1(8)); w('hip.y', -q * 26); G.L[1] -= q * 24; G.R[1] -= q * 24; w('torso.r', -.05); w('head.r', -.07); hold(by === 'A' ? -.68 : .98, -.7 - q * .06, up); free(by === 'A' ? .6 : -.5, -.78 + q * .06, 'fist'); f.eyes = 'happy'; f.mouth = 'shout'; f.brow = -5; break; }
    case 'angry': { const s = S1(9), q = Math.max(0, s); w('torso.r', .05); w('head.r', .05 + S1(34) * .01); w('head.x', S1(38) * 2); free(by === 'A' ? .62 : -.68, by === 'A' ? -.1 - q * .1 : -.36 - q * .12, 'fist', { s: by === 'A' ? 1 : -1 }); G.R[1] -= q * 50; f.mouth = 'grit'; f.browA = .2; f.brow = 4; break; }
    case 'sad': w('head.r', .12); w('head.y', 12); w('torso.r', .05); w('torso.y', 8); f.eyes = 'shut'; f.mouth = 'hurt'; f.browA = -.2; swingB(1.2, .03); break;
    case 'think': free(.34, -.2, 'fist', { s: 1 }); f.frontB = 1; w('head.r', .06 + S1(1.4) * .03); f.brow = -3; f.mouth = 'mTalk' && 'rest'; break;
    case 'nod': w('head.r', .06 + S1(8) * .07); w('head.y', S1(8) * 6); f.eyes = S1(8) > .3 ? 'shut' : 'open'; f.mouth = 'smile'; break;
    case 'no': w('head.x', S1(10) * 12); w('head.r', S1(10) * .05); f.eyes = 'shut'; f.mouth = 'hurt'; break;
    case 'hurt': { const k = seg(t, 0, 0, .05, 1, .5, .7); w('torso.r', -.16 * k); w('head.r', -.1 * k); w('hip.x', -26 * k); w('hip.y', 16); G.R = [legR[2][0] + 90 * k, legR[2][1] - 20 * k, -.2 * k]; G.L[0] -= 40; hold(by === 'A' ? -.5 : wideX || .85, .2, up - .3); free(by === 'A' ? .8 : -.64, -.32, 'fist'); f.eyes = 'hurt'; f.mouth = 'hurt'; f.browA = -.16; f.sweat = 1; break; }
    case 'shock': { const k = seg(t, 0, 0, .07, 1.2, .16, 1); w('torso.y', -10 * k); w('head.y', -12 * k); w('torso.r', -.06 * k); w('torso.x', S1(38) * 3); hold(by === 'A' ? -.55 : wideX || .8, -.12, up - .16); free(by === 'A' ? .72 : -.6, -.5, 'fist'); f.mouth = 'shout'; f.brow = -9; f.browA = -.1; f.sweat = 1; for (const n of ['eyeL', 'eyeR']) { p[n + '.sx'] *= 1.1; p[n + '.sy'] *= 1.2; } break; }
    case 'jump': { const d = seg(u, 0, 0, .2, 1, .36, 0, 1, 0), air = u > .3 && u < .85; w('hip.y', d * 90); w('torso.r', .08 * d); hold(by === 'A' ? -.4 : .6, L(.5, -.3, air ? 1 : 0), up); free(by === 'A' ? .6 : -.4, L(.6, -.5, air ? 1 : 0), 'fist'); if (air) { G.L = [legL[2][0] + 30, legL[2][1] - 70, .3]; G.R = [legR[2][0] - 10, legR[2][1] - 100, .15]; } f.mouth = 'shout'; break; }
    case 'fly': { const s = S1(15); w('torso.r', -.16); w('head.r', -.1 + s * .03); G.L = [legL[2][0] + 200, legL[2][1] - 180 + s * 40, -.7]; G.R = [legR[2][0] + 160, legR[2][1] - 240 - s * 40, -.8]; hand('A', -.6, -.6 - s * .08, 'fist'); hand('B', .75, -.55 + s * .08, 'fist'); f.no = 1; f.eyes = 'hurt'; f.mouth = 'shout'; f.browA = -.16; break; }
    case 'down': case 'fall': case 'prone': down({ p, f, w, t, G, hand }); break;
    case 'kneel': { crouch(250); w('hip.x', -30); G.L = [legL[2][0] - 150, legL[2][1] + 34, 1.1]; G.R = [legR[2][0] + 60, legR[2][1], 0]; w('torso.r', .12); w('head.r', .08); hold(by === 'A' ? -.6 : wideX || .75, .5, up - (by === 'A' ? .2 : 0)); free(by === 'A' ? .5 : .1, .74, 'back'); f.eyes = 'shut'; f.mouth = 'grit'; f.browA = -.1; f.sweat = 1; break; }
    case 'sit': case 'rest': { const c = anim === 'rest'; crouch(330); w('hip.x', -60); G.R = [legR[2][0] + 170, legR[2][1], -.05]; G.L = [legL[2][0] + 250, legL[2][1] + 6, -.05]; f.front = 1; w('torso.r', .03 + (c ? .08 : 0)); hand('A', .2, .84, 'back'); hand('B', .62, .8, 'back'); f.frontB = 1; f.no = 1; if (c) { f.eyes = 'shut'; w('head.r', .12 + S1(1.6) * .02); f.sweat = 1; f.mouth = 'talk'; } break; }
    case 'give': case 'point': { const k = anim === 'give' ? seg(u, 0, 0, .4, 1, .75, 1, 1, .2) : seg(t, 0, 0, .28, 1); free(L(by === 'A' ? .5 : -.3, by === 'A' ? 1.42 : .9, k), L(.8, .12, k), 'fist', { s: 1 }); f.frontB = 1; w('torso.r', .05 * k); f.mouth = 'talk'; break; }
    case 'pull': { const s = Math.sin(u * TAU); w('torso.r', -.12 - s * .06); w('hip.x', -20 - s * 14); w('hip.y', 40); G.R[0] += 90; G.L[0] -= 40; hand('A', .7, .3, 'fist', { s: 1 }); hand('B', .95, .3, 'fist', { s: 1 }); f.frontB = 1; f.no = 1; f.eyes = 'hurt'; f.mouth = 'grit'; f.browA = .14; f.sweat = 1; break; }
    case 'cast': { const s = S1(6); hold(by === 'A' ? -.3 : .6, -.62 + s * .03, up); free(by === 'A' ? .7 : -.5, -.4 - s * .03, 'fist'); w('head.r', -.05); f.mouth = 'talk'; break; }
    case 'guard': hold(by === 'A' ? .1 : wideX || .7, .3, up + .35); free(by === 'A' ? .7 : -.1, .2, 'back'); w('hip.y', 26); G.L[0] -= 26; G.R[0] += 40; w('torso.r', .05); f.mouth = 'grit'; f.browA = .14; f.brow = 3; break;
    case 'attack': case 'shoot': { const k = seg(u, 0, 0, .3, -1, .46, 1, .72, .86, 1, 0), q = (k + 1) / 2; hold(L(by === 'A' ? -.35 : .1, 1.0, q), L(-.6, .3, q), L(up - .5, up + 2.0, q)); free(by === 'A' ? L(.7, .3, q) : L(-.2, -.6, q), .5, 'fist'); w('torso.r', k * .12); w('hip.x', k * 24); G.R[0] += 50 * q; G.L[0] -= 20; w('hip.y', 14); f.mouth = u > .25 && u < .6 ? 'shout' : 'grit'; f.browA = .18; f.brow = 3; break; }
    default: if (anim === 'work') { w('head.r', .06 + S1(6) * .03); w('torso.r', .04 + S1(6) * .03); swingB(6, .16); break; } swingB(1.3, .025);
  }
}
export function down({ p, f, w, t, G, hand }, len = 640, lift = 230) { const k = sm(Math.min(1, t / .36)), z = t > .36 ? Math.exp(-(t - .36) * 9) * Math.sin((t - .36) * 26) * .05 : 0; w('root.r', -1.44 * k + z); w('root.x', len * k); w('root.y', -lift * k - Math.sin(k * PI) * 70); G.L[1] -= 20 * k; G.R[1] -= 60 * k; hand('A', -.5, L(.8, .72, k), 'back', { s: 1 }); hand('B', L(.6, .66, k), L(.8, -.1, k), 'fist', { s: 1 }); f.frontB = 1; f.ground = k; f.no = 1; f.eyes = 'dizzy'; f.mouth = 'faint'; f.browA = -.2; }
