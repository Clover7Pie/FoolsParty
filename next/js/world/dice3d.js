// 3D 骰桌：照房主算好的軌跡（physics.js）播 3D 骰子滾動和互撞，畫在世界畫面的上面。
// 介面跟原本的 2D DiceTray 一樣（set、highlight、animating、onSettle），另外：
//   anchor(el)：骰桌貼齊這個 HTML 元素的位置和大小（el 可以動畫移動）；show(on)
//   arm(pid, look)：手上拿著自己的 2 顆骰子等你丟；拖出去放開、或點一下 → onFling()
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/geometries/RoundedBoxGeometry.js';
import { TABLE } from '../physics.js';
import { play } from '../audio.js';
import * as PX from '../ui/pixelart.js';

const K = 1 / 60, W = TABLE.W * K, H = TABLE.H * K, S = TABLE.R * 2 * K * .94;
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
// 材質順序 +x -x +y -y +z -z 上面放的點數（對面相加是 7）
const FACES = [3, 4, 1, 6, 2, 5];
// 讓點數 v 朝上的轉法
const UP = (() => { const q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), P = Math.PI / 2; return { 1: q(0, 0, 0), 6: q(Math.PI, 0, 0), 3: q(0, 0, P), 4: q(0, 0, -P), 2: q(-P, 0, 0), 5: q(P, 0, 0) }; })();
const Y = new THREE.Vector3(0, 1, 0);
const orient = (v, a, out = new THREE.Quaternion()) => out.setFromAxisAngle(Y, -a).multiply(UP[v] || UP[1]);
const px = x => (x - TABLE.W / 2) * K, pz = y => (y - TABLE.H / 2) * K;

function faceTex(v, look) {
  const c = PX.mkCanvas(64, 64), x = c.getContext('2d');
  x.fillStyle = look.fill || '#fff'; x.fillRect(0, 0, 64, 64);
  const g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  if (look.ring) { x.strokeStyle = look.ring; x.lineWidth = 7; x.strokeRect(5, 5, 54, 54); }
  x.fillStyle = look.pip || '#333';
  for (const [a, b] of PIPS[v]) { x.beginPath(); x.arc(32 + a * 15, 32 + b * 15, v === 1 ? 9 : 6.5, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export class Dice3D {
  constructor(world) {
    this.world = world; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, W / H, .1, 60);
    this.scene.add(new THREE.HemisphereLight('#cfd6ff', '#6a4a30', 1.5));
    const sun = new THREE.DirectionalLight('#ffd9a0', 2.6); sun.position.set(-4, 8, 3); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 4, bottom: -4, near: 1, far: 20 }); sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.001; this.scene.add(sun);
    this.table(); this.geo = new RoundedBoxGeometry(S, S, S, 3, S * .14);
    this.mats = new Map(); this.dice = new Map(); this.rest = []; this.look = {}; this.players = [];
    this.anim = null; this.hl = null; this.rollId = null; this.on = false; this.rect = null; this.W = W; this.H = H; this.hand = null; this.t = 0;
    this.offs = [world.addOverlay((r, dt) => this.render(r, dt)), world.addPicker({ hit: (ray, x, y) => this.hitHand(x, y), onDown: () => true, onDrag: e => this.dragHand(e), onDrop: e => this.dropHand(e), cursor: 'grab' })];
  }
  table() {
    const w = PX.woodTex(), t = (rx, ry) => { const q = new THREE.CanvasTexture(w); q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(rx, ry); q.magFilter = THREE.NearestFilter; q.colorSpace = THREE.SRGBColorSpace; return q; };
    const top = new THREE.Mesh(new THREE.BoxGeometry(W + .3, .3, H + .3), new THREE.MeshLambertMaterial({ map: t(5, 3), color: '#d9a874' })); top.position.y = -.15; top.receiveShadow = true; this.scene.add(top);
    const m = new THREE.MeshLambertMaterial({ map: t(6, .3), color: '#8a5a3a' });
    for (const [x, z, a, b] of [[0, H / 2 + .2, W + .8, .3], [0, -H / 2 - .2, W + .8, .3], [W / 2 + .2, 0, .3, H + .5], [-W / 2 - .2, 0, .3, H + .5]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(a, .5, b), m); r.position.set(x, .05, z); r.castShadow = r.receiveShadow = true; this.scene.add(r); }
  }
  matsOf(key) {
    const look = this.look[key] || {}, k = JSON.stringify(look); let m = this.mats.get(k);
    if (!m) { m = FACES.map(v => new THREE.MeshStandardMaterial({ map: faceTex(v, look), roughness: .35, metalness: 0 })); this.mats.set(k, m); }
    return m;
  }
  keyOf(id) { return id.includes(':') ? id.split(':')[0] : 'shared'; }
  die(id) {
    let d = this.dice.get(id); if (d) { return d; }
    d = new THREE.Mesh(this.geo, this.matsOf(this.keyOf(id))); d.castShadow = d.receiveShadow = true;
    d.halo = new THREE.Mesh(new THREE.RingGeometry(S * .72, S * .95, 28), new THREE.MeshBasicMaterial({ color: '#ffd760', transparent: true, opacity: .9, depthWrite: false })); d.halo.rotation.x = -Math.PI / 2; d.halo.visible = false;
    this.scene.add(d, d.halo); this.dice.set(id, d); return d;
  }
  resize() {}
  get animating() { return !!this.anim; }
  highlight(v) { this.hl = v; }
  anchor(el) { this.el = el; }
  show(on) { this.on = on; }
  set({ dice, look, players, rollId, animate }) {
    this.look = look; this.players = players; const rest = [];
    (dice.pos?.shared || []).forEach((d, i) => rest.push({ id: `s${i}`, ...d }));
    for (const pid in dice.pos?.own || {}) dice.pos.own[pid].forEach((d, k) => rest.push({ id: `${pid}:${k}`, ...d }));
    this.rest = rest; const ids = new Set(rest.map(d => d.id));
    for (const [id, d] of this.dice) if (!ids.has(id)) { this.scene.remove(d, d.halo); this.dice.delete(id); }
    for (const id of ids) this.die(id).material = this.matsOf(this.keyOf(id));
    if (animate && rollId !== this.rollId && dice.track) { this.anim = this.prep(dice); this.arm(null); play('roll'); }
    else if (!this.anim || rollId !== this.rollId) { this.anim = null; this.place(); }
    this.rollId = rollId;
  }
  // 把每顆骰子換面的時間找出來，兩次換面之間就是翻一面
  prep(dice) {
    const { ids, frames, dt } = dice.track, turns = ids.map((_, j) => { const out = []; frames.forEach((f, i) => { const d = f[j]; if (d && (!out.length || out[out.length - 1].v !== d[3])) out.push({ i, v: d[3] }); }); return out; });
    return { start: performance.now(), ids, frames, dt, turns, hits: (dice.hits || []).slice() };
  }
  place() { for (const d of this.rest) { const m = this.die(d.id); m.visible = true; m.position.set(px(d.x), S / 2, pz(d.y)); orient(d.v, d.a || 0, m.quaternion); m.v = d.v; } }
  step() {
    const an = this.anim, t = (performance.now() - an.start) / 1000;
    while (an.hits.length && an.hits[0] <= t) { an.hits.shift(); play('clack'); }
    const fi = t / an.dt, i0 = Math.max(0, Math.min(an.frames.length - 1, Math.floor(fi))), i1 = Math.min(an.frames.length - 1, i0 + 1), u = Math.min(1, Math.max(0, fi - i0));
    if (fi >= an.frames.length - 1) { this.anim = null; this.place(); this.onSettle?.(); return; }
    const qa = this.qa ||= new THREE.Quaternion(), qb = this.qb ||= new THREE.Quaternion();
    an.ids.forEach((id, j) => {
      const m = this.die(id), a = an.frames[i0][j], b = an.frames[i1][j] || a; m.v = null;
      if (!a) { m.visible = false; return; } m.visible = true;
      const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, ang = a[2] + (b[2] - a[2]) * u, sp = Math.min(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 9);
      const ts = an.turns[j]; let k = 0; while (k < ts.length - 1 && ts[k + 1].i <= fi) k++;
      const c = ts[k], n = ts[k + 1]; let up = 0;
      orient(c.v, ang, qa);
      if (n) { const s = Math.max(c.i, n.i - 10), w = Math.max(0, Math.min(1, (fi - s) / Math.max(1, n.i - s))); orient(n.v, ang, qb); qa.slerp(qb, w); up = Math.sin(w * Math.PI); }
      m.quaternion.copy(qa); m.position.set(px(x), S / 2 + up * (S * .22 + sp * .55), pz(y));
    });
  }
  // ---------- 手上的骰子 ----------
  arm(pid, look, seat = 0) {
    if (this.hand && this.hand.pid === pid) return;
    if (this.hand) { this.hand.ms.forEach(m => this.scene.remove(m)); this.hand = null; }
    if (!pid) return; if (look) this.look[pid] = look;
    const edge = [[0, H / 2 - .5], [0, -H / 2 + .5], [-W / 2 + .6, 0], [W / 2 - .6, 0]][seat % 4];
    this.hand = { pid, base: edge, at: [...edge], drag: null, ms: [0, 1].map(i => { const m = new THREE.Mesh(this.geo, this.matsOf(pid)); m.castShadow = true; m.i = i; this.scene.add(m); return m; }) };
  }
  local(cx, cy) { const r = this.rect; if (!r) return null; const ray = this.ray ||= new THREE.Raycaster(); ray.setFromCamera({ x: (cx - r.x) / r.w * 2 - 1, y: -((cy - r.y) / r.h * 2 - 1) }, this.cam); return ray.ray.intersectPlane(new THREE.Plane(Y, -.9), new THREE.Vector3()); }
  hitHand(cx, cy) { const h = this.hand; if (!h || !this.on || h.gone) return null; const p = this.local(cx, cy); return p && Math.hypot(p.x - h.at[0], p.z - h.at[1]) < 1.5 ? h : null; }
  dragHand(e) { const h = this.hand; if (!h) return; const p = this.local(e.clientX, e.clientY); if (!p) return; const now = performance.now(); h.drag = { x: p.x, z: p.z }; h.vel = h.lastP ? [(p.x - h.lastP[0]) / Math.max(8, now - h.lastP[2]), (p.z - h.lastP[1]) / Math.max(8, now - h.lastP[2])] : [0, 0]; h.lastP = [p.x, p.z, now]; }
  dropHand() { const h = this.hand; if (!h) return; h.drag = null; const v = h.vel || [0, 0], sp = Math.hypot(...v); h.fly = sp > .002 ? [v[0] / sp, v[1] / sp] : [-Math.sign(h.base[0]) || 0, -Math.sign(h.base[1]) || 0]; h.gone = performance.now(); play('roll'); this.onFling?.(); }
  render(r, dt) {
    if (!this.on || !this.el) return;
    const b = this.el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return;
    this.rect = { x: b.left, y: b.top, w: b.width, h: b.height }; this.t += dt;
    if (this.anim) this.step();
    for (const m of this.dice.values()) { const on = !this.anim && this.hl != null; m.halo.visible = on && m.v === this.hl && m.visible; m.halo.position.set(m.position.x, .012, m.position.z); const tgt = on && m.v === this.hl ? S / 2 + .18 + Math.sin(this.t * 6) * .05 : S / 2; if (!this.anim) m.position.y += (tgt - m.position.y) * Math.min(1, dt * 10); }
    const h = this.hand; if (h) { const g = h.gone ? (performance.now() - h.gone) / 260 : 0; const tx = h.drag ? h.drag.x : h.base[0], tz = h.drag ? h.drag.z : h.base[1]; if (!h.gone) { h.at[0] += (tx - h.at[0]) * Math.min(1, dt * 16); h.at[1] += (tz - h.at[1]) * Math.min(1, dt * 16); } h.ms.forEach((m, i) => { m.visible = g < 1; m.position.set(h.at[0] + (i - .5) * .75 + (g ? h.fly[0] * g * 3 : 0), 1 + Math.sin(this.t * 3 + i) * .08 - g * .5, h.at[1] + (g ? h.fly[1] * g * 3 : 0)); m.rotation.set(this.t * 1.1 + i + g * 6, this.t * .8 + i * 2, g * 4); }); }
    // 鏡頭：整張桌子剛好放進框裡
    const asp = b.width / b.height, c = this.cam, pitch = 1.08; c.aspect = asp; const tan = Math.tan(c.fov * Math.PI / 360), dist = Math.max((W + 1) / (2 * tan * asp), (H * Math.sin(pitch) + 1.1) / (2 * tan)) + 1.1;
    c.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const y = this.world.h - b.bottom; r.autoClear = false; r.setViewport(b.left, y, b.width, b.height); r.setScissor(b.left, y, b.width, b.height); r.setScissorTest(true); r.clearDepth(); r.render(this.scene, c); r.setScissorTest(false); r.setViewport(0, 0, this.world.w, this.world.h); r.autoClear = true;
  }
  // 桌上某個位置（骰桌座標）→ 介面邏輯像素，給名字標籤用
  tablePoint(x, y, h = 0) { if (!this.rect) return null; const v = (this.v ||= new THREE.Vector3()).set(px(x), h, pz(y)).project(this.cam), s = this.world.scale; return { x: (this.rect.x + (v.x + 1) / 2 * this.rect.w) / s, y: (this.rect.y + (1 - v.y) / 2 * this.rect.h) / s }; }
  dispose() { this.offs.forEach(f => f()); }
}
