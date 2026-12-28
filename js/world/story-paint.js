// 繪本風的「畫圖」工具：路徑是手寫的座標，這裡負責畫得像手繪——
//   1. Brush：用 Canvas 2D 把一塊一塊的顏色、陰影、花紋、粗細不一的線畫到圖集裡（顏色一張、線稿一張）
//   2. finish()：用 WebGL 把兩張疊起來，加上紙紋、水彩深淺、乾筆的毛邊、線條旁邊的暈染
// 路徑寫法："x,y x,y x,y!"：平滑曲線穿過每個點，點後面加 ! 是尖角。
const TAU = Math.PI * 2;
export const hash = (x, s = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(s | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const n1 = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, s) * (1 - k) + hash(i + 1, s) * k; };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, k) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
export const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;

// 文字路徑 → 折線（每 2～4 px 一點）
export function parse(s, closed = false) {
  const P = s.trim().split(/\s+/).map(t => { const c = t.endsWith('!'), [x, y] = (c ? t.slice(0, -1) : t).split(',').map(Number); return { x, y, c }; });
  const n = P.length, out = [], N = closed ? n : n - 1;
  if (n < 2) return P;
  for (let i = 0; i < N; i++) {
    const p1 = P[i], p2 = P[(i + 1) % n], p0 = p1.c ? null : P[closed ? (i - 1 + n) % n : i - 1], p3 = p2.c ? null : P[closed ? (i + 2) % n : i + 2];
    const d = Math.hypot(p2.x - p1.x, p2.y - p1.y), d0 = p0 ? Math.hypot(p1.x - p0.x, p1.y - p0.y) : 0, d3 = p3 ? Math.hypot(p3.x - p2.x, p3.y - p2.y) : 0;
    // 切線長度照線段長短調整，長短差很多時也不會打結
    let t1x = p2.x - p1.x, t1y = p2.y - p1.y, t2x = t1x, t2y = t1y;
    if (p0 && d0) { const k = d0 / (d0 + d); t1x = ((p1.x - p0.x) / d0 * (1 - k) + (p2.x - p1.x) / d * k) * d; t1y = ((p1.y - p0.y) / d0 * (1 - k) + (p2.y - p1.y) / d * k) * d; }
    if (p3 && d3) { const k = d / (d + d3); t2x = ((p2.x - p1.x) / d * (1 - k) + (p3.x - p2.x) / d3 * k) * d; t2y = ((p2.y - p1.y) / d * (1 - k) + (p3.y - p2.y) / d3 * k) * d; }
    const m = Math.max(2, Math.ceil(d / 3.2)); for (let j = 0; j < m; j++) { const t = j / m, a = t * t, b = a * t, h1 = 2 * b - 3 * a + 1, h2 = b - 2 * a + t, h3 = -2 * b + 3 * a, h4 = b - a; out.push({ x: h1 * p1.x + h2 * t1x + h3 * p2.x + h4 * t2x, y: h1 * p1.y + h2 * t1y + h3 * p2.y + h4 * t2y, c: j === 0 && p1.c }); }
  }
  if (!closed) out.push({ ...P[n - 1] });
  return out;
}
const trace = (c, pts, closed) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); if (closed) c.closePath(); };
export const INK = '#4b2a22', EDGE = '#5d3426';

export class Brush {
  constructor(a, b) { this.a = a; this.b = b; this.sd = 1; this.cur = null; }
  // 一塊新的形狀：上底色、描邊；之後的 sh/st/soft/ln 都只畫在這塊裡面
  shape(path, color, { ink = 4.2, inkC = INK, line = true } = {}) {
    const p = this.cur = typeof path === 'string' ? parse(path, true) : path, { a, b } = this;
    trace(a, p, true); a.globalAlpha = 1; a.fillStyle = color; a.fill(); a.strokeStyle = color; a.lineWidth = 1.2; a.stroke();
    b.globalCompositeOperation = 'destination-out'; trace(b, p, true); b.fillStyle = '#000'; b.fill(); b.globalCompositeOperation = 'source-over';
    if (line && ink) this.ribbon(b, [...p, p[0]], ink, inkC, 0, 1); return this;
  }
  // 粗細會變的線：taper 0 兩端一樣粗、1 兩端收尖；光從左上來，右下的線粗一點
  ribbon(c, p, w, color, taper = 1, lit = 0) {
    const sd = this.sd++, n = p.length; if (n < 2) return; const L = [], R = []; let len = 0; const S = p.map((q, i) => (len += i ? Math.hypot(q.x - p[i - 1].x, q.y - p[i - 1].y) : 0));
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, u = S[i] / (len || 1);
      let k = .8 + n1(S[i] / 26, sd) * .42; if (lit) k *= 1 + .16 * ((nx + ny) * .7); if (taper) k *= .3 + .7 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, taper === 2 ? .5 + u * .5 : taper === 3 ? u * .5 : u))), .62);
      const h = w * (taper === 0 && !lit ? .92 + (k - 1) * .3 : k) / 2, j = (n1(S[i] / 9, sd + 7) - .5) * Math.min(1, w * .16); L.push([p[i].x + nx * (h + j), p[i].y + ny * (h + j)]); R.push([p[i].x - nx * (h - j), p[i].y - ny * (h - j)]);
    }
    c.fillStyle = color; c.beginPath(); L.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); for (let i = n - 1; i >= 0; i--) c.lineTo(...R[i]); c.closePath(); c.fill('nonzero');
    // 轉角補圓
    for (const q of p) if (q.c) { c.beginPath(); c.arc(q.x, q.y, w * .46, 0, TAU); c.fill(); }
  }
  clip(c, f) { c.save(); if (this.cur) { trace(c, this.cur, true); c.clip(); } f(c); c.restore(); return this; }
  // 陰影／亮部色塊（邊緣清楚）；e：邊上再壓一圈深一點的水彩積色
  sh(path, color, alpha = 1, e = .35) { return this.clip(this.a, c => { for (const s of [].concat(path)) { const p = parse(s, true); trace(c, p, true); c.globalAlpha = alpha; c.fillStyle = color; c.fill(); if (e) { c.save(); c.clip(); c.globalAlpha = alpha * e; c.strokeStyle = mix(color, '#3a2040', .4); c.lineWidth = 4; c.stroke(); c.restore(); } } }); }
  // 柔的暈染
  soft(x, y, rx, ry, color, alpha = .5, rot = 0) { return this.clip(this.a, c => { c.translate(x, y); c.rotate(rot); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(color, alpha)); g.addColorStop(.45, rgba(color, alpha * .62)); g.addColorStop(1, rgba(color, 0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); }); }
  grad(x0, y0, x1, y1, stops) { return this.clip(this.a, c => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([k, h, a = 1]) => g.addColorStop(k, rgba(h, a))); c.fillStyle = g; c.fillRect(-200, -200, 2000, 2200); }); }
  // 顏色的筆觸（亮絲、金邊）
  st(path, w, color, { alpha = 1, taper = 1, free = false } = {}) { const go = c => { for (const s of [].concat(path)) { c.globalAlpha = alpha; this.ribbon(c, typeof s === 'string' ? parse(s) : s, w, color, taper); } c.globalAlpha = 1; }; if (free) { go(this.a); return this; } return this.clip(this.a, go); }
  // 線稿
  ln(path, w = 3, color = INK, { taper = 1, free = false, alpha = 1 } = {}) { const go = c => { c.globalAlpha = alpha; for (const s of [].concat(path)) this.ribbon(c, typeof s === 'string' ? parse(s) : s, w, color, taper); c.globalAlpha = 1; }; if (free) { go(this.b); return this; } return this.clip(this.b, go); }
  dot(x, y, r, color, { ry = r, rot = 0, ink = false, alpha = 1, free = false } = {}) { const go = c => { c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, rot, 0, TAU); c.fill(); c.globalAlpha = 1; }, c = ink ? this.b : this.a; if (free) { go(c); return this; } return this.clip(c, go); }
  // 藤蔓葉子花邊：沿著路徑長一枝，左右交錯的葉子
  vine(path, { size = 17, gap = 26, color, w = 3.6, fat = .38, end = true, lean = .75, side = 1, sprout = 0 } = {}) {
    const p = parse(path); let S = [0]; for (let i = 1; i < p.length; i++) S.push(S[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y)); const len = S[S.length - 1];
    const at = d => { let i = S.findIndex(v => v >= d); if (i < 1) i = i < 0 ? S.length - 1 : 1; const k = (d - S[i - 1]) / (S[i] - S[i - 1] || 1), a = p[i - 1], b = p[i]; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, r: Math.atan2(b.y - a.y, b.x - a.x) }; };
    return this.clip(this.a, c => {
      c.fillStyle = color; this.ribbon(c, p, w, color, 0);
      const leaf = (q, a, s) => { c.save(); c.translate(q.x, q.y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(s * .12, -s * .02, s * .2, -s * fat * 1.05, s * .62, -s * fat); c.quadraticCurveTo(s * .98, -s * fat * .8, s * 1.18, -s * .02); c.bezierCurveTo(s * .95, s * fat * .7, s * .6, s * fat * 1.2, s * .3, s * fat * .62); c.quadraticCurveTo(s * .14, s * fat * .3, 0, s * .06); c.closePath(); c.fill(); c.restore(); };
      let k = 0; for (let d = gap * .35; d < len - gap * .3; d += gap * .5, k++) { const q = at(d), sg = (k % 2 ? 1 : -1) * side, z = size * (.88 + hash(k, 5) * .26); leaf(q, q.r + sg * (lean + hash(k, 9) * .16), z); }
      if (end) leaf(at(len), at(len).r, size);
    });
  }
}

// ---------- WebGL 收尾 ----------
const VS = '#version 300 es\nin vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }';
const NOISE = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08; }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A,B; uniform vec2 sz; uniform float S; // S：圖集一格 = 幾個原稿像素
${NOISE}
vec4 un(vec4 c){ return c.a>.004?vec4(c.rgb/c.a,c.a):vec4(0.); }
void main(){
  vec2 q=vec2(v.x,1.-v.y)*sz*S; // 原稿像素座標（每塊的位置不同，紙紋不會重複）
  vec2 w1=(vec2(vn(q*.05),vn(q*.05+40.))-.5)*2.4, w2=(vec2(vn(q*.24),vn(q*.24+19.))-.5)*1.5, w3=(vec2(vn(q*.7),vn(q*.7+11.))-.5)*1.1;
  vec2 px=1./(sz*S)*vec2(1.,-1.);
  vec2 ua=vec2(v.x,v.y)+(w1+w2+w3)*px, ub=vec2(v.x,v.y)+(w1*1.1+w2*.75+w3*.8)*px;
  vec4 a=texture(A,ua), b=texture(B,ub);
  vec4 bl=textureLod(A,v,3.6-log2(S)), wide=textureLod(A,v,5.-log2(S)); float halo=textureLod(B,v,2.6-log2(S)).a, halo2=textureLod(B,v,4.-log2(S)).a;
  vec3 c=un(a).rgb; float al=smoothstep(.24,.76,a.a);
  // 水彩：邊緣積色、色塊裡深淺不勻
  if(bl.a>.05) { vec3 df=c-un(bl).rgb; float am=length(df); c+=df*(.34/(1.+am*9.)); }
  float m=fbm(q*.021), m2=fbm(q*.06+9.), l=dot(c,vec3(.3,.59,.11));
  float dk=mix(1.,.38,smoothstep(.45,.85,l)); c*=1.+((m-.5)*.26+(m2-.5)*.18)*dk;
  c=mix(c,c*vec3(1.09,.955,1.0)+vec3(.022,.0,.012),smoothstep(.42,.72,fbm(q*.017+31.))*.42*dk*dk);
  c=mix(c,c*vec3(.93,.985,1.05),smoothstep(.45,.75,fbm(q*.026+77.))*.35*dk*dk);
  // 線的兩側壓暗一點點，離開一點又亮一點
  c*=mix(vec3(1.),vec3(.76,.66,.68),clamp(halo*.95,0.,1.)*.62); c*=1.+(halo2-.12)*.05;
  // 紙：斜的織紋＋纖維＋顆粒
  vec2 r=vec2(q.x+q.y,q.x-q.y)*.7071; float wv=sin(r.x*1.55+vn(q*.12)*4.)*sin(r.y*1.7+vn(q*.12+5.)*4.);
  float fib=vn(vec2(r.x*.09,r.y*.75))+vn(vec2(r.x*.7,r.y*.1)+50.)-1., gr=h2(floor(q*.9))-.5, g2=vn(q*.45)-.5;
  float tone=mix(1.15,.75,smoothstep(.25,.9,l)); c*=1.+(wv*.034+fib*.062+gr*.04+g2*.085)*tone; c=mix(c,c*vec3(1.012,.992,.965),smoothstep(.55,.9,l));
  // 乾筆：亮部偶爾露出一點白
  c+=smoothstep(.66,.8,vn(q*.36+3.)*.55+vn(q*vec2(.05,.4))*.45)*.035;
  // 線稿：邊緣破碎、裡面深淺不一
  float e=(vn(q*.42)-.5)*.42+(vn(q*1.1)-.5)*.26; float k=smoothstep(.16,.78,b.a+e*(1.-abs(b.a*2.-1.))*.9+(b.a>.9?.2:0.));
  vec3 ic=un(b).rgb; ic*=.80+.55*vn(q*.27+8.); ic+=smoothstep(.62,.8,vn(q*.5+60.))*vec3(.10,.055,.03);
  vec3 col=mix(c,ic,k); float A2=max(al,k);
  o=vec4(clamp(col,0.,1.)*A2,A2);
}`;
let gl = null, cvGL = null; const progs = new Map();
export function glCtx(w, h) {
  if (!gl || gl.isContextLost()) { cvGL = document.createElement('canvas'); gl = cvGL.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true }); progs.clear(); if (!gl) return null; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  if (cvGL.width !== w || cvGL.height !== h) { cvGL.width = w; cvGL.height = h; } gl.viewport(0, 0, w, h); return gl;
}
export function glProg(fs) {
  let p = progs.get(fs); if (p) return p; p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const L = {}; p.u = n => (L[n] ??= gl.getUniformLocation(p, n)); progs.set(fs, p); return p;
}
export function glTex(src, { mip = true, wrap = false, near = false, premul = true } = {}) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const W = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : near ? gl.NEAREST : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t;
}
const copy = () => { const c = document.createElement('canvas'); c.width = cvGL.width; c.height = cvGL.height; c.getContext('2d').drawImage(cvGL, 0, 0); return c; };
function finish(A, B, S) {
  if (!glCtx(A.width, A.height)) { const c = A.getContext('2d'); c.drawImage(B, 0, 0); return A; }
  const p = glProg(FS), a = glTex(A), b = glTex(B); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(p.u('A'), 0); gl.uniform1i(p.u('B'), 1); gl.uniform2f(p.u('sz'), A.width, A.height); gl.uniform1f(p.u('S'), 1 / S); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteTexture(a); gl.deleteTexture(b); return copy();
}
// 通用：把一張圖丟進一段 shader，拿回畫布（風景柔化用）
export function filter(src, w, h, fs, set, texOpt) { if (!glCtx(w, h)) return null; const p = glProg(fs), t = glTex(src, texOpt); gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u('A'), 0); set?.(gl, p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteTexture(t); return copy(); }
export { NOISE };

const rest = () => new Promise(r => { if (document.hidden) setTimeout(r, 0); else requestAnimationFrame(() => r()); });
// 把所有零件排進一張圖集、畫好、收尾。parts：[{ name, box:[x0,y0,x1,y1], draw(brush), s（這塊放大幾倍，臉用） }]
export async function paintAtlas(parts, { scale = .7, width = 2048, pad = 7, ms = 7 } = {}) {
  const t0 = performance.now(); let busy = 0; const T = parts.filter(p => p.draw).map(p => { const k = scale * (p.s || 1), [x0, y0, x1, y1] = p.box; return { p, k, w: Math.ceil((x1 - x0) * k) + pad * 2, h: Math.ceil((y1 - y0) * k) + pad * 2 }; }).sort((a, b) => b.h - a.h);
  // 天際線排法
  const sky = [{ x: 0, y: 0, w: width }]; let H = 0;
  for (const t of T) { let best = null; for (let i = 0; i < sky.length; i++) { const x = sky[i].x; if (x + t.w > width) continue; let y = 0, r = t.w, j = i; while (r > 0) { y = Math.max(y, sky[j].y); r -= sky[j].w; j++; } if (!best || y < best.y) best = { x, y }; } t.x = best.x; t.y = best.y; const nx = best.x, nw = t.w, ny = best.y + t.h, S = []; for (const s of sky) { const a = s.x, b = s.x + s.w; if (b <= nx || a >= nx + nw) { S.push(s); continue; } if (a < nx) S.push({ x: a, y: s.y, w: nx - a }); if (b > nx + nw) S.push({ x: nx + nw, y: s.y, w: b - nx - nw }); } S.push({ x: nx, y: ny, w: nw }); sky.splice(0, sky.length, ...S.sort((a, b) => a.x - b.x)); H = Math.max(H, ny); }
  H = Math.ceil(H / 64) * 64; const mk = () => { const c = document.createElement('canvas'); c.width = width; c.height = H; return c; }, A = mk(), B = mk(), a = A.getContext('2d'), b = B.getContext('2d');
  let f0 = performance.now();
  for (const t of T) {
    const [x0, y0] = t.p.box; for (const c of [a, b]) { c.save(); c.beginPath(); c.rect(t.x, t.y, t.w, t.h); c.clip(); c.translate(t.x + pad, t.y + pad); c.scale(t.k, t.k); c.translate(-x0, -y0); c.lineJoin = 'round'; }
    const br = new Brush(a, b); br.sd = t.x * 7 + t.y; t.p.draw(br); a.restore(); b.restore();
    // u,v（左上原點）：原稿座標 → 圖集座標
    t.p.uv = { u: (t.x + pad) / width, v: (t.y + pad) / H, ku: t.k / width, kv: t.k / H, x0, y0, m: (pad - 2) / t.k };
    if (performance.now() - f0 > ms) { busy += performance.now() - f0; await rest(); f0 = performance.now(); }
  }
  const out = finish(A, B, scale); busy += performance.now() - f0;
  return { canvas: out, width, height: H, ms: Math.round(busy), wall: Math.round(performance.now() - t0) };
}
