// 舞台：一個事件用一個 Stage。演員、道具、特效都掛在 S.g 底下，座標是「離舞台記號多遠」（x 往右、y 往上、z 往鏡頭）。
// 時間由 tick() 推進：可以慢動作（S.k）、可以跳過（S.skipping）；舞台收掉之後，還沒演完的腳本就停在原地，不會再動任何東西。
import * as THREE from 'three';
import { makeHero, makeNpc, makeMonster, makeProp, stageTime } from '../actors.js';
import { FX } from '../vfx.js';
import { play as sound } from '../../audio.js';
import { crisp } from '../world.js';

export const ease = { lin: k => k, out: k => 1 - (1 - k) ** 3, in: k => k ** 2.4, io: k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2), back: k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, bounce: k => { const n = 7.56, d = 2.75; return k < 1 / d ? n * k * k : k < 2 / d ? n * (k -= 1.5 / d) * k + .75 : k < 2.5 / d ? n * (k -= 2.25 / d) * k + .9375 : n * (k -= 2.625 / d) * k + .984; } };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
// 隊伍站位：左邊，前後錯開（靠鏡頭的人往左）
const SLOTS = { 1: [[-2.3, .15]], 2: [[-1.9, -.35], [-2.95, .5]], 3: [[-1.6, -.65], [-2.55, 0], [-3.5, .65]], 4: [[-1.4, -.85], [-2.3, -.3], [-3.2, .25], [-4.1, .8]] };
// 小人（平均身高）佔畫面多高：照《歧路旅人》的戰鬥距離；手機稍微大一點。腳本裡 cam({zoom}) 的推拉只用三成，不會又貼到臉上
const SHARE = .158, SHARE_S = .182, ZOOM = .3;
const MARK = 1.35; // 頭上的符號（！？…）放大一點，退遠了也看得清楚
const NEVER = new Promise(() => {});

export class Stage {
  constructor(world, board, markId) {
    this.world = world; this.board = board; this.markId = markId; this.g = new THREE.Group(); world.scene.add(this.g); this.fx = new FX(world, this.g);
    this.avgH = 1.6; this.actors = []; this.extra = []; this.loops = []; this.tasks = []; this.k = 1; this.t = 0; this.heroes = []; this.camOff = {}; this.camK = 5; this.dead = false; this.ends = []; this.follow();
    this.off = world.addTicker(dt => this.tick(dt));
  }
  // 舞台記號每次都重新讀，因為地點可能整個重蓋
  get mark() { const M = this.board.place?.marks || {}; return M[this.markId] || M.plaza || M.battle || Object.values(M)[0] || { pos: [0, 0, 0], cam: {} }; }
  follow() { const m = this.mark, yaw = m.cam?.yaw || 0; this.g.position.set(m.pos[0], m.pos[1], m.pos[2]); this.g.rotation.y = yaw; }
  tick(rdt) {
    if (this.dead) return; this.follow(); this.k = 1; if (this.holdT > 0) { this.holdT -= rdt; this.k = .03; } else if (this.slowT > 0) { this.slowT -= rdt; this.k = this.slowK; } stageTime.k = this.k; const dt = rdt * this.k; this.t += dt; if (!this.skipping) this.step(dt);
    for (const l of this.loops) l(dt, this.t);
    this.fx.tick(this.skipping ? .5 : rdt * Math.max(.45, this.k)); this.applyCam();
  }
  step(dt) {
    const L = this.tasks; this.tasks = [];
    for (const q of L) { if (this.dead) return; q.t += dt; const k = q.d > 0 ? Math.min(1, q.t / q.d) : 1; q.f?.(q.e ? q.e(k) : k, k); if (k >= 1) q.r(); else this.tasks.push(q); }
  }
  // 快轉：不等畫面，一步一步馬上做完（每步之間讓腳本接著往下走）
  pump() { if (!this.skipping || this.dead) return; this.step(8); setTimeout(() => this.pump(), 0); }
  // ---------- 時間 ----------
  tween(d, f, e = ease.lin) { if (this.dead) return NEVER; return new Promise(r => this.tasks.push({ t: 0, d, f, e, r })); }
  wait(d) { return this.tween(d); }
  loop(f) { this.loops.push(f); return () => { this.loops = this.loops.filter(x => x !== f); }; }
  // 每隔 a～b 秒做一次小動作，讓等待的時候也有生命
  every(a, b, f) { let n = rand(a, b); return this.loop(dt => { n -= dt; if (n < 0) { n = rand(a, b); f(); } }); }
  stop(s = .07) { if (!this.skipping) { this.holdT = s; } } // 打中的瞬間停一下
  slow(k = .3, ms = 420) { if (!this.skipping) { this.slowK = k; this.slowT = ms / 1000; } }
  sfx(n, o) { if (!this.skipping && !this.dead) for (const k of [].concat(n)) sound(k, o); } // 可以一次放好幾個
  // ---------- 演員 ----------
  add(a, x = 0, y = 0, z = 0, face) { if (this.dead) { a.dispose(); return a; } a.stage = true; a.auto = false; crisp(a); a.root.position.set(this.offX(x), y, z); if (face) a.face(face); this.g.add(a.root); this.actors.push(a); a.S = this; return a; }
  hero(cfg) { return makeHero(this.world, cfg); }
  npc(id, x, z, face = 'left') { return this.add(makeNpc(this.world, id), x, 0, z, face); }
  mon(id, x, z, face = 'left') { return this.add(makeMonster(this.world, id), x, 0, z, face); }
  prop(n, x = 0, y = 0, z = 0) { return this.add(makeProp(this.world, n), x, y, z); }
  drop(a) { a.dispose(); this.actors = this.actors.filter(x => x !== a); }
  atEnd(f) { this.ends.push(f); } // 舞台收掉時要還原的東西（例如穀倉的門）
  own(o) { this.extra.push(o); this.g.add(o); return o; }
  // 畫面左右邊緣在哪（舞台座標）：上場、退場都從這外面開始
  get edge() { const c = this.world.cam; return Math.tan(c.fov * Math.PI / 360) * c.dist * (this.world.w / this.world.h) + 1; }
  // 腳本寫的 ±5.5 以外代表「畫面外」，換算成真的看不到的地方
  offX(x) { const a = Math.abs(x), e = Math.max(6, this.edge); return a < this.out ? x : Math.sign(x) * (e + (a - 5.5) * .7); }
  get out() { return this.mark.cut ? 11 : 5.5; } // 商店比較寬，人本來就站得比較開
  slots(n) { return SLOTS[Math.max(1, Math.min(4, n))]; }
  // 走／跑到某個位置
  go(a, x, z, { v = 3.2, anim = 'run', d, e = ease.lin, face = true, end = 'idle', y } = {}) {
    const p = a.root.position, x0 = p.x, z0 = p.z, y0 = p.y, y1 = y ?? y0; if (Math.abs(x) >= this.out) { const X = this.offX(x), k = Math.min(1.8, Math.abs(X - x0) / Math.max(.5, Math.abs(x - x0))); if (d == null) v *= k; x = X; } else if (d == null && Math.abs(x0) > this.edge - 1.2) v *= 1.6; const L = Math.hypot(x - x0, z - z0); if (L < .02 && y == null) return this.wait(.01);
    if (face && Math.abs(x - x0) > .1) a.face(x > x0 ? 'right' : 'left'); if (anim) a.play(anim, { loop: true, speed: anim === 'run' ? v / 3.4 : v / 1.6 }); let n = 0;
    return this.tween(d ?? L / v, k => { p.set(x0 + (x - x0) * k, y0 + (y1 - y0) * k, z0 + (z - z0) * k); if (anim === 'run' && ++n % 9 === 0) { if (n % 18 === 0) this.sfx('step', { vol: .7 }); this.fx.burst({ x: p.x, y: p.y, z: p.z }, 'dust', 1, { size: .7 }); } }, e).then(() => { if (end) a.play(end); });
  }
  // 拋物線：h 高度、spin 轉幾圈
  arc(a, x, z, { h = 1, d = .5, spin = 0, y = 0, anim = 'jump', e = ease.lin } = {}) { x = this.offX(x); const p = a.root.position, x0 = p.x, y0 = p.y, z0 = p.z, r0 = a.rot; if (anim) a.play(anim, { hold: true, loop: anim === 'fly' }); return this.tween(d, (k, raw) => { p.set(x0 + (x - x0) * k, y0 + (y - y0) * k, z0 + (z - z0) * k); a.hop = Math.sin(raw * Math.PI) * h; a.rot = r0 + spin * Math.PI * 2 * raw; }, e).then(() => { a.hop = 0; a.rot = 0; }); }
  hop(a, h = .35, d = .26, n = 1) { if (h >= .14) this.sfx('hop', { vol: Math.min(1, h * 2.6) }); return this.tween(d * n, k => { a.hop = Math.abs(Math.sin(k * n * Math.PI)) * h; }).then(() => { a.hop = 0; }); }
  shakeA(a, amp = .05, d = .3) { const m = a.pivot.position; return this.tween(d, k => { m.x = Math.sin(k * d * 70) * amp * (1 - k * .5); }).then(() => { m.x = 0; }); }
  squash(a, s = .25, d = .22) { return this.tween(d, k => { const q = Math.sin(k * Math.PI) * s; a.sy = 1 - q; a.sx = 1 + q * .7; }).then(() => { a.sx = a.sy = 1; }); }
  // 頭上的符號：ex q sweat heart note star anger dots ok idea；life 0 = 一直掛著
  bubble(a, n, life = 1.1, { dx = 0, up = .08 } = {}) {
    if (this.dead) return null; a.bub?.end(); up += .05; if (n === 'ex') this.sfx('ex'); const b = this.prop(`b_${n}`); b.noShadow = true; b.u.uRim.value = 0; b.mat.emissiveIntensity = 1.1; let t = 0, off; const v = new THREE.Vector3();
    const end = () => { off(); if (!b.dead) this.drop(b); if (a.bub === o) a.bub = null; }, o = { end, b };
    off = this.loop(dt => { t += dt; if (a.dead || (life && t > life)) { end(); return; } const p = a.root.position, k = Math.min(1, t / .16), out = life ? Math.min(1, (life - t) / .1) : 1; v.set(p.x + dx, p.y + a.hop + (a.anim === 'down' || a.anim === 'prone' ? .5 : (a.height * 1.02 + (a.hat || 0)) * a.root.scale.y) + up + (n === 'note' ? Math.sin(t * 6) * .05 : 0), p.z + .06); b.root.position.copy(v); b.sx = b.sy = MARK * ease.back(k) * Math.max(.05, out); });
    a.bub = o; return o;
  }
  // 頭上轉圈的星星（一直到舞台收掉或 end()）
  dizzy(a, n = 3) { this.sfx('stars'); let t = 0; const st = Array.from({ length: n }, () => { const s = this.prop('b_star'); s.noShadow = true; s.sx = s.sy = .85; s.mat.emissiveIntensity = 1; return s; }); const off = this.loop(dt => { t += dt; const p = a.root.position, y = p.y + a.hop + (a.anim === 'down' || a.anim === 'prone' ? .42 : (a.anim === 'sit' ? a.height * .8 : a.anim === 'beaten' ? a.height * .74 : a.height + .05 + (a.hat || 0)) * a.root.scale.y); st.forEach((s, i) => { const q = t * 4.5 + i / n * 6.28; s.root.position.set(p.x + Math.cos(q) * .42, y + Math.sin(q * 2) * .02, p.z + Math.sin(q) * .16 + .02); }); }); return () => { off(); st.forEach(q => { if (!q.dead) this.drop(q); }); }; }
  // 拿在頭上的東西
  carry(a, item, { up = .1, dx = 0 } = {}) { item.noShadow = true; const l = this.loop(() => { if (item.dead) { l(); return; } const p = a.root.position; item.root.position.set(p.x + dx, p.y + a.hop + a.height + (a.hat || 0) + up, p.z + .04); }); return l; }
  // ---------- 鏡頭 ----------
  cam(o = {}, k = 5) { this.camOff = o; this.camK = k; }
  // 距離由身高算（SHARE）；介面的面板開著時（下面蓋掉四成），空白的下緣剛好在最前面那個人的腳下
  applyCam(instant) {
    const m = this.mark, c = m.cam || {}, o = this.camOff, W = this.world, yaw = c.yaw || 0, cs = Math.cos(yaw), sn = Math.sin(yaw), fov = c.fov || 26, tan = Math.tan(fov * Math.PI / 360), s = W.safe, eff = Math.max(.3, 1 - (s.top + s.bottom) * W.scale / W.h), z = 1 + ((o.zoom || 1) - 1) * ZOOM;
    if (this.heroes.length) this.avgH = this.heroes.reduce((a, h) => a + h.a.height, 0) / this.heroes.length;
    let dist = W.distFor(this.avgH, this.share || (W.small ? SHARE_S : SHARE), fov) * z, dx = (o.x || 0) * .7 - (m.cut ? 0 : .35), dz = o.z || 0, y = c.y ?? 1.7;
    const need = 9.4 / (2 * tan * (W.w / W.h)); if (dist < need && !m.cut) dist = need; // 太窄的畫面：左右兩邊的人都要在畫面裡
    if (eff < .62 && !m.cut) y = Math.min(y + .1, dist * tan * eff - .62);
    W.setCam({ ...c, x: m.pos[0] + dx * cs + dz * sn, z: m.pos[2] - dx * sn + dz * cs, y: m.pos[1] + y + (o.y || 0) * .5, dist, pitch: (c.pitch ?? .2) + (o.pitch || 0), yaw: yaw + (o.yaw || 0) * .6, foc: o.foc || c.foc || 3.4, fof: o.foc ? o.foc * 1.3 : c.fof || 4.4, fr: c.fr || 11 }, { instant: !!instant, k: this.skipping ? 30 : this.camK });
  }
  shake(a) { if (!this.skipping) this.world.shake(a); }
  flash(c, a) { if (!this.skipping) this.world.flash(c, a); }
  setSkip(on) { const was = this.skipping; this.skipping = on; this.fx.mute = on; if (on) { this.holdT = this.slowT = 0; if (!was) this.pump(); } }
  // 某個人頭頂在畫面上的位置（介面放「大成功！」用）
  headPos(a) { const v = a.head(); return this.world.project(v); }
  dispose() { if (this.dead) return; this.dead = true; stageTime.k = 1; this.off(); this.ends.forEach(f => f()); this.actors.forEach(a => a.dispose()); this.actors = []; this.fx.dispose(); this.extra.forEach(o => { o.removeFromParent(); o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); }); this.extra = []; this.g.removeFromParent(); this.tasks = []; this.loops = []; }
}
// 地上的一灘（泥巴、水、陰影）：像素圓，貼著地面
export function puddle(S, x, z, rx, rz, cols = ['#3a2620', '#5c4030', '#7a5840', '#a08060']) {
  const w = 96, h = 40, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i + .5) / w * 2 - 1, v = (j + .5) / h * 2 - 1, n = Math.sin(i * .37) * .05 + Math.sin(i * .9 + j * .5) * .03, r = Math.hypot(u, v) + n; if (r > .96) continue; const s = Math.sin(i * .21 + j * .8) + Math.sin(i * .09 - j * .35); g.fillStyle = r > .86 ? cols[0] : r > .74 && v < 0 ? cols[0] : s > 1.25 ? cols[3] : s > .1 ? cols[2] : cols[1]; g.fillRect(i, j, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; m.position.set(x, .03, z); return S.own(m);
}
// 繩子：兩端是會動的點，中間會垂
export function rope(S, f, { col = '#c89a5c', n = 22, w = .07 } = {}) {
  const g = new THREE.BoxGeometry(1, w, w), m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#3a2410' }), n); m.castShadow = true; m.frustumCulled = false; const o = new THREE.Object3D(), a = new THREE.Color(col), b = new THREE.Color('#8a5c34'); for (let i = 0; i < n; i++) m.setColorAt(i, i % 2 ? a : b);
  S.loop((dt, t) => { const [p, q, sag] = f(t); const at = k => [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k - Math.sin(k * Math.PI) * sag, p.z + (q.z - p.z) * k]; for (let i = 0; i < n; i++) { const u = at(i / n), v = at((i + 1) / n), L = Math.hypot(v[0] - u[0], v[1] - u[1]); o.position.set((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2); o.rotation.z = Math.atan2(v[1] - u[1], v[0] - u[0]); o.scale.set(L * 1.02, 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
  return S.own(m);
}
