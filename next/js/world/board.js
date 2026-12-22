// 棋盤：把遊戲狀態（每個人在第幾格、可以走到哪）畫到目前的地點上，點發光的格子就選那個點數。
import { play as sound } from '../audio.js';
import * as THREE from 'three';
import { buildPlace } from './places.js';
import { makeHero } from './actors.js';
import { puffTex, texOf } from './place-kit.js';
import { Px } from './tex.js';
import { arrowPx } from './tex-cards.js';

// 同一格站幾個人就怎麼排（x, z）
const SLOTS = { 1: [[0, .04]], 2: [[-.34, .04], [.34, .1]], 3: [[-.46, -.08], [.46, -.02], [0, .26]], 4: [[-.5, -.14], [.44, -.18], [-.3, .24], [.52, .22]] };
const ringPx = () => { const p = new Px(64, 64); p.each((x, y) => { const X = x - 31.5, Y = y - 31.5, d = Math.max(Math.abs(X), Math.abs(Y), (Math.abs(X) + Math.abs(Y)) * .735); if (d > 30 || d < 22.6) return null; const a = Math.atan2(Y, X), dash = Math.floor((a / 6.2832 + 1) * 16) % 2; if (d > 28) return dash ? 0xffd860 : null; if (d > 26) return 0xffe9a0; return d > 24.4 ? 0xffc23c : 0xb5641c; }); return p.bleed(); };

export class Board {
  // ov：放名牌和「3 點」標籤的 HTML 層（在 #app 裡，左上角對齊）
  constructor(world, ov, { onPick, onHero, onHoverTarget } = {}) {
    Object.assign(this, { world, ov, onPick, onHero, onHoverTarget });
    this.heroes = new Map(); this.labels = new Map(); this.targets = {}; this.free = false; this.freeT = new THREE.Vector3(); this.active = true;
    // 可以走的格子：金圈（貼地）、光柱、上下跳的箭頭
    this.uT = { value: 0 }; this.gOwn = [];
    const own = o => { this.gOwn.push(o); return o; };
    this.gRing = own(new THREE.PlaneGeometry(1.95, 1.95)); this.gRing.rotateX(-Math.PI / 2); this.gBeam = own(new THREE.CylinderGeometry(.74, .7, 3.4, 8, 1, true)); this.gBeam.rotateY(Math.PI / 8); this.gBeam.translate(0, 1.7, 0); this.gArrow = own(new THREE.PlaneGeometry(.75, .75));
    this.tgtMat = own(new THREE.MeshBasicMaterial({ map: texOf('tgt:ring', ringPx, { repeat: false }), color: new THREE.Color(1.7, 1.5, 1.2), transparent: true, alphaTest: .4, depthWrite: false, fog: false }));
    this.arrowMat = own(new THREE.MeshBasicMaterial({ map: texOf('tgt:arrow', arrowPx, { repeat: false }), alphaTest: .5, color: new THREE.Color(1.25, 1.2, 1.05), fog: false, depthTest: false, transparent: true }));
    this.beamMat = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: { uT: this.uT }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uT; varying vec2 vUv; void main(){ float y=floor(vUv.y*108.)/108.; float a=pow(1.-y,2.2); float s=step(.86,fract(vUv.x*8.+.5))*.5+step(.93,fract(y*6.-uT*.8+floor(vUv.x*16.)*.37))*.8; gl_FragColor=vec4(vec3(1.,.62,.16)*a*(.5+s*.5+.06*sin(uT*4.)),1.); }' }));
    this.puffs = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1)), own(new THREE.MeshBasicMaterial({ map: puffTex(), color: '#e2c7a0', transparent: true, depthWrite: false }))); m.visible = false; m.userData.t = 9; world.scene.add(m); return m; }); this.puffI = 0;
    this.tgtMeshes = []; this.tgtLabels = []; this.vv = new THREE.Vector3();
    this.offs = [world.addTicker((dt, t) => this.tick(dt, t)), world.addPicker({ hit: ray => this.hit(ray), onTap: x => this.tap(x), onHover: x => { this.hov = x?.sq ?? null; this.onHoverTarget?.(this.hov); } })];
    world.onDrag = (x, y, lx, ly) => { if (!this.active || !this.place) return; const a = world.groundAt(lx, ly, this.lookY || 0), b = world.groundAt(x, y, this.lookY || 0); if (!a || !b) return; if (!this.free) { this.freeT.set(world.cam.x, 0, world.cam.z + .7); this.setFree(true); } this.freeT.add(a.sub(b)); this.clampT(); Object.assign(world.cam, { x: this.freeT.x, z: this.freeT.z - .7 }); };
  }
  clampT() { const b = this.place.bounds; this.freeT.x = Math.max(b.x0, Math.min(b.x1, this.freeT.x)); this.freeT.z = Math.max(b.z0, Math.min(b.z1, this.freeT.z)); }
  // 介面上指著某顆骰子時，看一眼它會走到的格子（光圈變大、鏡頭往那邊偏一點）；null 取消
  focus(sq) { this.foc = sq != null && this.targets[sq] ? sq : null; }
  setFree(f) { this.free = f; this.onFree?.(f); }
  // 事件舞台演出時關掉棋盤（棋盤上的小人和標籤藏起來，鏡頭交給舞台）
  setActive(on) { this.active = on; this.ov.hidden = !on; this.place?.setBoardVisible(on); if (!on) this.puffs.forEach(m => { m.visible = false; }); for (const h of this.heroes.values()) h.actor.root.visible = on; this.tgtMeshes.forEach((m, i) => { m.visible = on && i < Object.keys(this.targets).length; }); }
  busy(pid) { const h = this.heroes.get(pid); return !!(h && (h.mv || h.queue.length || performance.now() - (h.landMs || 0) < 400)); }
  hit(ray) {
    if (!this.active || !this.place) return null;
    let best = null, bd = 1e9; const hitP = new THREE.Vector3();
    for (const k of Object.keys(this.targets)) { const s = this.place.squares[+k]; const b = new THREE.Box3(new THREE.Vector3(s.x - .85, s.y - .3, s.z - .8), new THREE.Vector3(s.x + .85, s.y + 1.5, s.z + .8)); if (ray.ray.intersectBox(b, hitP)) { const d = ray.ray.distanceToPoint(new THREE.Vector3(s.x, s.y + .4, s.z)); if (d < bd) { bd = d; best = k; } } }
    if (best != null) { this.hits ||= {}; return this.hits[`s${best}`] ||= { sq: +best }; }
    return null;
  }
  tap(x) { if (x.sq != null && this.targets[x.sq]) this.onPick?.(x.sq, this.targets[x.sq]); }
  // 這個人站在第 i 格時的位置：看同一格現在有幾個人
  slotPos(h, i) {
    const s = this.place.squares[Math.max(0, Math.min(this.place.squares.length - 1, i))], at = o => (o.queue.length ? o.queue[o.queue.length - 1] : o.mv ? o.mv.to : o.shown), mates = [...this.heroes.values()].filter(o => o === h || at(o) === i), n = Math.max(1, Math.min(4, mates.length)), k = SLOTS[n][Math.max(0, mates.indexOf(h)) % n];
    return new THREE.Vector3(s.x + k[0], s.y, s.z + k[1]);
  }
  puff(p, s = 1) { const m = this.puffs[this.puffI++ % this.puffs.length]; m.position.set(p.x + (Math.random() - .5) * .2, p.y + .08, p.z + .06); m.userData.t = 0; m.userData.s = s * (.8 + Math.random() * .5); m.visible = this.active; }

  // view：{ stopKey, locId, seed, path, players:[{pid,job,color,alt,name,pos,fainted,glow,me,turn}], targets:{格:[點數]}, ear, evOf }
  update(view) {
    if (view.stopKey !== this.stopKey) {
      this.stopKey = view.stopKey; this.place?.dispose(); this.place = buildPlace(this.world, view); this.setFree(false); this.place.setBoardVisible(this.active);
      for (const h of this.heroes.values()) { h.actor.dispose(); this.labels.get(h.pid)?.remove(); } this.heroes.clear(); this.labels.clear();
      this.jump = true; this.onPlace?.(this.place);
    }
    this.place.paintSquares(!!view.ear, view.evOf);
    view.players.forEach((p, i) => {
      const key = `${p.job}|${p.color}|${p.alt ? 1 : 0}`; let h = this.heroes.get(p.pid);
      if (h && h.key !== key) { h.actor.dispose(); this.heroes.delete(p.pid); h = null; }
      if (!h) { h = { pid: p.pid, key, actor: makeHero(this.world, p), shown: p.pos, queue: [], mv: null, landT: 9 }; this.world.scene.add(h.actor.root); h.actor.root.visible = this.active; this.heroes.set(p.pid, h); }
      h.seat = i; h.p = p;
      const last = h.queue.length ? h.queue[h.queue.length - 1] : h.mv ? h.mv.to : h.shown;
      if (p.pos !== last) { const dir = p.pos > last ? 1 : -1; for (let k = last + dir; dir > 0 ? k <= p.pos : k >= p.pos; k += dir) h.queue.push(k); if (h.queue.length > 10) { h.queue = []; h.mv = null; h.shown = p.pos; } if (p.me) this.setFree(false); }
      if (!h.mv && !h.queue.length && !h.placed) { h.actor.root.position.copy(this.slotPos(h, h.shown)); h.placed = true; }
      h.actor.setTint(p.glow ? '#ffd760' : null, .4);
      let el = this.labels.get(p.pid); if (!el) { el = document.createElement('span'); this.ov.append(el); this.labels.set(p.pid, el); }
      el.className = `b3-chip ${p.me ? 'me' : ''} ${p.turn ? 'turn' : ''}`; el.style.setProperty('--pc', p.color); el.textContent = view.short?.[p.pid] ?? p.name;
    });
    const seen = new Set(view.players.map(p => p.pid));
    for (const [pid, h] of this.heroes) if (!seen.has(pid)) { h.actor.dispose(); this.heroes.delete(pid); this.labels.get(pid)?.remove(); this.labels.delete(pid); }
    const myTurn = view.players.some(p => p.me && p.turn); if (myTurn && !this.myTurnWas) this.setFree(false); this.myTurnWas = myTurn;
    this.targets = view.targets || {};
    const keys = Object.keys(this.targets);
    while (this.tgtMeshes.length < keys.length) { const m = new THREE.Group(), ring = new THREE.Mesh(this.gRing, this.tgtMat), beam = new THREE.Mesh(this.gBeam, this.beamMat), arrow = new THREE.Mesh(this.gArrow, this.arrowMat); ring.renderOrder = 2; beam.renderOrder = 9; arrow.renderOrder = 10; m.add(ring, beam, arrow); m.userData = { ring, beam, arrow }; this.world.scene.add(m); this.tgtMeshes.push(m); const e = document.createElement('button'); e.className = 'b3-tgt'; e.addEventListener('click', () => this.tap({ sq: +e.dataset.i })); this.ov.append(e); this.tgtLabels.push(e); }
    this.tgtMeshes.forEach((m, i) => { m.visible = this.active && i < keys.length; const e = this.tgtLabels[i]; e.hidden = i >= keys.length; if (i < keys.length) { const s = this.place.squares[+keys[i]]; m.position.set(s.x, s.y + .03, s.z); m.userData.sq = +keys[i]; e.dataset.i = keys[i]; e.innerHTML = view.targetHtml ? view.targetHtml(+keys[i], this.targets[keys[i]]) : `${this.targets[keys[i]].join('/')} 點`; } });
  }
  tick(dt, t) {
    if (!this.place) return;
    const hs = [...this.heroes.values()], w = this.world;
    for (const h of hs) {
      const r = h.actor.root;
      if (!h.mv && h.queue.length) { const to = h.queue.shift(); h.mv = { from: r.position.clone(), to, t: 0 }; }
      if (h.mv) {
        const mv = h.mv, end = this.slotPos(h, mv.to), L = Math.hypot(end.x - mv.from.x, end.z - mv.from.z), dur = Math.max(.32, Math.min(.62, L / 5.4)); mv.t += dt / dur; const k = Math.min(1, mv.t), dx = end.x - mv.from.x;
        if (Math.abs(dx) > .05) h.actor.face(dx > 0 ? 'right' : 'left');
        if (h.actor.anim !== 'walk') h.actor.play('walk', { loop: true });
        r.position.x = mv.from.x + (end.x - mv.from.x) * k; r.position.z = mv.from.z + (end.z - mv.from.z) * k;
        // 腳踩在石板、橋、石階上
        const near = Math.min(k, 1 - k) * L < .75, gy = this.place.heightAt(r.position.x, r.position.z) + (near ? .1 : .02); r.position.y += (Math.max(gy, k > .8 ? end.y : gy) - r.position.y) * (1 - Math.exp(-dt * 22));
        h.stepT = (h.stepT || 0) + dt; if (h.stepT > .15) { h.stepT = 0; this.puff(r.position, .8); h.foot = !h.foot; if (h.foot && this.active) sound(near ? 'stone' : 'step', { vol: h.p.me ? 1 : .6 }); }
        if (mv.t >= 1) { h.shown = mv.to; h.mv = null; h.landMs = performance.now(); if (!h.queue.length) { h.actor.play(h.p.fainted ? 'down' : 'idle', { loop: true }); this.puff(r.position, 1.3); this.puff(r.position, 1.1); } }
      } else if (h.placed) { const e = this.slotPos(h, h.shown); r.position.lerp(e, 1 - Math.exp(-dt * 9)); } // 有人來就挪一下位置
      const el = this.labels.get(h.pid); if (el && this.active) { const p = w.project(this.vv.copy(r.position).setY(r.position.y + h.actor.height + .1)); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; }
    }
    this.uT.value = t; for (const m of this.puffs) { if (!m.visible) continue; const u = m.userData; u.t += dt * 2.1; if (u.t > 1) { m.visible = false; continue; } const q = u.s * (.22 + u.t * .4); m.scale.set(q, q, q); m.position.y += dt * .35; m.material.opacity = (1 - u.t) * .7; m.rotation.y = w.cam.yaw; }
    for (const m of this.tgtMeshes) { if (!m.visible) continue; const { ring, arrow, beam, sq } = m.userData, big = this.hov === sq || this.foc === sq ? 1.18 : 1, s = big * (1 + Math.round(Math.sin(t * 4.4) * 2) * .018); ring.scale.set(s, 1, s); beam.scale.set(big, big, big); arrow.position.y = 1.62 + Math.round(Math.abs(Math.sin(t * 3.6)) * 8) / 32; arrow.position.z = -.3; arrow.scale.setScalar(big * 1.05); arrow.rotation.y = w.cam.yaw; }
    if (!this.active) return;
    this.tgtLabels.forEach(e => { if (e.hidden) return; const s = this.place.squares[+e.dataset.i]; const p = w.project(this.vv.set(s.x, s.y + .1, s.z + .55)); e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,0)`; });
    const walker = hs.find(h => h.mv || h.queue.length); if (walker) this.lastW = walker;
    const lw = this.lastW && performance.now() - (this.lastW.landMs || 0) < 900 ? this.lastW : null;
    const tg = walker || lw || hs.find(h => h.p.turn) || hs.find(h => h.p.me) || hs[0];
    const at = this.free ? this.freeT : tg ? tg.actor.root.position : this.freeT, B = this.place.boardCam; let x = at.x, z = at.z, dist = B.dist;
    // 輪到自己選：鏡頭退開一點，讓自己和每個能走的格子都在畫面裡
    const keys = Object.keys(this.targets), S = w.safe, effW = Math.max(.35, 1 - (S.left + S.right) * w.scale / w.w), aspect = w.w / w.h * effW, tan = 2 * Math.tan(B.fov * Math.PI / 360), effH = Math.max(.3, 1 - (S.top + S.bottom) * w.scale / w.h); dist = Math.max(dist, Math.min(22, 4.5 / (tan * effH)));
    if (!this.free && !walker && keys.length && tg) { const mine = hs.find(h => h.p.me) || tg, q = keys.map(k => this.place.squares[+k]).concat([mine.actor.root.position]), x0 = Math.min(...q.map(p => p.x)), x1 = Math.max(...q.map(p => p.x)); x = (x0 + x1) / 2; z = q.reduce((a, p) => a + p.z, 0) / q.length; dist = Math.max(dist, Math.min(30, (x1 - x0 + 3.2) / (tan * aspect))); const f = this.foc != null && this.place.squares[this.foc]; if (f) { x += (f.x - x) * .3; z += (f.z - z) * .3; } } else if (!this.free && walker) x += tg.actor.dir === -1 ? -.8 : .8;
    this.lookY = this.lookY == null || this.jump ? this.place.heightAt(at.x, at.z) : this.lookY + (this.place.heightAt(at.x, at.z) - this.lookY) * (1 - Math.exp(-dt * 3));
    w.setCam({ ...B, dist, x, y: this.lookY + .55, z: z - .7 }, { instant: this.jump, k: this.free ? 12 : 2.8 }); this.jump = false;
  }
  dispose() { this.offs.forEach(f => f()); this.world.onDrag = null; this.place?.dispose(); for (const h of this.heroes.values()) h.actor.dispose(); this.tgtMeshes.forEach(m => m.removeFromParent()); this.puffs.forEach(m => m.removeFromParent()); this.gOwn.forEach(o => o.dispose()); this.ov.innerHTML = ''; }
}
