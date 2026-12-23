// 特效：像素粒子、刀光、魔法陣、光柱、衝擊波。全部用程式畫，數量固定、重複使用，收掉舞台時一次清掉。
//   fx.burst(p, 種類, 數量, {…})   fx.slash(p, …)   fx.hit(p, 大小, 色)   fx.ring(p, …)   fx.circle(p, …)   fx.beam(p, …)   fx.glow(p, …)
//   位置都是舞台裡的座標（fx.group 掛在舞台的群組下面）
import * as THREE from 'three';
import { play as sound } from '../audio.js';

const N = 420, CELL = 16;
// ---------- 粒子圖：16×16 一格 ----------
const ART = {
  dot: ['................', '................', '................', '................', '................', '......####......', '.....######.....', '.....######.....', '.....######.....', '.....######.....', '......####......'],
  star: ['.......##.......', '.......##.......', '.......##.......', '......####......', '......####......', '.....######.....', '...##########...', '################', '...##########...', '.....######.....', '......####......', '......####......', '.......##.......', '.......##.......', '.......##.......'],
  puff: ['................', '................', '.....+++++......', '...+########....', '..+##########...', '..###########+..', '.+############..', '.+###########+..', '..###########-..', '..+#########--..', '...-#######--...', '....--####--....', '......----......'],
  coin: ['................', '................', '.....======.....', '...==++++##==...', '..=++####+###=..', '..=+##==+####=..', '.=+##=++###-##=.', '.=+##=+####-##=.', '.=+##=+####-##=.', '.=+##=+###--##=.', '..=###=---###=..', '..=#########-=..', '...==####--==...', '.....======.....'],
  petal: ['................', '................', '................', '................', '.........##.....', '.......####+....', '......####++....', '.....####++.....', '....-###++......', '....--##........', '.....--.........'],
  straw: ['................', '................', '...##...........', '....###.........', '......###.......', '........###.....', '..........###...', '............#...'],
  drop: ['................', '................', '.......#........', '.......##.......', '......###.......', '......####......', '.....#####......', '.....#+###-.....', '.....#+###-.....', '......###-......', '.......--.......'],
  note: ['................', '......########..', '......########..', '......##....##..', '......##....##..', '......##....##..', '......##....##..', '...#####.#####..', '..######.#####..', '..#####..####...', '...###..........'],
  heart: ['................', '................', '...###...###....', '..#####.#####...', '..##+########...', '..#+#########...', '..###########...', '...#########-...', '....#######-....', '.....#####-.....', '......###-......', '.......#-.......'],
  square: ['', '', '', '', '', '', '......####......', '......####......', '......####......', '......####......'],
  soft: null, leaf: ['................', '................', '................', '........###.....', '......#####.....', '.....####-......', '....###-#.......', '....#-##........', '....##..........', '...#............'],
};
const CELLS = Object.keys(ART), LV = { '#': 215, '+': 255, '-': 150, '=': 78 };
let atlas = null;
function atlasTex() {
  if (atlas) return atlas; const w = CELL * CELLS.length, c = document.createElement('canvas'); c.width = w; c.height = CELL; const x = c.getContext('2d'), d = x.createImageData(w, CELL);
  CELLS.forEach((k, n) => { for (let j = 0; j < CELL; j++) for (let i = 0; i < CELL; i++) { const o = (j * w + n * CELL + i) * 4; let v = 0, a = 0; if (k === 'soft') { const r = Math.hypot(i - 7.5, j - 7.5) / 7.5; a = Math.round(Math.max(0, 1 - r) * 4) / 4 * 255; v = 255; } else { const ch = ART[k][j]?.[i]; if (LV[ch]) { v = LV[ch]; a = 255; } } d.data[o] = d.data[o + 1] = d.data[o + 2] = v; d.data[o + 3] = a; } });
  x.putImageData(d, 0, 0); atlas = new THREE.CanvasTexture(c); atlas.magFilter = atlas.minFilter = THREE.NearestFilter; atlas.generateMipmaps = false; return atlas;
}
class Pool {
  constructor(add) {
    const g = this.geo = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.i = new Float32Array(N * 3); this.list = [];
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('aI', new THREE.BufferAttribute(this.i, 3)); g.setDrawRange(0, 0);
    const u = this.u = { tA: { value: atlasTex() }, uK: { value: 600 }, uN: { value: CELLS.length } };
    this.mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      vertexShader: 'attribute vec4 aC; attribute vec3 aI; varying vec4 vC; varying vec2 vI; uniform float uK; void main(){ vC=aC; vI=aI.yz; vec4 q=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*q; gl_PointSize=max(1.,aI.x*uK/-q.z); }',
      fragmentShader: 'uniform sampler2D tA; uniform float uN; varying vec4 vC; varying vec2 vI; void main(){ vec2 q=gl_PointCoord-.5; float s=sin(vI.y),c=cos(vI.y); q=(floor(vec2(c*q.x-s*q.y,s*q.x+c*q.y)*16.)+.5)/16.; if(max(abs(q.x),abs(q.y))>.5) discard; q+=.5; vec4 t=texture2D(tA,vec2((vI.x+q.x)/uN,1.-q.y)); float a=t.a*vC.a; if(a<.03) discard; gl_FragColor=vec4(vC.rgb*t.rgb,a); }' });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = add ? 12 : 10;
    this.pts.onBeforeRender = (r, s, cam) => { const t = r.getRenderTarget(), h = t ? t.height : r.domElement.height; u.uK.value = h * cam.projectionMatrix.elements[5] / 2; };
  }
  tick(dt) {
    const L = this.list; let n = 0;
    for (const q of L) {
      q.t += dt; if (q.t < 0) { L[n++] = q; continue; } if (q.t >= q.life) continue;
      q.vy -= q.g * dt; const dr = Math.exp(-q.drag * dt); q.vx *= dr; q.vy *= dr; q.vz *= dr; q.x += (q.vx + (q.sway ? Math.sin(q.t * 3 + q.ph) * q.sway : 0)) * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt;
      if (q.to) { const k = Math.max(0, (q.t / q.life - .35) / .65); if (k > 0) { const w = 1 - Math.pow(1 - k, 3); q.x += (q.to.x - q.x) * w * .3; q.y += (q.to.y - q.y) * w * .3; q.z += (q.to.z - q.z) * w * .3; } }
      if (q.floor != null && q.y < q.floor) { q.y = q.floor; q.vy = Math.abs(q.vy) * q.bounce; q.vx *= .6; q.vz *= .6; if (q.vy < .4) { q.vy = 0; q.vr = 0; } }
      L[n++] = q;
    }
    L.length = n; let k = 0;
    for (const q of L) { if (q.t < 0 || k >= N) continue; const f = q.t / q.life, a = q.a * Math.min(1, (1 - f) * 3), s = q.s * (1 + (q.grow - 1) * f); this.p[k * 3] = q.x; this.p[k * 3 + 1] = q.y; this.p[k * 3 + 2] = q.z; this.c[k * 4] = q.c[0]; this.c[k * 4 + 1] = q.c[1]; this.c[k * 4 + 2] = q.c[2]; this.c[k * 4 + 3] = a; this.i[k * 3] = s; this.i[k * 3 + 1] = q.cell; this.i[k * 3 + 2] = q.r; k++; }
    this.geo.setDrawRange(0, k); this.pts.visible = k > 0; if (k) for (const n2 of ['position', 'aC', 'aI']) { const at = this.geo.attributes[n2]; at.clearUpdateRanges?.(); at.addUpdateRange?.(0, k * at.itemSize); at.needsUpdate = true; }
  }
  dispose() { this.pts.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.list = []; }
}

// ---------- 大塊的特效：一片板子＋同一個 shader，kind 決定樣子，全部對齊像素格 ----------
const FS = `uniform int kind; uniform float t,G,sweep,a0; uniform vec3 col,core; varying vec2 vUv; const float PI=3.14159;
  float H(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
  void main(){ vec2 g=(floor(vUv*G)+.5)/G, p=g*2.-1.; float r=length(p), an=atan(p.y,p.x), a=0.; vec3 c=col;
    if(kind==0){ float s=mod(an-a0,2.*PI)/sweep; float hd=min(1.,t*1.9), tl=max(0.,t*1.7-.7); if(s<=hd&&s>=tl){ float q=sin(PI*clamp((s-tl)/max(hd-tl,.001),0.,1.)), inr=.95-.42*q*(1.-t*.4); if(r<.97&&r>inr){ a=1.; float e=(r-inr)/(.97-inr); c=mix(col,core,smoothstep(.35,.8,e)); if(e<.3) a=.55; } } }
    else if(kind==1){ float k=pow(abs(cos(an*3.+.5)),7.)*.66+pow(abs(cos(an*2.-.4)),16.)*.3+.12, R=k*(.5+t*1.05), ir=(t-.12)*1.15*(.3+k*.7); if(r<R&&r>ir){ a=.92; c=mix(core,col,smoothstep(.1,.8,r/R)); } }
    else if(kind==2){ float w=.035+.09*(1.-t); float d=abs(r-(.05+(1.-(1.-t)*(1.-t))*.86)); if(d<w){ a=(1.-t)*1.2; c=mix(core,col,d/w); } }
    else if(kind==3){ float ro=t*6.2831*a0; vec2 q=vec2(cos(ro)*p.x-sin(ro)*p.y,sin(ro)*p.x+cos(ro)*p.y); q=(floor(q*G*.5)+.5)/G*2.; float rr=length(q), aa=atan(q.y,q.x); 
      if(abs(rr-.93)<.035||abs(rr-.72)<.022) a=1.; if(rr>.76&&rr<.89){ float n=floor((aa+PI)/(2.*PI)*18.); vec2 z=vec2(fract((aa+PI)/(2.*PI)*18.)*5.,(rr-.76)/.13*4.); if(H(floor(z)+n*7.)>.5&&z.x>.8&&z.x<4.2) a=.9; }
      for(int i=0;i<6;i++){ float b=float(i)*PI/3.+.26; vec2 n=vec2(cos(b),sin(b)); float d=abs(dot(q,n)-.36); if(d<.022&&rr<.72) a=max(a,.85); } if(rr<.7) a=max(a,.13); c=mix(col,core,step(.8,a)*.5); a*=sweep; }
    else if(kind==4){ float w=1.-smoothstep(0.,1.,t*t); float x=abs(p.x)/(.2+.8*w); if(x<1.){ float s=H(vec2(floor(p.x*G*.25),floor(p.y*6.-t*14.))); a=(1.-x*.75)*(1.-t)*1.3*(.72+.28*s); c=mix(core,col,smoothstep(.1,.75,x)); a*=smoothstep(0.,.25,vUv.y+t); } }
    else if(kind==5){ a=floor(max(0.,1.-r)*5.)/5.*sweep; a*=a; c=mix(col,core,a); }
    else if(kind==6){ float R=.95; if(r<R){ float n=H(floor(p*G*.24)+3.); a=.92; c=mix(col,core,step(.62,n)*.6); if(r>R-.07) c=col*.55; if(p.y>.2&&r>.5&&r<.75&&n>.3) c=mix(c,vec3(1.),.35); } }
    if(a<.02) discard; gl_FragColor=vec4(c,min(a,1.)); }`;
const GEO = new THREE.PlaneGeometry(1, 1), KIND = { slash: 0, burst: 1, ring: 2, circle: 3, beam: 4, glow: 5 };
class Quad {
  constructor() { this.u = { kind: { value: 0 }, t: { value: 0 }, G: { value: 48 }, sweep: { value: 3 }, a0: { value: 0 }, col: { value: new THREE.Vector3(1, 1, 1) }, core: { value: new THREE.Vector3(1, 1, 1) } }; this.mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }); this.m = new THREE.Mesh(GEO, this.mat); this.m.frustumCulled = false; this.m.visible = false; }
}
const C = new THREE.Color(), rgb = (c, k = 1) => { if (Array.isArray(c)) return c.map(v => v * k); C.set(c); return [C.r * k, C.g * k, C.b * k]; };
const R = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor(world, group) { this.world = world; this.group = group; this.norm = new Pool(false); this.add = new Pool(true); group.add(this.norm.pts, this.add.pts); this.quads = []; this.live = []; this.mute = false; }
  // 粒子的基本款
  one(add, q) { const P = add ? this.add : this.norm; if (P.list.length < N && !this.mute) P.list.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, drag: 0, r: 0, vr: 0, a: 1, grow: 1, sway: 0, ph: Math.random() * 9, bounce: .4, ...q }); }
  // 鏡頭離得遠，粒子一律放大一點才看得清楚
  burst(p, kind, n = 10, o = {}) { o = { ...o, size: (o.size || 1) * 1.2 };
    if (!this.mute) { if (kind === 'water' && n > 5) sound(n > 12 ? 'splash' : 'drip'); else if (kind === 'smoke' && n > 11) sound('smoke'); else if (kind === 'rainbow') sound('slime'); else if ((kind === 'leaf' || kind === 'straw') && n > 7) sound('step', { vol: 1.3 }); } // 大團的粒子自己帶聲音
    const k = KINDS[kind] || KINDS.dust;
    for (let i = 0; i < n; i++) { const q = { ...k(i, n), ...o.each?.(i) }, s = o.spread ?? 1; const c = o.col ? rgb(Array.isArray(o.col) && typeof o.col[0] === 'string' ? o.col[i % o.col.length] : o.col, q.k || 1) : rgb(q.col, q.k || 1);
      this.one(q.add, { ...q, c, cell: CELLS.indexOf(q.cell), x: p.x + (q.x || 0) * s, y: p.y + (q.y || 0) * s, z: (p.z || 0) + (q.z || 0) * s, vx: (q.vx || 0) * (o.pow ?? 1) + (o.vx || 0), vy: (q.vy || 0) * (o.pow ?? 1) + (o.vy || 0), vz: (q.vz || 0) * (o.pow ?? 1), t: -(o.delay || 0) - (o.over ? i / n * o.over : 0), to: o.to, floor: o.floor === undefined ? q.floor : o.floor, s: q.s * (o.size || 1) }); }
  }
  quad(kind, p, w, h, dur, { col = '#ffffff', core = '#ffffff', k = 1.15, kc = 1.6, ground = false, rot = 0, a0 = 0, sweep = 3, G = 48, loop = false, flip = false, face = true, ry = 0 } = {}) {
    if (this.mute && !loop) return { stop() {}, m: new THREE.Object3D(), u: { t: {}, sweep: {}, a0: {} } }; // 快轉時不出特效
    let q = this.quads.find(x => !x.on); if (!q) { q = new Quad(); this.quads.push(q); this.group.add(q.m); }
    q.on = true; q.m.visible = true; q.m.position.set(p.x, p.y, p.z || 0); q.m.scale.set(flip ? -w : w, h, 1); q.m.rotation.set(ground ? -Math.PI / 2 : 0, ry, ground ? 0 : rot); q.m.renderOrder = ground ? 2 : 11; q.mat.depthTest = ground; q.face = face && !ground;
    const u = q.u; u.kind.value = KIND[kind]; u.t.value = 0; u.G.value = G; u.sweep.value = sweep; u.a0.value = a0; u.col.value.fromArray(rgb(col, k)); u.core.value.fromArray(rgb(core, kc));
    const L = { q, t: 0, dur, loop, m: q.m, u, stop: () => { q.on = false; q.m.visible = false; const i = this.live.indexOf(L); if (i >= 0) this.live.splice(i, 1); } }; this.live.push(L); return L;
  }
  // 刀光：dir 1 往右；style 上挑、下劈、橫掃
  slash(p, { dir = 1, size = 2, col = '#ff9a3c', core = '#fff6d8', style = 'down', dur = .26, delay = 0 } = {}) { if (!this.mute) sound('slash', { vol: size > 2.4 ? 1 : .75 }); const S = { down: [2.2, -3.4], up: [-1.3, 3.2], wide: [2.7, -3.9], thin: [1.9, -2.6] }[style]; const q = this.quad('slash', p, size, style === 'wide' ? size * .5 : size, dur, { col, core, a0: S[1] < 0 ? S[0] + S[1] : S[0], sweep: Math.abs(S[1]), flip: dir < 0, rot: R(-.15, .15) }); if (S[1] < 0) { q.m.rotation.x = Math.PI; } void delay; return q; }
  hit(p, size = 1.4, col = '#ffb347', o = {}) { this.quad('burst', p, size, size, .2, { col, core: '#fff4dc', rot: R(0, 3), k: .95, kc: 1.5 }); this.burst(p, 'spark', o.n ?? 12, { col: [col, '#fff2c0'], size: Math.sqrt(size) }); }
  ring(p, size = 2, col = '#ffffff', { ground = true, dur = .45 } = {}) { return this.quad('ring', { ...p, y: p.y + (ground ? .04 : 0) }, size, size, dur, { col, ground, k: .75, kc: 1.05 }); }
  circle(p, size = 2, col = '#a070ff', { dur = 1.2, loop = false, spin = .35 } = {}) { const q = this.quad('circle', { x: p.x, y: p.y + .05, z: p.z }, size, size, loop ? 4 : dur, { col, ground: true, a0: spin, sweep: 1, G: 96, loop, k: 1.1, kc: 1.5 }); q.fadeIO = !loop; q.grow = size; return q; }
  beam(p, w = 1.4, h = 6, col = '#ffe08a', { dur = .7 } = {}) { return this.quad('beam', { x: p.x, y: p.y + h / 2, z: p.z }, w, h, dur, { col, G: 40, k: 1, kc: 1.7 }); }
  glow(p, size = 2, col = '#ffd080', { dur = .5, a = .8, loop = false } = {}) { return this.quad('glow', p, size, size, dur, { col, sweep: a, G: 32, loop, k: 1, kc: 1.6 }); }
  tick(dt) {
    this.norm.tick(dt); this.add.tick(dt); const yaw = this.world.cam.yaw - this.group.rotation.y;
    for (let i = this.live.length - 1; i >= 0; i--) { const L = this.live[i]; L.t += dt; const f = L.loop ? (L.t / L.dur) % 1 : L.t / L.dur; if (f >= 1) { L.stop(); continue; } L.u.t.value = f; if (L.q.face) L.m.rotation.y = yaw; if (L.grow) { const s = L.grow * Math.min(1, .3 + L.t * 5); L.m.scale.set(s, s, 1); if (L.fadeIO) L.u.sweep.value = Math.min(1, (1 - f) * 4); } }
  }
  clear() { this.live.slice().forEach(L => L.stop()); this.norm.list = []; this.add.list = []; }
  dispose() { this.clear(); this.norm.dispose(); this.add.dispose(); this.quads.forEach(q => { q.m.removeFromParent(); q.mat.dispose(); }); this.quads = []; }
}
const ang = (i, n) => i / n * Math.PI * 2 + R(-.2, .2);
const KINDS = {
  dust: () => ({ cell: 'puff', col: '#cdb893', s: R(.22, .42), life: R(.35, .65), vx: R(-1, 1), vy: R(.2, .9), vz: R(-.3, .3), drag: 3, grow: 1.7, a: .75, x: R(-.2, .2), y: R(0, .1), vr: R(-1, 1) }),
  smoke: () => ({ cell: 'puff', col: '#e6e2f0', s: R(.4, .8), life: R(.5, 1), vx: R(-1.6, 1.6), vy: R(.1, 1.4), vz: R(-.5, .5), drag: 3, grow: 1.6, a: .9, x: R(-.3, .3), y: R(0, 1), vr: R(-1, 1) }),
  spark: () => { const a = R(0, 6.28), v = R(2, 6.5); return { add: true, cell: 'square', col: '#ffc060', k: 1.8, s: R(.12, .3), life: R(.2, .5), vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, vz: R(-1, 1), g: 9, drag: 2.4, grow: .3 }; },
  star: () => ({ add: true, cell: 'star', col: '#ffe48a', k: 1.5, s: R(.16, .36), life: R(.5, 1.1), vx: R(-1, 1), vy: R(.3, 1.8), vz: R(-.4, .4), drag: 1.5, grow: .4, x: R(-.5, .5), y: R(-.2, .8), vr: R(-2, 2) }),
  up: () => ({ add: true, cell: 'dot', col: '#bfa0ff', k: 1.5, s: R(.1, .26), life: R(.5, 1.1), vy: R(.8, 2.4), x: R(-.6, .6), y: 0, z: R(-.4, .4), grow: .4 }),
  coin: () => ({ cell: 'coin', col: '#f5a52c', k: 1.2, s: R(.34, .4), life: R(1.1, 1.8), vx: R(-1.8, 1.8), vy: R(3, 5.6), vz: R(-.7, .7), g: 11, floor: .1, vr: R(-6, 6) }),
  petal: () => ({ cell: 'petal', col: ['#ffb8d0', '#fff0f4', '#ff8fb0'][Math.floor(R(0, 3))], s: R(.16, .26), life: R(2.6, 4.4), vx: R(-.5, .1), vy: R(-.9, -.5), sway: .7, x: R(-4, 4), y: R(2.6, 3.8), z: R(-1.4, 1.4), vr: R(-3, 3), floor: .04, bounce: 0 }),
  straw: () => ({ cell: 'straw', col: ['#e8c860', '#c89a3c', '#fff0a0'][Math.floor(R(0, 3))], s: R(.2, .34), life: R(.6, 1.2), vx: R(-2, 2), vy: R(1, 4), vz: R(-.6, .6), g: 9, vr: R(-8, 8), floor: .05 }),
  water: () => ({ cell: 'drop', col: '#8fd4ff', k: 1.1, s: R(.18, .32), life: R(.5, .9), vx: R(-2.2, 2.2), vy: R(2, 5), vz: R(-.6, .6), g: 12 }),
  mud: () => ({ cell: 'dot', col: ['#6c4830', '#8c6442', '#4a3024'][Math.floor(R(0, 3))], s: R(.2, .5), life: R(.5, 1), vx: R(-3, 3), vy: R(2, 6), vz: R(-.8, .8), g: 13 }),
  sweat: i => ({ cell: 'drop', col: '#a8e0ff', k: 1.2, s: R(.16, .22), life: .55, vx: (i % 2 ? 1 : -1) * R(.7, 1.5), vy: R(1, 2), g: 6 }),
  note: () => ({ cell: 'note', col: ['#ffd860', '#8fe0ff', '#ff9ac0', '#b8f090'][Math.floor(R(0, 4))], k: 1.15, s: R(.3, .42), life: R(1, 1.6), vx: R(-.6, .6), vy: R(.7, 1.3), sway: .8, x: R(-.3, .3) }),
  heart: () => ({ cell: 'heart', col: '#ff6a90', k: 1.2, s: R(.24, .36), life: R(.9, 1.5), vx: R(-.5, .5), vy: R(.7, 1.3), sway: .6, x: R(-.3, .3) }),
  leaf: () => ({ cell: 'leaf', col: ['#8cc850', '#5c9a3c', '#c8d860'][Math.floor(R(0, 3))], s: R(.2, .32), life: R(.8, 1.6), vx: R(-2, 2), vy: R(1, 3.4), vz: R(-.5, .5), g: 4, drag: 1.4, vr: R(-6, 6) }),
  rainbow: i => ({ cell: 'star', add: true, k: 1.2, col: ['#ff6a6a', '#ffc85a', '#8cf07a', '#6ac8ff', '#c08aff'][i % 5], s: R(.14, .28), life: R(.5, .9), vx: R(.4, 1.4), vy: R(.1, .8), g: 6, vr: R(-3, 3) }),
  dizzy: (i, n) => ({ cell: 'star', col: '#ffe060', k: 1.2, s: .26, life: 1, x: Math.cos(ang(i, n)) * .4, y: 0, vr: 3 }),
};
