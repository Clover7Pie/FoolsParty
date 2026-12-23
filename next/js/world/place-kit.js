// 蓋場景用的工具：把很多方塊、柱子、面片依材質併成幾個大模型（繪製次數少），
// 樹葉、草、光暈、煙、飄塵用 instancing，風吹在 shader 裡做。
import * as THREE from 'three';
import { softOn, Px, RAMP, ramp, rng, hash, mixc, pickR, noise, PPU, stonesPx, plasterPx, planksPx, timberPx, tilesPx, thatchPx, cliffPx, brickPx, clothPx, barrelPx, cratePx, windowPx, grassPx } from './tex.js';
import * as C from './tex-cards.js';

// ---------- 材質（貼圖整個網頁只做一次，換地點時重用） ----------
const cache = new Map(); const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const px = (k, f) => memo(`px:${k}`, f), texOf = (k, f, o) => memo(`tex:${k}`, () => f().tex(o));
export const dropTex = k => { const t = cache.get(`tex:${k}`); if (t) { t.dispose(); cache.delete(`tex:${k}`); } };
export const ramps2 = { cloth1: [ramp('#5a1f28', '#8a2f30', '#b5443c', '#cf6248'), ramp('#a08a78', '#c8b496', '#e6d6b4', '#f6ecd2')], cloth2: [ramp('#22365a', '#34557f', '#4a75a4', '#6e9ac0'), ramp('#a08a78', '#c8b496', '#e6d6b4', '#f6ecd2')], cloth3: [ramp('#234a3a', '#33694a', '#4b8a58', '#74ab6a'), ramp('#a8823a', '#cfa448', '#ecc860', '#fbe59a')], white: [ramp('#a7a3bd', '#cfcad8', '#ebe6e6', '#fffaf0'), ramp('#a7a3bd', '#cfcad8', '#ebe6e6', '#fffaf0')], navy: [ramp('#1c2648', '#2b3a68', '#3e528a', '#5f78ae'), ramp('#1c2648', '#2b3a68', '#3e528a', '#5f78ae')], red: [ramp('#4a1626', '#7a2230', '#a8343a', '#cc5548'), ramp('#4a1626', '#7a2230', '#a8343a', '#cc5548')] };
const DEF = {
  timber: [() => timberPx(), 4, 1], wood: [() => planksPx(), 4, 4], woodH: [() => planksPx({ horiz: true, seed: 9, pw: 9 }), 4, 4], woodDark: [() => planksPx({ R: RAMP.timber, seed: 5 }), 4, 4], woodGray: [() => planksPx({ R: RAMP.woodGray, seed: 11 }), 4, 4], woodRed: [() => planksPx({ R: ramp('#3a1d24', '#572a2c', '#773a34', '#94503e', '#ad6a4c', '#c98a62'), seed: 13, pw: 9 }), 4, 4], floor: [() => planksPx({ R: ramp('#3e2c2c', '#584038', '#735648', '#8d6d58', '#a6866c', '#c0a284'), seed: 21, horiz: true, pw: 12, N: 256 }), 8, 8],
  plaster: [() => plasterPx(), 4, 4], plasterShop: [() => plasterPx(RAMP.plaster, 9, 256, 0), 8, 8], plasterB: [() => plasterPx(RAMP.plasterBlue, 5), 4, 4], plasterP: [() => plasterPx(RAMP.plasterPink, 7), 4, 4],
  stone: [() => stonesPx({ R: RAMP.stoneWarm, M: 128, cw: 19, ch: 12, row: true, seed: 4, moss: .16 }), 8, 4], stoneG: [() => stonesPx({ R: RAMP.stone, M: 128, cw: 21, ch: 13, row: true, seed: 14, moss: .1 }), 8, 4], cliff: [() => cliffPx(), 8, 4], cliffD: [() => cliffPx(RAMP.ash, 13, 0), 8, 4], stoneD: [() => stonesPx({ R: ramp('#1e1a2c', '#2e2740', '#403754', '#554a68', '#70627e', '#94849a'), M: 128, cw: 21, ch: 13, row: true, seed: 24, moss: 0 }), 8, 4], brick: [() => brickPx(), 2, 2], slate: [() => stonesPx({ R: RAMP.stoneBlue, N: 128, cw: 21, ch: 16, row: true, seed: 6, jit: .3, moss: 0 }), 4, 4],
  roofRed: [() => tilesPx(RAMP.roofRed), 4, 4], roofBlue: [() => tilesPx(RAMP.roofBlue, { seed: 18, moss: .14 }), 4, 4], roofTeal: [() => tilesPx(RAMP.roofTeal, { seed: 28 }), 4, 4], roofBrown: [() => tilesPx(RAMP.roofBrown, { seed: 38, square: true, tw: 9.2 }), 4, 4], roofPurple: [() => tilesPx(RAMP.roofPurple, { seed: 48, moss: .1 }), 4, 4], thatch: [() => thatchPx(), 4, 4],
  barrel: [() => barrelPx(), 2, 1], crate: [() => cratePx(), 1, 1], grass: [() => grassPx(), 8, 8], straw: [() => thatchPx(RAMP.straw, 19), 4, 4],
  cloth1: [() => clothPx(...ramps2.cloth1), 2, 2], cloth2: [() => clothPx(...ramps2.cloth2), 2, 2], cloth3: [() => clothPx(...ramps2.cloth3), 2, 2], white: [() => clothPx(...ramps2.white), 2, 2], navy: [() => clothPx(...ramps2.navy), 2, 2], red: [() => clothPx(...ramps2.red), 2, 2],
  win: [() => windowPx(), 1, 1, { clip: 1, glow: 1 }], winA: [() => windowPx(20, 32, { arch: true }), 1, 1, { clip: 1, glow: 1 }], winDark: [() => windowPx(26, 34, { lit: false }), 1, 1, { clip: 1 }], door: [() => C.doorPx(), 1, 1, { clip: 1 }], paper: [() => C.paperPx(), 1, 1, { clip: 1 }], signs: [() => C.signsPx(), 1, 1, { clip: 1 }], bannerRed: [() => C.bannerPx('red'), 1, 1, { clip: 1, wave: 1 }], bannerBlue: [() => C.bannerPx('blue'), 1, 1, { clip: 1, wave: 1 }], flag: [() => C.flagPx(), 1, 1, { clip: 1, wave: 1 }], rock: [() => stonesPx({ R: RAMP.stone, N: 128, cw: 32, ch: 26, seed: 33, jit: 1, gap: -.6, moss: .22, crack: .5, tone: 1.2 }), 4, 4], ivy: [() => C.ivyPx(), 1, 1, { clip: 1, up: 1 }], fringe: [() => C.fringePx(), 4, .5, { clip: 1, dbl: 1 }],
  lamp: [() => new Px(4, 4, true).each(() => 0xffe2a0), 1, 1, { glow: 3 }], metal: [() => new Px(16, 16, true).each((x, y) => pickR(RAMP.stoneBlue, y % 8 === 0 ? 4 : y % 8 === 7 ? 0 : 1.4 + hash(x >> 1, y, 1))), .5, .5], gold: [() => new Px(16, 16, true).each((x, y) => pickR(ramp('#7a4a1c', '#b57b28', '#e6b043', '#ffe08a', '#fff4c0'), 1.4 + (y % 8 < 2 ? 1.4 : 0) + hash(x >> 1, y >> 1, 1))), .5, .5], plain: [() => new Px(4, 4, true).each(() => 0xffffff), 1, 1], rope: [() => new Px(8, 8, true).each((x, y) => pickR(RAMP.straw, (x + y) % 4 === 0 ? 0 : (x + y) % 4 === 1 ? 3 : 2)), .25, .25],
};
// 其他地點用的額外材質（places.js 的主題表會加進來）
export const defMat = (k, f, su, sv, o) => { DEF[k] = [f, su, sv, o]; };
const P_SRC = `float pn(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(pn(i),pn(i+vec2(1,0)),f.x),mix(pn(i+vec2(0,1)),pn(i+vec2(1,1)),f.x),f.y); }`;

export const puffTex = () => memo('tex:puff', () => { const p = new Px(20, 20); p.each((x, y) => { const d = Math.hypot(x - 9.5, y - 9.5) / 9.5 + (noise(x, y, 5, 0, 2) - .5) * .7; if (d > .8) return null; return pickR(ramp('#8b86a6', '#b3adbf', '#d9d1d2', '#f2e8da'), 1.6 - (x - 9.5) * .1 - (y - 9.5) * .14); }); return p.bleed().tex({ repeat: false }); });

export class Kit {
  constructor(world) { this.world = world; this.g = new Map(); this.mx = new THREE.Matrix4(); this.st = []; this.plants = []; this.leaves = []; this.glows = []; this.lamps = []; this.smokes = []; this.pools = []; this.shafts = []; this.anim = []; this.foots = []; this.owned = []; this.r = rng(4); this.v = new THREE.Vector3(); this.uT = { value: 0 }; this.uLamp = { value: 1 }; this.uCam = { value: new THREE.Vector3() }; this.mats = []; this.defs = {}; }
  // 區域座標：push 之後的東西都跟著移動、旋轉
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.st.push(this.mx.clone()); this.mx.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); return this; }
  pushM(m) { this.st.push(this.mx.clone()); this.mx.multiply(m); return this; }
  pop() { this.mx = this.st.pop(); return this; }
  pt(x, y, z) { return this.v.set(x, y, z).applyMatrix4(this.mx).clone(); }
  geo(k) { let g = this.g.get(k); if (!g) this.g.set(k, g = { p: [], n: [], u: [], c: [], i: [] }); return g; }
  def(k) { return this.defs[k] || DEF[k]; }
  // 四個點（逆時針）；uv 用單位長度；cols 每個角的明暗（或 [r,g,b]）
  quad(k, a, b, c, d, { uv, cols, n, tint = 1, tris } = {}) {
    const g = this.geo(k), D = this.def(k), base = g.p.length / 3, P = [a, b, c, d].map(q => this.pt(...q)), su = D?.[1] || 1, sv = D?.[2] || 1;
    const N = n ? new THREE.Vector3(...n).transformDirection(this.mx) : new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[3], P[0])).normalize(); if (!n && N.lengthSq() < .5) N.subVectors(P[2], P[1]).cross(new THREE.Vector3().subVectors(P[3], P[1])).normalize();
    if (!uv) { const w = P[0].distanceTo(P[1]), h = P[0].distanceTo(P[3]); uv = [0, 0, w, 0, w, h, 0, h]; }
    P.forEach((q, i) => { g.p.push(q.x, q.y, q.z); g.n.push(N.x, N.y, N.z); g.u.push(uv[i * 2] / su, uv[i * 2 + 1] / sv); const s = cols ? cols[i] : 1, S = Array.isArray(s) ? s : [s, s, s], t = Array.isArray(tint) ? tint : [tint, tint, tint]; g.c.push(S[0] * t[0], S[1] * t[1], S[2] * t[2]); });
    g.i.push(base, base + 1, base + 2, base, base + 2, base + 3); void tris; return this;
  }
  // 方塊：(x,y,z) 是底面中心；ao 讓靠地面的地方變暗
  box(k, x, y, z, w, h, d, { ry = 0, rz = 0, rx = 0, tint = 1, ao = 0, aoTop = 0, uo = null, along = false, faces = 'xXYzZ', bottom = false } = {}) {
    if (ry || rz || rx) { this.pushM(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); x = y = z = 0; }
    const u0 = uo ?? (Math.abs(x * 3.7 + z * 1.9 + y) % 4), a = w / 2, b = d / 2, T = { tint };
    const side = (p, q, len, off) => { // p→q 底邊
      const uv = (y0, y1) => (along ? [y0 + off, u0, y0 + off, u0 + len, y1 + off, u0 + len, y1 + off, u0] : [u0 + off, y0, u0 + off + len, y0, u0 + off + len, y1, u0 + off, y1]);
      const H = ao && h > .9 ? .7 : h, lo = 1 - ao, mid = ao && h <= .9 ? 1 - ao * .25 : 1;
      const Y = [[0, H, lo, mid]]; if (H < h) { if (aoTop && h > 1.4) { Y.push([H, h - .5, 1, 1], [h - .5, h, 1, 1 - aoTop]); } else Y.push([H, h, 1, 1 - aoTop]); }
      for (const [y0, y1, s0, s1] of Y) this.quad(k, [p[0], y + y0, p[1]], [q[0], y + y0, q[1]], [q[0], y + y1, q[1]], [p[0], y + y1, p[1]], { uv: uv(y0, y1), cols: [s0, s0, s1, s1], ...T });
    };
    if (faces.includes('Z')) side([x - a, z + b], [x + a, z + b], w, 0); if (faces.includes('X')) side([x + a, z + b], [x + a, z - b], d, w); if (faces.includes('z')) side([x + a, z - b], [x - a, z - b], w, w + d); if (faces.includes('x')) side([x - a, z - b], [x - a, z + b], d, 2 * w + d);
    if (faces.includes('Y')) this.quad(k, [x - a, y + h, z + b], [x + a, y + h, z + b], [x + a, y + h, z - b], [x - a, y + h, z - b], { uv: d > w ? [0, u0, 0, u0 + w, d, u0 + w, d, u0] : [u0, 0, u0 + w, 0, u0 + w, d, u0, d], ...T });
    if (bottom) this.quad(k, [x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], { uv: [0, 0, w, 0, w, d, 0, d], tint: .55 });
    if (ry || rz || rx) this.pop(); return this;
  }
  // 兩點之間的樑：木紋沿著長度
  beam(k, p, q, w = .16, d = .1, { tint = 1, up = [0, 0, 1] } = {}) {
    const a = new THREE.Vector3(...p), b = new THREE.Vector3(...q), y = b.clone().sub(a), L = y.length(); y.normalize(); const z = new THREE.Vector3(...up), x = y.clone().cross(z).normalize(); if (x.lengthSq() < .1) x.set(1, 0, 0); z.copy(x).cross(y);
    this.pushM(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a)); this.box(k, 0, 0, 0, w, L, d, { tint, along: k === 'timber', uo: (Math.abs(p[0] * 7.3 + p[1] * 3.1) * 8 | 0) / 8 % 1, bottom: true }); this.pop(); return this;
  }
  cyl(k, x, y, z, r0, r1, h, { seg = 8, cap = k, tint = 1, ao = 0, us = 1, rx = 0, rz = 0, ry = 0, open = false } = {}) {
    this.pushM(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
    const g = this.geo(k), D = this.def(k), base = g.p.length / 3, t = Array.isArray(tint) ? tint : [tint, tint, tint], per = Math.max(1, Math.round(2 * Math.PI * Math.max(r0, r1) * us / D[1])) * D[1];
    for (let j = 0; j < 2; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, r = j ? r1 : r0, q = this.pt(Math.sin(a) * r, j * h, Math.cos(a) * r), n = new THREE.Vector3(Math.sin(a), (r0 - r1) / h, Math.cos(a)).normalize().transformDirection(this.mx), s = j ? 1 : 1 - ao; g.p.push(q.x, q.y, q.z); g.n.push(n.x, n.y, n.z); g.u.push(i / seg * per / D[1], j * h / D[2]); g.c.push(s * t[0], s * t[1], s * t[2]); }
    for (let i = 0; i < seg; i++) { const a = base + i, b = a + seg + 1; g.i.push(a, a + 1, b + 1, a, b + 1, b); }
    if (!open && r1 > .01) for (let i = 0; i < seg; i += 1) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, A = [Math.sin(a) * r1, h, Math.cos(a) * r1], B = [Math.sin(b) * r1, h, Math.cos(b) * r1]; this.quad(cap, [0, h, 0], A, B, B, { uv: [r1, r1, r1 + A[0], r1 - A[2], r1 + B[0], r1 - B[2], r1 + B[0], r1 - B[2]], n: [0, 1, 0], tint }); }
    this.pop(); return this;
  }
  tri(k, a, b, c, o) { return this.quad(k, a, b, c, c, o); }
  // 直立的圖片（門、窗、公告）：正面朝 +z，底邊中心在 (x,y,z)
  card(k, x, y, z, w, h, { ry = 0, tint = 1, uv = [0, 0, 1, 0, 1, 1, 0, 1], rx = 0 } = {}) { this.pushM(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(1, 1, 1))); this.quad(k, [-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { uv, tint }); this.pop(); return this; }
  // ---------- 植物、光 ----------
  plant(name, x, y, z, s = 1, tint = 1) { const p = this.pt(x, y, z); this.plants.push([p.x, p.y, p.z, C.PLANTS.indexOf(name), s, tint]); return this; }
  leaf(x, y, z, s, n, row, col, tint = 1, rot = [0, 0, 0]) { const p = this.pt(x, y, z), N = new THREE.Vector3(...n).transformDirection(this.mx); this.leaves.push([p.x, p.y, p.z, s, N.x, N.y, N.z, row, col, tint, ...rot]); return this; }
  // 一團樹葉：橢圓球面上貼滿葉片，法線朝外（光影才會是一整團）
  blob(x, y, z, rx, ry, rz, { n = 12, row = 0, size = 1.3, tint = 1, cy = y, squash = .5 } = {}) {
    const r = this.r; for (let i = 0; i < n; i++) { const u = 1 - (i + .5) / n * 1.75, a = i * 2.39996 + r() * .5, q = Math.sqrt(Math.max(0, 1 - u * u)), dx = Math.cos(a) * q, dz = Math.sin(a) * q, dy = u; if (dz < -.75 && dy < .3) continue;
      const ny = dy * .9 + (y - cy) * .12 + .22, k = .66 + .34 * Math.min(1, Math.max(0, dy * .6 + .55)); this.leaf(x + dx * rx * .82, y + dy * ry * .82, z + dz * rz * .82, size * (.82 + r() * .4), [dx, ny, dz * .75 + squash], row, (r() * 3) | 0, tint * k * (.92 + r() * .16), [-dy * .35, dx * .55, (r() - .5) * 1.1]); }
    return this;
  }
  glow(x, y, z, s, color = '#ffb052', i = 1) { const p = this.pt(x, y, z), c = new THREE.Color(color); this.glows.push([p.x, p.y, p.z, s, c.r * i, c.g * i, c.b * i]); return this; }
  lamp(x, y, z, { i = 5, r = 6, color = '#ffa850', pri = 0, glow = 1.5, pool = 0 } = {}) { const p = this.pt(x, y, z); this.lamps.push({ x: p.x, y: p.y, z: p.z, i, r, color, pri }); if (glow) this.glow(x, y, z, glow, color, .8); if (pool) this.pool(x, pool > 0 ? 0 : -pool, z + .3, 2.6); return this; }
  pool(x, y, z, s, color = '#ff9a42', i = .32) { const p = this.pt(x, y, z), c = new THREE.Color(color); this.pools.push([p.x, p.y + .03, p.z, s, c.r * i, c.g * i, c.b * i]); return this; }
  smoke(x, y, z, s = 1, tint = 1) { const p = this.pt(x, y, z); this.smokes.push([p.x, p.y, p.z, s, tint]); return this; }
  // 會動的零件（風車、水車、布）：自己一個 Mesh
  part(fn, tick) { const k = new Kit(this.world); k.defs = this.defs; k.uT = this.uT; k.uLamp = this.uLamp; fn(k); const g = new THREE.Group(); this.st.length || this.mx; g.applyMatrix4(this.mx); k.build(g, { mats: this.mats }); this.anim.push({ g, tick }); this.owned.push(...k.owned); return g; }

  // ---------- 完成 ----------
  material(k) {
    const D = this.def(k), o = D[3] || {}, map = o.water ? null : o.tex || texOf(D[4] || k, D[0] || DEF[D[4]][0], { repeat: !o.clip || k === 'fringe' });
    const m = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: o.clip ? .5 : 0, side: o.dbl ? THREE.DoubleSide : THREE.FrontSide });
    if (o.glow) { m.emissive.set('#ffffff'); m.emissiveMap = map; m.userData.glow = o.glow; const u = this.uLamp; m.onBeforeCompile = s => { s.uniforms.uLamp = u; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLamp;\nvoid main() {').replace('#include <emissivemap_fragment>', `vec4 eC=texture2D(emissiveMap,vEmissiveMapUv); totalEmissiveRadiance=eC.rgb*smoothstep(.25,.75,eC.r-eC.b*.35)*uLamp*${o.glow === 3 ? '3.2' : '.95*vec3(1.,.9,.72)'};`); }; }
    if (o.water) this.waterMat(m, o); if (o.wave) { const u = this.uT; m.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position; { float k=(1.-color.r)*4.; transformed.z+=sin(uT*2.2+position.x*2.6+position.y*1.7)*.09*k; transformed.x+=sin(uT*1.7+position.y*2.)*.03*k; }`).replace('#include <color_vertex>', 'vColor=vec3(1.);'); }; m.side = THREE.DoubleSide; }
    this.owned.push(m); return m;
  }
  waterMat(m, o) {
    const u = this.uT, L = o.water; m.map = null; m.customProgramCacheKey = () => `water|${L}|${!!o.fall}|${o.wide || 2.6}`; /* 每種水各編譯一次，不然熔岩會拿到水的著色器 */ m.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=uv;');
      const lava = L === 'lava', fall = o.fall;
      s.fragmentShader = `uniform float uT; varying vec2 vW; ${P_SRC}\n` + s.fragmentShader.replace('#include <map_fragment>', `
        vec2 q=${softOn ? 'vW' : 'floor(vW*32.)/32.'}; float t=${softOn ? 'uT' : 'floor(uT*12.)/12.'}; float ed=min(q.x,${(o.wide || 2.6).toFixed(2)}-q.x);
        ${fall ? `
          // 瀑布：vColor.g 是從上緣 0 流到底 1，1～2 是底下水面的泡沫。很多條細的水線往下衝，上緣和底部是白的
          float h=vColor.g, f=.5; vec3 wc, c0=${lava ? 'vec3(.45,.05,.01), c1=vec3(.85,.18,.03), c2=vec3(1.,.5,.08), c3=vec3(1.,.88,.4)' : 'vec3(.13,.34,.50), c1=vec3(.30,.58,.74), c2=vec3(.62,.83,.92), c3=vec3(.95,1.,1.)'};
          if(h>1.001){ float k=h-1., n=vn(vec2(q.x*5.,q.y*6.-t*2.2))*.6+vn(vec2(q.x*12.,q.y*12.-t*4.))*.4; if(n<.12+k*.72+smoothstep(.45,0.,ed)*.5) discard; wc=mix(c2,c3,step(.42,n-k*.25)); }
          else { if(ed<.2*vn(vec2(q.y*2.2-t*5.,q.x>1.?7.:2.))) discard;
            float col=pn(vec2(floor(q.x*16.),3.)), wob=(vn(vec2(q.x*2.5,q.y*1.4-t*2.))-.5)*.16; float s1=vn(vec2((q.x+wob)*19.,q.y*.9-t*5.4)), s2=vn(vec2((q.x+wob)*7.5+4.,q.y*.55-t*3.6)), s3=vn(vec2(q.x*32.,q.y*1.8-t*7.)); f=s1*.40+s2*.26+col*.22+s3*.16;
            wc=mix(c0,c1,step(.36,f)); wc=mix(wc,c2,step(.50,f)); wc=mix(wc,c3,step(.66,f));
            float e=vn(vec2(q.x*9.,q.y*4.-t*5.)); wc=mix(wc,c3,step(h,.05+.10*e)); wc=mix(wc,c2,step(.70+.22*e,h)); wc=mix(wc,c3,step(.80+.24*vn(vec2(q.x*13.,q.y*6.-t*6.)),h)); wc*=mix(.86,1.06,smoothstep(.05,.7,h)); }`
        : `float fl=t*${lava ? '.18' : '.62'}; float a=vn(vec2(q.x*4.2+sin(q.y*1.3)*.5,q.y*1.9-fl*1.4)), b=vn(vec2(q.x*8.4+3.,q.y*3.6-fl*2.4)); float f=a*.62+b*.38;
        vec3 wc=mix(${lava ? 'vec3(.22,.03,.03),vec3(.75,.12,.03)' : 'vec3(.045,.155,.25),vec3(.075,.235,.33)'},step(.40,f)); wc=mix(wc,${lava ? 'vec3(1.,.42,.06)' : 'vec3(.13,.36,.45)'},step(.56,f)); wc=mix(wc,${lava ? 'vec3(1.,.85,.35)' : 'vec3(.55,.80,.84)'},step(.68,f)*step(.5,vn(vec2(q.x*9.,q.y*3.-fl*2.))));
        float foam=step(ed,.10+.16*vn(vec2(q.y*3.-fl*1.6,q.x*2.))); wc=mix(wc,${lava ? 'vec3(1.,.7,.2)' : 'vec3(.86,.95,.95)'},foam*.85);`}
        diffuseColor.rgb=wc*vColor.r;`).replace('#include <emissivemap_fragment>', lava ? 'totalEmissiveRadiance=wc*wc*vec3(.95,.8,.6);' : `float gl=step(.985,pn(floor(vW*32.)+floor(uT*3.)))*step(.45,f); totalEmissiveRadiance=vec3(1.,.86,.62)*gl*${fall ? '.0' : '2.6'}+wc*${fall ? '.14' : '.10'};`).replace('#include <color_fragment>', ''); };
  }
  build(group, { shadowOff = [] } = {}) {
    for (const [k, g] of this.g) {
      const o = this.def(k)[3] || {}, b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); b.setIndex(g.i);
      const m = new THREE.Mesh(b, this.material(k)); m.name = k; m.receiveShadow = !o.glow; m.castShadow = !o.noCast && !o.glow && !o.water && !shadowOff.includes(k); if (o.clip) m.customDepthMaterial = this.depth(m.material.map); group.add(m); this.owned.push(b);
    }
    if (this.leaves.length) group.add(this.leafMesh()); if (this.plants.length) group.add(...this.plantMesh()); if (this.glows.length) group.add(this.glowMesh(this.glows, false)); if (this.pools.length) group.add(this.glowMesh(this.pools, true)); if (this.smokes.length) group.add(this.smokeMesh());
    for (const a of this.anim) group.add(a.g); return group;
  }
  depth(map) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5, side: THREE.DoubleSide }); this.owned.push(d); return d; }
  inst(n, attrs, geo) { const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]); g.instanceCount = n; for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); this.owned.push(g); return g; }
  leafMesh() {
    const L = this.leaves, map = texOf('leafAtlas', C.leafAtlas, { repeat: false }), rows = C.LEAF_ROWS.length, A = [], N = [], U = [], R = []; L.sort((a, b) => a[2] - b[2]);
    for (const l of L) { A.push(l[0], l[1], l[2], l[3]); N.push(l[4], l[5], l[6], l[9]); U.push(l[8] / 4, 1 - (l[7] + 1) / rows); R.push(l[10], l[11], l[12]); }
    const g = this.inst(L.length, [['iA', A, 4], ['iN', N, 4], ['iU', U, 2], ['iR', R, 3]], new THREE.PlaneGeometry(1, 1)), uT = this.uT;
    const inj = s => { s.uniforms.uT = uT; s.vertexShader = `uniform float uT; attribute vec4 iA,iN; attribute vec2 iU; attribute vec3 iR; varying float vK;
      mat3 rot(vec3 a){ float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y),cz=cos(a.z),sz=sin(a.z); return mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cx,sx,0.,-sx,cx)*mat3(cz,sz,0.,-sz,cz,0.,0.,0.,1.); }\n` + s.vertexShader
      .replace('#include <begin_vertex>', `float wv=sin(uT*1.3+iA.x*.55+iA.z*.4)+.5*sin(uT*2.9+iA.x*1.7+iA.y); vec3 transformed=rot(iR+vec3(0.,0.,wv*.035))*(position*iA.w)+iA.xyz+vec3(wv*.045,sin(uT*2.1+iA.x*2.+iA.y*3.)*.018,0.); vK=iN.w;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(iN.xyz);').replace('#include <uv_vertex>', `#include <uv_vertex>\n #ifdef USE_MAP\n vMapUv=iU+uv*vec2(.25,${(1 / rows).toFixed(6)});\n #endif`); };
    const m = new THREE.MeshLambertMaterial({ map, alphaTest: .45 }); m.onBeforeCompile = s => { inj(s); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vK;'); };
    const d = this.depth(map); d.onBeforeCompile = inj; const me = new THREE.Mesh(g, m); me.customDepthMaterial = d; me.castShadow = true; me.receiveShadow = false; me.frustumCulled = false; me.name = 'leaves'; this.owned.push(m); return me;
  }
  plantMesh() {
    const map = texOf(`plants:${this.tk || ''}`, () => C.plantAtlas(this.tg), { repeat: false }), P = this.plants, geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0); const uT = this.uT;
    const mk = list => { const A = [], U = []; for (const p of list) { A.push(p[0], p[1], p[2], p[4]); U.push((p[3] % 8) / 8, p[3] < 8 ? .5 : 0, p[5], hash(p[0] * 9 | 0, p[2] * 9 | 0, 3) > .5 ? 1 : -1); } const g = this.inst(list.length, [['iA', A, 4], ['iU', U, 4]], geo);
      const m = new THREE.MeshLambertMaterial({ map, alphaTest: .5 }); m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT; attribute vec4 iA,iU; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', `float ph=iA.x*.8+iA.z*.6; vec3 transformed=position*iA.w; transformed.x+=position.y*position.y*(sin(uT*1.7+ph)*.09+sin(uT*3.7+ph*2.)*.04)*iA.w; transformed+=iA.xyz; vK=iU.z*mix(.72,1.12,position.y);`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(-.1,1.,.35));').replace('#include <uv_vertex>', '#include <uv_vertex>\n #ifdef USE_MAP\n vMapUv=iU.xy+vec2(iU.w>0.?uv.x:1.-uv.x,uv.y)*vec2(.125,.5);\n #endif'); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vK;'); };
      const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.frustumCulled = false; this.owned.push(m); return me; };
    // 重要的（花、作物）一定畫；普通草依畫質減量
    const keep = P.filter(p => p[3] > 4), grass = P.filter(p => p[3] <= 4).sort((a, b) => hash(a[0] * 50 | 0, a[2] * 50 | 0) - hash(b[0] * 50 | 0, b[2] * 50 | 0)), out = []; if (keep.length) { const k = mk(keep); k.name = 'flowers'; out.push(k); } if (grass.length) { const g = mk(grass); g.name = 'tufts'; g.userData.full = grass.length; this.tufts = g; out.push(g); } return out;
  }
  glowMesh(list, flat) {
    const map = memo('tex:glow', () => { const p = new Px(32, 32); p.each((x, y) => { const d = Math.hypot(x - 15.5, y - 15.5) / 15.5, a = Math.max(0, 1 - d); const v = Math.round((a * a * a * .55 + a ** 10 * .55) * 255); p.set(x, y, 0xffffff, Math.min(255, v)); return null; }); const t = p.tex({ repeat: false }); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; });
    const A = [], K = []; for (const l of list) { A.push(l[0], l[1], l[2], l[3]); K.push(l[4], l[5], l[6]); } const g = this.inst(list.length, [['iA', A, 4], ['iC', K, 3]], new THREE.PlaneGeometry(1, 1)), uL = this.uLamp, uT = this.uT;
    const m = new THREE.ShaderMaterial({ uniforms: { uMap: { value: map }, uL, uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
      vertexShader: `attribute vec4 iA; attribute vec3 iC; uniform float uT; varying vec2 vUv; varying vec3 vC; void main(){ vUv=uv; float f=1.+sin(uT*8.+iA.x*7.)*.03+sin(uT*19.+iA.z*5.)*.02; vC=iC*f; ${flat ? 'vec4 p=viewMatrix*vec4(iA.xyz+vec3(position.x,0.,-position.y)*iA.w,1.);' : 'vec4 p=viewMatrix*vec4(iA.xyz,1.)+vec4(position.xy*iA.w*f,.25,0.);'} gl_Position=projectionMatrix*p; }`,
      fragmentShader: 'uniform sampler2D uMap; uniform float uL; varying vec2 vUv; varying vec3 vC; void main(){ gl_FragColor=vec4(vC*texture2D(uMap,vUv).a*uL*1.5/(.5+uL),1.); }' });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5; me.name = flat ? 'pools' : 'glows'; this.owned.push(m); return me;
  }
  smokeMesh() {
    const map = puffTex();
    const A = [], N = 7; for (const s of this.smokes) for (let i = 0; i < N; i++) A.push(s[0], s[1], s[2], s[3], i / N, s[4]); const AA = [], B = []; for (let i = 0; i < A.length; i += 6) { AA.push(...A.slice(i, i + 4)); B.push(A[i + 4], A[i + 5]); }
    const g = this.inst(B.length / 2, [['iA', AA, 4], ['iB', B, 2]], new THREE.PlaneGeometry(1, 1)), uT = this.uT;
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.uniforms.uT = uT; this.smokeU = s.uniforms; s.vertexShader = 'uniform float uT; attribute vec4 iA; attribute vec2 iB; varying float vA;\n' + s.vertexShader.replace('#include <project_vertex>', `float l=fract(uT*.075+iB.x+iA.x*.37); vec3 c=iA.xyz+vec3(l*l*1.5+sin(l*9.+iA.x)*.14+(iB.y>1.?sin(iB.x*47.+iA.x*9.)*.9:0.),l*2.7,0.)*iA.w; float sz=(.38+l*1.05)*iA.w; vA=smoothstep(0.,.12,l)*(1.-l)*(1.-l)*.62*iB.y; vec4 mvPosition=viewMatrix*vec4(c,1.)+vec4(position.xy*sz,0.,0.); gl_Position=projectionMatrix*mvPosition;`); s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a*=vA;'); };
    const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6; me.name = 'smoke'; this.owned.push(m); this.smokeMat = m; return me;
  }
  tick(dt, t) { this.uT.value = t; for (const a of this.anim) a.tick?.(a.g, dt, t); }
  dispose() { this.owned.forEach(o => o.dispose()); }
}
export { mixc, PPU, noise, hash, rng, RAMP };
