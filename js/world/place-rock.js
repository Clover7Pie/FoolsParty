// 石頭和熔岩用的積木（火山礦坑先用；龍之巢、魔王城、遺跡也可以拿去用）：
// 六角玄武岩柱、放樣出來的大石雕（loft）、會流動的熔岩、火焰、火山的煙、往上飄的熱氣、寶石、鐵軌和礦車、礦坑口、紅色的耐熱植物。
import * as THREE from 'three';
import { Px, ramp, hash, noise, rng, pickR } from './tex.js';
import { defMat } from './place-kit.js';
import { sstep, tube } from './place-wild.js';
import * as B from './place-build.js';

// ---------- 貼圖 ----------
// 玄武岩的側面：直的裂紋、橫的斷口，灰白色，顏色由頂點染；頂面：碎碎的
const basaltPx = () => new Px(64, 128, true).each((x, y) => { const g = noise(x * 2.2, y * .35, 9, 0, 3), n = noise(x, y, 8, 8, 5), c = (y + ((x >> 4) * 37) % 64 + Math.round(noise(x, 0, 9, 0, 2) * 5)) % 64; let v = 2.7 + (g > .62 ? 1 : g < .34 ? -1.1 : 0) + (n - .5) * 1.4; if (c === 0) v = .3; else if (c === 1) v += 1.2; if (hash(x >> 1, y >> 2, 4) > .95) v -= 1.2; return pickR(ramp('#35344a', '#55546c', '#77768e', '#9a99ae', '#bdbccb', '#e2e1ea'), v); });
const basaltTopPx = () => new Px(64, 64, true).each((x, y) => { const n = noise(x, y, 16, 4, 6) * .6 + noise(x, y, 6, 0, 7) * .4, k = Math.abs(noise(x, y, 11, 0, 9) - .5); let v = 2.6 + (n - .5) * 3; if (k < .022) v = 1; return pickR(ramp('#4b4a60', '#6c6b82', '#8b8aa0', '#a9a8ba', '#c6c5d2', '#e6e5ee'), v); });
const ironPx = () => new Px(32, 32, true).each((x, y) => { const n = noise(x, y, 7, 0, 3); let v = 2 + (n - .5) * 2.4; if (y % 16 === 0) v += 1.4; if (y % 16 === 15) v -= 1.4; if ((x % 16 === 3 || x % 16 === 12) && y % 16 === 8) v = 4.6; return pickR(ramp('#2a2632', '#45404c', '#645c64', '#8a7f80', '#b3a69e', '#dccfc0'), v); });
defMat('basalt', () => basaltPx(), 1.6, 3.2); defMat('basaltTop', () => basaltTopPx(), 2, 2); defMat('iron', () => ironPx(), 1, 1); defMat('gem', () => new Px(8, 8, true).each((x, y) => (hash(x, y, 2) > .8 ? 0xffffff : 0xe8e8f2)), 1, 1);

export const ROCK = [.80, .76, 1.02];
const mul = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// ---------- 六角柱 ----------
// heat(x,y,z)：被熔岩照到多少（0～1），畫成下面暖、上面冷
const HOT = [2.5, .82, .16];
export function hexCol(K, x, z, r, y0, y1, { tint = ROCK, top = 1.12, heat = null, ry = 0, tilt = 0, seed = 1, back = false, nb = null } = {}) { // nb：六個方向鄰居的高度，被擋住的面就不畫
  const P = [], h = y1 - y0; if (h <= .02) return; const T = (px, y, pz, k) => { const c = tint.map(v => v * k); return heat ? add(c, HOT, heat(px, y, pz)) : c; };
  for (let i = 0; i < 6; i++) { const a = ry + (i + .5) * 1.0472; P.push([x + Math.sin(a) * r, z + Math.cos(a) * r]); }
  const mid = h > 1.7 ? [y0, y0 + Math.min(1.3, h * .45), y1] : [y0, y1], tx = tilt * h;
  for (let i = 0; i < 6; i++) { const a = P[i], b = P[(i + 1) % 6], nz = Math.cos(ry + (i + 1) * 1.0472); if (nz < -.35 && !back) continue; const yb = nb ? Math.max(y0, nb[i] - .12) : y0; if (yb >= y1 - .01) continue; const f = .9 + hash(i, seed, 3) * .2;
    for (let j = 0; j < mid.length - 1; j++) { const p = Math.max(yb, mid[j]), q = mid[j + 1]; if (q <= p) continue; const s0 = tx * (p - y0) / h, s1 = tx * (q - y0) / h, k0 = f * (.62 + .38 * (p - y0) / h), k1 = f * (.62 + .38 * (q - y0) / h) * (q === y1 ? 1.08 : 1); K.quad('basalt', [a[0] + s0, p, a[1]], [b[0] + s0, p, b[1]], [b[0] + s1, q, b[1]], [a[0] + s1, q, a[1]], { uv: [i * r + seed * .37, p, i * r + r + seed * .37, p, i * r + r + seed * .37, q, i * r + seed * .37, q], cols: [T(a[0], p, a[1], k0), T(b[0], p, b[1], k0), T(b[0], q, b[1], k1), T(a[0], q, a[1], k1)] }); } }
  const tt = tint.map(v => v * top * (.92 + hash(seed, 7) * .16)), q = P.map(p => [p[0] + tx, y1, p[1]]), uv = (...I) => I.flatMap(i => [q[i][0], -q[i][2]]); K.quad('basaltTop', q[0], q[1], q[2], q[3], { uv: uv(0, 1, 2, 3), n: [0, 1, 0], tint: tt }); K.quad('basaltTop', q[0], q[3], q[4], q[5], { uv: uv(0, 3, 4, 5), n: [0, 1, 0], tint: tt });
}
// 沿著一條線排柱子：rows 排往 (nx,nz) 的反方向疊；y0、y1 可以是數字或 (x,z,row)=>高度
export function colWall(K, pts, { y0 = 0, y1 = 1, r = .44, rows = 2, jit = .35, seed = 1, tint = ROCK, heat = null, top = 1.12, in: inn = [0, -1], skip = null } = {}) {
  const f = (v, x, z, k) => (typeof v === 'function' ? v(x, z, k) : v), st = r * 1.74; let n = 0;
  for (let k = 0; k < rows; k++) { let left = (k & 1) * st / 2; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += st) { const t = left / l, s = hash(n, seed, 11), x = a[0] + (b[0] - a[0]) * t + inn[0] * k * r * 1.5 + (s - .5) * r * .3, z = a[1] + (b[1] - a[1]) * t + inn[1] * k * r * 1.5 + (hash(n, seed, 12) - .5) * r * .4; n++; if (skip?.(x, z, k)) continue; const p = f(y0, x, z, k), q = f(y1, x, z, k) + (s - .5) * jit * (k === 0 ? 1.6 : 1); if (q > p + .05) hexCol(K, x, z, r * (.98 + hash(n, seed, 13) * .14), p, q, { tint: tint.map(v => v * (.88 + hash(n, seed, 14) * .24)), heat, top, ry: (hash(n, seed, 15) - .5) * .3, seed: n + seed * 50 }); } left -= l; } }
}

// ---------- 放樣：一圈一圈的點連成光滑的面 ----------
// rings[j][i] = [x,y,z]；col(j,i,x,y,z)→[r,g,b]；flip 換面的方向
export function loft(K, mat, rings, { col = () => [1, 1, 1], flip = false, us = 1, vs = 1 } = {}) {
  const g = K.geo(mat), D = K.def(mat), b = g.p.length / 3, m = rings.length, n = rings[0].length, V = new THREE.Vector3(), A = new THREE.Vector3(), C = new THREE.Vector3(), shut = [0, 1, 2].every(k => Math.abs(rings[1][0][k] - rings[1][n - 1][k]) < 1e-4); let v = 0;
  for (let j = 0; j < m; j++) { let u = 0; if (j) v += Math.hypot(...[0, 1, 2].map(k => rings[j][n >> 1][k] - rings[j - 1][n >> 1][k])); for (let i = 0; i < n; i++) { const p = rings[j][i], q = (a, c) => rings[Math.max(0, Math.min(m - 1, a))][shut ? (c + n - 1) % (n - 1) : Math.max(0, Math.min(n - 1, c))], i0 = q(j, i - 1), i1 = q(j, i + 1), j0 = q(j - 1, i), j1 = q(j + 1, i); if (i) u += Math.hypot(...[0, 1, 2].map(k => p[k] - rings[j][i - 1][k]));
    A.set(i1[0] - i0[0], i1[1] - i0[1], i1[2] - i0[2]); C.set(j1[0] - j0[0], j1[1] - j0[1], j1[2] - j0[2]); V.crossVectors(A, C); if (flip) V.negate(); if (V.lengthSq() < 1e-9) V.set(0, 1, 0); V.normalize().transformDirection(K.mx); const P = K.pt(...p); g.p.push(P.x, P.y, P.z); g.n.push(V.x, V.y, V.z); g.u.push(u * us / D[1], v * vs / D[2]); g.c.push(...col(j, i, ...p)); } }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = b + j * n + i, c = a + n; if (flip) g.i.push(a, c + 1, a + 1, a, c, c + 1); else g.i.push(a, a + 1, c + 1, a, c + 1, c); }
}
// 尖的東西：角、牙、刺
export const horn = (K, mat, pts, o = {}) => tube(K, mat, pts, { seg: 7, sub: 4, moss: 0, rough: .04, tint: [1, 1, 1], ...o });

// ---------- 熔岩 ----------
const own = (K, m, tick) => { m.frustumCulled = false; K.owned.push(m.geometry, m.material); K.anim.push({ g: m, tick: tick || null }); return m; };
const N_SRC = 'float wn(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); } float wv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wn(i),wn(i+vec2(1,0)),f.x),mix(wn(i+vec2(0,1)),wn(i+vec2(1,1)),f.x),f.y); }';
// P 位置、Q 流動座標（y 是流向）、A 離岸多遠；open：露出來的亮熔岩有多少（0～1）；flow：流多快；sc：硬殼一塊多大 [橫, 直]
function lavaMesh(K, P, Q, A, I, { open = .5, flow = .3, sc = [.9, .55], glow = .8, crust = ['#1c0f1e', '#4a2a38'], n = null, fall = false, name = 'lava' }) {
  const g = new THREE.BufferGeometry(), cnt = P.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n || Array.from({ length: cnt * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), uT = K.uT; m.customProgramCacheKey = () => 'lava3';
  m.onBeforeCompile = q => { Object.assign(q.uniforms, { uT, uL: { value: new THREE.Vector4(open, flow, glow, fall ? 1 : 0) }, uS: { value: new THREE.Vector2(...sc) }, uC0: { value: new THREE.Color(crust[0]) }, uC1: { value: new THREE.Color(crust[1]) } }); q.vertexShader = 'attribute vec2 aQ; attribute float aD; varying vec2 vQ; varying float vD;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ=aQ; vD=aD;');
    q.fragmentShader = `uniform float uT; uniform vec4 uL; uniform vec2 uS; uniform vec3 uC0,uC1; varying vec2 vQ; varying float vD; ${N_SRC}\n` + q.fragmentShader.replace('#include <map_fragment>', `
      vec2 p=vQ; float slow=smoothstep(0.,1.3,vD); p.y-=uT*uL.y; vec2 w=vec2(wv(p*.7),wv(p*.7+19.))-.5; vec2 s=p*uS+w*1.3, g=floor(s), f=fract(s); float a=9.,b=9.;
      for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)), h=vec2(wn(g+o),wn(g+o+57.)), c=o+.5+.40*sin(uT*.22+6.283*h)-f; float d=dot(c,c); if(d<a){ b=a; a=d; } else if(d<b) b=d; }
      float e=sqrt(b)-sqrt(a), n1=wv(p*uS*2.3+w*3.), n2=wv(p*uS*.45+3.), n3=wv(p*uS*vec2(7.,4.));
      float k=clamp(uL.x+(n2-.5)*1.1-(1.-slow)*.25,0.02,1.); float cr=smoothstep(k*.62,k*.62+.10,e+(n3-.5)*.10); cr*=smoothstep(-.02,.10,vD+(n1-.5)*.12)*.0+1.;
      vec3 lc=mix(vec3(.62,.07,.01),vec3(.95,.25,.02),smoothstep(.15,.6,n1)); lc=mix(lc,vec3(1.,.50,.07),smoothstep(.5,.85,n1*.6+(1.-e)*.45*k+n3*.12)); lc=mix(lc,vec3(1.,.78,.30),smoothstep(.86,1.02,n1*.62+(1.-e)*.45));
      vec3 cc=mix(uC0,uC1,smoothstep(.2,.8,n3*.6+n1*.4)); cc=mix(cc,uC1*1.6,smoothstep(.25,.6,e)*.4); float rim=smoothstep(k*.62+.30,k*.62+.06,e); 
      float ed=smoothstep(.26,.02,vD+(n1-.5)*.26); vec3 wc=mix(lc,cc+vec3(.75,.15,.02)*rim*.8,cr); wc=mix(wc,vec3(.92,.30,.04),ed*.7); if(uL.w>.5){ // 往下掉的：一條一條的火流，邊緣暗紅
        float a1=wv(vec2(vQ.x*5.5+w.x*1.2,p.y*.55)),a2=wv(vec2(vQ.x*13.+w.y,p.y*.9+uT*-.6)),a3=wv(vec2(vQ.x*2.2+4.,p.y*.35)); float h=a1*.5+a2*.28+a3*.32; lc=mix(vec3(.42,.04,.02),vec3(.86,.18,.02),smoothstep(.28,.46,h)); lc=mix(lc,vec3(1.,.46,.05),smoothstep(.46,.60,h)); lc=mix(lc,vec3(1.,.80,.34),smoothstep(.64,.78,h)); lc*=.55+.45*smoothstep(.0,.34,vD+(a1-.5)*.3); wc=lc; cr=0.; ed=0.; }
      float em=max(1.-cr,ed*.8)+rim*cr*.35; diffuseColor.rgb=mix(wc*.35,cc,cr*(1.-ed));`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=(mix(lc,vec3(.95,.30,.04),ed*.6)*em)*uL.z*(.92+.08*sin(uT*1.1+vQ.y*.7));'); };
  const me = new THREE.Mesh(g, m); me.receiveShadow = false; me.name = name; own(K, me); me.frustumCulled = true; return me;
}
// 一片熔岩：dist(x,z) 離岸多遠（裡面是負的），往 +z 流
export function lavaPool(K, dist, { x0, x1, z0, z1, y, s = .5, q = null, ...o }) { // q(x,z)→[橫, 順流]：會轉彎的河自己給流向
  const P = [], Q = [], A = [], I = [], id = new Map(), nx = Math.ceil((x1 - x0) / s), nz = Math.ceil((z1 - z0) / s), Y = typeof y === 'function' ? y : () => y, v = (i, j) => { const k = j * 9999 + i; if (!id.has(k)) { id.set(k, P.length / 3); const x = x0 + i * s, z = z0 + j * s; P.push(x, Y(x, z), z); Q.push(...(q ? q(x, z) : [x, z])); A.push(-dist(x, z)); } return id.get(k); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (dist(x0 + (i + .5) * s, z0 + (j + .5) * s) < s * 1.6) { const a = v(i, j), b = v(i, j + 1), c = v(i + 1, j + 1), d = v(i + 1, j); I.push(a, b, c, a, c, d); }
  return lavaMesh(K, P, Q, A, I, { name: 'lavaPool', ...o });
}
// 一條一條的：山坡上的熔岩、瀑布。lines：[[x,y,z,半寬]…]，side 是「寬」的方向（預設 x）
export function lavaRibbons(K, lines, o = {}) {
  const P = [], Q = [], A = [], I = [], N = [], m = 4; lines.forEach((L, li) => { let len = li * 13.7; const b0 = P.length / 3; L.forEach((p, j) => { if (j) len += Math.hypot(p[0] - L[j - 1][0], p[1] - L[j - 1][1], p[2] - L[j - 1][2]); const a = L[Math.max(0, j - 1)], c = L[Math.min(L.length - 1, j + 1)], dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, sx = Math.abs(dy) / l > .55 ? 1 : dz / Math.hypot(dx, dz), sz = Math.abs(dy) / l > .55 ? -dx / l * .5 : -dx / Math.hypot(dx, dz);
    for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, q = p[3]; P.push(p[0] + sx * u * q, p[1] + (1 - u * u) * Math.min(.16, q * .2), p[2] + sz * u * q); Q.push(u * q + li * 5, len); A.push((1 - Math.abs(u)) * q); N.push(0, Math.abs(dz) / l + .2, .6); } });
    for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < m; i++) { const a = b0 + j * (m + 1) + i, c = a + m + 1; I.push(a, c, c + 1, a, c + 1, a + 1); } });
  return lavaMesh(K, P, Q, A, I, { n: N, open: .8, flow: .8, fall: true, sc: [1.6, .5], name: 'lavaRun', ...o });
}

// ---------- 火焰：營火、爐子、火盆 [x,y,z,寬,高,明暗] ----------
export function flames(K, list, { hot = '#fff0a8', mid = '#ff9a2a', out = '#e03a12' } = {}) {
  const A = [], Q = []; for (const l of list) { A.push(l[0], l[1], l[2], l[3]); Q.push(l[4], l[5] ?? 1); } const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0); const g = K.inst(list.length, [['iA', A, 4], ['iB', Q, 2]], geo), C = [hot, mid, out].map(c => new THREE.Color(c));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: { uT: K.uT, a: { value: C[0] }, b: { value: C[1] }, c: { value: C[2] } }, vertexShader: 'attribute vec4 iA; attribute vec2 iB; varying vec2 vU; varying float vS,vK; void main(){ vU=uv; vS=iA.x*3.7+iA.z; vK=iB.y; vec4 p=viewMatrix*vec4(iA.xyz,1.); p.xy+=position.xy*vec2(iA.w,iB.x); p.z+=.12; gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform float uT; uniform vec3 a,b,c; varying vec2 vU; varying float vS,vK; ${N_SRC} void main(){ float t=floor(uT*14.)/14.; vec2 q=vec2((vU.x-.5)*2.,vU.y); q.x+=(wv(vec2(q.y*2.6-t*2.2+vS,vS))-.5)*1.1*q.y; float n=wv(vec2(q.x*2.4+vS*3.,q.y*2.2-t*2.6))*.62+wv(vec2(q.x*5.,q.y*4.4-t*4.4+vS))*.38; float sh=1.-abs(q.x)/(.78*pow(max(0.,1.-q.y),.62)+.02)*.75; float v=sh*.9+n*.75-q.y*.62-.28; if(v<.16) discard; vec3 k=mix(c,b,smoothstep(.18,.34,v)); k=mix(k,a,smoothstep(.5,.66,v)); gl_FragColor=vec4(k*vK*1.25,smoothstep(.16,.21,v)*.96); }` });
  const me = new THREE.Mesh(g, m); me.renderOrder = 5; me.name = 'flames'; return own(K, me);
}

// ---------- 火山的煙：一大團一大團往上滾，底下被火口照紅。list [x,y,z,大小,高,往右飄多少] ----------
export function plume(K, world, list, { n = 22, dark = '#4a3f58', light = '#b9a2b4', fire = '#ff7a34', k = 1 } = {}) {
  const A = [], Q = []; for (const l of list) for (let i = 0; i < n; i++) { A.push(l[0], l[1], l[2], l[3]); Q.push(i / n, l[4], l[5] ?? 5, hash(i, l[0] * 3 | 0, 8)); } const g = K.inst(A.length / 4, [['iA', A, 4], ['iB', Q, 4]], new THREE.PlaneGeometry(1, 1)), U = { uT: K.uT, uD: { value: new THREE.Color(dark) }, uLi: { value: new THREE.Color(light) }, uF: { value: new THREE.Color(fire) }, uH: { value: new THREE.Color() }, uK: { value: k } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: U, vertexShader: 'attribute vec4 iA,iB; uniform float uT; varying vec2 vU; varying float vL,vS,vA; void main(){ vU=uv; float l=fract(iB.x+uT*.018); vL=l; vS=iB.w*17.+iB.x*5.; float e=1.-pow(1.-l,1.5); vec3 c=iA.xyz+vec3(e*e*iB.z+(iB.w-.5)*iA.w*.9*(.3+l),e*iB.y,(iB.w-.5)*2.); float s=iA.w*(.75+l*2.1)*(.8+iB.w*.5); vA=smoothstep(0.,.07,l)*smoothstep(1.,.55,l); float a=iB.w*6.+uT*.05*(iB.w-.5); vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; vU=q+.5; gl_Position=projectionMatrix*(viewMatrix*vec4(c,1.)+vec4(q*s,0.,0.)); }',
    fragmentShader: `uniform float uK; uniform vec3 uD,uLi,uF,uH; varying vec2 vU; varying float vL,vS,vA; ${N_SRC} void main(){ vec2 q=(vU-.5)*2.; float n=wv(q*2.1+vS)*.6+wv(q*4.6+vS*2.)*.4, r=length(q)+(n-.5)*.62; float a=smoothstep(.95,.5,r); if(a<.01) discard; float lit=clamp(.5-q.x*.28+q.y*.42+(n-.5)*1.1,0.,1.); lit=floor(lit*5.+.5)/5.*.55+lit*.45; vec3 c=mix(uD,uLi,lit); c=mix(c,uF,smoothstep(.20,.0,vL)*(.35+.65*(1.-lit))); c=mix(c,uH,smoothstep(.1,1.,vL)*.45); gl_FragColor=vec4(c,a*vA*.9*uK); }` });
  const me = new THREE.Mesh(g, m); me.renderOrder = 2; me.name = 'plume'; return own(K, me, () => { const h = world.look.hazeC, s = world.look.hazeSun; U.uH.value.setRGB(h[0] * .6 + s[0] * .4, h[1] * .6 + s[1] * .4, h[2] * .6 + s[2] * .4); });
}
// 熔岩上面往上冒的熱氣和光：list [x,y,z,寬,高,濃度]（加亮的，y 是底）
export function heat(K, list, { color = '#ff7a2a', steam = false } = {}) {
  const A = [], Q = []; for (const l of list) { A.push(l[0], l[1], l[2], l[3]); Q.push(l[4], l[5] ?? .4); } const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0); const g = K.inst(list.length, [['iA', A, 4], ['iB', Q, 2]], geo);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: steam ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { uT: K.uT, uC: { value: new THREE.Color(color) } }, vertexShader: 'attribute vec4 iA; attribute vec2 iB; varying vec2 vU,vS; varying float vA; void main(){ vU=uv; vS=vec2(iA.x*.6+iA.z*2.,iA.w*.35); vA=iB.y; gl_Position=projectionMatrix*viewMatrix*vec4(iA.xyz+vec3(position.x*iA.w,position.y*iB.x,0.),1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 vU,vS; varying float vA; ${N_SRC} void main(){ float w=(wv(vec2(vU.y*3.-uT*.5,vS.x))-.5)*.5*vU.y; vec2 p=vec2((vU.x+w)*vS.y*6.+vS.x,vU.y*1.6-uT*${steam ? '.22' : '.34'}); float n=wv(p)*.6+wv(p*2.3+4.)*.4; float e=smoothstep(0.,.25,vU.x)*smoothstep(1.,.75,vU.x)*smoothstep(1.,${steam ? '.35' : '.0'},vU.y)*smoothstep(0.,${steam ? '.18' : '.30'},vU.y); float a=e*${steam ? 'smoothstep(.34,.74,n)' : '(.35+.65*smoothstep(.35,.7,n))'}*vA; ${steam ? 'gl_FragColor=vec4(uC,a);' : 'gl_FragColor=vec4(uC*a,1.);'} }` });
  const me = new THREE.Mesh(g, m); me.renderOrder = steam ? 6 : 4; me.name = steam ? 'steam' : 'heat'; return own(K, me);
}

// ---------- 寶石：一簇六角晶柱，一面亮一面暗 ----------
export const GEM = { red: [[.70, .06, .10], [2.0, .30, .22], '#ff5a3a'], amber: [[.85, .30, .04], [2.3, 1.15, .28], '#ffb04a'], cyan: [[.08, .42, .62], [.55, 2.0, 2.2], '#5fe8ff'], violet: [[.30, .16, .66], [1.1, .7, 2.2], '#a88aff'] };
export function gems(K, x, y, z, { s = 1, c = 'red', n = 5, ry = 0, seed = 1, glow = .5, lean = 0, pool = true } = {}) {
  const [lo, hi, gc] = GEM[c]; K.push(x, y, z, ry, s); for (let i = 0; i < n; i++) { const q = i === 0 ? 0 : (i - 1) / (n - 1) * 6.283 + hash(i, seed) * .9, d = i === 0 ? 0 : .20 + hash(i, seed, 2) * .16, h = i === 0 ? 1.25 : .5 + hash(i, seed, 3) * .55, r = i === 0 ? .20 : .10 + hash(i, seed, 4) * .07, tz = i === 0 ? lean : -Math.sin(q) * .5 + lean, tx = i === 0 ? 0 : Math.cos(q) * .35;
    K.pushM(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(q) * d, -.08, Math.cos(q) * d * .8), new THREE.Quaternion().setFromEuler(new THREE.Euler(tx, hash(i, seed, 5) * 6, tz)), new THREE.Vector3(1, 1, 1))); const P = Array.from({ length: 6 }, (_, k) => [Math.sin(k * 1.0472) * r, Math.cos(k * 1.0472) * r]), tip = [r * .3, h, 0], b = h * .72;
    for (let k = 0; k < 6; k++) { const A = P[k], C = P[(k + 1) % 6], m = [.35, 1, .55, .8, .25, .65][k], T = v => lo.map((l, w) => l + (hi[w] - l) * v), t0 = T(m * .45), t1 = T(m); K.quad('gem', [A[0] * .82, 0, A[1] * .82], [C[0] * .82, 0, C[1] * .82], [C[0], b, C[1]], [A[0], b, A[1]], { cols: [t0, t0, t1, t1] }); K.tri('gem', [A[0], b, A[1]], [C[0], b, C[1]], tip, { cols: [T(m * .9), T(m * .9), T(1), T(1)] }); } K.pop(); }
  if (glow) K.glow(0, .55, .15, 2.2, gc, glow); K.pop(); if (pool && glow) K.pool(x, y + .03, z + .15, 2.4 * s, gc, .22);
}
export const ore = (K, x, y, z, s, c = 'gold', seed = 1) => { K.push(x, y, z, seed, s); for (let i = 0; i < 9; i++) { const q = i * 2.4 + seed, d = i < 6 ? .34 : .12, yy = i < 6 ? 0 : .2, r = .2 + hash(i, seed) * .1; K.cyl(c === 'gold' && i % 3 ? 'gold' : 'rock', Math.sin(q) * d, yy, Math.cos(q) * d, r, r * .45, r * 1.25, { seg: 5, ry: q, tint: c === 'gold' ? (i % 3 ? .95 : ROCK) : ROCK }); } if (c !== 'gold') for (let i = 0; i < 3; i++) gems(K, Math.sin(i * 2.1) * .2, .16, Math.cos(i * 2.1) * .2 + .05, { s: .38, c, n: 3, seed: i + seed, glow: 0 }); K.pop(); };

// ---------- 鐵軌、礦車、礦坑口 ----------
export function rails(K, pts, { gauge = .66, tie = .52, sleepers = true } = {}) { // pts [[x,y,z]…] 要夠密
  let left = .1; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = -dz / l * gauge / 2, nz = dx / l * gauge / 2; for (const s of [-1, 1]) K.beam('iron', [a[0] + nx * s, a[1] + .13, a[2] + nz * s], [b[0] + nx * s + dx / l * .02, b[1] + .13, b[2] + nz * s + dz / l * .02], .075, .09, { up: [0, 1, 0], tint: [1.35, 1.25, 1.3] });
    if (sleepers) for (; left < l; left += tie) { const t = left / l; K.box('timber', a[0] + dx * t, a[1] + (b[1] - a[1]) * t - .02, a[2] + dz * t, .2, .11, gauge + .42, { ry: Math.atan2(-dz, dx), tint: .95 + hash(i, left * 9 | 0) * .3 }); } left -= l; }
}
export function oreCart(K, { load = 'gold', tint = 1, tip = 0, wheels = true } = {}) { // 原點在軌道面上，車頭朝 ±x
  if (tip) K.pushM(new THREE.Matrix4().makeRotationZ(tip)); const Y = .24, h = .56, a0 = .46, a1 = .68, b0 = .28, b1 = .42, T = [1.0 * tint, .82 * tint, .78 * tint], q = (p, r, o = {}) => K.quad('iron', p, r, [r[0] * a1 / a0, Y + h, r[2] * b1 / b0], [p[0] * a1 / a0, Y + h, p[2] * b1 / b0], { cols: [.62, .62, 1.05, 1.05], tint: T, ...o });
  q([-a0, Y, b0], [a0, Y, b0]); q([a0, Y, b0], [a0, Y, -b0]); q([a0, Y, -b0], [-a0, Y, -b0]); q([-a0, Y, -b0], [-a0, Y, b0]); K.quad('plain', [-a1, Y + h - .08, b1], [a1, Y + h - .08, b1], [a1, Y + h - .08, -b1], [-a1, Y + h - .08, -b1], { tint: [.10, .08, .12] });
  for (const s of [-1, 1]) { K.box('iron', 0, Y + h - .03, s * b1, a1 * 2 + .08, .08, .07, { tint: [1.4, 1.2, 1.1] }); K.box('iron', s * a1, Y + h - .03, 0, .07, .08, b1 * 2, { tint: [1.4, 1.2, 1.1] }); K.box('iron', s * .3, Y + .05, b0 + .07, .07, h - .1, .05, { tint: [1.3, 1.15, 1.05], rx: .22 }); } K.box('timber', 0, Y - .06, 0, a0 * 2 + .2, .09, b0 * 2 + .1, { tint: 1.1 });
  if (wheels) for (const x of [-.32, .32]) for (const s of [-1, 1]) K.cyl('iron', x, .19, s * .33 - (s < 0 ? .06 : 0), .17, .17, .06, { seg: 10, rx: Math.PI / 2, tint: [.9, .85, .95] });
  if (load) ore(K, -.12, Y + h - .16, 0, .82, load, 3), ore(K, .3, Y + h - .18, .04, .62, load === 'gold' ? 'gold' : load, 7); if (tip) K.pop();
}
// 礦坑口：木框、裡面暖暖的黑、上面掛燈；w、h 是洞的寬高
export function mineMouth(K, x, y, z, { w = 2, h = 2, ry = 0, lamp = 1, seed = 1, sag = 0 } = {}) {
  K.push(x, y, z, ry); const n = 5; for (let i = 0; i < n; i++) { const d0 = -i * .55, d1 = d0 - .55, k0 = [1, .5, .22, .10, .05, .03][i], k1 = [1, .5, .22, .10, .05, .03][i + 1], c = k => [1.15 * k, .62 * k, .46 * k]; for (const s of [-1, 1]) K.quad('rock', s < 0 ? [-w / 2, 0, d0] : [w / 2, 0, d1], s < 0 ? [-w / 2, 0, d1] : [w / 2, 0, d0], s < 0 ? [-w / 2, h, d1] : [w / 2, h, d0], s < 0 ? [-w / 2, h, d0] : [w / 2, h, d1], { n: [-s, 0, .4], cols: s < 0 ? [c(k0), c(k1), c(k1), c(k0)] : [c(k1), c(k0), c(k0), c(k1)] }); } K.quad('plain', [-w / 2, 0, -n * .55], [w / 2, 0, -n * .55], [w / 2, h, -n * .55], [-w / 2, h, -n * .55], { cols: [[.10, .045, .03], [.10, .045, .03], [.03, .02, .04], [.03, .02, .04]] });
  for (const s of [-1, 1]) { B.foot(K, .5, .5, s * w / 2, .1); K.beam('timber', [s * (w / 2 + .20), -.1, .12], [s * (w / 2 + .06), h + .06, .12], .30, .32, { tint: 1.25 }); K.beam('timber', [s * (w / 2 + .1), h - .62, .14], [s * (w / 2 - .5), h + .06, .14], .17, .2, { tint: 1.15 }); K.beam('timber', [s * w / 2, 0, -1], [s * w / 2, h, -1], .2, .2, { tint: .55 }); } K.beam('timber', [-w / 2 - .5, h + .16 + sag, .14], [w / 2 + .5, h + .16 - sag, .14], .34, .36, { up: [0, 0, 1], tint: 1.3 }); K.box('timber', 0, h - .1, -1, w, .2, .2, { tint: .5 });
  for (let i = 0; i < 6; i++) K.box('wood', -w / 2 - .2 + (i + .5) * (w + .4) / 6, h + .32, .02 - (hash(i, seed) * .1), (w + .4) / 6 - .03, .1, .75 + hash(i, seed, 2) * .3, { tint: .8 + hash(i, seed, 3) * .3, rx: .12 });
  if (lamp) { B.hangLamp(K, w * .28, h - .52, .34); K.glow(0, h * .45, -.3, h * 1.7, '#ff8a3a', .35); K.pool(0, .03, .7, w * 1.7, '#ff8a3a', .3); } K.pop();
}

// ---------- 小樹：扭來扭去的黑枝幹、紅葉子 ----------
export function emberTree(K, x, y, z, { s = 1, row = 4, seed = 1, lean = 1, bare = false } = {}) {
  const h = i => hash(i, seed, 31) - .5, P = (a, b, c = 0) => [x + a * s * lean, y + b * s, z + c * s]; B.foot(K, .6 * s, .5 * s, x, z); tube(K, 'bark', [[...P(-.1, -.1), .24 * s], [...P(.12 + h(1) * .3, .6), .17 * s], [...P(-.12 + h(2) * .3, 1.15), .14 * s], [...P(.3, 1.7), .10 * s], [...P(.95, 2.15), .06 * s]], { seg: 7, sub: 3, moss: 0, tint: [.58, .48, .62], rough: .22 });
  const br = [[[-.12, 1.15], [-.55, 1.55], [-1.05, 1.75]], [[.18, 1.5], [.1, 2.1], [-.2, 2.55]], [[.06, .75], [.5, 1.05], [.95, 1.1]]]; for (const b of br) tube(K, 'bark', b.map(([a, c], i) => [...P(a, c, i * .08), (.09 - i * .032) * s]), { seg: 5, sub: 3, moss: 0, tint: [.58, .48, .62], rough: .2 });
  if (!bare) for (const [a, b, w, t] of [[.95, 2.3, .62, 1.05], [-1.0, 1.95, .55, .95], [-.15, 2.75, .7, 1.15], [1.0, 1.3, .36, .9]]) { K.push(x + a * s * lean, y + b * s, z + .05); K.blob(0, 0, 0, w * s, .36 * s, .45 * s, { n: 8, row, size: .92 * s, cy: -.2, tint: t }); K.pop(); }
}

// ---------- 耐熱的植物圖集（4×4 格，每格 128） ----------
export const EMBER = ['blaze', 'mat', 'agave', 'firelily', 'coral', 'thorn', 'sedge', 'creeper', 'moss', 'cyan', 'amber', 'pebbles', 'cinder', 'bigleaf', 'tools', 'rust'];
export const EF = k => EMBER.indexOf(k);
export function emberAtlas() {
  const S = 128, cv = document.createElement('canvas'); cv.width = cv.height = S * 4; const x = cv.getContext('2d', { willReadFrequently: true }); x.lineCap = x.lineJoin = 'round';
  const cell = (k, f) => { const i = EMBER.indexOf(k), r = rng(i * 71 + 17); x.save(); x.beginPath(); x.rect((i % 4) * S + 5, (i >> 2) * S + 6, S - 10, S - 11); x.clip(); /* 格子之間留空，濾鏡才不會把隔壁的圖吃進來 */ x.translate((i % 4) * S + 64, (i >> 2) * S + 123); x.scale(.94, .94); f(r); x.restore(); };
  const st = (P, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(P[0], P[1]); x.quadraticCurveTo(...P.slice(2)); x.stroke(); }, oval = (a, b, rx, ry, c, q = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, q, 0, 7); x.fill(); }, poly = (c, ...p) => { x.fillStyle = c; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fill(); };
  const blade = (a, q, l, w, c0, c1, c2) => { const X = a + Math.cos(q) * l, Y = Math.sin(q) * l, mx = a + Math.cos(q) * l * .5 - Math.sin(q) * w, my = Math.sin(q) * l * .55 - l * .06; const g = x.createLinearGradient(a, 0, X, Y); g.addColorStop(0, c0); g.addColorStop(.6, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.moveTo(a - w * .6, 0); x.quadraticCurveTo(mx - w * .5, my, X, Y); x.quadraticCurveTo(mx + w * .7, my, a + w * .6, 0); x.fill(); };
  cell('blaze', r => { for (let i = 0; i < 19; i++) { const q = -2.75 + i / 18 * 2.36, l = 52 + r() * 44 * (1 - Math.abs(i / 18 - .5)) + 14; blade((i - 9) * 2.2, q + (r() - .5) * .2, l, 4.4, '#5a1a2c', i % 3 ? '#c23a26' : '#e0592a', i % 2 ? '#ffb04a' : '#ff8a3a'); } });
  cell('mat', r => { for (let i = 0; i < 38; i++) { const a = (r() - .5) * 100; blade(a, -1.57 + a * .012 + (r() - .5) * .5, 16 + r() * 24 * (1 - Math.abs(a) / 80), 3, '#6a2230', '#b8402c', r() < .5 ? '#f08a3c' : '#e86a34'); } });
  cell('agave', () => { const L = []; for (let i = 0; i < 13; i++) L.push(-2.98 + i * .235); for (const q of L.sort((a, b) => Math.abs(a + 1.57) - Math.abs(b + 1.57)).reverse()) { const l = 48 + Math.sin(-q) * 30; blade(Math.cos(q) * 6, q, l + 3, 10, '#7a3a2a', '#f0a04a', '#ffe08a'); blade(Math.cos(q) * 6, q, l, 7, '#4a1a30', '#8f2c3c', '#c8483a'); } });
  cell('firelily', () => { for (const [q, l] of [[-2.7, 40], [-.45, 42], [-2.1, 50], [-1.0, 52]]) blade(0, q, l, 7, '#3a2338', '#74384a', '#a85a4a'); for (const [a, h, k] of [[-22, 70, .9], [6, 100, 1.1], [30, 76, .85]]) { st([a * .2, 0, a * .5, -h * .6, a, -h], 3.2, '#6a3040'); for (const [q, c] of [[-2.7, '#e8452a'], [-.45, '#e8452a'], [-2.1, '#ff7a30'], [-1.05, '#ff7a30'], [-1.57, '#ffb84a']]) { x.save(); x.translate(a, -h); x.rotate(q); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(12 * k, -9 * k, 26 * k, 0); x.quadraticCurveTo(12 * k, 8 * k, 0, 0); x.fill(); x.restore(); } oval(a, -h - 2, 4 * k, 4 * k, '#fff0a0'); } });
  cell('coral', r => { const br = (a, b, q, l, w, d) => { const X = a + Math.cos(q) * l, Y = b + Math.sin(q) * l; st([a, b, (a + X) / 2 + (r() - .5) * 8, (b + Y) / 2, X, Y], w + 2.4, '#7a2430'); st([a, b, (a + X) / 2, (b + Y) / 2, X, Y], w, d > 1 ? '#c8442e' : '#f07a3a'); if (d) { br(X, Y, q - .45 - r() * .2, l * .78, w * .74, d - 1); br(X, Y, q + .4 + r() * .2, l * .78, w * .74, d - 1); } else oval(X, Y, w * .8, w * .8, '#ffc86a'); }; for (const [a, q] of [[-14, -2.0], [2, -1.5], [16, -1.1]]) br(a, 2, q, 30, 7.5, 3); });
  cell('thorn', r => { for (let i = 0; i < 9; i++) { const q = -2.9 + i * .33, l = 60 + r() * 34, X = Math.cos(q) * l, Y = Math.sin(q) * l * .8 - 6; st([0, 0, X * .7, Y * 1.1, X, Y], 3, '#4a3850'); st([X * .5, Y * .72, X * .8, Y * .5, X * 1.05, Y * .55], 2, '#6a5468'); for (let k = 0; k < 4; k++) { const t = .35 + k * .18; oval(X * t + (r() - .5) * 8, Y * t - 5 * Math.sin(t * 3), 3.8, 3.8, r() < .6 ? '#e8452a' : '#ff9a3a'); } } });
  cell('sedge', r => { for (let i = 0; i < 17; i++) { const a = (i - 8) * 3, h = 66 + r() * 52; st([a * .5, 0, a, -h * .6, a * 1.7 + (r() - .5) * 14, -h], 2.6, ['#8a5a3a', '#b8803e', '#dba84a'][i % 3]); if (i % 3 === 0) oval(a * 1.7, -h + 6, 3.6, 10, '#8a3a2a', a * .01); } });
  cell('creeper', r => { for (const [a, l] of [[-30, 86], [-12, 120], [8, 104], [26, 74], [40, 50]]) { st([a, -126, a + 8, -126 + l * .5, a - 3, -126 + l], 2.4, '#5a2434'); for (let k = 0; k < l / 7; k++) { const t = k / (l / 7), s = k & 1 ? 1 : -1, X = a + 6 * Math.sin(t * 3), Y = -126 + l * t; x.save(); x.translate(X, Y); x.rotate(s > 0 ? .5 : 2.6); x.fillStyle = ['#8f2a30', '#c2402c', '#e8703a'][(r() * 3) | 0]; x.beginPath(); x.ellipse(7, 0, 8, 4.4, 0, 0, 7); x.fill(); x.restore(); } } });
  cell('moss', r => { for (let i = 0; i < 120; i++) { const q = r() * 3.14, d = Math.sqrt(r()), a = Math.cos(q) * d * 54, b = -Math.sin(q) * d * 24; oval(a, b, 4 + r() * 5, 3 + r() * 3, ['#6a2234', '#922e36', '#b8442e', '#dc6c34', '#f29a48'][Math.min(4, ((-b / 24) * 2.4 + r() * 2.2) | 0)]); } });
  const shard = (a, h, w, q, C) => { x.save(); x.translate(a, 0); x.rotate(q); poly(C[0], -w, 4, -w, -h * .72, 0, -h, 0, 4); poly(C[1], 0, 4, 0, -h, w, -h * .66, w, 4); poly(C[2], -w * .5, 0, -w * .5, -h * .74, 0, -h, 0, 0); poly(C[3], -w, -h * .72, 0, -h, -w * .3, -h * .66); x.restore(); };
  for (const [k, C] of [['cyan', ['#1f8fb0', '#0f5a80', '#58d8e8', '#dcffff']], ['amber', ['#d8702a', '#8a3020', '#ffb44a', '#fff0b0']]]) cell(k, () => { shard(-30, 50, 8, -.42, C); shard(32, 56, 9, .4, C); shard(-14, 82, 11, -.16, C); shard(16, 72, 10, .18, C); shard(0, 104, 13, .02, C); shard(-44, 26, 6, -.6, C); shard(46, 30, 6, .55, C); });
  cell('pebbles', r => { for (let i = 0; i < 16; i++) { const a = (r() - .5) * 104, w = 6 + r() * 12, h = w * .72; oval(a, -h * .5, w, h, '#5a5468'); oval(a - w * .14, -h * .72, w * .74, h * .62, '#878196'); oval(a - w * .26, -h * .95, w * .36, h * .26, '#b0abba'); } });
  cell('cinder', r => { for (let i = 0; i < 22; i++) { const a = (r() - .5) * 96, h = 12 + r() * 46 * (1 - Math.abs(a) / 86); st([a * .6, 0, a * .8, -h * .5, a, -h], 2, '#6a3444'); oval(a, -h, 5.6, 5, '#d8402a'); oval(a, -h - 1, 3.6, 3.4, '#ff9a3a'); oval(a, -h - 1.4, 1.7, 1.7, '#fff2b0'); } });
  cell('bigleaf', r => { for (let i = 0; i < 11; i++) { const q = -2.95 + i * .276, l = 46 + Math.sin(i * .3) * 14 + r() * 8, X = Math.cos(q) * l * .5, Y = Math.sin(q) * l * .5 - 3; x.save(); x.translate(X, Y); x.rotate(q); oval(0, 0, l * .52, 13, '#3e1c34'); oval(0, -2, l * .46, 9.5, '#6e2c42'); oval(4, -4, l * .3, 4.4, '#a84450'); st([-l * .45, 0, 0, -1, l * .48, 0], 1.5, '#e08a5a'); x.restore(); } });
  cell('tools', () => { x.save(); x.rotate(-.24); x.fillStyle = '#7a5238'; x.fillRect(-4, -96, 8, 98); x.fillStyle = '#a87a50'; x.fillRect(-3, -96, 3, 98); x.strokeStyle = '#4a4a60'; x.lineWidth = 11; x.beginPath(); x.moveTo(-40, -74); x.quadraticCurveTo(0, -108, 40, -76); x.stroke(); x.strokeStyle = '#9a9cb4'; x.lineWidth = 5; x.beginPath(); x.moveTo(-36, -78); x.quadraticCurveTo(0, -109, 36, -80); x.stroke(); x.restore(); x.save(); x.translate(26, 0); x.rotate(.3); x.fillStyle = '#7a5238'; x.fillRect(-3.5, -100, 7, 76); x.fillStyle = '#5c6078'; x.beginPath(); x.moveTo(-13, -32); x.lineTo(13, -32); x.quadraticCurveTo(14, 0, 0, 2); x.quadraticCurveTo(-14, 0, -13, -32); x.fill(); x.fillStyle = '#9a9cb4'; x.fillRect(-9, -28, 5, 18); x.restore(); });
  cell('rust', r => { for (const [q, L] of [[-2.75, 56], [-.4, 56], [-2.3, 72], [-.85, 72], [-1.9, 86], [-1.25, 88], [-1.57, 78]]) { const X = Math.cos(q) * L, Y = Math.sin(q) * L; st([0, 0, X * .5, Y * .8, X, Y], 2.4, '#5a2a34'); for (let k = 1; k < 11; k++) { const t = k / 11, a = X * (t * .9 + t * t * .1), b = Y * (1.2 * t - .2 * t * t); for (const s of [-1, 1]) { x.save(); x.translate(a, b); x.rotate(q + s * 1.0); x.fillStyle = t > .6 ? '#f0903c' : r() < .5 ? '#a83c30' : '#cc5a30'; x.beginPath(); x.ellipse(6 * (1.15 - t * .7), 0, 9 * (1.15 - t * .7), 2.7, 0, 0, 7); x.fill(); x.restore(); } } } });
  const im = x.getImageData(0, 0, S * 4, S * 4), p = new Px(S * 4, S * 4); p.d.set(im.data); for (let i = 3; i < p.d.length; i += 4) if (p.d[i] < 90) p.d[i - 3] = p.d[i - 2] = p.d[i - 1] = p.d[i] = 0; return p.bleed();
}
void mul; void sstep;
