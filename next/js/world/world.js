// 3D 世界的核心：畫布、鏡頭、後製、畫質、點擊、加掛的動畫。
// 遊戲的每個畫面（標題、棋盤、事件舞台、商店、旅行地圖）都用同一個 World，畫布鋪滿整個視窗。
// 規則和連線都不經過這裡，只把狀態畫出來。
import * as THREE from 'three';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';

export const QUALITY = {
  low: { name: '低', pr: 0.6, shadow: 1024, soft: false, bloom: false, lamps: false, dust: 30, shafts: false, cap: 30, blur: 1.2 },
  mid: { name: '中', pr: 0.85, shadow: 1024, soft: false, bloom: true, lamps: false, dust: 80, shafts: true, cap: 60, blur: 1.8 },
  high: { name: '高', pr: 1, shadow: 2048, soft: true, bloom: true, lamps: true, dust: 150, shafts: true, cap: 60, blur: 2.4 },
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));

export class World {
  static supported() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } }

  constructor(canvas, { quality = 'mid', onLost, onFps } = {}) {
    this.canvas = canvas; this.onLost = onLost; this.onFps = onFps;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.stop(); this.onLost?.(); });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.5, 300);
    this.hemi = new THREE.HemisphereLight('#a9b8ff', '#5a3b2a', 0.85);
    this.sun = new THREE.DirectionalLight('#ffcf98', 2.6); this.sun.position.set(-14, 12, 9); this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -20, right: 20, top: 14, bottom: -14, near: 1, far: 80 });
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);

    // 鏡頭：look 是看的點，dist/pitch/yaw 決定位置。goal 是目標，cur 每格往 goal 靠近
    this.cam = { x: 0, y: 0, z: 0, dist: 24, pitch: .6, yaw: 0, fov: 26 };
    this.camGoal = { ...this.cam }; this.camK = 2.5;
    this.safe = { top: 0, right: 0, bottom: 0, left: 0 }; this.safeCur = { x: 0, y: 0 };
    this.shakeAmp = 0;
    this.tickers = new Set(); this.overlays = new Set(); this.pickers = [];
    this.ray = new THREE.Raycaster(); this.tmp = new THREE.Vector3();
    this.initPost(); this.initInput();
    this.t = 0; this.last = performance.now(); this.lastDraw = 0; this.fpsN = 0; this.fpsT = 0;
    this.onRes = () => this.resize(); window.addEventListener('resize', this.onRes);
    this.setQuality(quality); this.start();
  }

  // ---------- 後製 ----------
  initPost() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 0.92); this.composer.addPass(this.bloom);
    const blur = {
      uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: .5 }, uBand: { value: .16 }, uMax: { value: 2 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uDir,uRes; uniform float uFocus,uBand,uMax; varying vec2 vUv;
        void main(){ float d=abs(vUv.y-uFocus); float r=smoothstep(uBand,uBand+.34,d)*uMax; vec2 s=uDir/uRes*r; vec4 c=texture2D(tDiffuse,vUv)*.2270270270;
          c+=(texture2D(tDiffuse,vUv+s*1.3846153846)+texture2D(tDiffuse,vUv-s*1.3846153846))*.3162162162;
          c+=(texture2D(tDiffuse,vUv+s*3.2307692308)+texture2D(tDiffuse,vUv-s*3.2307692308))*.0702702703; gl_FragColor=c; }`,
    };
    this.blurH = new ShaderPass(blur); this.blurV = new ShaderPass(blur); this.blurV.uniforms.uDir.value.set(0, 1);
    this.composer.addPass(this.blurH); this.composer.addPass(this.blurV);
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uFade: { value: 0 } }, vertexShader: blur.vertexShader,
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec4 uFlash; uniform float uFade; varying vec2 vUv;
        void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.15); c*=vec3(1.05,1.,.93);
          vec2 q=vUv-.5; q.x*=1.1; c*=1.-smoothstep(.3,.9,length(q))*.55; c=mix(c,uFlash.rgb,uFlash.a); c*=1.-uFade; gl_FragColor=vec4(c,1.); }`,
    });
    this.composer.addPass(this.grade); this.composer.addPass(new OutputPass());
  }
  setQuality(q) {
    this.q = QUALITY[q] ? q : 'mid'; const Q = this.Q = QUALITY[this.q], r = this.renderer;
    r.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.bloom.enabled = Q.bloom;
    this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    this.onQuality?.(Q); this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return;
    const pr = Math.min(2, (window.devicePixelRatio || 1) * this.Q.pr);
    this.renderer.setPixelRatio(pr); this.composer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false); this.composer.setSize(w, h);
    this.w = w; this.h = h; this.camera.aspect = w / h; this.applyCam();
    [this.blurH, this.blurV].forEach(p => p.uniforms.uRes.value.set(w * pr, h * pr));
  }
  get scale() { return window.__stageScale || 1; } // 介面的邏輯像素 → 螢幕像素

  // ---------- 鏡頭 ----------
  // 介面蓋住的範圍（邏輯像素）：鏡頭會把看的點放到剩下的空白中間
  setSafeArea(s) { this.safe = { top: 0, right: 0, bottom: 0, left: 0, ...s }; }
  // pose：{x,y,z,dist,pitch,yaw,fov}，沒寫的維持；instant 直接跳；k 是跟上的速度
  setCam(pose, { instant = false, k = 2.5 } = {}) { Object.assign(this.camGoal, pose); this.camK = k; if (instant) { Object.assign(this.cam, this.camGoal); this.applyCam(); } }
  applyCam() {
    const c = this.cam, cam = this.camera, s = this.shakeAmp;
    const dx = s ? (Math.random() - .5) * s : 0, dy = s ? (Math.random() - .5) * s : 0;
    const cp = Math.cos(c.pitch) * c.dist;
    cam.position.set(c.x + Math.sin(c.yaw) * cp + dx, c.y + Math.sin(c.pitch) * c.dist + dy, c.z + Math.cos(c.yaw) * cp);
    cam.lookAt(c.x + dx, c.y + dy, c.z); cam.fov = c.fov;
    if (this.w) cam.setViewOffset(this.w, this.h, this.safeCur.x, this.safeCur.y, this.w, this.h);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  shake(amp = .25) { this.shakeAmp = Math.max(this.shakeAmp, amp); }
  flash(color = '#ffffff', a = .8) { const c = new THREE.Color(color), u = this.grade.uniforms.uFlash.value; u.set(c.r, c.g, c.b, a); }
  // 淡出到黑、做事、再淡入
  async fadeThrough(fn, ms = 260) { await this.fadeTo(1, ms); try { await fn(); } finally { await this.fadeTo(0, ms); } }
  fadeTo(v, ms = 260) {
    return new Promise(res => { const u = this.grade.uniforms.uFade, a = u.value, t0 = performance.now();
      const id = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); u.value = a + (v - a) * k; if (k >= 1) { clearInterval(id); res(); } }, 16); });
  }
  // 3D 位置 → 介面邏輯像素（#app 左上角為原點）
  project(v) { const p = this.tmp.copy(v).project(this.camera), s = this.scale; return { x: (p.x + 1) / 2 * this.w / s, y: (1 - p.y) / 2 * this.h / s, behind: p.z > 1 }; }
  // 螢幕座標（clientX/Y）→ 打到哪個物件／地面
  setRay(cx, cy) { this.ray.setFromCamera({ x: cx / this.w * 2 - 1, y: -(cy / this.h * 2 - 1) }, this.camera); return this.ray; }
  groundAt(cx, cy, y = 0) { this.setRay(cx, cy); return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3()); }

  // ---------- 點擊 ----------
  // picker：{ hit(ray) → 任何東西或 null, onTap(x, e), onHover(x|null), cursor }；後加的優先。回傳移除用的函式
  addPicker(p) { this.pickers.unshift(p); return () => { this.pickers = this.pickers.filter(q => q !== p); }; }
  pickAt(cx, cy) { const ray = this.setRay(cx, cy); for (const p of this.pickers) { const x = p.hit(ray, cx, cy); if (x != null) return [p, x]; } return null; }
  initInput() {
    const cv = this.canvas; let d = null;
    cv.addEventListener('pointerdown', e => { if (e.button) return; const hit = this.pickAt(e.clientX, e.clientY); d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, hit, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch { /* */ } if (hit?.[0].onDown?.(hit[1], e)) d.grab = hit[0]; });
    cv.addEventListener('pointermove', e => {
      if (!d || d.id !== e.pointerId) { const hit = e.pointerType === 'mouse' ? this.pickAt(e.clientX, e.clientY) : null; if (this.hov?.[0] !== hit?.[0] || this.hov?.[1] !== hit?.[1]) { this.hov?.[0].onHover?.(null); this.hov = hit; hit?.[0].onHover?.(hit[1]); cv.style.cursor = hit ? (hit[0].cursor || 'pointer') : ''; } return; }
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
      if (d.grab) d.grab.onDrag?.(e); else if (d.moved) this.onDrag?.(e.clientX, e.clientY, d.lx, d.ly);
      d.lx = e.clientX; d.ly = e.clientY;
    });
    const up = e => { if (!d || d.id !== e.pointerId) return; const x = d; d = null; if (x.grab) { x.grab.onDrop?.(e, x.moved); return; } if (!x.moved && x.hit && e.type === 'pointerup') x.hit[0].onTap?.(x.hit[1], e); if (!x.moved && !x.hit && e.type === 'pointerup') this.onTapEmpty?.(e); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  // ---------- 每一格 ----------
  addTicker(fn) { this.tickers.add(fn); return () => this.tickers.delete(fn); } // fn(dt, t)
  addOverlay(fn) { this.overlays.add(fn); return () => this.overlays.delete(fn); } // fn(renderer, dt)：後製之後直接畫在畫面上（骰桌用）
  start() { if (this.running) return; this.running = true; const loop = () => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.frame(); }; loop(); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  frame() {
    const now = performance.now();
    if (document.hidden) { this.last = now; return; }
    if (now - this.lastDraw < 1000 / (this.Q.cap + 2)) return;
    this.lastDraw = now;
    const dt = Math.min((now - this.last) / 1000, 1 / 15); this.last = now; this.t += dt;
    for (const f of this.tickers) f(dt, this.t);
    for (const k in this.cam) this.cam[k] = damp(this.cam[k], this.camGoal[k], this.camK, dt);
    const s = this.safe, sc = this.scale;
    this.safeCur.x = damp(this.safeCur.x, (s.right - s.left) / 2 * sc, 5, dt); this.safeCur.y = damp(this.safeCur.y, (s.bottom - s.top) / 2 * sc, 5, dt);
    this.shakeAmp = this.shakeAmp > .004 ? this.shakeAmp * Math.exp(-dt * 7) : 0;
    this.applyCam();
    const fl = this.grade.uniforms.uFlash.value; fl.w = fl.w > .01 ? fl.w * Math.exp(-dt * 6) : 0;
    const fy = (this.tmp.set(this.cam.x, this.cam.y, this.cam.z).project(this.camera).y + 1) / 2, qb = this.Q.blur * this.renderer.getPixelRatio();
    [this.blurH, this.blurV].forEach(p => { p.uniforms.uFocus.value = fy; p.uniforms.uMax.value = qb; });
    this.renderer.setViewport(0, 0, this.w, this.h);
    this.composer.render(dt);
    for (const f of this.overlays) f(this.renderer, dt);
    this.fpsN++; this.fpsT += dt; if (this.fpsT > 1) { this.onFps?.(this.fpsN / this.fpsT); this.fpsN = 0; this.fpsT = 0; }
  }
}
