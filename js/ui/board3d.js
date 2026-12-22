// v0.11.0：HD-2D 棋盤（八方旅人那種：立體小模型＋像素小人＋景深、光暈、夕陽影子）。
// 這裡只負責「把遊戲狀態畫出來」：格子、每個人在第幾格。連線和規則都不經過這裡。
// 全部用程式畫，沒有圖檔和模型檔。新手村有完整的景物，其他站先用同一套地形換顏色（之後的版本再補）。
import * as THREE from 'three';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';
import * as PX from './pixelart.js';

// 畫質：pr 乘在螢幕像素上；cap 是每秒最多畫幾格
export const QUALITY = {
  low: { name: '低', pr: 0.6, shadow: 1024, soft: false, bloom: false, lamps: false, dust: 30, shafts: false, cap: 30, blur: 1.2 },
  mid: { name: '中', pr: 0.85, shadow: 1024, soft: false, bloom: true, lamps: false, dust: 80, shafts: true, cap: 60, blur: 1.8 },
  high: { name: '高', pr: 1, shadow: 2048, soft: true, bloom: true, lamps: true, dust: 150, shafts: true, cap: 60, blur: 2.4 },
};

// 每站的配色。v0.11.0 只有新手村有房子等景物，其他站是換色的地形＋樹。
const GRASS = {
  village: ['#5b8a3a', '#4f7d33', '#679a42', '#45702e', '#86b84f', '#3c6329'],
  forest: ['#3f6e3a', '#355f31', '#4b7d43', '#2c5229', '#6a9e55', '#24421f'],
  market: ['#8a9a4a', '#7a8a40', '#9aab55', '#6a7a36', '#b8c070', '#5a6a2a'],
  volcano: ['#4a3a34', '#3e302b', '#57453e', '#33282a', '#6b5448', '#2a2022'],
  capital: ['#5f9a45', '#528a3b', '#6eaa50', '#477a33', '#8cc460', '#3a6a2a'],
  port: ['#cdb680', '#bea670', '#dcc690', '#ae9660', '#e8d8a8', '#9a8450'],
  ruins: ['#4a6a5a', '#3e5c4e', '#577a68', '#334e42', '#6e9480', '#2a4238'],
  nest: ['#6a6058', '#5c534c', '#786d64', '#4e4640', '#8a8076', '#423b36'],
  final: ['#3a2430', '#301e28', '#46303a', '#261820', '#5a3a48', '#1e1218'],
};
const THEMES = {
  village: { trees: ['oak', 'autumn', 'pine'], flowers: ['#fff3b0', '#ffffff', '#ffc2d6', '#c8d8ff'], river: 'water', houses: true, bg: '#1d1626', sun: '#ffcf98', sky: '#a9b8ff', fog: .02 },
  forest: { trees: ['pine', 'oak', 'pine'], flowers: ['#c8f0ff', '#e8ffd0'], river: 'water', bg: '#101c18', sun: '#d8f0c0', sky: '#8fb8a8', fog: .04, many: 1.8 },
  market: { trees: ['autumn', 'oak'], flowers: ['#ffd070', '#ffffff'], river: null, bg: '#24180f', sun: '#ffc070', sky: '#ffd8a8', fog: .02 },
  volcano: { trees: ['dead'], flowers: [], river: 'lava', bg: '#1a0c0c', sun: '#ff8a50', sky: '#ff9a70', fog: .03, many: .5 },
  capital: { trees: ['oak', 'blossom'], flowers: ['#ffffff', '#ffd6e8'], river: 'water', bg: '#161a2a', sun: '#fff2dc', sky: '#c0d0ff', fog: .016 },
  port: { trees: ['palm', 'oak'], flowers: ['#ffffff'], river: 'water', bg: '#10202c', sun: '#ffe0b0', sky: '#a8d8ff', fog: .02, many: .6 },
  ruins: { trees: ['oak', 'dead'], flowers: ['#c8b8ff'], river: null, bg: '#141228', sun: '#c8b8ff', sky: '#8a8aff', fog: .035 },
  nest: { trees: ['pine', 'dead'], flowers: [], river: null, bg: '#1a1612', sun: '#ffd27a', sky: '#d0c0a0', fog: .025, many: .7 },
  final: { trees: ['dead'], flowers: [], river: 'lava', bg: '#14060c', sun: '#ff5a5a', sky: '#a05070', fog: .04, many: .4 },
};

const RIV = [1.5, 3.3];          // 河（或岩漿）的 x 範圍
const X0 = -14.5, X1 = 14.5, Z0 = -4.4, Z1 = 5.6;  // 主台地
const SLOT = [[-.26, -.16], [.26, -.16], [-.26, .2], [.26, .2]];
// 19 格沿 U 形路排：前排從左到右，右邊轉彎，後排從右到左
const ROUTE = [[-12.5, 3.7], [-6, 4.1], [0, 3.8], [6, 3.9], [11.2, 3.2], [12.9, 1.2], [11.2, -1.4], [6, -2.2], [0, -2.1], [-6, -2.5], [-12, -2.9]];

const lerp = (a, b, t) => a + (b - a) * t;
const seeded = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

function crisp(t) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
function texOf(canvas, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rep(canvas, rx, ry, alignTop) { const t = texOf(canvas, rx, ry); if (alignTop) t.offset.y = Math.ceil(ry) - ry; return t; }
const lam = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });

export class Board3D {
  // host：.board-wrap；quality：'low'|'mid'|'high'
  constructor(host, { quality = 'mid', onLost, onFps } = {}) {
    this.host = host; this.onLost = onLost; this.onFps = onFps;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'b3-canvas';
    this.ov = document.createElement('div'); this.ov.className = 'b3-ov';
    host.append(this.canvas, this.ov);
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    this.canvas.style.touchAction = 'none';
    this.lostH = e => { e.preventDefault(); this.stop(); this.onLost?.(); };
    this.canvas.addEventListener('webglcontextlost', this.lostH);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 2.8, 0.5, 140);
    this.hemi = new THREE.HemisphereLight('#a9b8ff', '#5a3b2a', 0.85);
    this.sun = new THREE.DirectionalLight('#ffcf98', 2.6);
    this.sun.position.set(-14, 12, 9); this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 11, bottom: -11, near: 1, far: 60 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    const fill = new THREE.DirectionalLight('#7f8cff', 0.35); fill.position.set(10, 6, -6);
    this.scene.add(this.hemi, this.sun, this.sun.target, fill);

    // 共用的東西（換站也不重做）
    this.T = { stone: PX.stoneTex(), wood: PX.woodTex(), plaster: PX.plasterTex(), dirt: PX.dirtTex() };
    this.dotTex = texOf(PX.glowDot());
    this.shaftTex = crisp(texOf(PX.shaftTex()));
    this.heroes = new Map();
    this.labels = new Map();
    this.sheets = new Map();
    this.world = null;
    this.stopKey = null;
    this.targets = {};
    // v0.12.0：鏡頭固定近距離。跟隨模式跟著正在走的人／輪到選點數的人／自己；拖曳地圖就變自由
    this.free = false; this.freeT = new THREE.Vector3(); this.lastWalker = null; this.myTurnWas = false;
    this.ray = new THREE.Raycaster(); this.gplane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.16);
    this.sqIcons = [];
    this.makeUi();

    this.ring = new THREE.Mesh(new THREE.RingGeometry(.36, .5, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2), transparent: true, opacity: 0, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.scene.add(this.ring); this.ringT = 9;
    this.tgtMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, .6), transparent: true, opacity: .7, depthWrite: false });
    this.tgtMeshes = [];

    // 後製：光暈 → 上下模糊（景深）→ 調色暗角 → 輸出
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.92);
    this.composer.addPass(this.bloom);
    const blur = {
      uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: .5 }, uBand: { value: .14 }, uMax: { value: 2 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uDir,uRes; uniform float uFocus,uBand,uMax; varying vec2 vUv;
        void main(){ float d=abs(vUv.y-uFocus); float r=smoothstep(uBand,uBand+.34,d)*uMax; vec2 s=uDir/uRes*r;
          vec4 c=texture2D(tDiffuse,vUv)*.2270270270;
          c+=(texture2D(tDiffuse,vUv+s*1.3846153846)+texture2D(tDiffuse,vUv-s*1.3846153846))*.3162162162;
          c+=(texture2D(tDiffuse,vUv+s*3.2307692308)+texture2D(tDiffuse,vUv-s*3.2307692308))*.0702702703;
          gl_FragColor=c; }`,
    };
    this.blurH = new ShaderPass(blur); this.blurV = new ShaderPass(blur); this.blurV.uniforms.uDir.value.set(0, 1);
    this.composer.addPass(this.blurH); this.composer.addPass(this.blurV);
    this.composer.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null } }, vertexShader: blur.vertexShader,
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
        void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.15);
          c*=vec3(1.05,1.,.93); vec2 q=vUv-.5; q.x*=1.1; c*=1.-smoothstep(.3,.9,length(q))*.55; gl_FragColor=vec4(c,1.); }`,
    }));
    this.composer.addPass(new OutputPass());

    this.camT = new THREE.Vector3(0, 0, .6); this.camD = 24; this.tmp = new THREE.Vector3();
    this.T0 = performance.now(); this.last = this.T0; this.t = 0; this.lastDraw = 0;
    this.fpsN = 0; this.fpsT = 0; this.paused = false; this.running = false;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host);
    this.setQuality(quality);
    this.start();
  }

  static supported() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  }

  setQuality(q) {
    this.q = QUALITY[q] ? q : 'mid';
    const Q = QUALITY[this.q], r = this.renderer;
    r.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.bloom.enabled = Q.bloom;
    this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    if (this.world) { this.lamps.forEach(l => { l.visible = Q.lamps; }); this.shafts.visible = Q.shafts; this.makeDust(); }
    this.resize();
  }

  // v0.12.0：這個人還在走、或剛落地不到 0.4 秒（事件視窗要等）
  busy(pid) {
    const h = this.heroes.get(pid);
    if (!h || !this.squares) return false;
    return !!(h.mv || h.queue.length || performance.now() - (h.landMs || 0) < 400);
  }

  // ---------- 跟隨按鈕、小地圖、拖曳 ----------
  makeUi() {
    const ui = this.ui = document.createElement('div'); ui.className = 'b3-ui';
    ui.innerHTML = `<button type="button" class="b3-follow" title="鏡頭跟著角色（拖曳地圖就會變成自由視角）">📍 跟隨</button>
      <div class="b3-mini"><canvas></canvas><button type="button" class="b3-mini-x" title="收起小地圖">－</button></div>
      <button type="button" class="b3-mini-open" title="打開小地圖">🗺 小地圖</button>`;
    this.host.append(ui);
    this.followBtn = ui.querySelector('.b3-follow');
    this.mini = ui.querySelector('.b3-mini'); this.miniCv = this.mini.querySelector('canvas');
    let shut = false; try { shut = localStorage.getItem('foolsparty.minimap') === '0'; } catch { /* */ }
    this.setMini(!shut);
    const stop = e => e.stopPropagation();
    ui.addEventListener('click', e => {
      stop(e);
      if (e.target.closest('.b3-follow')) this.setFree(false);
      else if (e.target.closest('.b3-mini-x')) this.setMini(false);
      else if (e.target.closest('.b3-mini-open')) this.setMini(true);
    });
    // 拖大地圖：抓住地面拖（移動超過 5 點才算拖，才變自由）
    this.downH = e => {
      if (this.drag || (e.button !== undefined && e.button !== 0)) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, g0: this.groundAt(e.clientX, e.clientY) };
      try { this.canvas.setPointerCapture(e.pointerId); } catch { /* */ }
    };
    this.moveH = e => {
      const d = this.drag;
      if (!d || d.id !== e.pointerId) return;
      if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.moved = true; this.setFree(true); this.canvas.classList.add('dragging'); }
      const g1 = this.groundAt(e.clientX, e.clientY);
      if (d.g0 && g1) { this.freeT.add(d.g0.sub(g1)); this.clampT(this.freeT); this.camT.copy(this.freeT); this.applyCam(); d.g0 = this.groundAt(e.clientX, e.clientY); }
    };
    this.upH = e => { if (this.drag?.id === e.pointerId) { this.drag = null; this.canvas.classList.remove('dragging'); } };
    this.canvas.addEventListener('pointerdown', this.downH);
    this.canvas.addEventListener('pointermove', this.moveH);
    this.canvas.addEventListener('pointerup', this.upH);
    this.canvas.addEventListener('pointercancel', this.upH);
    // 點或拖小地圖：鏡頭移過去，變自由
    const miniAt = e => {
      if (!this.mm) return;
      const r = this.miniCv.getBoundingClientRect(), m = this.mm;
      if (!r.width || !r.height) return;
      const x = (e.clientX - r.left) / r.width * m.w, y = (e.clientY - r.top) / r.height * m.h;
      this.setFree(true);
      this.freeT.set(m.x0 + (x - m.ox) / m.k, 0, m.z0 + (y - m.oy) / m.k); this.clampT(this.freeT);
    };
    this.miniCv.addEventListener('pointerdown', e => { e.stopPropagation(); this.miniDrag = e.pointerId; try { this.miniCv.setPointerCapture(e.pointerId); } catch { /* */ } miniAt(e); });
    this.miniCv.addEventListener('pointermove', e => { if (this.miniDrag === e.pointerId) miniAt(e); });
    const miniUp = e => { if (this.miniDrag === e.pointerId) this.miniDrag = null; };
    this.miniCv.addEventListener('pointerup', miniUp); this.miniCv.addEventListener('pointercancel', miniUp);
    this.miniCv.addEventListener('click', stop);
  }
  setFree(f) {
    if (f && !this.free) this.freeT.copy(this.camT).setY(0);
    this.free = f;
    this.followBtn.classList.toggle('off', f);
    this.followBtn.title = f ? '現在是自由視角，按一下讓鏡頭跟著角色' : '鏡頭跟著角色（拖曳地圖就會變成自由視角）';
  }
  setMini(on) {
    this.miniOn = on;
    this.mini.hidden = !on; this.ui.querySelector('.b3-mini-open').hidden = on;
    try { localStorage.setItem('foolsparty.minimap', on ? '1' : '0'); } catch { /* */ }
  }
  clampT(v) { v.x = Math.max(X0 + 1, Math.min(X1 - 1, v.x)); v.z = Math.max(Z0, Math.min(Z1, v.z)); v.y = 0; return v; }
  groundNdc(nx, ny) { this.ray.setFromCamera({ x: nx, y: ny }, this.camera); return this.ray.ray.intersectPlane(this.gplane, new THREE.Vector3()); }
  groundAt(cx, cy) { const r = this.canvas.getBoundingClientRect(); if (!r.width || !r.height) return null; return this.groundNdc((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1)); }
  applyCam() {
    const cam = this.camera, pitch = .6;
    cam.position.set(this.camT.x, this.camT.y + Math.sin(pitch) * this.camD, this.camT.z + Math.cos(pitch) * this.camD);
    cam.lookAt(this.camT); cam.updateMatrixWorld();
  }

  // 小地圖：正上方看的路線、每格圖示、玩家圓點、鏡頭看到的範圍（梯形）
  drawMini() {
    if (!this.miniOn || !this.squares) return;
    const cv = this.miniCv, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const k0 = this.host.getBoundingClientRect().width / (this.host.clientWidth || 1) || 1;
    const dpr = Math.min(3, (window.devicePixelRatio || 1) * k0);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const pad = 4, k = Math.min((W - pad * 2) / (X1 - X0), (H - pad * 2) / (Z1 - Z0));
    const ox = (W - (X1 - X0) * k) / 2, oy = (H - (Z1 - Z0) * k) / 2;
    this.mm = { w: W, h: H, k, ox, oy, x0: X0, z0: Z0 };
    const mx = x => ox + (x - X0) * k, mz = z => oy + (z - Z0) * k;
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    // 地面
    c.fillStyle = 'rgba(70, 96, 52, .55)'; c.fillRect(mx(X0), mz(Z0), (X1 - X0) * k, (Z1 - Z0) * k);
    // 路
    c.strokeStyle = 'rgba(255, 232, 176, .55)'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath();
    this.squares.forEach((s, i) => (i ? c.lineTo(mx(s.x), mz(s.z)) : c.moveTo(mx(s.x), mz(s.z)))); c.stroke();
    // 鏡頭看到的範圍
    const cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => this.groundNdc(a, b));
    if (cs.every(Boolean)) {
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      c.beginPath(); cs.forEach((p, i) => (i ? c.lineTo(mx(p.x), mz(p.z)) : c.moveTo(mx(p.x), mz(p.z)))); c.closePath();
      c.fillStyle = 'rgba(255, 255, 255, .13)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); c.restore();
    }
    // 格子圖示
    const pulse = .55 + Math.sin(this.t * 5) * .45;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '9px sans-serif';
    this.squares.forEach((s, i) => {
      const x = mx(s.x), y = mz(s.z), ic = this.sqIcons[i];
      c.fillStyle = ic?.bg || 'rgba(255, 244, 214, .92)';
      c.beginPath(); c.arc(x, y, 5.2, 0, Math.PI * 2); c.fill();
      if (this.targets[i]) { c.strokeStyle = `rgba(255, 215, 96, ${pulse})`; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.stroke(); }
      if (ic?.g) c.fillText(ic.g, x, y + .5);
    });
    // 玩家
    for (const hh of this.heroes.values()) {
      const p = hh.mesh.position, sl = SLOT[hh.seat % 4];
      const x = mx(p.x - sl[0]) + [-4.5, -1.5, 1.5, 4.5][hh.seat % 4], y = mz(p.z - sl[1]) - 7;
      if (hh.p?.me) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = hh.p?.color || '#fff'; c.strokeStyle = '#2a1a0a'; c.lineWidth = 1;
      c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }

  resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    // 整個遊戲畫面是縮放過的（960×540 放大），實際像素要乘上縮放倍率
    const k = this.host.getBoundingClientRect().width / w || 1;
    const pr = Math.min(2, (window.devicePixelRatio || 1) * k * QUALITY[this.q].pr);
    this.renderer.setPixelRatio(pr); this.composer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    this.canvas.style.width = '100%'; this.canvas.style.height = '100%';
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    [this.blurH, this.blurV].forEach(p => p.uniforms.uRes.value.set(w * pr, h * pr));
    if (this.dust) this.dust.material.uniforms.uPR.value = pr * h / 300;
    this.size = [w, h];
  }

  // ---------- 換站：重做一塊小模型 ----------
  build(locId, path, seedN) {
    this.disposeWorld();
    this.setFree(false); this.lastWalker = null;
    const th = THEMES[locId] || THEMES.village, gp = GRASS[locId] || GRASS.village;
    const rnd = seeded(seedN * 7919 + 17);
    const W = this.world = new THREE.Group(); this.scene.add(W);
    this.scene.background = new THREE.Color(th.bg);
    this.scene.fog = new THREE.FogExp2(th.bg, th.fog);
    this.sun.color.set(th.sun); this.hemi.color.set(th.sky);
    this.billboards = []; this.lamps = []; this.anim = [];
    const grass = PX.groundTex(gp, th.flowers, 101 + seedN);
    const cliffPal = locId === 'volcano' || locId === 'final' ? ['#3a2a2a', '#2e2222', '#4a3434', '#201616'] : locId === 'port' ? ['#8a7a5a', '#7a6a4a', '#9a8a6a', '#5a4a34'] : undefined;
    const cliff = PX.cliffTex(cliffPal);
    const block = (w, h, d, top, side, ppu = [4, 2], cast = true) => {
      const [tu, su] = ppu;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
        lam(rep(side, d / su, h / su, true)), lam(rep(side, d / su, h / su, true)),
        lam(rep(top, w / tu, d / tu)), lam(rep(side, w / su, d / su)),
        lam(rep(side, w / su, h / su, true)), lam(rep(side, w / su, h / su, true)),
      ]);
      m.castShadow = cast; m.receiveShadow = true; return m;
    };
    this.block = block;
    const river = th.river;
    // 地形：河兩邊的台地、後面兩層
    if (river) {
      const l = block(RIV[0] - X0, 2.4, Z1 - Z0, grass, cliff); l.position.set((X0 + RIV[0]) / 2, -1.2, (Z0 + Z1) / 2);
      const rr = block(X1 - RIV[1], 2.4, Z1 - Z0, grass, cliff); rr.position.set((X1 + RIV[1]) / 2, -1.2, (Z0 + Z1) / 2);
      const bed = block(RIV[1] - RIV[0], 1.8, Z1 - Z0, cliff, cliff, [2, 2], false); bed.position.set((RIV[0] + RIV[1]) / 2, -1.5, (Z0 + Z1) / 2);
      W.add(l, rr, bed);
      const lava = river === 'lava';
      const wt = rep(PX.waterTex(lava), 1, (Z1 - Z0) / 2);
      const wm = lava ? new THREE.MeshBasicMaterial({ map: wt, color: new THREE.Color(2.2, 1.6, 1.2) }) : new THREE.MeshLambertMaterial({ map: wt, transparent: true, opacity: .88, emissive: '#18405e', emissiveIntensity: .6 });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(RIV[1] - RIV[0], Z1 - Z0), wm);
      water.rotation.x = -Math.PI / 2; water.position.set((RIV[0] + RIV[1]) / 2, -.55, (Z0 + Z1) / 2); water.receiveShadow = !lava; W.add(water);
      const ft = rep(PX.fallsTex(lava), 2, 1), ft2 = rep(PX.fallsTex(lava), 2, 1.6);
      const fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, opacity: .92, color: lava ? new THREE.Color(2, 1.5, 1.2) : new THREE.Color(1.15, 1.2, 1.3) });
      const f1 = new THREE.Mesh(new THREE.PlaneGeometry(RIV[1] - RIV[0], 1.85), fm); f1.position.set((RIV[0] + RIV[1]) / 2, .38, Z0 + .01);
      const f2 = new THREE.Mesh(new THREE.PlaneGeometry(RIV[1] - RIV[0], 2.2), new THREE.MeshBasicMaterial({ map: ft2, transparent: true, opacity: .85, color: fm.color }));
      f2.position.set((RIV[0] + RIV[1]) / 2, -1.6, Z1 + .02);
      const stream = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.9), wm); stream.rotation.x = -Math.PI / 2; stream.position.set(2.4, 1.33, Z0 - 2);
      W.add(f1, f2, stream);
      this.anim.push(dt => { wt.offset.y -= dt * .25; ft.offset.y += dt * .9; ft2.offset.y += dt * .9; });
    } else {
      const s = block(X1 - X0, 2.4, Z1 - Z0, grass, cliff); s.position.set(0, -1.2, (Z0 + Z1) / 2); W.add(s);
    }
    const terrace = block(X1 - X0 + 1, 3.8, 4, grass, cliff); terrace.position.set(0, -.6, Z0 - 2);
    const back = block(X1 - X0 + 1, 5.5, 3, grass, cliff); back.position.set(0, .25, Z0 - 5.5);
    W.add(terrace, back);

    // 格子
    const curve = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const pts = curve.getSpacedPoints(path.length - 1);
    const onRiver = x => river && x > RIV[0] - .55 && x < RIV[1] + .55;
    this.squares = pts.map((p, i) => ({ x: p.x, z: p.z, y: onRiver(p.x) ? .26 : .16 }));
    const stoneSide = lam(rep(this.T.stone, 1, .3));
    this.sqMeshes = this.squares.map(s => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.05, .2, 1.05), [stoneSide, stoneSide, lam(null), stoneSide, stoneSide, stoneSide]);
      m.position.set(s.x, s.y - .1, s.z); m.castShadow = m.receiveShadow = true; W.add(m); return m;
    });
    this.path = path; this.topsKey = null;
    // 格子之間的土路、跨河的橋
    const dirtM = lam(rep(this.T.dirt, 1, 1));
    for (let i = 0; i < this.squares.length - 1; i++) {
      const a = this.squares[i], b = this.squares[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z), ang = -Math.atan2(b.z - a.z, b.x - a.x);
      const cross = river && Math.min(a.x, b.x) < RIV[1] + .3 && Math.max(a.x, b.x) > RIV[0] - .3;
      if (cross) {
        const zc = lerp(a.z, b.z, ((RIV[0] + RIV[1]) / 2 - a.x) / ((b.x - a.x) || 1));
        const br = block(RIV[1] - RIV[0] + 1.4, .16, 1.3, this.T.wood, this.T.wood, [2, 2]); br.position.set((RIV[0] + RIV[1]) / 2, .08, Math.max(Z0 + .8, Math.min(Z1 - .8, zc))); W.add(br);
        for (const dz of [-.62, .62]) { const rl = block(RIV[1] - RIV[0] + 1.4, .07, .07, this.T.wood, this.T.wood, [2, 2]); rl.position.set(br.position.x, .4, br.position.z + dz); W.add(rl); }
        continue;
      }
      const st = new THREE.Mesh(new THREE.BoxGeometry(len, .04, .55), dirtM);
      st.position.set((a.x + b.x) / 2, .01, (a.z + b.z) / 2); st.rotation.y = ang; st.receiveShadow = true; W.add(st);
    }

    // 景物：避開路和河
    const pathPts = curve.getSpacedPoints(120);
    const clear = (x, z, r) => !pathPts.some(p => Math.hypot(p.x - x, p.z - z) < r) && !(river && x > RIV[0] - r * .7 && x < RIV[1] + r * .7) && x > X0 + .6 && x < X1 - .6 && z > Z0 + .4 && z < Z1 - .3;
    const occupied = [];
    const free = (x, z, r) => clear(x, z, r) && !occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + r);
    if (th.houses) {
      const roofs = [['#a8452f', '#c9664a', '#6e2a1c'], ['#3f6f78', '#5f949e', '#26474e'], ['#8a5a34', '#b07c4a', '#5a3a20']];
      let made = 0;
      for (let tries = 0; tries < 200 && made < 6; tries++) {
        const x = lerp(X0 + 2, X1 - 2, rnd()), z = lerp(-1.0, 2.3, rnd());
        const w = 2 + rnd() * .8, d = 1.5 + rnd() * .4;
        if (!free(x, z, 1.55)) continue;
        this.house(x, z, w, d, 1.3 + rnd() * .4, roofs[made % 3]);
        occupied.push([x, z, 1.6]); made++;
      }
      // 井、圍欄、燈籠
      for (let tries = 0; tries < 60; tries++) { const x = lerp(X0 + 2, X1 - 2, rnd()), z = lerp(-1, 2.4, rnd()); if (!free(x, z, .8)) continue; this.well(x, z); occupied.push([x, z, .8]); break; }
      for (let i = 0; i < 8; i++) { const p = block(.09, .38, .09, this.T.wood, this.T.wood, [2, 2]); p.position.set(X0 + .6 + i * .7, .19, Z1 - .35); W.add(p); }
      const rail = block(5, .06, .06, this.T.wood, this.T.wood, [2, 2]); rail.position.set(X0 + 3.05, .3, Z1 - .35); W.add(rail);
    }
    const nLamp = th.houses ? 5 : 3;
    for (let i = 0; i < nLamp; i++) { const p = pts[Math.round((i + .5) / nLamp * (pts.length - 1))]; const x = p.x + .9, z = p.z - .85; if (clear(x, z, .55)) this.lamp(x, z); }
    // 樹和草叢
    const many = th.many || 1;
    const kinds = th.trees;
    for (let i = 0; i < Math.round(26 * many); i++) {
      for (let tries = 0; tries < 20; tries++) {
        const back = rnd() < .45;
        const x = lerp(X0 + .5, X1 - .5, rnd()), z = back ? lerp(Z0 + .3, Z0 + 1.3, rnd()) : lerp(Z0 + 1, Z1 - .3, rnd());
        if (!free(x, z, .9)) continue;
        const s = .9 + rnd() * .5;
        this.bill(PX.treeCanvas(kinds[(rnd() * kinds.length) | 0], i + seedN * 31), 2 * s, 3 * s, x, 0, z);
        occupied.push([x, z, .6]); break;
      }
    }
    for (let i = 0; i < Math.round(16 * many); i++) { // 後面台地上的樹
      const x = lerp(X0, X1, (i + rnd() * .8) / (16 * many)), z = Z0 - 1 - rnd() * 2.6;
      if (river && x > RIV[0] - 1 && x < RIV[1] + 1) continue;
      const s = 1.1 + rnd() * .5;
      this.bill(PX.treeCanvas(kinds[(rnd() * kinds.length) | 0], 50 + i + seedN * 31), 2 * s, 3 * s, x, 1.3, z);
    }
    for (let i = 0; i < Math.round(14 * many); i++) {
      const x = lerp(X0 + .5, X1 - .5, (i + rnd()) / (14 * many)), z = Z0 - 4.6 - rnd() * 1.5;
      const s = 1.3 + rnd() * .5;
      this.bill(PX.treeCanvas(kinds[(rnd() * kinds.length) | 0], 90 + i + seedN * 31), 2 * s, 3 * s, x, 3, z);
    }
    const bushPal = locId === 'volcano' || locId === 'final' ? PX.TREE_PAL.dead : PX.TREE_PAL.oak;
    for (let i = 0; i < 12; i++) for (let tries = 0; tries < 10; tries++) { const x = lerp(X0 + .5, X1 - .5, rnd()), z = lerp(Z0 + .5, Z1 - .3, rnd()); if (!free(x, z, .55)) continue; this.bill(PX.bushCanvas(i, bushPal), .9, .52, x, 0, z, false); break; }
    // 石頭
    const rockM = lam(rep(this.T.stone, 1, 1));
    for (let i = 0; i < 8; i++) for (let tries = 0; tries < 10; tries++) { const x = lerp(X0 + .5, X1 - .5, rnd()), z = lerp(Z0 + .5, Z1 - .3, rnd()), s = .25 + rnd() * .25; if (!free(x, z, .5)) continue; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rockM); r.position.set(x, s * .5, z); r.rotation.set(x, z, 0); r.scale.y = .7; r.castShadow = r.receiveShadow = true; W.add(r); break; }
    // 光束、光塵
    this.shafts = new THREE.Group(); W.add(this.shafts);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + i % 2, 16), new THREE.MeshBasicMaterial({ map: this.shaftTex, color: th.sun, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      m.position.set(-10 + i * 5, 4, -1 + (i % 2) * 2); m.rotation.set(0, 0, -.75); this.shafts.add(m);
    }
    this.dustCol = new THREE.Color(th.sun);
    const Q = QUALITY[this.q];
    this.lamps.forEach(l => { l.visible = Q.lamps; }); this.shafts.visible = Q.shafts;
    this.makeDust();
    // 每個人的位置在新的一站從頭開始
    for (const h of this.heroes.values()) { h.shown = 0; h.queue = []; h.mv = null; this.placeHero(h); }
  }

  house(x, z, w, d, h, roof) {
    const g = new THREE.Group();
    const walls = this.block(w, h, d, this.T.plaster, this.T.plaster, [2, 2]); walls.position.y = h / 2; g.add(walls);
    const rh = d * .62;
    const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - .25, 0), new THREE.Vector2(d / 2 + .25, 0), new THREE.Vector2(0, rh)]);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w + .3, bevelEnabled: false });
    geo.translate(0, 0, -(w + .3) / 2); geo.rotateY(Math.PI / 2);
    const rm = new THREE.Mesh(geo, [lam(rep(this.T.plaster, .5, .5)), lam(texOf(PX.roofTex(...roof), .5, .5))]);
    rm.position.y = h; rm.castShadow = rm.receiveShadow = true; g.add(rm);
    const ch = this.block(.32, .8, .32, this.T.stone, this.T.stone, [1, 1]); ch.position.set(w * .25, h + rh * .7, -d * .15); g.add(ch);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(.5, .8), lam(rep(this.T.wood, .5, .8))); door.position.set(-w * .2, .4, d / 2 + .01); g.add(door);
    this.winTex ||= crisp(texOf(PX.windowTex()));
    for (const wx of [w * .14, w * .34]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), new THREE.MeshBasicMaterial({ map: this.winTex, color: new THREE.Color(2.6, 1.9, 1.2) }));
      win.position.set(wx, h * .55, d / 2 + .01); g.add(win);
    }
    g.position.set(x, 0, z); this.world.add(g);
  }
  well(x, z) {
    const W = this.world;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.45, .5, .5, 10), lam(rep(this.T.stone, 2, .5))); w.position.set(x, .25, z); w.castShadow = w.receiveShadow = true;
    const r = new THREE.Mesh(new THREE.ConeGeometry(.7, .45, 4), lam(texOf(PX.roofTex('#8a5a34', '#b07c4a', '#5a3a20'), .5, .5))); r.position.set(x, 1.25, z); r.rotation.y = Math.PI / 4; r.castShadow = true;
    W.add(w, r);
    for (const s of [-1, 1]) { const p = this.block(.08, 1, .08, this.T.wood, this.T.wood, [2, 2]); p.position.set(x + s * .4, .55, z); W.add(p); }
  }
  lamp(x, z) {
    const W = this.world;
    const p = this.block(.1, 1.1, .1, this.T.wood, this.T.wood, [2, 2]); p.position.set(x, .55, z);
    this.lampMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 1.1) });
    const glow = new THREE.Mesh(new THREE.BoxGeometry(.16, .2, .16), this.lampMat); glow.position.set(x + .28, .95, z);
    const arm = this.block(.32, .06, .06, this.T.wood, this.T.wood, [2, 2]); arm.position.set(x + .14, 1.08, z);
    const L = new THREE.PointLight('#ffb062', 6, 5.5, 1.6); L.position.set(x + .28, .9, z); L.visible = QUALITY[this.q].lamps;
    W.add(p, glow, arm, L); this.lamps.push(L);
  }
  bill(canvas, w, h, x, y, z, cast = true) {
    const t = crisp(texOf(canvas));
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12 }));
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide });
    m.position.set(x, y, z); m.castShadow = cast;
    this.world.add(m); this.billboards.push(m); return m;
  }
  makeDust() {
    if (this.dust) { this.scene.remove(this.dust); this.dust.geometry.dispose(); this.dust.material.dispose(); }
    const n = QUALITY[this.q].dust;
    const pos = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 29; pos[i * 3 + 1] = Math.random() * 5; pos[i * 3 + 2] = -6 + Math.random() * 12; sd[i] = Math.random() * 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(sd, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uMap: { value: this.dotTex }, uPR: { value: 1 }, uCol: { value: this.dustCol || new THREE.Color('#ffd8a0') } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float seed; uniform float uT; uniform float uPR; varying float vA;
        void main(){ vec3 p=position; p.x+=sin(uT*.3+seed)*.6; p.y+=mod(uT*.12+seed*.37,5.)-2.; p.z+=cos(uT*.25+seed*1.3)*.5;
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          vA=(.45+.55*sin(uT*1.7+seed*3.))*smoothstep(0.,1.,p.y+1.5)*(1.-smoothstep(3.,5.,p.y));
          gl_PointSize=(1.4+mod(seed,1.)*2.)*uPR*60./-mv.z; }`,
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uCol; varying float vA; void main(){ vec4 c=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(uCol*c.a*vA*1.5,1.); }',
    });
    this.dust = new THREE.Points(g, mat); this.dust.frustumCulled = false; this.scene.add(this.dust);
    if (this.size) mat.uniforms.uPR.value = this.renderer.getPixelRatio() * this.size[1] / 300;
  }
  disposeWorld() {
    if (!this.world) return;
    this.scene.remove(this.world);
    this.world.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) { for (const k of ['map', 'emissiveMap']) m[k]?.dispose(); m.dispose(); }
      o.customDepthMaterial?.dispose();
    });
    this.world = null;
  }

  // 格子上面的圖：有八卦耳朵就畫事件的圖示
  paintTops(ear, emojiOf) {
    const key = ear ? 'ear' : 'plain';
    if (this.topsKey === key) return;
    this.topsKey = key;
    this.path.forEach((sq, i) => {
      const type = sq.type === 'event' && sq.lucky ? 'lucky' : sq.type;
      const glyph = ear && sq.type === 'event' && !sq.lucky ? emojiOf(sq) : null;
      this.sqIcons[i] = sq.type === 'start' ? { g: '🚩' } : sq.type === 'goal' ? { g: '🏁' } : sq.type === 'shop' ? { g: '🛒' } : type === 'lucky' ? { g: '🍀' } : { g: glyph || '❓' };
      const m = this.sqMeshes[i].material[2];
      m.map?.dispose(); m.map = texOf(PX.squareTop(type, glyph)); m.needsUpdate = true;
    });
  }

  // ---------- 角色 ----------
  heroFor(p) {
    let h = this.heroes.get(p.pid);
    const key = `${p.job}|${p.color}|${p.alt ? 1 : 0}`;
    if (h && h.key === key) return h;
    if (h) { this.scene.remove(h.mesh, h.shadow); h.mesh.material.map.dispose(); h.mesh.material.dispose(); }
    const t = crisp(texOf(PX.charSheet(p.job, p.color, p.alt))); t.repeat.set(1 / PX.FRAMES, 1);
    const geo = new THREE.PlaneGeometry(.8, 1.2); geo.translate(0, .6, 0);
    const mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .18 });
    const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true;
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide });
    this.blobTex ||= texOf(PX.glowDot());
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(.55, .28), new THREE.MeshBasicMaterial({ map: this.blobTex, color: '#000', transparent: true, opacity: .45, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    this.scene.add(mesh, shadow);
    const old = h;
    h = { pid: p.pid, key, tex: t, mesh, shadow, shown: old ? old.shown : p.pos, queue: [], mv: null, face: 1, phase: Math.random() * 2, landT: 9, seat: 0 };
    this.heroes.set(p.pid, h);
    return h;
  }
  slotPos(h, i) { const s = this.squares[Math.max(0, Math.min(this.squares.length - 1, i))]; const k = SLOT[h.seat % 4]; return new THREE.Vector3(s.x + k[0], s.y, s.z + k[1]); }
  placeHero(h) { if (this.squares) h.mesh.position.copy(this.slotPos(h, h.shown)); }
  setFrame(h, f) { const t = h.tex, F = PX.FRAMES; if (h.face > 0) { t.repeat.x = 1 / F; t.offset.x = f / F; } else { t.repeat.x = -1 / F; t.offset.x = (f + 1) / F; } }

  // view：{ stopKey, locId, seed, path, players:[{pid,job,color,alt,name,chip,pos,fainted,glow,me,turn}], targets:{i:[v]}, ear, emojiOf }
  update(view) {
    if (view.stopKey !== this.stopKey) { this.stopKey = view.stopKey; this.build(view.locId, view.path, view.seed || 1); for (const p of view.players) { const h = this.heroFor(p); h.shown = p.pos; } }
    this.paintTops(!!view.ear, view.emojiOf);
    const seen = new Set();
    view.players.forEach((p, i) => {
      const h = this.heroFor(p); seen.add(p.pid);
      h.seat = i; h.p = p;
      const last = h.queue.length ? h.queue[h.queue.length - 1] : h.mv ? h.mv.to : h.shown;
      if (p.pos !== last) {
        const dir = p.pos > last ? 1 : -1;
        for (let k = last + dir; dir > 0 ? k <= p.pos : k >= p.pos; k += dir) h.queue.push(k);
        if (h.queue.length > 10) { h.queue = []; h.mv = null; h.shown = p.pos; this.placeHero(h); }
        if (p.me) this.setFree(false); // 自己的角色要走了：切回跟隨
      }
      if (!h.mv && !h.queue.length) this.placeHero(h);
    });
    const myTurn = view.players.some(p => p.me && p.turn);
    if (myTurn && !this.myTurnWas) this.setFree(false); // 輪到自己選點數：切回跟隨
    this.myTurnWas = myTurn;
    for (const [pid, h] of this.heroes) if (!seen.has(pid)) { this.scene.remove(h.mesh, h.shadow); this.heroes.delete(pid); this.labels.get(pid)?.remove(); this.labels.delete(pid); }
    this.targets = view.targets || {};
    this.syncLabels();
  }

  syncLabels() {
    // 名牌（棋子上原本寫的字）和選點數時的「3 點」
    for (const h of this.heroes.values()) {
      let el = this.labels.get(h.pid);
      if (!el) { el = document.createElement('span'); el.className = 'b3-chip'; this.ov.append(el); this.labels.set(h.pid, el); }
      el.textContent = h.p.chip; el.style.background = h.p.color;
      el.classList.toggle('me', !!h.p.me); el.classList.toggle('turn', !!h.p.turn);
    }
    const keys = Object.keys(this.targets);
    while (this.tgtMeshes.length < keys.length) { const m = new THREE.Mesh(new THREE.RingGeometry(.48, .62, 4, 1), this.tgtMat); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; this.scene.add(m); this.tgtMeshes.push(m); }
    this.tgtLabels ||= [];
    while (this.tgtLabels.length < keys.length) { const e = document.createElement('span'); e.className = 'b3-tgt'; this.ov.append(e); this.tgtLabels.push(e); }
    this.tgtMeshes.forEach((m, i) => { m.visible = i < keys.length; if (m.visible) { const s = this.squares[+keys[i]]; m.position.set(s.x, s.y + .02, s.z); } });
    this.tgtLabels.forEach((e, i) => { e.hidden = i >= keys.length; if (!e.hidden) { e.textContent = `${this.targets[keys[i]].join('/')} 點`; e.dataset.i = keys[i]; } });
  }

  setPaused(p) { if (p === this.paused) return; this.paused = p; if (!p) this.last = performance.now(); }
  start() { if (this.running) return; this.running = true; const loop = () => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.frame(); }; this.raf = requestAnimationFrame(loop); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  frame() {
    const now = performance.now();
    if (this.paused || document.hidden || !this.squares || !this.size) { this.last = now; return; }
    const Q = QUALITY[this.q];
    if (now - this.lastDraw < 1000 / (Q.cap + 2)) return;
    this.lastDraw = now;
    const dt = Math.min((now - this.last) / 1000, 1 / 15); this.last = now; this.t += dt;
    const T = this.t, cam = this.camera;
    this.anim.forEach(f => f(dt));
    // 鏡頭（v0.12.0）：固定近距離。跟隨：正在走的人 → 輪到選點數的人 → 自己；自由：停在拖到的地方
    const [w, h] = this.size, aspect = w / h;
    const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect);
    const wideD = Math.min(40, Math.max(14, 15.2 / Math.tan(hf / 2)));
    const dGoal = wideD * .6;
    let goal;
    if (this.free) goal = this.tmp.copy(this.freeT);
    else {
      const hs = [...this.heroes.values()];
      const walker = hs.find(x => x.mv || x.queue.length);
      if (walker) this.lastWalker = walker;
      const lw = this.lastWalker && this.heroes.has(this.lastWalker.pid) && now - (this.lastWalker.landMs || 0) < 900 ? this.lastWalker : null;
      const tgt = walker || lw || hs.find(x => x.p?.turn) || hs.find(x => x.p?.me) || hs[0];
      goal = tgt ? this.tmp.copy(tgt.mesh.position).setY(.4) : this.tmp.set(.2, 0, .6);
    }
    if (!this.drag?.moved) this.camT.lerp(goal, 1 - Math.exp(-dt * 2.5));
    this.camD += (dGoal - this.camD) * (1 - Math.exp(-dt * 2));
    this.applyCam();
    const yaw = Math.atan2(cam.position.x - this.camT.x, cam.position.z - this.camT.z);
    this.billboards.forEach(b => { b.rotation.y = yaw; });
    // 角色
    for (const hh of this.heroes.values()) {
      const m = hh.mesh, p = hh.p || {};
      m.rotation.set(0, yaw, 0);
      if (!hh.mv && hh.queue.length) { const to = hh.queue.shift(); hh.mv = { from: m.position.clone(), to, t: 0 }; }
      if (hh.mv) {
        const mv = hh.mv; mv.t += dt / .34;
        const end = this.slotPos(hh, mv.to);
        const dx = (end.x - mv.from.x) * Math.cos(yaw) - (end.z - mv.from.z) * Math.sin(yaw);
        if (Math.abs(dx) > .05) hh.face = dx > 0 ? 1 : -1;
        const k = Math.min(mv.t, 1);
        m.position.lerpVectors(mv.from, end, k); m.position.y += Math.sin(k * Math.PI) * .35;
        this.setFrame(hh, 2 + ((T * 10) | 0) % 4);
        if (mv.t >= 1) { hh.shown = mv.to; hh.mv = null; hh.landT = 0; hh.landMs = performance.now(); if (!hh.queue.length) { const s = this.squares[hh.shown]; this.ring.position.set(s.x, s.y + .02, s.z); this.ringT = 0; } }
      } else this.setFrame(hh, ((T + hh.phase) * 2 | 0) % 2);
      hh.landT += dt;
      const sq = hh.landT < .15 ? 1 - Math.sin(hh.landT / .15 * Math.PI) * .12 : 1;
      m.scale.set(1 / Math.sqrt(sq), sq, 1);
      if (p.fainted && !hh.mv) { m.rotation.z = -Math.PI / 2 * hh.face; m.position.y = this.squares[hh.shown].y + .12; }
      m.material.color.setScalar(p.fainted ? .55 : 1);
      m.material.emissive.set(p.glow ? '#ffd760' : '#ffffff');
      m.material.emissiveIntensity = p.glow ? .35 + Math.sin(T * 5) * .2 : .18;
      const sy = this.squares[Math.max(0, Math.min(this.squares.length - 1, hh.mv ? hh.mv.to : hh.shown))].y;
      hh.shadow.position.set(m.position.x, sy + .015, m.position.z + .02);
    }
    this.ringT += dt; this.ring.material.opacity = Math.max(0, .8 - this.ringT * 1.2); this.ring.scale.setScalar(1 + this.ringT * 1.5);
    this.tgtMat.opacity = .45 + Math.sin(T * 5) * .3;
    this.lamps.forEach((l, i) => { l.intensity = 6 + Math.sin(T * 9 + i * 2) * .6 + Math.sin(T * 23 + i) * .4; });
    this.shafts.children.forEach((s, i) => { s.material.opacity = .055 + Math.sin(T * .5 + i) * .025; });
    if (this.dust) this.dust.material.uniforms.uT.value = T;
    // 景深對焦：跟著鏡頭目標
    this.tmp.copy(this.camT).project(cam);
    const fy = (this.tmp.y + 1) / 2, qb = Q.blur * this.renderer.getPixelRatio();
    const band = .1;
    [this.blurH, this.blurV].forEach(pp => { pp.uniforms.uFocus.value += (fy - pp.uniforms.uFocus.value) * .1; pp.uniforms.uMax.value = qb; pp.uniforms.uBand.value = band; });
    this.composer.render(dt);
    this.placeLabels();
    this.drawMini();
    this.fpsN++; this.fpsT += dt;
    if (this.fpsT > 1) { this.onFps?.(this.fpsN / this.fpsT); this.fpsN = 0; this.fpsT = 0; }
  }

  // HTML 字貼在 3D 位置上（字不畫進 3D，才不會變小或糊掉）
  placeLabels() {
    const [w, h] = this.size, v = this.tmp;
    const at = (el, x, y, z) => { v.set(x, y, z).project(this.camera); el.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; };
    for (const hh of this.heroes.values()) { const el = this.labels.get(hh.pid); if (el) { const m = hh.mesh.position; at(el, m.x, m.y + (hh.p?.fainted && !hh.mv ? .6 : 1.35), m.z); } }
    for (const e of this.tgtLabels || []) if (!e.hidden) { const s = this.squares[+e.dataset.i]; if (s) at(e, s.x, s.y + .15, s.z + .55); }
  }

  dispose() {
    this.stop(); this.ro.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.lostH);
    this.ui.remove();
    this.disposeWorld();
    this.composer.dispose?.();
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch { /* */ }
    this.canvas.remove(); this.ov.remove();
  }
}
