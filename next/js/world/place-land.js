// 地形：一整張畫好的地面（路、鋪石、田、草、屋角的陰影都畫在同一張圖上）＋階梯狀的台地、石牆、溪流、瀑布。
import * as THREE from 'three';
import { Px, RAMP, noise, hash, rng, pickR, mixc, grassPx, dirtPx, stonesPx, PPU } from './tex.js';
import { px, texOf } from './place-kit.js';

const segD = (px0, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px0 - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(px0 - a[0] - dx * t, pz - a[1] - dz * t); };
export const inPoly = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
export function spline(pts, n = 8) { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return c.getPoints((pts.length - 1) * n).map(p => [p.x, p.z]); }
export function chaikin(P, k = 2, keep = () => false) { for (; k-- > 0;) { const Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (keep(a, b)) { Q.push(a, b); continue; } Q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } P = Q; } return P; }

// G：{x0,x1,z0,z1, roads:[{pts,w}], stones:[{x,z,rx,rz}], fields:[{x0,x1,z0,z1}], foots:[多邊形], edges:[台地外框], slabs:[{x,z}], theme}
export function paintGround(G) {
  const W = (G.x1 - G.x0) * PPU, H = (G.z1 - G.z0) * PPU, p = new Px(W, H), T = G.theme, k = T.key;
  const gr = px(`g:${k}`, () => grassPx(T.grass)), di = px(`d:${k}`, () => dirtPx(T.dirt)), st = px(`c:${k}`, () => stonesPx({ R: T.cobble, cw: 14, ch: 11, seed: 21, moss: .1, mossR: T.grass, tone: 1.3 }));
  // 先在 1/4 解析度算「離路多遠」「離建築多遠」，再放大
  const Q = 4, qw = W / Q + 1, qh = H / Q + 1, dR = new Float32Array(qw * qh).fill(9), dF = new Float32Array(qw * qh).fill(9), dC = new Float32Array(qw * qh).fill(9), dW = new Float32Array(qw * qh).fill(9);
  const stamp = (arr, a, b, pad, off) => { const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - pad - G.x0) * PPU / Q)), x1 = Math.min(qw - 1, Math.ceil((Math.max(a[0], b[0]) + pad - G.x0) * PPU / Q)), z0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - pad - G.z0) * PPU / Q)), z1 = Math.min(qh - 1, Math.ceil((Math.max(a[1], b[1]) + pad - G.z0) * PPU / Q)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) { const d = segD(G.x0 + i * Q / PPU, G.z0 + j * Q / PPU, a, b) - off, q = j * qw + i; if (d < arr[q]) arr[q] = d; } };
  for (const r of G.roads) for (let i = 0; i < r.pts.length - 1; i++) stamp(dR, r.pts[i], r.pts[i + 1], r.w + 1.2, r.w / 2);
  for (const f of G.foots) { for (let i = 0; i < f.length; i++) stamp(dF, f[i], f[(i + 1) % f.length], 1, 0); const xs = f.map(a => a[0]), zs = f.map(a => a[1]); for (let j = Math.max(0, (Math.min(...zs) - G.z0) * PPU / Q | 0); j <= Math.min(qh - 1, (Math.max(...zs) - G.z0) * PPU / Q); j++) for (let i = Math.max(0, (Math.min(...xs) - G.x0) * PPU / Q | 0); i <= Math.min(qw - 1, (Math.max(...xs) - G.x0) * PPU / Q); i++) if (inPoly(G.x0 + i * Q / PPU, G.z0 + j * Q / PPU, f)) dF[j * qw + i] = -1; }
  for (const e of G.edges) for (let i = 0; i < e.pts.length - (e.open ? 1 : 0); i++) stamp(dW, e.pts[i], e.pts[(i + 1) % e.pts.length], 1.4, 0);
  for (let j = 0; j < qh; j++) for (let i = 0; i < qw; i++) { const x = G.x0 + i * Q / PPU, z = G.z0 + j * Q / PPU; let d = 9; for (const s of G.stones) d = Math.min(d, (Math.hypot((x - s.x) / s.rx, (z - s.z) / s.rz) - 1) * Math.min(s.rx, s.rz)); dC[j * qw + i] = d; }
  const bi = (a, x, y) => { const fx = x / Q, fy = y / Q, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, q = j * qw + i; return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + qw] * (1 - u) + a[q + qw + 1] * u) * v; };
  const d = p.d, gd = gr.d, R = T.grass, D = T.dirt;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, wx = G.x0 + x / PPU, wz = G.z0 + y / PPU, tx = ((x + G.x0 * PPU) % 256 + 256) % 256, ty = ((y + G.z0 * PPU) % 256 + 256) % 256, ti = (ty * 256 + tx) * 4;
    let c = (gd[ti] << 16) | (gd[ti + 1] << 8) | gd[ti + 2];
    { const v = noise(x, y, 88, 0, 41) * .65 + noise(x, y, 30, 0, 42) * .35 + (hash(x >> 1, y >> 1, 43) - .5) * .09; if (v < .36) c = mixc(c, R[0], .42); else if (v < .44) c = mixc(c, R[1], .34); else if (v > .66) c = mixc(c, R[4], .26); else if (v > .6) c = mixc(c, R[3], .28); } // 草地一塊深一塊淺，遠看才不會是一片平的
    let r = bi(dR, x, y), cb = bi(dC, x, y); const f = bi(dF, x, y), w = bi(dW, x, y);
    if (r < 1.4 || cb < 1.4) {
      const n1 = (noise(x, y, 18, 0, 5) - .5) * .5, bl = (hash(x >> 1, (y / 5) | 0, 7) - .5) * .11, big = noise(x, y, 60, 0, 9);
      r += n1 * .7 + bl; cb += n1 + bl; const e = Math.min(r, cb);
      if (e < 0) { const cob = cb < -.02 || (r < -.14 && big * .62 + noise(x, y, 11, 0, 31) * .38 < (G.cobAt ? G.cobAt(wx, wz) : .4)); if (cob) c = st.get(tx, ty); else c = di.get(tx, ty); if (e > -.07) c = mixc(c, D[0], .62); else if (e > -.13) c = mixc(c, D[1], .4); }
      else if (e < .055) c = R[4]; else if (e < .1) c = R[1]; else if (e < .45 && hash(x >> 1, y >> 1, 12) > .93 + e * .1) c = D[3];
    }
    for (const q of G.fields) { if (wx > q.x0 && wx < q.x1 && wz > q.z0 && wz < q.z1) { const ed = Math.min(wx - q.x0, q.x1 - wx, wz - q.z0, q.z1 - wz) + (noise(x, y, 9, 0, 2) - .5) * .3; if (ed < .05) break; const v = ((wz - q.z0) / .62 + (noise(x, 0, 30, 0, 4) - .5) * .16) % 1, S = T.soil || RAMP.dirt; let s = v < .16 ? 0 : v < .3 ? 1 : v < .62 ? 2.4 : v < .74 ? 3 : 1.4; s += noise(x, y, 4, 0, 6) > .68 ? .8 : noise(x, y, 5, 0, 7) < .24 ? -.8 : 0; c = mixc(pickR(S, s), 0x3a2430, .22); if (ed < .16) c = mixc(c, S[0], .5); } }
    // 屋腳、牆腳的陰影（帶點藍紫，像素化成幾階）
    const ao = Math.min(f < 0 ? 0 : f, w * .85) + (hash(x >> 1, y >> 1, 3) - .5) * .05; if (ao < .55) { const a = ao < .1 ? .5 : ao < .22 ? .36 : ao < .36 ? .22 : .1; c = mixc(c, 0x1e1a38, a); }
    d[o] = c >> 16; d[o + 1] = (c >> 8) & 255; d[o + 2] = c & 255; d[o + 3] = 255;
  }
  // 撒小東西：石子、小花、落葉、石板旁的影子
  const r = rng(99), X = v => Math.round((v - G.x0) * PPU), Z = v => Math.round((v - G.z0) * PPU);
  for (let i = 0; i < 2600; i++) { const x = r() * W | 0, y = r() * H | 0, e = Math.min(bi(dR, x, y), bi(dC, x, y)); if (e > -.05 && e < .5) { const g = r() < .6 ? 2 : 3, S = T.cobble; for (let a = 0; a < g; a++) for (let b = 0; b < 2; b++) p.set(x + a, y + b, S[b ? 2 : 4]); p.set(x, y + 2, S[0]); p.set(x + 1, y + 2, S[0]); } else if (e > .5 && r() < (T.flecks ?? .5)) { const c = T.fleck[(r() * T.fleck.length) | 0]; for (let k2 = 0; k2 < 3 + r() * 4; k2++) { const a = x + (r() * 14 | 0), b = y + (r() * 9 | 0); p.set(a, b, c); p.set(a + 1, b, mixc(c, 0x203020, .25)); p.set(a, b + 1, R[1]); } } }
  for (const s of G.slabs) { const cx = X(s.x), cy = Z(s.z); for (let y = -28; y <= 30; y++) for (let x = -29; x <= 31; x++) { const a = Math.hypot(x - 1, y - 2) + (hash((cx + x) >> 1, (cy + y) >> 1, 5) - .5) * 5; if (a < 28) p.set(cx + x, cy + y, mixc(p.get(cx + x, cy + y), 0x241a30, a < 23 ? .55 : .3)); } }
  return p;
}

export class Land {
  constructor(K, G) { this.K = K; this.G = G; }
  uvTop(P) { const G = this.G; return P.flatMap(([x, z]) => [(x - G.x0) / (G.x1 - G.x0), 1 - (z - G.z0) / (G.z1 - G.z0)]); }
  // 平的地面多邊形；mat 'ground' 用畫好的大圖，'grass' 用重複的草
  top(P, y, mat = 'ground', tint = 1) {
    const K = this.K, g = K.geo(mat), D = K.def(mat), b = g.p.length / 3, tri = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(q[0], q[1])), []), uv = mat === 'ground' ? this.uvTop(P) : P.flatMap(([x, z]) => [x / D[1], -z / D[2]]);
    P.forEach(([x, z], i) => { g.p.push(x, y, z); g.n.push(0, 1, 0); g.u.push(uv[i * 2], uv[i * 2 + 1]); g.c.push(tint, tint, tint); });
    for (const t of tri) { const [a, c, e] = t.map(i => P[i]), s = (c[0] - a[0]) * (e[1] - a[1]) - (c[1] - a[1]) * (e[0] - a[0]); g.i.push(b + t[0], b + t[s > 0 ? 2 : 1], b + t[s > 0 ? 1 : 2]); }
  }
  // 側面的牆：只做看得到的（朝南、朝東西），上緣可以加石頭壓頂或垂下來的草
  wall(P, y0, y1, { mat = 'stone', cap = true, fringe = true, back = false, only = null, batter = .1 } = {}) {
    const K = this.K; let area = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; } const S = area > 0 ? 1 : -1; let L = 0; const h = y1 - y0;
    const nrm = P.map((_, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], x = (b[1] - a[1]) * S, z = -(b[0] - a[0]) * S, l = Math.hypot(x, z) || 1; return [x / l, z / l]; });
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, a = P[i], b = P[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .001) continue; const nz = -(b[0] - a[0]) * S / l, na = nrm[i], nb = nrm[j]; if ((!back && nz < -.35) || (only && !only(a, b))) { L += l; continue; }
      const B = (q, n, k) => [q[0] + n[0] * k, q[1] + n[1] * k], A0 = B(a, na, batter), B0 = B(b, nb, batter); const [p, q, p0, q0, u0, u1] = S > 0 ? [b, a, B0, A0, -(L + l), -L] : [a, b, A0, B0, L, L + l];
      const m = Math.min(.55, h * .4); K.quad(mat, [p0[0], y0, p0[1]], [q0[0], y0, q0[1]], [q0[0] + (q[0] - q0[0]) * m / h, y0 + m, q0[1] + (q[1] - q0[1]) * m / h], [p0[0] + (p[0] - p0[0]) * m / h, y0 + m, p0[1] + (p[1] - p0[1]) * m / h], { uv: [u0, y0 - y1, u1, y0 - y1, u1, y0 + m - y1, u0, y0 + m - y1], cols: [.55, .55, .92, .92] });
      K.quad(mat, [p0[0] + (p[0] - p0[0]) * m / h, y0 + m, p0[1] + (p[1] - p0[1]) * m / h], [q0[0] + (q[0] - q0[0]) * m / h, y0 + m, q0[1] + (q[1] - q0[1]) * m / h], [q[0], y1, q[1]], [p[0], y1, p[1]], { uv: [u0, y0 + m - y1, u1, y0 + m - y1, u1, 0, u0, 0], cols: [.92, .92, 1.02, 1.02] });
      if (cap && nz > -.2) { const n = Math.max(1, Math.round(l / .62)); for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, hh = hash(x * 31 | 0, z * 31 | 0); K.box('slate', x, y1 - .06, z, l / n - .015, .15 + hh * .05, .34, { ry: Math.atan2(-(b[1] - a[1]), b[0] - a[0]), tint: 1 + hh * .22, ao: .15 }); } }
      if (cap && fringe && nz > .2 && l > .3 && hash(i, 5, 2) > .8) K.card('ivy', (a[0] + b[0]) / 2 + (nrm[i][0]) * .22, y1 - h * .95, (a[1] + b[1]) / 2 + nrm[i][1] * .22, 1.3, h * 1.02, { ry: Math.atan2(nrm[i][0], nrm[i][1]) });
      if (fringe && nz > -.3 && !cap) { const o = cap ? .19 : .05, y = y1 + (cap ? .1 : .015), A = B(p, S > 0 ? nb : na, o), Bb = B(q, S > 0 ? na : nb, o); K.quad('fringe', [A[0], y - .48, A[1]], [Bb[0], y - .48, Bb[1]], [Bb[0], y, Bb[1]], [A[0], y, A[1]], { uv: [u0, 0, u1, 0, u1, .5, u0, .5], n: [0, .75, .6], cols: [.8, .8, 1, 1] }); if (!cap) K.quad('fringe', [A[0], y - .27, A[1] + .035], [Bb[0], y - .27, Bb[1] + .035], [Bb[0], y + .02, Bb[1] + .035], [A[0], y + .02, A[1] + .035], { uv: [u0 + 1.3, .15, u1 + 1.3, .15, u1 + 1.3, .5, u0 + 1.3, .5], n: [0, .85, .5], tint: 1.08 }); }
      L += l;
    }
  }
  plateau(P, y0, y1, o = {}) { const Q = chaikin(P, o.smooth ?? 2); this.top(Q, y1, o.mat || 'ground', o.tint || 1); this.wall(Q, y0, y1, { mat: o.wall || 'stone', cap: o.cap ?? true, fringe: o.fringe ?? true, only: o.only }); return Q; }
  // 溪：沿著中心線的水面帶子（uv.x 橫向、uv.y 沿著水流）
  stream(C, y, w, mat = 'water') { const K = this.K; let L = 0; for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = q => { const p = C[Math.max(0, q - 1)], r = C[Math.min(C.length - 1, q + 1)], x = r[0] - p[0], z = r[1] - p[1], k = Math.hypot(x, z); return [-z / k * w / 2, x / k * w / 2]; }, na = n(i), nb = n(i + 1); const ya = Array.isArray(y) ? y[i] : y, yb = Array.isArray(y) ? y[i + 1] : y; K.quad(mat, [a[0] - na[0], ya, a[1] - na[1]], [a[0] + na[0], ya, a[1] + na[1]], [b[0] + nb[0], yb, b[1] + nb[1]], [b[0] - nb[0], yb, b[1] - nb[1]], { uv: [0, L, w, L, w, L + l, 0, L + l], n: [0, 1, 0] }); L += l; } }
  // 瀑布：微微往前鼓的水幕（中間厚、邊緣薄）、底下散開的泡沫、水霧、兩旁溼溼的石頭
  falls(x, z, y0, y1, w) {
    const K = this.K, n = 6, m = 8, H = y1 - y0, P = (u, t) => { const c = 1 - (u * 2 - 1) ** 2, rib = (hash(u * m | 0, 7, 3) - .5) * .09; return [x + (u - .5) * w * (1 + t * .05), y1 + .015 - H * t * t * .25 - H * t * .75, z + .06 + .44 * Math.sqrt(t) + (c * .2 + rib) * Math.min(1, t * 2.5)]; };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u0 = j / m, u1 = (j + 1) / m, t0 = i / n, t1 = (i + 1) / n; K.quad('falls', P(u0, t1), P(u1, t1), P(u1, t0), P(u0, t0), { uv: [u0 * w, t1 * H, u1 * w, t1 * H, u1 * w, t0 * H, u0 * w, t0 * H], cols: [[1, t1, 1], [1, t1, 1], [1, t0, 1], [1, t0, 1]], n: [(u0 + u1 - 1) * .5, .35, 1] }); }
    const a = w / 2 + .12, zb = z + .48; K.quad('falls', [x - a, y0 + .025, zb + 1.25], [x + a, y0 + .025, zb + 1.25], [x + a, y0 + .025, zb - .05], [x - a, y0 + .025, zb - .05], { uv: [0, 1.3, w, 1.3, w, 0, 0, 0], cols: [[1, 2, 1], [1, 2, 1], [1, 1.01, 1], [1, 1.01, 1]], n: [0, 1, .2] });
    for (let i = 0; i < 6; i++) K.smoke(x + (i / 5 - .5) * w * .92, y0 - .02, zb + .22 + (i & 1) * .16, .3, .62); K.glow(x, y0 + .35, zb + .35, w * 1.5, '#dff0ff', .13);
  }
}
export { texOf };
