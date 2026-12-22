// 旅行地圖的地形：海岸線、起伏、道路、河，還有一整張畫好的地面、海面、小樹、山。
// 座標是「地圖自己的」：x 往東、z 往南（靠鏡頭），1 單位 32 像素，跟遊戲裡其他地方一樣。
import * as THREE from 'three';
import { Px, RAMP, ramp, rng, hash, noise, pickR, mixc, dith, grassPx, dirtPx, stonesPx } from './tex.js';
import { px, spline } from './map-util.js';

export const X0 = -21, X1 = 21, Z0 = -13, Z1 = 11, PPU = 32;
// 每個地點：路的終點（隊伍站的地方）；建築蓋在它後面
export const SPOT = { village: [-11.6, 4.3], forest: [-11.2, -1.9], ruins: [-6, -5.5], market: [-4.6, 3.1], capital: [.4, -1.1], port: [5.3, 4.5], volcano: [9.7, .7], nest: [5, -5.4], final: [14.4, -5.6] };
const NODE = { ...SPOT, a: [-8, 1.6], b: [-3.4, -1.9], c: [4.4, 1.3], d: [5.4, -2.4], e: [10.6, -3.6] };
// 路：兩端的節點和中間經過的點
const EDGES = [['village', 'a', [-9.9, 3.4]], ['a', 'forest', [-9.7, .2]], ['a', 'market', [-6.4, 2.9]], ['a', 'b', [-5.6, .1]], ['b', 'ruins', [-5.1, -3.6]], ['b', 'capital', [-1.5, -1.1]], ['market', 'capital', [-1.8, 1.6]], ['capital', 'c', [2.2, .7]], ['market', 'c', [.2, 3.3]], ['c', 'port', [5.4, 2.9]], ['c', 'volcano', [7, 1.7]], ['capital', 'd', [2.9, -2.4]], ['d', 'nest', [5.7, -3.9]], ['d', 'volcano', [7.9, -1.2]], ['volcano', 'e', [10.9, -1.5]], ['d', 'e', [8, -3.3]], ['e', 'final', [12.4, -4.9]]];
export const ROADS = EDGES.map(([a, b, ...m]) => ({ a, b, pts: spline([NODE[a], ...m, NODE[b]], 9) }));
const len = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
// 兩個地點之間最短的路（一串點）
export function route(from, to) {
  const D = { [from]: 0 }, prev = {}, Q = new Set(Object.keys(NODE)); while (Q.size) { let u = null; for (const n of Q) if (D[n] != null && (u == null || D[n] < D[u])) u = n; if (u == null || u === to) break; Q.delete(u); for (const r of ROADS) for (const [a, b, rev] of [[r.a, r.b, 0], [r.b, r.a, 1]]) if (a === u) { const d = D[u] + len(r.pts); if (D[b] == null || d < D[b]) { D[b] = d; prev[b] = [u, rev ? r.pts.slice().reverse() : r.pts]; } } }
  const out = []; for (let n = to; prev[n]; n = prev[n][0]) out.unshift(prev[n][1]); const P = out.flatMap((p, i) => (i ? p.slice(1) : p)); return P.length > 1 ? P : [NODE[from] || NODE.capital, NODE[to] || NODE.capital];
}
export const RIVER = spline([[1.9, -6.2], [2.7, -4.2], [1.9, -2.6], [2.9, -.6], [2.3, 1.7], [1.5, 4], [2.1, 6.2], [2, 8]], 7);

// ---------- 海岸、高度 ----------
const el = (x, z, cx, cz, rx, rz) => (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) * Math.min(rx, rz);
// 離海岸多遠：正的在陸地上
export function coast(x, z) {
  let d = Math.max(el(x, z, -1.6, -1.2, 15.2, 7.8), el(x, z, 5.4, 3.4, 4, 3.4), el(x, z, -11.4, 3.4, 4.6, 3.6)); const D = el(x, z, 14.4, -6.4, 5.2, 4.4); d = Math.max(d, D); { const t = Math.max(0, Math.min(1, (x - 9.5) / 4)); d = Math.max(d, 1.5 - Math.abs(z + 3.6 + t * 1.6) - Math.max(0, x - 13) * 2 - Math.max(0, 9 - x) * 2); }
  d -= Math.max(0, el(x, z, -.6, 7.4, 2.6, 2.3)) * 1.6; return d + (noise(x + 50, z + 50, 2.6, 0, 3) - .5) * 1.7 + (noise(x + 50, z + 50, .9, 0, 4) - .5) * .55;
}
const near = (x, z, P, r) => { let m = 9; for (const p of P) { const d = Math.hypot(x - p[0], z - p[1]); if (d < m) m = d; } return m / r; };
const S = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export class Land {
  constructor() {
    this.Q = 8; const w = this.w = (X1 - X0) * this.Q + 1, h = this.h = (Z1 - Z0) * this.Q + 1, n = w * h; this.sd = new Float32Array(n); this.rd = new Float32Array(n).fill(9); this.rv = new Float32Array(n).fill(9); this.y = new Float32Array(n);
    const st = (arr, P, pad) => { for (let k = 1; k < P.length; k++) { const [ax, az] = P[k - 1], [bx, bz] = P[k], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - X0) * this.Q)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + pad - X0) * this.Q)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - Z0) * this.Q)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + pad - Z0) * this.Q)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i / this.Q, z = Z0 + j / this.Q, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t), q = j * w + i; if (d < arr[q]) arr[q] = d; } } };
    for (const r of ROADS) st(this.rd, r.pts, 2); st(this.rv, RIVER, 2); const sp = Object.values(SPOT);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = j * w + i, x = X0 + i / this.Q, z = Z0 + j / this.Q, d = this.sd[q] = coast(x, z), flat = Math.min(1, near(x, z, sp, 2.8), S(.2, 1.7, this.rd[q]) + .12, S(.2, 1.4, this.rv[q])), hill = Math.max(0, noise(x + 70, z + 70, 3.4, 0, 9) - .34) * 1.9 * flat * S(.5, 2, d); this.y[q] = -.95 + S(-.55, .3, d) * 1.4 + S(.3, 1.4, d) * .12 + hill; }
  }
  at(a, x, z) { const fx = Math.max(0, Math.min(this.w - 1.001, (x - X0) * this.Q)), fz = Math.max(0, Math.min(this.h - 1.001, (z - Z0) * this.Q)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * this.w + i; return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + this.w] * (1 - u) + a[q + this.w + 1] * u) * v; }
  hAt(x, z) { return this.at(this.y, x, z); }
  mesh(mat) {
    const nx = (X1 - X0) * 3, nz = (Z1 - Z0) * 3, g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.hAt(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = m.castShadow = true; return m;
  }
  sdTex() { const d = new Uint8Array(this.w * this.h * 4); for (let i = 0; i < this.sd.length; i++) { d[i * 4] = Math.max(0, Math.min(255, 128 + this.sd[i] * 32)); d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, this.w, this.h); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
}

// ---------- 地面的圖（分段畫，畫的時候畫面不會停住） ----------
const DEMON = ramp('#1c1626', '#2a2034', '#3a2c42', '#4c3a50', '#624c60', '#7c6272'), SNOWG = ramp('#7f8ba8', '#9aa6be', '#b8c2d4', '#d2dae4', '#e6ebee', '#f8f8f4');
let paint = null;
export const pace = { ms: 9 }; // 每次畫多久就讓一次畫面（毫秒）；黑幕中等著要用時可以調大
export function paintMap(L) {
  return paint ||= (async () => {
    const W = (X1 - X0) * PPU, H = (Z1 - Z0) * PPU, p = new Px(W, H), gr = px('g:village', () => grassPx(RAMP.grass)), gd = px('g:mapdark', () => grassPx(RAMP.grassDark, 5)), gy = px('g:mapdry', () => grassPx(RAMP.grassDry, 6)), ash = px('g:mapash', () => dirtPx(RAMP.ash, 8)), dem = px('g:mapdem', () => dirtPx(DEMON, 12)), sn = px('g:mapsnow', () => dirtPx(SNOWG, 14)), sand = px('g:mapsand', () => dirtPx(RAMP.sand, 15)), di = px('d:village', () => dirtPx(RAMP.dirt)), rk = px('g:mapcliff', () => stonesPx({ R: RAMP.stoneWarm, cw: 17, ch: 11, seed: 12, jit: 1, gap: .7, moss: .2, tone: 1.8 })), cob = px('g:mapcob', () => stonesPx({ R: RAMP.stone, cw: 12, ch: 9, seed: 21, moss: .05, tone: 1.3 }));
    const zone = (x, z, [cx, cz], r, sq = 1) => 1 - Math.hypot(x - cx, (z - cz) * sq) / r, at = k => SPOT[k]; let t0 = performance.now();
    for (let y = 0; y < H; y++) {
      if (performance.now() - t0 > pace.ms) { await new Promise(r => setTimeout(r, 0)); t0 = performance.now(); }
      for (let x = 0; x < W; x++) {
        const wx = X0 + x / PPU, wz = Z0 + y / PPU, sd = L.at(L.sd, wx, wz); if (sd < -.9) { p.set(x, y, 0x2a4a66); continue; }
        const n = noise(x, y, 26, 0, 5) - .5, n2 = noise(x, y, 9, 0, 6) - .5, dt = (dith(x >> 1, y >> 1) - .5) * .13, w = n * .55 + n2 * .22 + dt, G = q => q.get(x, y); let c = G(gr);
        // 底色：每個地點附近長得不一樣
        if (zone(wx, wz, [-11.4, -3], 4.4) + w > .12 || zone(wx, wz, [-6, 6], 2) + w > .5) c = G(gd); if (zone(wx, wz, [-6, -6.5], 3.2) + w > .2 || zone(wx, wz, [-3.6, 2.6], 2.6) + w > .35) c = G(gy); if (zone(wx, wz, [5, -7.4], 3.5) + w > .16) c = G(sn);
        const va = zone(wx, wz, [9.8, -.8], 3.7) + w; if (va > .1) c = va < .2 ? G(gy) : G(ash); const de = zone(wx, wz, [14.6, -6.6], 6) + w * .8; if (de > .08) c = de < .17 ? G(gy) : de < .24 ? G(ash) : G(dem);
        // 熔岩和詛咒的裂縫
        if (va > .3 || de > .3) { const f = Math.abs(noise(x, y, 30, 0, 21) - .5) + Math.abs(noise(x, y, 11, 0, 22) - .5) * .35; if (f < .035 && hash(x >> 1, y >> 1, 3) > .1) c = va > .3 ? (f < .016 ? 0xffc04a : 0xe0521c) : (f < .016 ? 0xd46cff : 0x7a2ea8); else if (f < .06) c = mixc(c, 0x140a18, .5); }
        // 王都的石板、村子和市集的空地
        const ct = zone(wx, wz, [.4, -1.7], 2.35, 1.25) + w * .35; if (ct > .02) c = ct < .05 ? RAMP.stone[1] : G(cob); if (zone(wx, wz, [-4.6, 2.7], 1.9, 1.3) + w > .32 || zone(wx, wz, [-11.6, 3.9], 1.7, 1.5) + w > .4 || zone(wx, wz, [5.3, 3.9], 1.5, 1.3) + w > .34) c = G(di);
        // 村子的田
        for (const [fx, fz, fw, fh] of FIELDS) { const a = Math.min(wx - fx, fx + fw - wx, wz - fz, fz + fh - wz) + n2 * .1; if (a > 0) { const v = ((wz - fz) / .3) % 1; c = a < .05 ? RAMP.dirt[0] : pickR(RAMP.dirt, v < .2 ? 0 : v < .45 ? 1.4 : v < .8 ? 2.6 : 1.8); } }
        // 海岸：有的是沙灘，有的是岩壁
        const beach = noise(wx + 30, wz + 30, 3.2, 0, 41) + (wz > 2 ? .16 : -.12); if (beach > .5) { const e = sd + n2 * .22; if (e < .62) c = e > .56 ? RAMP.grass[1] : G(sand); if (e < .14) c = mixc(G(sand), 0x6a5a5a, .4); } else { const e = sd + n2 * .1; if (e < .34) c = e > .3 ? RAMP.grass[4] : e > .25 ? RAMP.grass[0] : mixc(G(rk), 0x1e1a34, e < .05 ? .45 : .12); }
        // 路、河岸
        const r = L.at(L.rd, wx, wz) + n2 * .16 + dt * .4; if (r < .4 && sd > .1) { c = r > .35 ? (de > .1 ? DEMON[4] : RAMP.grass[4]) : r > .3 ? RAMP.dirt[0] : r > .25 ? RAMP.dirt[1] : ct > .05 ? G(cob) : G(di); if (de > .24) c = mixc(c, 0x2a1c38, .5); } else if (r < .7 && hash(x >> 1, y >> 1, 12) > .965) c = RAMP.dirt[3];
        const v = L.at(L.rv, wx, wz) + n2 * .1; if (v < .42 && sd > -.1) c = v > .36 ? RAMP.grass[1] : RAMP.stone[v > .3 ? 3 : 1];
        p.set(x, y, c);
      }
    }
    const R = rng(77), fl = [0xf7efe0, 0xf2c94c, 0xe88a8a, 0x9fa8f0]; for (let i = 0; i < 900; i++) { const x = R() * W | 0, y = R() * H | 0, wx = X0 + x / PPU, wz = Z0 + y / PPU; if (L.at(L.sd, wx, wz) < .8 || L.at(L.rd, wx, wz) < .5 || wx > 7 || wz < -4.5 || (Math.abs(wx - .4) < 2.6 && Math.abs(wz + 1.7) < 2)) continue; const c = fl[R() * 4 | 0]; for (let k = 0; k < 4; k++) { const a = x + (R() * 11 | 0), b = y + (R() * 7 | 0); p.set(a, b, c); p.set(a, b + 1, RAMP.grass[1]); } }
    return p.tex({ repeat: false, aniso: 8 });
  })();
}
export const FIELDS = [[-14.4, 4.4, 1.5, 1.1], [-13.9, 5.8, 1.7, .8], [-10.1, 4.7, 1.3, .9]];

// ---------- 海 ----------
export function sea(L) {
  const sd = L.sdTex(), u = { uT: { value: 0 }, uSd: { value: sd }, uTone: { value: new THREE.Color(1, 1, 1) }, uDk: { value: 0 } }, g = new THREE.PlaneGeometry(150, 110).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 vP; void main(){ vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uT,uDk; uniform sampler2D uSd; uniform vec3 uTone; varying vec2 vP;
    float pn(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(pn(i),pn(i+vec2(1,0)),f.x),mix(pn(i+vec2(0,1)),pn(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec2 q=(floor(vP*24.)+.5)/24.; float t=floor(uT*10.)/10.; vec2 uv=(q-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)}); vec2 cu=clamp(uv,0.,1.); float d=(texture2D(uSd,cu).r-.502)*8.; d-=length((uv-cu)*vec2(${(X1 - X0).toFixed(1)},${(Z1 - Z0).toFixed(1)}))*.6;
      float a=vn(vec2(q.x*.9+t*.12,q.y*2.1-t*.16)), b=vn(vec2(q.x*2.1-t*.2,q.y*4.4+t*.1)), f=a*.6+b*.4; float s=d+(f-.5)*.9;
      vec3 c=vec3(.035,.13,.27); c=mix(c,vec3(.045,.19,.35),step(-3.2,s)); c=mix(c,vec3(.07,.29,.44),step(-1.9,s)); c=mix(c,vec3(.13,.43,.53),step(-1.05,s)); c=mix(c,vec3(.28,.62,.64),step(-.5,s));
      c=mix(c,c*1.35+.03,step(.66,f)*step(.45,vn(q*vec2(5.,11.)+t*.3))); c=mix(c,c*.8,step(f,.3));
      float w=sin(uT*.8+vn(q*.7)*5.)*.5+.5; float n=vn(q*3.+t*.2)*.16; float e1=abs(d+.12+n-w*.16), e2=abs(d+.5+n*1.4+w*.34); float fm=step(e1,.07+.05*b)+step(e2,.035+.03*b)*step(.4,vn(q*2.4+3.)); c=mix(c,vec3(.86,.96,.97),clamp(fm,0.,1.)*.9);
      float gl=step(.992,pn(floor(vP*24.)+floor(uT*2.5)))*step(.5,f); vec3 o=c*uTone*1.25+vec3(1.,.86,.62)*gl*1.6*(1.-uDk); o=mix(o,o*vec3(.62,.5,.95),uDk); gl_FragColor=vec4(o,1.); }` });
  const me = new THREE.Mesh(g, m); me.position.y = 0; me.userData = { u, free: () => { g.dispose(); m.dispose(); sd.dispose(); } }; return me;
}

// ---------- 小樹 ----------
export const TREE = ['round', 'round2', 'pine', 'pine2', 'gold', 'red', 'dead', 'dark'];
function treeAtlas() {
  const p = new Px(384, 64), trunk = (q, h) => { for (let y = 0; y < h; y++) { q.set(22, 63 - y, 0x3e302f); q.rect(23, 63 - y, 2, 1, 0x6f5846); q.set(25, 63 - y, 0x564238); } };
  const round = (R, seed) => q => { const r = rng(seed); trunk(q, 16); const D = [[24, 36, 17, 15], [14, 38, 10, 9], [34, 37, 10, 9], [18, 25, 11, 10], [30, 24, 11, 10], [24, 17, 10, 9]]; for (const [cx, cy, a, b] of D) q.disc(cx + r() * 3 - 1.5, cy + r() * 3 - 1.5, a, R[0], b); for (const [cx, cy, a, b] of D) { const ox = r() * 2, oy = r() * 2; q.disc(cx + ox, cy + oy - 1, a - 1.6, (u, v) => { const X = u * a + cx | 0, Y = v * b + cy | 0; return pickR(R, 2.2 - u * 1.1 - v * 1.5 + (hash(X >> 1, Y >> 1, seed) - .5) * 1.7 + (24 - cy) * .035); }, b - 1.6); } };
  const pine = (R, seed) => q => { trunk(q, 9); for (let L = 0; L < 5; L++) { const top = 4 + L * 9.5, H = 19, w0 = 6 + L * 3.4; for (let k = 0; k < H; k++) { const w = w0 * (k / H) ** .8 + 1; for (let x = -w; x <= w; x++) { const j = hash(x + 60 | 0, L, seed) * 4; if (k > H - 5 + j * .9) continue; q.set(24 + x, top + k, pickR(R, 1.5 + (k < 5 ? .8 : 0) - x / w * 1.2 - k / H * 1.1 + L * .12 + (hash(x + 60 >> 1, top + k >> 1, seed) - .5) * 1.3 + 1)); } } } };
  const dead = q => { trunk(q, 34); const r = rng(5), br = (x, y, a, l) => { if (l < 3) return; const X = x + Math.cos(a) * l, Y = y - Math.sin(a) * l; q.line(x, y, X, Y, RAMP.leafDead[1], l > 8 ? 2 : 1); br(X, Y, a + .5 + r() * .3, l * .66); br(X, Y, a - .5 - r() * .3, l * .66); }; br(23, 32, 1.9, 13); br(24, 36, 1.1, 13); br(24, 30, 1.55, 11); };
  [round(RAMP.leaf, 3), round(RAMP.leafDeep, 8), pine(RAMP.leafDeep, 4), pine(ramp('#1b2f3a', '#274850', '#3a6460', '#528072', '#74a088', '#dfe9ea'), 9), round(RAMP.leafGold, 12), round(RAMP.leafRed, 15), dead, pine(ramp('#1a1426', '#282038', '#3a2e4c', '#4e3f60', '#665478', '#806c90'), 21)].forEach((f, i) => { const q = new Px(48, 64); f(q); q.outline(i === 7 ? 0x120c1c : 0x17202e); p.blit(q, i * 48, 0); });
  return p.bleed().tex({ repeat: false });
}
// list：[x, y, z, 種類, 大小, 明暗]
export function trees(list, uT, own) {
  const map = treeAtlas(), base = new THREE.PlaneGeometry(1.5, 2); base.translate(0, .96, 0); const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]); const A = [], U = []; list.sort((a, b) => a[2] - b[2]); for (const t of list) { A.push(t[0], t[1], t[2], t[4]); U.push(t[3] / 8, hash(t[0] * 90 | 0, t[2] * 90 | 0) > .5 ? 1 : -1, t[5] ?? 1); }
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('iU', new THREE.InstancedBufferAttribute(new Float32Array(U), 3)); g.instanceCount = list.length;
  const inj = s => { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT; attribute vec4 iA; attribute vec3 iU; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position*iA.w; transformed.x+=max(0.,position.y-.4)*(sin(uT*1.4+iA.x*.8+iA.z)*.022)*iA.w; transformed+=iA.xyz; vK=iU.z;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3((uv.x-.5)*1.2-.25,.75,.55));').replace('#include <uv_vertex>', '#include <uv_vertex>\n #ifdef USE_MAP\n vMapUv=vec2(iU.x+(iU.y>0.?uv.x:1.-uv.x)*.125,uv.y);\n #endif'); };
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: .5 }); m.customProgramCacheKey = () => 'mapTree'; m.onBeforeCompile = s => { inj(s); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=vK;'); };
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5, side: THREE.DoubleSide }); d.onBeforeCompile = inj; d.customProgramCacheKey = () => 'mapTreeD'; const me = new THREE.Mesh(g, m); me.customDepthMaterial = d; me.castShadow = true; me.frustumCulled = false; own.push(g, m, d, map); return me;
}
// ---------- 山：幾圈歪歪的石頭，上面積雪 ----------
export const snowPx = () => { const p = new Px(128, 128, true); return p.each((x, y) => pickR(SNOWG, 3.6 + (noise(x, y, 16, 8, 3) - .5) * 3 + (noise(x, y, 5, 0, 4) - .5) * 1.4)); };
export function peak(K, x, y, z, r, h, { seed = 1, snow = .55, mat = 'cliff', top = 0, n = 9, sq = .86 } = {}) {
  const T = [0, .2, .42, .64, .84, 1], pr = [1, .8, .57, .36, .17, top || .015], P = T.map((t, j) => Array.from({ length: n }, (_, i) => { const a = (i + (j % 2) * .35 + (hash(i, j, seed) - .5) * .5) / n * 6.2832, q = r * pr[j] * (.8 + hash(i, j + 7, seed) * .42); return [x + Math.sin(a) * q, y + h * Math.min(1, t + (j && j < 5 ? (hash(i, j + 3, seed) - .5) * .11 : 0)), z + Math.cos(a) * q * sq]; }));
  for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, s = snow != null && T[j] + (hash(i, j, seed + 5) - .5) * .22 > snow, c = j === 0 ? [.62, .62, .95, .95] : 1; K.quad(s ? 'snow' : mat, P[j][i], P[j][k], P[j + 1][k], P[j + 1][i], Array.isArray(c) ? { cols: c } : { tint: 1.02 + (hash(i, j, seed + 9) - .5) * .16 }); }
  return P;
}
