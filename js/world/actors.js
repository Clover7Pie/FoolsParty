// 像素角色：主角、村民、怪物都用 Actor。圖是打包好的格子圖（assets/sprites），永遠面向鏡頭。
// 32 像素 = 1 單位，主角大約 1.5 單位高；腳底在 root 的原點。
// 對外的介面（其他檔案只用這些）：
//   makeHero(world, { job, color, alt })、makeNpc(world, id)、makeMonster(world, id)、makeProp(world, 名字) → Actor
//   preloadSprites([圖檔名…]) → Promise；heroSheet(job, alt) → 主角的圖檔名
//   actor.root（THREE.Object3D，腳底在原點）、actor.height（頭頂高度，放名牌用）
//   actor.play(anim, { loop, speed, hold }) → Promise（播完一輪；被別的動作打斷也會結束）
//   actor.face('left'|'right'|'up'|'down')、actor.setTint(color|null, 強度)、actor.dispose()
//   anim：idle walk run attack cast shoot hurt down jump cheer sit ＋ guard give point shock panic fly fall kneel pull sing sad happy rest（沒有的會用最接近的代替）
//   walk／run 時會照移動方向自動轉身；actor.auto = false 關掉
//   演戲用：actor.hop（離地高度）、actor.rot（旋轉）、actor.sx／sy（壓扁）、actor.opacity、actor.flash(色, 毫秒)
import * as THREE from 'three';
import { SHEETS } from './sprites/data.js';

export const U = 1 / 32;
const V = new URL(import.meta.url).search; // 跟著版本號，更新後不會拿到舊圖
const LOOP = new Set(['idle', 'walk', 'run', 'guard', 'cheer', 'sit', 'down', 'shock', 'panic', 'fly', 'pull', 'sing', 'sad', 'happy', 'rest', 'kneel', 'prone', 'carry', 'tongue', 'alert', 'point']);
const HOLD = new Set(['down', 'prone', 'fall', 'sit', 'kneel', 'fly', 'point']);
// 沒有這個動作時改用哪個
const ALT = { guard: 'idle', run: 'walk', walk: 'run', panic: 'run', shoot: 'attack', cast: 'attack', attack: 'idle', give: 'attack', point: 'give', shock: 'hurt', hurt: 'idle', down: 'hurt', prone: 'down', fall: 'hurt', kneel: 'sit', sit: 'idle', jump: 'run', cheer: 'jump', fly: 'jump', pull: 'guard', sing: 'cheer', sad: 'idle', happy: 'idle', rest: 'sit', blink: 'idle', tongue: 'idle', carry: 'idle', alert: 'idle' };
const DIRS = { r: ['r', 'd', 'u'], d: ['d', 'r', 'u'], u: ['u', 'r', 'd'] };

// ---------- 圖 ----------
const imgs = new Map(), texs = new Map();
export function loadSheet(file) {
  let p = imgs.get(file);
  if (!p) {
    p = new Promise(res => {
      const im = new Image(); im.onload = () => res(im);
      im.onerror = () => { imgs.delete(file); console.warn('圖讀不到', file); res(null); };
      im.src = new URL(`../../assets/sprites/${file}.webp`, import.meta.url).href + V;
    });
    imgs.set(file, p);
  }
  return p;
}
export const heroSheet = (job, alt) => { const k = `h_${job}${alt ? '2' : ''}`; return SHEETS[k] ? k : 'h_warrior'; };
export const preloadSprites = list => Promise.all([...new Set(list)].map(id => loadSheet(SHEETS[id]?.file || id)).concat(Story ? [Story.preload(list)] : []));
// 玩家的顏色：圖裡用洋紅（R=B、G=0）標記，6 階換成這位玩家的色階（暗部偏紫、亮部偏暖）
function ramp(hex) {
  const n = parseInt(hex.replace('#', ''), 16), c = [n >> 16, (n >> 8) & 255, n & 255], dk = [30, 14, 52], lt = [255, 244, 214];
  return [[dk, .78], [dk, .5], [dk, .22], [lt, 0], [lt, .28], [lt, .6]].map(([to, k]) => c.map((v, i) => Math.round(v * (1 - k) + to[i] * k)));
}
const KEY = [40, 84, 128, 172, 214, 255];
function texture(file, color) {
  const key = `${file}|${color || ''}`; let t = texs.get(key); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const map = new THREE.CanvasTexture(cv); map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.colorSpace = THREE.SRGBColorSpace;
  const px = { value: new THREE.Vector2(1, 1) };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .5, side: THREE.DoubleSide });
  t = { map, px, depth, ok: false };
  t.ready = loadSheet(file).then(im => {
    if (!im) return; const c2 = document.createElement('canvas'); c2.width = im.width; c2.height = im.height;
    const x = c2.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    if (color) {
      const d = x.getImageData(0, 0, im.width, im.height), a = d.data, R = ramp(color);
      for (let i = 0; i < a.length; i += 4) if (a[i + 3] && a[i + 1] === 0 && a[i] === a[i + 2] && a[i] >= 40) { const c = R[KEY.indexOf(a[i])] || R[3]; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; }
      x.putImageData(d, 0, 0);
    }
    map.dispose(); map.image = c2; map.needsUpdate = true; px.value.set(1 / im.width, 1 / im.height); t.ok = true;
  });
  texs.set(key, t); return t;
}

// 腳下的影子（所有角色共用一張圖）
let blob = null;
function blobMat() {
  if (blob) return blob;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), d = x.createImageData(32, 32);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const r = Math.hypot(i - 15.5, j - 15.5) / 15.5, k = (j * 32 + i) * 4; d.data[k + 3] = Math.round(Math.max(0, Math.min(1, (1 - r) * 2.2)) * 5) / 5 * 150; d.data[k] = 14; d.data[k + 1] = 8; d.data[k + 2] = 34; }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter;
  return blob = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

// 演出用的時間倍率（慢動作、定格）；只影響 actor.stage = true 的角色
export const stageTime = { k: 1 };

export class Actor {
  constructor(world, id, { color = null, still = false } = {}) {
    if (!SHEETS[id]) { console.warn('沒有這個角色', id); id = 'villager1'; }
    const s = this.sheet = SHEETS[id]; this.id = id; this.world = world; this.tx = texture(s.file, color);
    this.dir = 'r'; this.flip = false; this.auto = true; this.anim = 'idle'; this.fr = 0; this.ft = 0; this.speed = 1; this.loop = true; this.still = still;
    this.hop = 0; this.rot = 0; this.sx = 1; this.sy = 1; this.opacity = 1; this.lift = 0; this.stage = false; this.idleT = 0; this.blinkT = 1 + Math.random() * 4;
    const geo = this.geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); geo.setIndex([0, 1, 2, 2, 1, 3]);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 4);
    const u = this.u = { uMix: { value: new THREE.Vector4(1, 1, 1, 0) }, uFlat: { value: 0 }, uPx: this.tx.px, uRim: { value: .5 }, uFlip: { value: 1 } };
    const mat = this.mat = new THREE.MeshLambertMaterial({ map: this.tx.map, alphaTest: .5, emissive: '#ffffff', emissiveMap: this.tx.map, emissiveIntensity: .34, side: THREE.DoubleSide });
    // 邊緣光：亮側（畫面左上）的外緣加一條暖光；uMix 是整隻變色（受擊閃白、選中發光）
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uMix; uniform vec2 uPx; uniform float uRim, uFlip, uFlat;')
        .replace('#include <opaque_fragment>', `float ra = texture2D(map, vMapUv + vec2(-uPx.x * uFlip, 0.)).a, rb = texture2D(map, vMapUv + vec2(0., uPx.y)).a;
          float rim = clamp((1. - ra) + (1. - rb) * .55, 0., 1.) * uRim; outgoingLight += (diffuseColor.rgb * 1.1 + .05) * vec3(1., .78, .5) * rim;
          outgoingLight = mix(outgoingLight, uMix.rgb * mix(dot(outgoingLight, vec3(.38)) * 1.9 + .03, 1., uFlat), uMix.a);
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'actor-v2';
    const m = this.mesh = new THREE.Mesh(geo, mat); m.castShadow = true; m.customDepthMaterial = this.tx.depth; m.visible = false;
    this.pivot = new THREE.Group(); this.pivot.add(m);
    this.shadow = new THREE.Mesh(blobGeo, blobMat()); this.shadow.renderOrder = 1;
    this.root = new THREE.Group(); this.root.add(this.shadow, this.pivot); this.root.userData.actor = this;
    const a0 = (s.a.idle_d || s.a.idle_r || Object.values(s.a)[0])[1]; this.height = a0[3] * U; this.width = a0[2] * U; this.shadow.scale.set(Math.max(.5, Math.min(2.2, this.width * .9)), 1, Math.max(.3, Math.min(.8, this.width * .42)));
    this.prev = new THREE.Vector3(NaN); this.gy = null; this.key = '';
    this.off = world.addTicker(dt => this.tick(dt)); this.apply();
  }
  has(n) { return n in this.sheet.a || DIRS.r.some(d => `${n}_${d}` in this.sheet.a); }
  // 找圖：先找這個方向，再找別的方向，再找替代動作
  frames(n = this.anim) {
    for (let i = 0; i < 6 && n; i++, n = ALT[n]) for (const d of ['', ...DIRS[this.dir]]) { const f = this.sheet.a[d ? `${n}_${d}` : n]; if (f) return f; }
    return this.sheet.a.idle_r || this.sheet.a.idle_d || Object.values(this.sheet.a)[0];
  }
  play(anim, { loop = LOOP.has(anim), speed = 1, hold = HOLD.has(anim), next = 'idle' } = {}) {
    this.done?.(); if (loop && anim === this.anim && this.loop) { this.speed = speed; return Promise.resolve(); }
    this.anim = anim; this.fr = 0; this.ft = 0; this.speed = speed; this.loop = loop; this.hold = hold; this.next = next; this.idleT = 0;
    return new Promise(r => { this.done = () => { this.done = null; r(); }; this.apply(); });
  }
  face(d) { if (d === 'left' || d === 'right') { this.dir = 'r'; this.flip = d === 'left'; } else this.dir = d === 'up' ? 'u' : 'd'; this.apply(); return this; }
  setCrown() {} // 上一站表現最好的人戴的王冠：只有繪本風的人物畫得出來（story.js）
  setTint(c, k = .35) { this.tint = c ? [new THREE.Color(c), k] : null; }
  flash(c = '#ffffff', ms = 110) { this.fl = { c: new THREE.Color(c), t: ms / 1000, d: ms / 1000 }; }
  apply() {
    const F = this.blink ? this.frames('blink') : this.frames(), n = F.length - 1, f = F[1 + Math.min(this.fr, n - 1)], key = `${f[0]},${f[1]},${f[4]},${f[5]},${this.flip}`;
    if (key === this.key) return; this.key = key;
    const { w: W, h: H } = this.sheet, [x, y, w, h, ox, oy] = f, p = this.geo.attributes.position, uv = this.geo.attributes.uv;
    const x0 = (this.flip ? -(ox + w) : ox) * U, x1 = x0 + w * U, y0 = oy * U - this.lift, y1 = y0 + h * U;
    p.setXYZ(0, x0, y0, 0); p.setXYZ(1, x1, y0, 0); p.setXYZ(2, x0, y1, 0); p.setXYZ(3, x1, y1, 0); p.needsUpdate = true;
    const a = (this.flip ? x + w : x) / W, b = (this.flip ? x : x + w) / W, t = 1 - y / H, bt = 1 - (y + h) / H;
    uv.setXY(0, a, bt); uv.setXY(1, b, bt); uv.setXY(2, a, t); uv.setXY(3, b, t); uv.needsUpdate = true; this.u.uFlip.value = this.flip ? -1 : 1;
  }
  tick(rdt) {
    const dt = this.stage ? rdt * stageTime.k : rdt, m = this.mesh, cam = this.world.cam, r = this.root;
    if (!r.visible) return;
    m.visible = this.tx.ok && this.opacity > .02;
    // 走路時照移動方向轉身
    if (this.auto && !Number.isNaN(this.prev.x) && (this.anim === 'walk' || this.anim === 'run') && dt > 0) {
      const dx = r.position.x - this.prev.x, dz = r.position.z - this.prev.z;
      if (Math.abs(dx) + Math.abs(dz) > .004) { const side = Math.abs(dx) > Math.abs(dz) * .8; const want = side ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; if (want !== this.want) { this.want = want; this.wt = 0; } else if ((this.wt += dt) > .05) this.face(want); }
    }
    this.prev.copy(r.position);
    const F = this.frames(), n = F.length - 1; this.ft += dt * this.speed;
    if (!this.still && this.ft * F[0] >= 1) {
      const step = Math.floor(this.ft * F[0]); this.ft -= step / F[0]; this.fr += step;
      if (this.fr >= n) {
        if (this.loop) { this.fr %= n; this.done?.(); }
        else if (this.hold) { this.fr = n - 1; this.done?.(); }
        else { const d = this.done; this.done = null; this.anim = this.next; this.loop = true; this.fr = 0; this.ft = 0; d?.(); }
      }
    }
    // 站著時偶爾眨眼；在棋盤上往上走完，過一下轉回正面
    if (this.anim === 'idle') { this.idleT += dt; this.blinkT -= dt; this.blink = this.blinkT < 0 && this.dir !== 'u' && this.has('blink'); if (this.blinkT < -.13) this.blinkT = 2 + Math.random() * 4; if (this.auto && this.dir === 'u' && this.idleT > 1.1) this.dir = 'd'; } else this.blink = false;
    this.apply();
    const wy = r.position.y, pr = this.stage ? 0 : 1; if (this.gy == null || wy < this.gy || !pr) this.gy = wy; else this.gy += (wy - this.gy) * Math.min(1, dt * 2);
    this.shadow.position.y = this.gy - wy + .02; const air = Math.max(0, wy - this.gy + this.hop); this.shadow.visible = m.visible && this.opacity > .4 && !this.noShadow && air < 2.5; const ss = 1 / (1 + air * .5); this.shadow.scale.x = Math.max(.5, Math.min(2.2, this.width * .9)) * ss;
    // 面向鏡頭；鏡頭往下看時把高度補回來，像素才不會扁掉
    const py = this.rot ? this.height * .45 : 0, st = Math.min(1.22, 1 / Math.max(.6, Math.cos(cam.pitch)));
    let yaw = cam.yaw; for (let q = r.parent; q && q.rotation; q = q.parent) yaw -= q.rotation.y; yaw -= r.rotation.y;
    this.pivot.rotation.set(0, yaw, 0); this.pivot.position.y = this.hop + py; this.pivot.scale.set(this.sx, this.sy * st, 1);
    m.position.y = -py; if (this.rot) { m.rotation.z = this.rot; m.position.set(Math.sin(this.rot) * py, -Math.cos(this.rot) * py, 0); } else { m.rotation.z = 0; m.position.x = 0; }
    const mx = this.u.uMix.value; this.u.uFlat.value = this.fl ? 1 : 0;
    if (this.fl) { this.fl.t -= rdt; const c = this.fl.c; mx.set(c.r * .95, c.g * .95, c.b * .95, this.fl.t > 0 ? .75 : 0); if (this.fl.t <= 0) this.fl = null; }
    else if (this.tint) { const [c, k] = this.tint; mx.set(c.r * 1.15, c.g * 1.15, c.b * 1.15, this.stage ? k : k * (.7 + .3 * Math.sin(this.world.t * 5))); } else mx.w = 0;
    const tr = this.opacity < .99; if (!this.soft && this.mat.transparent !== tr) { this.mat.transparent = tr; this.mat.alphaTest = tr ? .1 : .5; this.mat.needsUpdate = true; } this.mat.opacity = this.opacity;
  }
  // 頭頂的世界位置（放泡泡、名牌）
  head(v = new THREE.Vector3(), up = .1) { this.root.updateWorldMatrix(true, false); return v.set(0, this.hop + this.height + up, 0).applyMatrix4(this.root.matrixWorld); }
  dispose() { this.off(); this.done?.(); this.root.removeFromParent(); this.geo.dispose(); this.mat.dispose(); this.dead = true; }
}

// 繪本風的角色（v0.19.0 起預設）：網址加 ?fig=pixel 或 localStorage「foolsparty.next.fig」設成 "pixel" 才會用回像素小人；載入失敗時也用像素小人，遊戲照樣能玩
let Story = null; const FIG = (() => { try { return new URLSearchParams(location.search).get('fig') || JSON.parse(localStorage.getItem('foolsparty.next.fig') || 'null'); } catch { return null; } })();
if (FIG !== 'pixel') try { const [m, p, f] = await Promise.all([import('./story.js'), import('./story-props.js'), import('./story-props-face.js')]); Story = { trim: m.trimStory, cls: m.storyActor(Actor), has: m.FIGS, preload: l => Promise.all([m.preloadStory(l), l.includes('prop') && p.loadProps()]), prop: p.storyProp(Actor), face: f.storyFace }; Story.cls.time = stageTime; } catch (e) { console.warn('story figures', e); }
const make = (world, id, o) => new (Story?.has[id] ? Story.cls : Actor)(world, id, o);

export function makeHero(world, { job, color, alt, crown }) { const a = make(world, heroSheet(job, alt), { color: color || '#c0504d' }); if (crown) a.setCrown(true); return a; }
const NPC = { riddle: 'elder', wedding: 'bride', tug: 'strong1', haunted: 'ghost', shop: 'shopkeeper', keeper: 'shopkeeper', shroom: 'granny', door: 'elf' }; // shroom、door 只有繪本版，像素版用現成的人代替
export function makeNpc(world, id) { return make(world, SHEETS[id] ? id : NPC[id] || 'villager1', {}); }
const MON = { goblins: 'goblin1', thugs: 'thug1', pirates: 'pirate1', boss_str: 'boss', boss_int: 'boss', boss_agi: 'boss' };
export function makeMonster(world, id) { return make(world, SHEETS[id] ? id : MON[id] || 'scout'); }
// 道具：一張不動的圖（名字看 sprites/data.js 的 prop）
export function makeProp(world, name) { const a = new (Story?.prop || Actor)(world, 'prop', { still: true }); a.auto = false; a.anim = name; const f = a.sheet.a[name]?.[1]; if (f) { a.height = f[3] * U; a.width = f[2] * U; a.shadow.scale.set(Math.min(3.4, a.width * .95), 1, Math.max(.2, Math.min(.8, a.width * .4))); } a.key = ''; a.apply(); return a; }
// 放掉名單以外的繪本風人物（下次要用再畫）
export const trimFigures = keep => Story?.trim(keep);
// 對話框的大頭：繪本風的那個人（沒有繪本版就回傳 null，talk.js 改用像素特寫）
export const storyHead = id => (Story?.has[id] ? Story.face(id, Story.cls) : null);
