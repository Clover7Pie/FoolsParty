// 野外用的積木（森林先用，其他地點也可以拿去用）：有高低起伏的地面、粗細會變的彎管（樹根、藤、彎木頭）、
// 巨樹、池塘、一張張立著的植物（花、蕈、蕨，有的會發光）、貼地的薄霧、暗處一眨一眨的眼睛。
import * as THREE from 'three';
import { hash, noise, softOn, ramp, barkPx, whiteWoodPx, tilesPx, capSkinPx } from './tex.js';
import { runePx } from './tex-cards.js';
import { texOf, defMat } from './place-kit.js';
import { inPoly } from './place-land.js';

export const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const lineD = (x, z, P) => { let d = 99; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(x, z, P[i], P[i + 1])); return d; };
// 離多邊形的邊多遠：裡面是負的
export const polyD = (x, z, P) => { let d = 99; for (let i = 0; i < P.length; i++) d = Math.min(d, segD(x, z, P[i], P[(i + 1) % P.length])); return inPoly(x, z, P) ? -d : d; };

defMat('bark', () => barkPx(), 4, 8); defMat('whitewood', () => whiteWoodPx(), 2, 4); defMat('leafTile', () => tilesPx(ramp('#1d4a48', '#28665c', '#3a8570', '#58a684', '#84c79c', '#b8e4b8'), { seed: 58, moss: 0 }), 4, 4); defMat('capskin', () => capSkinPx(), 2, 2); defMat('rune', () => runePx(), 1, 1, { clip: 1 });

// ---------- 高低起伏的地面 ----------
// f(x,z) 是高度；先算成一格 .5 的表，之後查表（植物、走路、樹根都要問高度）
export function field(f, { x0, x1, z0, z1, s = .5 }) {
  const w = Math.round((x1 - x0) / s) + 1, h = Math.round((z1 - z0) / s) + 1, A = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) A[j * w + i] = f(x0 + i * s, z0 + j * s);
  const at = (x, z) => { const a = Math.max(0, Math.min(w - 1.001, (x - x0) / s)), b = Math.max(0, Math.min(h - 1.001, (z - z0) / s)), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * w + i; return (A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + w] * (1 - u) + A[q + w + 1] * u) * v; };
  return at;
}
// 把一塊矩形的地面放進大模型；mat 'ground' 用畫好的大圖（G 的範圍），其他用重複的貼圖
export function terrain(K, h, { x0, x1, z0, z1, sx = .5, sz = .5, mat = 'ground', G, dy = 0, tint = () => 1, skip }) {
  const g = K.geo(mat), D = K.def(mat), b = g.p.length / 3, nx = Math.round((x1 - x0) / sx), nz = Math.round((z1 - z0) / sz), e = .3;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, y = h(x, z), a = h(x - e, z) - h(x + e, z), c = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, c), t = tint(x, z, y), T = Array.isArray(t) ? t : [t, t, t]; g.p.push(x, y + dy, z); g.n.push(a / l, 2 * e / l, c / l); if (mat === 'ground') g.u.push((x - G.x0) / (G.x1 - G.x0), 1 - (z - G.z0) / (G.z1 - G.z0)); else g.u.push(x / D[1], -z / D[2]); g.c.push(...T); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (skip?.(x0 + (x1 - x0) * (i + .5) / nx, z0 + (z1 - z0) * (j + .5) / nz)) continue; const a = b + j * (nx + 1) + i, c = a + nx + 1; g.i.push(a, c, c + 1, a, c + 1, a + 1); }
}

// ---------- 彎管 ----------
const mixT = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], CR = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const BARK = [.80, .72, .74], MOSS = [.54, .90, .52];
// pts：[x,y,z,粗細]…，中間自動彎順；moss 0～1：朝上的那面長多少青苔；rough：表面凹凸；low：地面高度的函式（靠地面的地方變暗）
export function tube(K, mat, pts, { seg = 8, sub = 4, tint = BARK, moss = .7, mossT = MOSS, rough = .14, cap = false, sq = 1, low = null, us = 1, shade = 1 } = {}) {
  const g = K.geo(mat), D = K.def(mat), L = [], n = pts.length, V = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, p = j => pts[Math.max(0, Math.min(n - 1, i + j))]; L.push([0, 1, 2, 3].map(m => CR(p(-1)[m], p(0)[m], p(1)[m], p(2)[m], t))); } L.push(pts[n - 1].slice());
  const base = g.p.length / 3; let len = 0, side = null, nMax = Math.max(...L.map(p => p[3])); const per = Math.max(1, Math.round(6.28 * nMax * us / D[1]));
  L.forEach((p, i) => {
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = nm(V(b, a)); if (!side) side = nm(X(d, Math.abs(d[1]) > .8 ? [0, 0, 1] : [0, 1, 0])); const up = nm(X(side, d)); side = nm(X(d, up)); if (i) len += Math.hypot(...V(p, L[i - 1]));
    for (let s = 0; s <= seg; s++) { const q = s / seg * 6.28318, c = Math.cos(q), e = Math.sin(q), bump = 1 + (hash(s % seg, (i / 2) | 0, (pts[0][0] * 31 + pts[0][2] * 17) | 0) - .5) * 2 * rough, r = Math.max(.004, p[3] * bump), N = [side[0] * c + up[0] * e, side[1] * c + up[1] * e, side[2] * c + up[2] * e], P = K.pt(p[0] + N[0] * r, p[1] + N[1] * r * sq, p[2] + N[2] * r), W = K.v.set(...N).transformDirection(K.mx);
      g.p.push(P.x, P.y, P.z); g.n.push(W.x, W.y, W.z); g.u.push(s / seg * per, len / D[2]);
      const m = moss * sstep(.15, .75, W.y + (hash(s % seg, i, 5) - .5) * .5), gy = low ? P.y - low(P.x, P.z) : 9, ao = (gy < .5 ? .5 + Math.max(0, gy) : 1) * (.8 + .2 * W.y) * shade, T = mixT(tint, mossT, m); g.c.push(T[0] * ao, T[1] * ao, T[2] * ao); }
  });
  for (let i = 0; i < L.length - 1; i++) for (let s = 0; s < seg; s++) { const a = base + i * (seg + 1) + s, b = a + seg + 1; g.i.push(a, b, b + 1, a, b + 1, a + 1); }
  if (cap) for (const [i, f] of [[0, -1], [L.length - 1, 1]]) { const o = base + i * (seg + 1), c = K.pt(...L[i].slice(0, 3)), q = K.geo(cap === true ? mat : cap), B = q.p.length / 3, a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], N = K.v.set(...nm(V(b, a))).multiplyScalar(f).transformDirection(K.mx).clone(); q.p.push(c.x, c.y, c.z); q.n.push(N.x, N.y, N.z); q.u.push(.5, .5); q.c.push(1, .95, .85); for (let s = 0; s <= seg; s++) { q.p.push(g.p[(o + s) * 3], g.p[(o + s) * 3 + 1], g.p[(o + s) * 3 + 2]); q.n.push(N.x, N.y, N.z); q.u.push(.5 + Math.cos(s / seg * 6.283) * .5, .5 + Math.sin(s / seg * 6.283) * .5); q.c.push(.8, .74, .66); } for (let s = 0; s < seg; s++) q.i.push(B, B + (f > 0 ? s + 2 : s + 1), B + (f > 0 ? s + 1 : s + 2)); }
  return L;
}

// ---------- 巨樹 ----------
// 樹幹底下像裙子一樣張開，接著一條條樹根爬在地上；樹頂看不到（鏡頭永遠只看得到下面幾公尺）
// roots：樹根的方向 [角度（0 朝鏡頭、逆時針）, 長度]…，或數量；hollow：樹洞的方向；far：遠的樹，少一點面
export function giant(K, x, z, { r = 1.6, h = 15, roots = 6, seed = 1, moss = .6, lean = [0, 0], ground = () => 0, far = false, tint = BARK, mat = 'bark', hollow = null, foot = true, flare = 1, avoid = null } = {}) {
  const y0 = ground(x, z), g = K.geo(mat), D = K.def(mat), H = i => hash(i, seed, 77), seg = far ? 12 : 22;
  const R = Array.isArray(roots) ? roots : Array.from({ length: roots }, (_, i) => [(i + H(i) * .6) / roots * 6.283 + H(9) * 6, r * (1.5 + H(i + 20) * 1.6)]);
  if (avoid) for (const q of R) for (let k = 0; k < 12; k++) { let hit = false; for (let d = r * 1.5; d < r * 1.1 + q[1]; d += .4) for (const o of [-.35, 0, .35]) if (avoid(x + Math.sin(q[0] + o) * d, z + Math.cos(q[0] + o) * d)) hit = true; if (!hit) break; q[1] *= .8; } // 樹根不要爬到路上：碰到就縮短
  const lob = a => { let v = 0; for (const [q, l] of R) { const c = Math.cos(a - q); if (c > 0) v = Math.max(v, c ** 7 * (.75 + .25 * Math.min(1.4, l / r / 2))); } return v; };
  const rows = far ? [-1, 0, .5, 1.3, 2.8, 6, h] : [-1.2, -.2, .15, .5, 1, 1.7, 2.7, 4.2, 6.4, 9.5, h], base = g.p.length / 3, per = Math.max(1, Math.round(6.28 * r / D[1]));
  const rad = (a, y) => { const f = Math.exp(-Math.max(0, y) / (r * .62)) * flare, l = lob(a), rid = Math.sin(a * 9 + seed + Math.sin(y * .5) * .6) * .05 + Math.sin(a * 5 - seed + y * .12) * .06; let q = r * (1 + rid + f * (.22 + 1.05 * l) - y * .012); if (hollow != null) { const c = Math.cos(a - hollow); if (c > .8 && y > -.5 && y < 2.6) q += .0; } return q; };
  const cen = y => [x + lean[0] * (y / 10) ** 1.4 * 3 + Math.sin(y * .33 + seed) * .12 * r, z + lean[1] * (Math.max(0, y) / 10) ** 1.4 * 3];
  for (const y of rows) { const [cx, cz] = cen(Math.max(0, y)); for (let s = 0; s <= seg; s++) { const a = s / seg * 6.28318, q = rad(a, y), q1 = rad(a + .08, y), dy = (rad(a, y + .2) - q) / .2, px = cx + Math.sin(a) * q, pz = cz + Math.cos(a) * q; let nx = Math.sin(a) - (q1 - q) / .08 / q * Math.cos(a), nz = Math.cos(a) + (q1 - q) / .08 / q * Math.sin(a), ny = -dy; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const P = K.pt(px, y0 + y + (y < 1.8 ? (ground(px, pz) - y0) * sstep(1.8, 0, y) : 0), pz), m = moss * Math.min(1, sstep(.25, .8, ny + (noise(a * 40 + seed * 50, y * 14, 12, 0, seed) - .4) * .8) + sstep(2.2, 0, y) * .45 * sstep(.4, .62, noise(a * 30 + seed * 9, y * 16, 11, 0, seed + 3))), cr = .72 + .28 * sstep(-.5, .6, Math.sin(a * 9 + seed + Math.sin(y * .5) * .6)), ao = cr * (y < .4 ? .55 + Math.max(0, y) * 1.1 : 1), T = mixT(tint, MOSS, m); g.p.push(P.x, P.y, P.z); g.n.push(nx, ny, nz); g.u.push(s / seg * per, y / D[2]); g.c.push(T[0] * ao, T[1] * ao, T[2] * ao); } }
  for (let j = 0; j < rows.length - 1; j++) for (let s = 0; s < seg; s++) { const a = base + j * (seg + 1) + s, b = a + seg + 1; g.i.push(a, a + 1, b + 1, a, b + 1, b); }
  R.forEach(([a, l], i) => { const w = r * (.36 + H(i + 40) * .14), bend = (H(i + 60) - .5) * 1.3, P = []; for (let k = 0; k <= 4; k++) { const t = k / 4, d = r * .95 + t * l, q = a + bend * t * t, px = x + Math.sin(q) * d, pz = z + Math.cos(q) * d, gy = ground(px, pz); P.push([px, gy + (k === 0 ? r * .62 : k === 1 ? r * .26 : w * (.35 - t * .75)), pz, w * (1 - t * .72)]); } tube(K, mat, P, { seg: far ? 5 : 7, sub: far ? 2 : 3, moss: moss * 1.25, tint, low: ground, rough: .2 }); });
  if (foot) K.foots.push(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.283, q = rad(a, 0) * .95; return [x + Math.sin(a) * q, z + Math.cos(a) * q]; }));
  return { rad, cen, y: y0, R };
}

// ---------- 自己一個 Mesh 的東西 ----------
const own = (K, m, tick) => { m.frustumCulled = false; K.owned.push(m.geometry, m.material); K.anim.push({ g: m, tick: tick || null }); return m; };
const N_SRC = `float wn(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); } float wv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wn(i),wn(i+vec2(1,0)),f.x),mix(wn(i+vec2(0,1)),wn(i+vec2(1,1)),f.x),f.y); }`;

// 池塘：dist(x,z) 是離岸多遠（水裡是負的）；水面比岸低，地面自己把邊緣蓋掉。glow 是水底的光
export function pond(K, dist, { x0, x1, z0, z1, y, s = .5, deep = '#0b4a56', mid = '#1c7f84', shal = '#5fc3ae', glow = .5, drop = null, sheen = '#9ee6db' }) {
  const P = [], A = [], I = [], id = new Map(), nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), v = (i, j) => { const k = j * 9999 + i; if (!id.has(k)) { id.set(k, P.length / 3); const x = x0 + i * s, z = z0 + j * s; P.push(x, y, z); A.push(-dist(x, z)); } return id.get(k); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (dist(x0 + (i + .5) * s, z0 + (j + .5) * s) < .9) { const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); I.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }), C = [deep, mid, shal].map(c => new THREE.Color(c)), dr = drop || [0, -99], uT = K.uT; m.customProgramCacheKey = () => `pond|${softOn}`;
  m.onBeforeCompile = q => { Object.assign(q.uniforms, { uT, uA: { value: C[0] }, uB: { value: C[1] }, uCc: { value: C[2] }, uSh: { value: sheen === '#9ee6db' ? new THREE.Color(.62, .90, .86) : new THREE.Color(sheen) }, uG: { value: glow }, uDr: { value: new THREE.Vector2(...dr) } }); q.vertexShader = 'attribute float aD; varying float vD; varying vec2 vQ;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vD=aD; vQ=position.xz;');
    q.fragmentShader = `uniform float uT,uG; uniform vec3 uA,uB,uCc,uSh; uniform vec2 uDr; varying float vD; varying vec2 vQ; ${N_SRC}\n` + q.fragmentShader.replace('#include <map_fragment>', `
      float t=uT; vec2 p=vQ; float w1=wv(p*vec2(.9,1.8)+vec2(t*.10,t*.05)), w2=wv(p*vec2(2.1,4.4)-vec2(t*.16,-t*.07)), w3=wv(p*vec2(.5,.8)+7.); float d=vD+(w2-.5)*.18;
      vec3 wc=mix(uCc,uB,smoothstep(.0,.6,d)); wc=mix(wc,uA,smoothstep(.45,2.2,d+(w1-.5)*.9+(w3-.5)*.8));
      float ca=abs(wv(p*1.9+vec2(t*.13,w1*1.6))-.5)*2.; float net=smoothstep(.13,.0,ca)*(.25+.75*w1); wc+=uCc*net*.26*smoothstep(2.6,.2,d); // 水底晃動的光紋
      float re=smoothstep(.48,.86,wv(vec2(p.x*.8+sin(p.y*2.4+t*.7)*.10,p.y*.16+3.)))*(.35+.65*smoothstep(.3,.7,wv(vec2(p.x*1.2,p.y*5.-t*.35)))); wc=mix(wc,uSh,re*.40*smoothstep(.1,1.,d)); // 倒映的霧光
      float rr=length((p-uDr)*vec2(1.,1.5)), rp=sin(rr*7.-t*4.5)*exp(-rr*.55); wc+=vec3(.6,.9,.88)*smoothstep(.45,.9,rp)*.5; float fo=smoothstep(1.5,.5,rr+wv(p*6.-t*1.5)*.7); wc=mix(wc,vec3(.86,1.,.97),fo*.75);
      float ed=smoothstep(.12,.02,abs(d-.12+(wv(p*5.+t*.3)-.5)*.10)); wc=mix(wc,vec3(.62,.84,.78),ed*.22); wc*=mix(.62,1.,smoothstep(-.05,.55,d)); diffuseColor.rgb=wc;`)
      .replace('#include <emissivemap_fragment>', 'float gs=step(.988,wn(floor(vQ*14.)+floor(uT*2.5)))*step(.5,w2); totalEmissiveRadiance=wc*uG*(.18+.82*smoothstep(.3,1.8,d))+wc*net*.5*uG+vec3(.8,1.,.9)*(gs*1.6+fo*.25);'); };
  const me = own(K, new THREE.Mesh(g, m)); me.receiveShadow = true; me.frustumCulled = true; me.name = 'pond'; return me;
}

// 立著的圖（永遠朝鏡頭那邊），圖集 n×n 格；list：[x,y,z,大小,格,明暗,晃動(1 草,-1 垂下來的,0 不動)]。藍綠色的地方會自己發光
export function flora(K, list, { key, make, n = 4, glow = 1.6, name = 'flora' }) {
  const map = texOf(key, make, { repeat: false }), geo = new THREE.PlaneGeometry(1, 1), A = [], U = []; geo.translate(0, .5, 0); for (const p of list) { const f = hash(p[0] * 9 | 0, p[2] * 9 | 0, 3) > .5 ? 1 : -1; A.push(p[0], p[1], p[2], p[3]); U.push(p[4], p[5] ?? 1, f, p[6] ?? 1); }
  const g = K.inst(list.length, [['iA', A, 4], ['iU', U, 4]], geo), uT = K.uT, m = new THREE.MeshLambertMaterial({ map, alphaTest: .5 }), uG = { value: glow }; m.customProgramCacheKey = () => `flora|${n}`;
  m.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uG = uG; s.vertexShader = 'uniform float uT; attribute vec4 iA,iU; varying float vK,vPh;\n' + s.vertexShader.replace('#include <begin_vertex>', `float ph=iA.x*.8+iA.z*.6, sw=iU.w>0.?position.y*position.y:(1.-position.y)*(1.-position.y); vec3 transformed=position*iA.w; transformed.x+=sw*abs(iU.w)*(sin(uT*1.3+ph)*.06+sin(uT*2.9+ph*2.)*.025)*iA.w; transformed+=iA.xyz; vK=iU.y*(iU.w>0.?mix(.74,1.1,position.y):1.); vPh=ph;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(-.1,1.,.45));')
    .replace('#include <uv_vertex>', `#include <uv_vertex>\n #ifdef USE_MAP\n vMapUv=(vec2(mod(iU.x,${n}.),${n - 1}.-floor(iU.x/${n}.+.001))+vec2(iU.z>0.?uv.x:1.-uv.x,uv.y))/${n}.;\n #endif`);
    s.fragmentShader = 'uniform float uT,uG; varying float vK,vPh;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float gK=smoothstep(.10,.34,diffuseColor.b-diffuseColor.r)*smoothstep(.12,.5,diffuseColor.b); vec3 gC=diffuseColor.rgb; diffuseColor.rgb*=vK;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gC*gK*uG*(.8+.2*sin(uT*1.6+vPh*3.));'); };
  K.owned.push(m); const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.name = name; me.frustumCulled = false; K.anim.push({ g: me, tick: null }); return me;
}

// 貼著地面慢慢滾動的薄霧：list [x,y,z,寬,高,濃度]；顏色跟著現在的霧色走
export function mist(K, world, list, { color = null, k = 1 } = {}) {
  const A = [], B = []; for (const l of list) { A.push(l[0], l[1], l[2], l[3]); B.push(l[4], l[5]); } const g = K.inst(list.length, [['iA', A, 4], ['iB', B, 2]], new THREE.PlaneGeometry(1, 1)), uC = { value: new THREE.Color(color || '#cfe8e0') }, uK = { value: k };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: K.uT, uC, uK }, vertexShader: 'attribute vec4 iA; attribute vec2 iB; uniform float uT; varying vec2 vUv,vS; varying float vA; void main(){ vUv=uv; vA=iB.y; vec3 c=iA.xyz; c.x+=sin(uT*.07+iA.z*2.+iA.x)*1.6; vS=vec2(iA.x*.7+iA.z,iA.z*3.1); gl_Position=projectionMatrix*viewMatrix*vec4(c+vec3(position.x*iA.w,position.y*iB.x,0.),1.); }',
    fragmentShader: `uniform float uT,uK; uniform vec3 uC; varying vec2 vUv,vS; varying float vA; ${N_SRC} void main(){ vec2 q=(vUv-.5)*2.; float e=max(0.,1.-dot(q,q)); vec2 p=vUv*vec2(3.4,1.5)+vS; float n=wv(p+vec2(uT*.09,0.))*.6+wv(p*2.3-vec2(uT*.13,uT*.02))*.4; float a=e*smoothstep(.22,.78,n+e*.25)*vA*uK; if(a<.004) discard; gl_FragColor=vec4(uC,a); }` });
  const me = new THREE.Mesh(g, m); me.renderOrder = 6; me.name = 'mist'; return own(K, me, () => { const h = world.look.hazeC, s = world.look.hazeSun; if (!color) uC.value.setRGB((h[0] * .6 + s[0] * .4) * 1.12, (h[1] * .6 + s[1] * .4) * 1.12, (h[2] * .6 + s[2] * .4) * 1.12); });
}

// 樹洞和草叢裡的眼睛：一對一對，偶爾眨一下，看久了會換位置。list [x,y,z,大小]
export function eyes(K, list, color = '#ffe07a') {
  const A = []; for (const l of list) A.push(l[0], l[1], l[2], l[3] ?? .3); const g = K.inst(list.length, [['iA', A, 4]], new THREE.PlaneGeometry(1, 1)), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: K.uT, uC: { value: new THREE.Color(color) } },
    vertexShader: 'attribute vec4 iA; uniform float uT; varying vec2 vUv; varying float vO; void main(){ vUv=uv; float s=iA.x*3.7+iA.z, t=uT+s; float on=step(.35,fract(t*.055)); float b=mod(t,3.7); vO=on*(1.-smoothstep(.0,.07,b)*(1.-smoothstep(.10,.18,b))); vec4 p=viewMatrix*vec4(iA.xyz,1.); p.x+=sin(floor(t*.4)*9.)*.04; p.xy+=position.xy*vec2(iA.w,iA.w*.5); p.z+=.1; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 uC; varying vec2 vUv; varying float vO; void main(){ vec2 q=(vUv-.5)*vec2(2.,1.); q.x=abs(q.x)-.55; float r=length(q*vec2(2.7,2.7/max(vO,.05))); if(r>1.||vO<.04) discard; float pu=step(.3,length(q*vec2(6.,2.4)+vec2(.1,0.))); gl_FragColor=vec4(uC*(.35+1.1*pu),1.); }' });
  const me = new THREE.Mesh(g, m); me.renderOrder = 4; me.name = 'eyes'; return own(K, me);
}

// 旋轉體（法線是順的，不會一格一格）：prof [[半徑, 高度, [r,g,b]]…] 由下往上，at(x,y,z) 可以再彎一下
export function lathe(K, mat, x, y, z, prof, { n = 16, tilt = 0, wob = 0, seed = 1, us = 2 } = {}) {
  const g = K.geo(mat), D = K.def(mat), b = g.p.length / 3; prof.forEach(([r, t, c], j) => { const p = prof[Math.max(0, j - 1)], q = prof[Math.min(prof.length - 1, j + 1)], dr = q[0] - p[0], dt = q[1] - p[1], l = Math.hypot(dr, dt) || 1; for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, w = r * (1 + (hash(i % n, seed) - .5) * wob), P = K.pt(x + Math.sin(a) * w, y + t - Math.sin(a) * w * tilt, z + Math.cos(a) * w), N = K.v.set(Math.sin(a) * dt / l, -dr / l, Math.cos(a) * dt / l).transformDirection(K.mx); g.p.push(P.x, P.y, P.z); g.n.push(N.x, N.y, N.z); g.u.push(i / n * us, (t * 1.3 + j * .2) / D[2]); g.c.push(...c); } });
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i, c = a + n + 1; g.i.push(a, a + 1, c + 1, a, c + 1, c); }
}
// 會發光的大蕈（比人高）：靛紫色的傘、藍綠色的菌褶
export function toadstool(K, x, z, h, w, { y = 0, bend = .15, cap = [.40, .34, .86], seed = 1 } = {}) {
  const X = x + bend * h, C = k => cap.map(v => v * k); K.foots.push([[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]]);
  tube(K, 'whitewood', [[x, y - .15, z, w * .26], [x + bend * h * .1, y + h * .35, z, w * .16], [x + bend * h * .5, y + h * .75, z, w * .14], [X, y + h + .02, z, w * .17]], { seg: 7, sub: 3, tint: [.72, .95, .98], moss: .35, rough: .06, low: () => y });
  const n = 16, tilt = bend * .5; lathe(K, 'plain', X, y + h, z, [[.1, .10, [.15, .7, .8]], [.5, .0, [.35, 1.5, 1.5]], [.96, -.10, [.6, 2.5, 2.3]]].map(([r, t, c]) => [r * w, t * w, c]), { n, tilt, wob: .08, seed }); lathe(K, 'capskin', X, y + h, z, [[.96, -.11, C(.62)], [1.02, -.03, C(.8)], [.97, .12, C(.95)], [.82, .29, C(1.05)], [.58, .43, C(1.15)], [.3, .52, C(1.22)], [.02, .55, C(1.25)]].map(([r, t, c]) => [r * w, t * w, c]), { n, tilt, wob: .08, seed });
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, q = .22 + (i % 3) * .27, t = .545 - q ** 2.6 * .5; K.cyl('capskin', X + Math.sin(a) * q * w, y + h + t * w - .015 - Math.sin(a) * q * w * tilt, z + Math.cos(a) * q * w, w * (.09 - (i % 2) * .03), w * .05, w * .045, { seg: 7, rz: -Math.sin(a) * q * 1.05, rx: Math.cos(a) * q * 1.05, tint: [.92, 1.16, 1.2] }); }
  K.glow(X, y + h - .08, z + .1, w * 3.4, '#46e0dc', .5); K.pool(x + bend * h * .5, y + .04, z + .25, w * 3.6, '#36c8cc', .34);
}
