// 棋盤：把遊戲狀態（每個人在第幾格、可以走到哪）畫到目前的地點上，點發光的格子就選那個點數。
import * as THREE from 'three';
import { buildPlace } from './places.js';
import { makeHero } from './actors.js';

const SLOT = [[-.26, -.16], [.26, -.16], [-.26, .2], [.26, .2]];

export class Board {
  // ov：放名牌和「3 點」標籤的 HTML 層（在 #app 裡，左上角對齊）
  constructor(world, ov, { onPick, onHero, onHoverTarget } = {}) {
    Object.assign(this, { world, ov, onPick, onHero, onHoverTarget });
    this.heroes = new Map(); this.labels = new Map(); this.targets = {}; this.free = false; this.freeT = new THREE.Vector3(); this.active = true;
    this.tgtMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.6, .6), transparent: true, opacity: .7, depthWrite: false });
    this.tgtMeshes = []; this.tgtLabels = []; this.vv = new THREE.Vector3();
    this.offs = [world.addTicker((dt, t) => this.tick(dt, t)), world.addPicker({ hit: ray => this.hit(ray), onTap: x => this.tap(x), onHover: x => this.onHoverTarget?.(x?.sq ?? null) })];
    world.onDrag = (x, y, lx, ly) => { if (!this.active || !this.place) return; const a = world.groundAt(lx, ly), b = world.groundAt(x, y); if (!a || !b) return; if (!this.free) { this.freeT.set(world.cam.x, 0, world.cam.z); this.setFree(true); } this.freeT.add(a.sub(b)); this.clampT(); Object.assign(world.cam, { x: this.freeT.x, z: this.freeT.z }); };
  }
  clampT() { const b = this.place.bounds; this.freeT.x = Math.max(b.x0, Math.min(b.x1, this.freeT.x)); this.freeT.z = Math.max(b.z0, Math.min(b.z1, this.freeT.z)); }
  setFree(f) { this.free = f; this.onFree?.(f); }
  // 事件舞台演出時關掉棋盤（棋盤上的小人和標籤藏起來，鏡頭交給舞台）
  setActive(on) { this.active = on; this.ov.hidden = !on; for (const h of this.heroes.values()) h.actor.root.visible = on; this.tgtMeshes.forEach((m, i) => { m.visible = on && i < Object.keys(this.targets).length; }); }
  busy(pid) { const h = this.heroes.get(pid); return !!(h && (h.mv || h.queue.length || performance.now() - (h.landMs || 0) < 400)); }
  hit(ray) {
    if (!this.active || !this.place) return null;
    for (const k of Object.keys(this.targets)) { const s = this.place.squares[+k]; const b = new THREE.Box3(new THREE.Vector3(s.x - .75, s.y - .3, s.z - .75), new THREE.Vector3(s.x + .75, s.y + .9, s.z + .75)); if (ray.ray.intersectsBox(b)) { this.hits ||= {}; return this.hits[`s${k}`] ||= { sq: +k }; } }
    return null;
  }
  tap(x) { if (x.sq != null && this.targets[x.sq]) this.onPick?.(x.sq, this.targets[x.sq]); }
  slotPos(h, i) { const s = this.place.squares[Math.max(0, Math.min(this.place.squares.length - 1, i))], k = SLOT[h.seat % 4]; return new THREE.Vector3(s.x + k[0], s.y, s.z + k[1]); }

  // view：{ stopKey, locId, seed, path, players:[{pid,job,color,alt,name,pos,fainted,glow,me,turn}], targets:{格:[點數]}, ear, evOf }
  update(view) {
    if (view.stopKey !== this.stopKey) {
      this.stopKey = view.stopKey; this.place?.dispose(); this.place = buildPlace(this.world, view); this.setFree(false);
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
      if (!h.mv && !h.queue.length) h.actor.root.position.copy(this.slotPos(h, h.shown));
      h.actor.setTint(p.glow ? '#ffd760' : null, .4);
      let el = this.labels.get(p.pid); if (!el) { el = document.createElement('span'); this.ov.append(el); this.labels.set(p.pid, el); }
      el.className = `b3-chip ${p.me ? 'me' : ''} ${p.turn ? 'turn' : ''}`; el.style.setProperty('--pc', p.color); el.textContent = p.name;
    });
    const seen = new Set(view.players.map(p => p.pid));
    for (const [pid, h] of this.heroes) if (!seen.has(pid)) { h.actor.dispose(); this.heroes.delete(pid); this.labels.get(pid)?.remove(); this.labels.delete(pid); }
    const myTurn = view.players.some(p => p.me && p.turn); if (myTurn && !this.myTurnWas) this.setFree(false); this.myTurnWas = myTurn;
    this.targets = view.targets || {};
    const keys = Object.keys(this.targets);
    while (this.tgtMeshes.length < keys.length) { const m = new THREE.Mesh(new THREE.RingGeometry(.48, .62, 4, 1), this.tgtMat); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; this.world.scene.add(m); this.tgtMeshes.push(m); const e = document.createElement('button'); e.className = 'b3-tgt'; e.addEventListener('click', () => this.tap({ sq: +e.dataset.i })); this.ov.append(e); this.tgtLabels.push(e); }
    this.tgtMeshes.forEach((m, i) => { m.visible = this.active && i < keys.length; const e = this.tgtLabels[i]; e.hidden = i >= keys.length; if (i < keys.length) { const s = this.place.squares[+keys[i]]; m.position.set(s.x, s.y + .02, s.z); e.dataset.i = keys[i]; e.innerHTML = view.targetHtml ? view.targetHtml(+keys[i], this.targets[keys[i]]) : `${this.targets[keys[i]].join('/')} 點`; } });
  }
  tick(dt, t) {
    if (!this.place) return;
    const hs = [...this.heroes.values()], w = this.world;
    for (const h of hs) {
      const r = h.actor.root;
      if (!h.mv && h.queue.length) h.mv = { from: r.position.clone(), to: h.queue.shift(), t: 0 };
      if (h.mv) {
        const mv = h.mv; mv.t += dt / .34; const end = this.slotPos(h, mv.to), k = Math.min(1, mv.t), dx = end.x - mv.from.x;
        if (Math.abs(dx) > .05) h.actor.face(dx > 0 ? 'right' : 'left');
        if (h.actor.anim !== 'walk') h.actor.play('walk', { loop: true });
        r.position.lerpVectors(mv.from, end, k); r.position.y += Math.sin(k * Math.PI) * .3;
        if (mv.t >= 1) { h.shown = mv.to; h.mv = null; h.landMs = performance.now(); if (!h.queue.length) h.actor.play(h.p.fainted ? 'down' : 'idle', { loop: true }); }
      }
      const el = this.labels.get(h.pid); if (el && this.active) { const p = w.project(this.vv.copy(r.position).setY(r.position.y + h.actor.height + .1)); el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; }
    }
    this.tgtMat.opacity = .45 + Math.sin(t * 5) * .3;
    if (!this.active) return;
    this.tgtLabels.forEach(e => { if (e.hidden) return; const s = this.place.squares[+e.dataset.i]; const p = w.project(this.vv.set(s.x, s.y + .1, s.z + .55)); e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,0)`; });
    const walker = hs.find(h => h.mv || h.queue.length); if (walker) this.lastW = walker;
    const lw = this.lastW && performance.now() - (this.lastW.landMs || 0) < 900 ? this.lastW : null;
    const tg = walker || lw || hs.find(h => h.p.turn) || hs.find(h => h.p.me) || hs[0];
    const at = this.free ? this.freeT : tg ? tg.actor.root.position : this.freeT;
    w.setCam({ ...this.place.boardCam, x: at.x, y: .4, z: at.z }, { instant: this.jump, k: 2.5 }); this.jump = false;
  }
  dispose() { this.offs.forEach(f => f()); this.world.onDrag = null; this.place?.dispose(); for (const h of this.heroes.values()) h.actor.dispose(); this.tgtMeshes.forEach(m => m.removeFromParent()); this.ov.innerHTML = ''; }
}
