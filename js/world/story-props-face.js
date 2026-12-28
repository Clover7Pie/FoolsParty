// 對話框的大頭：不另外畫，直接拿那個人的圖集和骨架擺好姿勢，只拍頭和肩膀，描一圈外框。
// 用畫圖集的那個小 WebGL（story-paint.js）畫，不碰場景的畫面；每個人只算一次，之後直接複製。
import { glCtx } from './story-paint.js';
import { loadFigure, figInfo, FIGS } from './story.js';

const PX = 372; // 框是 124，手機 dpr 3 也夠清楚
const VS = `#version 300 es
in vec2 p, t; uniform vec4 B; out vec2 v; void main(){ v=t; vec2 q=(p-B.xy)/B.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A; void main(){ o=texture(A,v,-.4); }`;
let ctx = null, prog = null;
function program(g) {
  if (ctx === g && prog) return prog; ctx = g; prog = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(x)); g.attachShader(prog, x); }
  g.bindAttribLocation(prog, 1, 'p'); g.bindAttribLocation(prog, 2, 't'); g.linkProgram(prog); return prog;
}
const world = { addTicker: () => () => {}, cam: { dist: 10, fov: 26, pitch: 0, yaw: 0 }, h: 1, renderer: { domElement: { height: 1 } } }; // 只借來擺姿勢，不放進場景

// 取景：頭佔框的多少、往下移多少（預設：頭和肩膀）
const LOOK = {};
async function shoot(id, cls) {
  const f = await loadFigure(FIGS[id]), t0 = performance.now(), a = new cls(world, id, {}); a.draw = () => {}; a.blinkNow = () => false; await a.ready;
  a.anim = 'idle'; a.px = 900; for (let i = 0; i < 24; i++) a.pose(.04);
  const R = a.rig, P = R.parts, pos = a.pp.array, HELD = /^(held|cane|staff)/;
  // 臉的範圍（沒有 face 這塊的動物就用名字裡有 head 的那幾塊）
  let ns = P.face ? ['face'] : Object.keys(P).filter(n => /head|face/i.test(n)); if (!ns.length) ns = Object.keys(P); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const n of ns) for (let i = P[n].v0; i < P[n].v1; i++) { const x = pos[i * 3], y = pos[i * 3 + 1]; if (x < -5000) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const [k, up] = LOOK[id] || [1.62, .04], w = Math.max(x1 - x0, y1 - y0), s = w * k, bx = (x0 + x1) / 2 - s / 2, by = (y0 + y1) / 2 - s * (.5 - up);
  const g = glCtx(PX, PX); if (!g) { a.dispose(); return null; } const pr = program(g), pb = g.createBuffer(), tb = g.createBuffer(), ib = g.createBuffer(), xy = new Float32Array(R.n * 2); for (let i = 0; i < R.n; i++) { xy[i * 2] = pos[i * 3]; xy[i * 2 + 1] = pos[i * 3 + 1]; }
  // 拿著的東西（拐杖、籃子）會擋到臉，不畫；其他照原來的順序
  const idx = []; for (const n in P) if (!HELD.test(n)) for (let i = P[n].i0; i < P[n].i1; i++) idx.push(R.idx[i]);
  const tx = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tx); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, f.tex.image); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.useProgram(pr); g.uniform1i(g.getUniformLocation(pr, 'A'), 0); g.uniform4f(g.getUniformLocation(pr, 'B'), bx, by, s, s);
  g.bindBuffer(g.ARRAY_BUFFER, pb); g.bufferData(g.ARRAY_BUFFER, xy, g.STATIC_DRAW); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, tb); g.bufferData(g.ARRAY_BUFFER, R.uv, g.STATIC_DRAW); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), g.STATIC_DRAW);
  g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.drawElements(g.TRIANGLES, idx.length, g.UNSIGNED_SHORT, 0);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = PX; return c; }, raw = mk(); raw.getContext('2d').drawImage(g.canvas, 0, 0);
  // 還原成畫圖集時的狀態
  g.disable(g.BLEND); g.disableVertexAttribArray(1); g.disableVertexAttribArray(2); for (const b of [pb, tb, ib]) g.deleteBuffer(b); g.deleteTexture(tx); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, null);
  // 外框：把剪影往一圈方向各蓋一次
  const sil = mk(), q = sil.getContext('2d'); q.drawImage(raw, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#4b2a22'; q.fillRect(0, 0, PX, PX); const out = mk(), o = out.getContext('2d'); for (let i = 0; i < 16; i++) o.drawImage(sil, Math.cos(i * Math.PI / 8) * 3.2, Math.sin(i * Math.PI / 8) * 3.2); o.drawImage(raw, 0, 0);
  a.dispose(); figInfo[`face_${id}`] = { ms: Math.round(performance.now() - t0) }; return out;
}
const memo = new Map();
// 馬上回傳一張畫布，圖好了再畫上去（人物已經預先載好時幾乎是同時）
export function storyFace(id, cls) {
  const c = document.createElement('canvas'); c.width = c.height = PX; c.style.imageRendering = 'auto'; if (!memo.has(id)) memo.set(id, shoot(id, cls)); memo.get(id).then(im => { if (im) c.getContext('2d').drawImage(im, 0, 0); }); return c;
}
