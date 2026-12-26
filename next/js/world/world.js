// 3D 世界的核心：畫布、鏡頭、後製、畫質、點擊、加掛的動畫。
// 遊戲的每個畫面（標題、棋盤、事件舞台、商店、旅行地圖）都用同一個 World，畫布鋪滿整個視窗。
// 規則和連線都不經過這裡，只把狀態畫出來。
import * as THREE from 'three';
import { Post } from './post.js';
import { MOODS, TIMES } from './moods.js';

export const QUALITY = {
  low: { name: '低', pr: .8, maxPx: 1.1e6, samples: 0, taps: 10, levels: 4, shadow: 1024, soft: false, bloom: true, lamps: 1, dust: 40, shafts: true, cap: 30, grass: .55 },
  mid: { name: '中', pr: 1.1, maxPx: 2.1e6, samples: 0, taps: 18, levels: 5, shadow: 2048, soft: false, bloom: true, lamps: 2, dust: 90, shafts: true, cap: 60, grass: .8 },
  high: { name: '高', pr: 1.35, maxPx: 4.2e6, samples: 4, taps: 28, levels: 5, shadow: 3072, soft: true, bloom: true, lamps: 4, dust: 150, shafts: true, cap: 60, grass: 1 },
};
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k));

// ---------- 薄霧 ----------
// 換掉 three 內建的霧：越遠、越低越濃，靠近太陽那一側偏暖色。所有材質（角色也是）自動套用。
const HAZE = { a: { value: { x: 1, y: .8, z: .6, w: 3 } }, b: { value: { x: 0, y: .12, z: .02, w: .96 } }, c: { value: { x: -.6, y: .1, z: -.8, w: 16 } } };
{
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogP;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogP = mvPosition.xyz * mat3( viewMatrix ) + cameraPosition;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogP; uniform float fogDensity; uniform float fogNear; uniform float fogFar; uniform vec4 uHazeA, uHazeB, uHazeC;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
    float hzD = max( 0., vFogDepth - uHazeC.w ), hzH = exp( - max( 0., vFogP.y - uHazeB.x ) * uHazeB.y );
    float hzF = min( ( 1. - exp( - hzD * uHazeB.z * ( .3 + .7 * hzH ) ) ), uHazeB.w );
    float hzS = pow( clamp( dot( normalize( vFogP - cameraPosition ), uHazeC.xyz ) * .5 + .5, 0., 1. ), max( uHazeA.w, .01 ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, uHazeA.rgb, hzS ), hzF );
  #endif`;
  // 不是 three 的向量物件，複製 uniform 時會共用同一份，改一次全部材質都變
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u.fogColor) { u.uHazeA = HAZE.a; u.uHazeB = HAZE.b; u.uHazeC = HAZE.c; } }
}
// ---------- 像素圖的取樣、樹影 ----------
// 鏡頭退遠以後，一個圖上的像素不會剛好對到整數個螢幕像素：最近點取樣會抖、會粗細不一。
// 改成「像素中間完全銳利、只有交界那一個螢幕像素混色」；縮小時就是一般的線性（貼圖要設 Linear）。
// 樹影（DAP）：太陽光乘上一層會慢慢晃的葉影和雲影，地上一塊亮一塊暗，才有森林裡的感覺。
const DAP = { a: { value: { x: 0, y: .6, z: 1, w: 0 } }, b: { value: { x: -.68, y: .6, z: .66, w: 0 } }, c: { value: { x: 0, y: 0, z: 9, w: 0 } } };
{
  const C = THREE.ShaderChunk;
  C.map_pars_fragment = `#ifdef USE_MAP
    uniform sampler2D map;
    vec4 pxTex( sampler2D m, vec2 uv ){ vec2 ts = vec2( textureSize( m, 0 ) ), p = uv * ts, fw = clamp( fwidth( p ), 1e-4, 1e3 ), s = floor( p + .5 ); p = s + clamp( ( p - s ) / fw, -.5, .5 );
      vec4 c = textureGrad( m, p / ts, dFdx( uv ), dFdy( uv ) );
      #ifdef USE_ALPHATEST
        c.a = min( 1., c.a * ( 1. + max( 0., log2( max( fw.x, fw.y ) ) ) * .3 ) ); // 縮小時葉子、草不會越遠越禿
      #endif
      return c; }
  #endif`;
  C.map_fragment = '#ifdef USE_MAP\n diffuseColor *= pxTex( map, vMapUv );\n#endif';
  C.lights_pars_begin += `
  #ifdef USE_FOG
    uniform vec4 uDapA, uDapB, uDapC; // A：強度、最暗、大小、時間；B：太陽方向；C：舞台中央（x, z, 半徑, 強度），那裡一定照得到太陽
    float dpH( vec2 p ){ vec3 a = fract( vec3( p.xyx ) * .1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
    float dpN( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( dpH( i ), dpH( i + vec2( 1, 0 ) ), f.x ), mix( dpH( i + vec2( 0, 1 ) ), dpH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
    float dapple( vec3 p ){ if( uDapA.x < .01 ) return 1.; vec2 q = ( p.xz - uDapB.xz / uDapB.y * p.y ); q.x += sin( uDapA.w * .55 + q.y * .4 ) * .10;
      float big = dpN( q * .10 + 3.7 ), leaf = dpN( q * .55 + big * 2. ) * .58 + dpN( q * 1.35 + 9. ) * .42;
      float k = smoothstep( .455, .565, leaf * .58 + big * .5 - .03 ); k = max( k, uDapC.w * ( 1. - smoothstep( uDapC.z * .5, uDapC.z, length( ( p.xz - uDapC.xy ) * vec2( 1., 1.8 ) ) ) ) ); return 1. - uDapA.x * ( 1. - uDapA.y ) * ( 1. - k ); }
  #endif`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n #ifdef USE_FOG\n directLight.color *= dapple( vFogP );\n #endif');
  for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u.fogColor) { u.uDapA = DAP.a; u.uDapB = DAP.b; u.uDapC = DAP.c; } }
}
// 小人的圖（actors.js 載進來的）也改用上面那種取樣
export function crisp(actor) { const m = actor?.tx?.map; if (m && m.magFilter !== THREE.LinearFilter) { m.magFilter = m.minFilter = THREE.LinearFilter; m.generateMipmaps = false; if (m.image?.width > 1) m.needsUpdate = true; } return actor; }
const SKY_FS = `uniform vec3 uTop, uMid, uLow, uSun; uniform vec3 uDir; varying vec3 vP;
  void main(){ vec3 d=normalize(vP); float h=d.y; vec3 c=mix(uLow,uMid,smoothstep(-.02,.16,h)); c=mix(c,uTop,smoothstep(.12,.55,h));
    float s=max(dot(d,normalize(uDir)),0.); c+=uSun*(pow(s,6.)*.35+pow(s,48.)*.6); gl_FragColor=vec4(c,1.); }`;

export class World {
  static supported() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } }

  constructor(canvas, { quality = 'mid', onLost, onFps } = {}) {
    this.canvas = canvas; this.onLost = onLost; this.onFps = onFps;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.stop(); this.onLost?.(); });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 16 / 9, 1, 260);
    this.scene.fog = new THREE.FogExp2('#cdb6b0', .01);
    this.hemi = new THREE.HemisphereLight('#a9b8ff', '#5a3b2a', 0.85);
    this.sun = new THREE.DirectionalLight('#ffcf98', 2.6); this.sun.position.set(-14, 12, 9); this.sun.castShadow = true;
    this.shHalf = 0;
    this.sun.shadow.bias = -0.0009; this.sun.shadow.normalBias = 0.045;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(-.6, .16, -.8) } },
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY_FS }));
    sky.frustumCulled = false; sky.renderOrder = -100; this.scene.add(sky);
    // 燈光氣氛：時間（白天／黃昏／夜晚）＋場景（穀倉、商店、戰鬥…）疊起來，慢慢變過去
    this.time = 'day'; this.mood = null; this.moods = { ...MOODS }; this.look = null; this.lampSpots = []; this.lamps = [];
    this.setMood(null, { instant: true });

    // 鏡頭：look 是看的點，dist/pitch/yaw 決定位置。goal 是目標，cur 每格往 goal 靠近
    this.cam = { x: 0, y: 0, z: 0, dist: 24, pitch: .5, yaw: 0, fov: 26, foc: 5, dof: 1, fof: 6, fr: 13 };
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
  initPost() { this.post = new Post(this.renderer); this.focus = new THREE.Vector4(); }

  // ---------- 時間與氣氛 ----------
  // setTime('day'|'dusk'|'night')：整體時間；setMood(名稱|null)：這個舞台要的特別燈光（見 moods.js）
  setTime(t, o) { this.time = TIMES[t] ? t : 'day'; this.setMood(this.mood, o); }
  setMood(name, { instant = false, k = 2.2 } = {}) {
    this.mood = name && this.moods[name] ? name : null; const m = this.mood ? this.moods[this.mood] : {}, theme = this.theme || {}, base = m.alone ? TIMES.day : TIMES[this.time];
    const g = this.lookGoal = {}; for (const k2 in TIMES.day) { const v = m[k2] ?? (m.alone ? (k2 === 'dap' ? 0 : undefined) : theme[k2]) ?? base[k2] ?? TIMES.day[k2]; g[k2] = typeof v === 'string' ? new THREE.Color(v).toArray() : Array.isArray(v) ? [...v] : v; }
    this.lookK = k; if (instant || !this.look) { this.look = JSON.parse(JSON.stringify(g)); this.applyLook(); }
  }
  stepLook(dt) { const k = 1 - Math.exp(-dt * this.lookK), L = this.look, G = this.lookGoal; for (const n in G) { if (Array.isArray(G[n])) for (let i = 0; i < G[n].length; i++) L[n][i] += (G[n][i] - L[n][i]) * k; else L[n] += (G[n] - L[n]) * k; } this.applyLook(); }
  applyLook() {
    const L = this.look; this.sun.color.fromArray(L.sun); this.sun.intensity = L.sunI; this.hemi.color.fromArray(L.sky); this.hemi.groundColor.fromArray(L.ground); this.hemi.intensity = L.skyI;
    const h = HAZE.a.value; [h.x, h.y, h.z] = L.hazeSun; h.w = L.hazePow; Object.assign(HAZE.b.value, { x: L.hazeY, y: L.hazeFall, z: L.haze, w: L.hazeMax }); [HAZE.c.value.x, HAZE.c.value.y, HAZE.c.value.z] = L.glowDir; HAZE.c.value.w = L.hazeNear + Math.max(0, (this.cam?.dist ?? 17) - 17); // 鏡頭退遠時霧也跟著退，遊玩的地方保持清楚
    { const a = DAP.a.value, b = DAP.b.value; a.x = L.dap ?? 0; a.y = L.dapLo ?? .3; a.w = this.t || 0; [b.x, b.y, b.z] = L.sunDir; const c = DAP.c.value, st = this.stageSpot; if (st) { c.x = st[0]; c.y = st[1]; c.z = st[2] || 9; } c.w += ((st ? 1 : 0) - c.w) * .12; } // stageSpot：事件舞台的位置（places.js 設定）
    this.scene.fog.color.fromArray(L.hazeC); const s = this.sky.material.uniforms; s.uTop.value.fromArray(L.skyTop); s.uMid.value.fromArray(L.skyMid); s.uLow.value.fromArray(L.skyLow); s.uSun.value.fromArray(L.skySun); s.uDir.value.fromArray(L.glowDir);
    if (this.post) { const u = this.post.fin.uniforms; u.uExp.value = L.exp; u.uSat.value = L.sat; u.uVig.value = L.vig; u.uBloom.value = L.bloom; u.uLift.value.fromArray(L.lift); u.uGain.value.fromArray(L.gain); }
  }
  // 太陽跟著鏡頭走，影子貼圖對齊像素才不會閃
  aimSun() {
    const L = this.look, d = this.tmp.set(L.sunDir[0], L.sunDir[1], L.sunDir[2]).normalize().clone(), t = new THREE.Vector3(this.cam.x, 0, this.cam.z - 3.5);
    // 影子貼圖照鏡頭的遠近換大小（一段一段換，不會一直抖）
    const half = this.shMax = Math.max(17, Math.min(34, Math.ceil(this.cam.dist * (this.w / this.h > 1.9 ? .98 : .86) / 3) * 3)); if (half !== this.shHalf) { this.shHalf = half; Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half * .82, bottom: -half * .82, near: 1, far: 140 }); this.sun.shadow.camera.updateProjectionMatrix(); this.sun.shadow.normalBias = .045 * half / 17; }
    const px = half * 2 / this.sun.shadow.mapSize.x * 4; t.x = Math.round(t.x / px) * px; t.z = Math.round(t.z / px) * px;
    this.sun.target.position.copy(t); this.sun.position.copy(t).addScaledVector(d, 60);
  }
  // 場景把燈的位置放進 lampSpots（{x,y,z,color,i,r}），離鏡頭最近的幾盞才是真的點光源，其他只有光暈
  setLampSpots(a) { this.lampSpots = a || []; this.lamps.forEach(l => { l.userData.s = null; l.intensity = 0; }); }
  stepLamps(dt) {
    if (!this.lamps.length) return; const c = this.cam, L = this.look.lamp;
    const near = this.lampSpots.map(s => [Math.hypot(s.x - c.x, (s.z - c.z) * 1.3, (s.y - c.y) * .5) - (s.pri || 0), s]).sort((a, b) => a[0] - b[0]).slice(0, this.lamps.length).map(a => a[1]);
    const used = new Set(this.lamps.map(l => l.userData.s).filter(s => near.includes(s)));
    for (const l of this.lamps) { const s = l.userData.s; if (s && near.includes(s)) { const fl = 1 + Math.sin(this.t * 9 + s.x) * .04 + Math.sin(this.t * 23 + s.z) * .03; l.intensity = damp(l.intensity, s.i * L * fl, 5, dt); continue; }
      l.intensity = damp(l.intensity, 0, 9, dt); if (l.intensity < .05 || !s) { const n = near.find(q => !used.has(q)); if (n) { used.add(n); l.userData.s = n; l.position.set(n.x, n.y, n.z); l.color.set(n.color || '#ffa64d'); l.distance = n.r || 6; l.intensity = 0; } } }
  }
  setQuality(q) {
    this.q = QUALITY[q] ? q : 'mid'; const Q = this.Q = QUALITY[this.q], r = this.renderer;
    r.shadowMap.type = Q.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.lamps.forEach(l => l.removeFromParent()); this.lamps = Array.from({ length: Q.lamps }, () => { const l = new THREE.PointLight('#ffa64d', 0, 6, 1.6); this.scene.add(l); return l; });
    this.post.configure(Q);
    this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    this.onQuality?.(Q); this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return;
    const pr = Math.min(2.5, (window.devicePixelRatio || 1) * this.Q.pr, Math.sqrt(this.Q.maxPx / (w * h)));
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.post.setSize(w * pr, h * pr);
    this.w = w; this.h = h; this.camera.aspect = w / h; this.applyCam();
  }
  get scale() { return window.__stageScale || 1; } // 介面的邏輯像素 → 螢幕像素

  // ---------- 鏡頭 ----------
  // 介面蓋住的範圍（邏輯像素）：鏡頭會把看的點放到剩下的空白中間
  // 身高 h 的人要佔畫面高度的 share，鏡頭要退多遠
  distFor(h, share, fov = 26) { return h / (2 * Math.tan(fov * Math.PI / 360) * share); }
  // 手機這種很矮的畫面，人要大一點才認得出來（介面的邏輯高度都是 540，看實際高度）
  get small() { return this.h < 480; }
  setSafeArea(s) { this.safe = { top: 0, right: 0, bottom: 0, left: 0, ...s }; }
  // pose：{x,y,z,dist,pitch,yaw,fov}，沒寫的維持；instant 直接跳；k 是跟上的速度
  // foc：對焦點往鏡頭這側清楚多少；fof：往後清楚多少；fr：再遠多少就全糊（越小模糊得越快）。只寫 foc 的話後面兩個照距離自動算
  setCam(pose, { instant = false, k = 2.5 } = {}) { const G = this.camGoal; Object.assign(G, pose); if (pose.foc != null && pose.fof == null) { const w = Math.max(0, G.dist - 17) * .22; G.fof = pose.foc * 1.25 + w; G.foc = pose.foc + w; G.fr = 8.5 + G.dist * .26; } this.camK = k; if (Math.hypot(this.camGoal.x - this.cam.x, this.camGoal.z - this.cam.z) > 60) instant = true; /* 商店在很遠的地方，直接切過去 */ if (instant) { Object.assign(this.cam, this.camGoal); this.applyCam(); } }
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
  flash(color = '#ffffff', a = .8) { const c = new THREE.Color(color), u = this.post.fin.uniforms.uFlash.value; u.set(c.r, c.g, c.b, a); }
  // 淡出到黑、做事、再淡入
  async fadeThrough(fn, ms = 260) { await this.fadeTo(1, ms); try { await fn(); } finally { await this.fadeTo(0, ms); } }
  fadeTo(v, ms = 260) {
    clearInterval(this.fadeId); this.fadeRes?.(); // 新的淡入淡出接手舊的，兩個不會搶同一塊黑幕
    return new Promise(res => { const u = this.post.fin.uniforms.uFade, a = u.value, t0 = performance.now(); this.fadeAt = t0 + ms; this.fadeRes = () => { this.fadeRes = null; res(); };
      this.fadeId = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); u.value = a + (v - a) * k; if (k >= 1) { clearInterval(this.fadeId); this.fadeRes?.(); } }, 16); });
  }
  // 黑幕開著的時候要做比較久的事（蓋地圖、載圖），先說一聲最多多久；超過還是黑的就自己淡入，不會卡在黑畫面
  fadeHold(ms) { this.fadeAt = performance.now() + ms; }
  // 還沒顯示的東西（商店）先一件一件送進顯示卡：貼圖、著色器、模型都在這裡做完，鏡頭切過去時才不會黑著等。每一步只畫一個點，中間讓出時間給畫面
  async prepare(root, alive = () => true) {
    const R = this.renderer, nap = ms => new Promise(r => setTimeout(r, ms)), tex = new Set(), list = [], cam = this.camera.clone(), L = 30; cam.layers.set(L); cam.layers.enable(L);
    root.traverse(o => { if (!o.isMesh && !o.isPoints) return; list.push(o); for (const m of [].concat(o.material)) { for (const k of ['map', 'emissiveMap']) if (m[k]) tex.add(m[k]); for (const k in m.uniforms || {}) if (m.uniforms[k]?.value?.isTexture) tex.add(m.uniforms[k].value); } });
    for (const t of tex) { await nap(30); if (!alive()) return; R.initTexture(t); }
    for (const o of list) {
      await nap(40); if (!alive() || !o.parent) return; const lights = [], ups = [], rt = this.post.rt, auto = R.shadowMap.autoUpdate, info = R.info.autoReset, cull = o.frustumCulled, seen = o.visible;
      this.scene.traverse(q => { if (q.isLight) { q.layers.enable(L); lights.push(q); } }); for (let q = o.parent; q; q = q.parent) { ups.push([q, q.visible]); q.visible = true; } o.visible = true; o.layers.enable(L); o.frustumCulled = false; R.shadowMap.autoUpdate = false;
      try { R.setRenderTarget(rt); rt.scissorTest = true; rt.scissor.set(0, 0, 1, 1); R.setRenderTarget(rt); R.render(this.scene, cam); } finally { rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto; R.info.autoReset = info; o.layers.disable(L); o.frustumCulled = cull; o.visible = seen; ups.forEach(([q, v]) => { q.visible = v; }); lights.forEach(q => q.layers.disable(L)); }
    }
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
    if (this.post.fin.uniforms.uFade.value > .5 && now - (this.fadeAt || now) > 5000) { console.warn('黑幕停太久，自動淡入'); this.fadeTo(0, 400); }
    this.stepLook(dt); this.aimSun(); this.stepLamps(dt); this.sky.position.copy(this.camera.position);
    const fl = this.post.fin.uniforms.uFlash.value; fl.w = fl.w > .01 ? fl.w * Math.exp(-dt * 6) : 0;
    const c = this.cam; this.focus.set(c.dist, c.fof, c.foc, c.fr); this.post.dofK = c.dof;
    const info = this.renderer.info; info.autoReset = false; info.reset();
    this.post.render(this.scene, this.camera, this.focus); this.lastStats = { calls: this.post.sceneCalls, triangles: this.post.sceneTris, frame: info.render.calls };
    this.renderer.setRenderTarget(null); this.renderer.setViewport(0, 0, this.w, this.h);
    for (const f of this.overlays) f(this.renderer, dt);
    this.fpsN++; this.fpsT += dt; if (this.fpsT > 1) { this.onFps?.(this.fpsN / this.fpsT); this.fpsN = 0; this.fpsT = 0; }
  }
  // 目前畫面用了多少繪製次數和三角形（含影子）
  stats() { return { ...this.lastStats, textures: this.renderer.info.memory.textures, geometries: this.renderer.info.memory.geometries, q: this.q, size: [this.post.w, this.post.h] }; }

  // ---------- 標題畫面 ----------
  // showTitle(true)：沒有棋盤的村子，鏡頭慢慢滑過去；showTitle(false) 收掉
  // 創角色時鏡頭停在 titleSpot（{pos, cam}）前面；titleFocus(false) 繼續滑
  titleFocus(on) { this.titleFoc = !!on; }
  // 介面留下來的空白有多高，鏡頭就退多遠：小人（連跳起來的高度）從頭到腳都在空白裡，腳離下緣留一點
  titleCam() { const c = this.titleSpot.cam, s = this.safe, eff = Math.max(.2, 1 - (s.top + s.bottom) * this.scale / this.h), tan = Math.tan(c.fov * Math.PI / 360), dist = Math.max(8.4, 2.25 / (2 * tan * eff)); return { ...c, dist, y: this.titleSpot.pos[1] + Math.min(1.25, dist * tan * eff - .24) }; }
  async showTitle(on) {
    this.titleWant = !!on;
    if (!on) { this.titleOff?.(); this.titleOff = null; return; }
    if (this.titleOff) return;
    const { buildPlace } = await import('./places.js'); if (!this.titleWant || this.titleOff) return;
    const place = buildPlace(this, { locId: 'village', path: [], seed: 1, title: true }); this.setTime('dusk', { instant: true });
    const P = place.titlePath, n = P.length; let t = 0; const cr = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
    const at = u => { const i = Math.floor(u) % n, k = u - Math.floor(u), q = j => P[(i + j + n) % n], o = {}; for (const m in P[0]) o[m] = cr(q(-1)[m], q(0)[m], q(1)[m], q(2)[m], k); return o; };
    this.titleSpot = place.titleSpot; this.titleFoc = false; this.stageSpot = [place.titleSpot.pos[0], place.titleSpot.pos[2], 7]; // 創角色的人站在陽光下
    this.setCam(at(0), { instant: true }); const off = this.addTicker(dt => { if (this.titleFoc) { this.setCam(this.titleCam(), { k: 4.5 }); return; } t += dt / 15; this.setCam(at(t), { k: this.camK < 5.9 ? this.camK + dt * 1.2 : 6 }); });
    this.titleOff = () => { off(); this.titleSpot = null; place.dispose(); this.setTime('day', { instant: true }); };
  }
}
