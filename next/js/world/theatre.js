// 事件舞台：把一個事件演出來。介面每次更新都會呼叫 sync()，這裡自己比對 ev.stage 有沒有變。
//   sync(g, ev, { heroOf(pid) → {job,color,alt,name}, myPid })；ev 是 null 就收掉舞台、回到棋盤
//   ready(ev)：結果的演出播完了沒（介面等它是 true 才秀結果文字；最多等 4.5 秒）
//   onGood(i)：點到貨架上第 i 樣商品；setGoods([{id,kind,sold}])：商店現在擺什麼
import { makeHero, makeNpc, makeMonster } from './actors.js';

const MARK = { boar: 'battle', scout: 'battle', riddle: 'plaza', wedding: 'plaza', rabbit: 'field', tug: 'field', merchant: 'stall', haunted: 'barn', well: 'well', wallet: 'field', granny: 'plaza' };

export class Theatre {
  constructor(world, board) { this.world = world; this.board = board; this.cur = null; this.actors = []; }
  sync(g, ev, ctx) {
    if (!ev) { if (this.cur) this.leave(); return; }
    if (this.cur?.id !== ev.id) this.enter(ev, ctx);
    if (this.cur.stage !== ev.stage) { this.cur.stage = ev.stage; if (ev.stage === 'result') this.resultAt = performance.now(); }
  }
  enter(ev, ctx) {
    this.clear(); this.cur = { id: ev.id, stage: null };
    const marks = this.board.place.marks, m = ev.kind === 'shop' ? marks.shop : marks[MARK[ev.defId]] || marks.battle; this.mark = m;
    this.board.setActive(false);
    ev.parts.forEach((pt, i) => { const a = makeHero(this.world, ctx.heroOf(pt.pid)); a.root.position.set(m.pos[0] - 2.4 + i * .9, m.pos[1], m.pos[2] + (i % 2) * .6); a.face('right'); this.add(a); });
    if (ev.kind !== 'shop') { const x = ['boar', 'scout'].includes(ev.defId) ? makeMonster(this.world, ev.defId) : makeNpc(this.world, ev.defId); x.root.position.set(m.pos[0] + 2, m.pos[1], m.pos[2]); x.face('left'); this.add(x); }
    this.world.setCam({ x: m.pos[0], z: m.pos[2], ...m.cam, y: m.pos[1] + (m.cam.y || .9) }, { k: 4 });
  }
  add(a) { this.world.scene.add(a.root); this.actors.push(a); return a; }
  clear() { this.actors.forEach(a => a.dispose()); this.actors = []; }
  leave() { this.clear(); this.cur = null; this.board.setActive(true); }
  ready(ev) { return ev.stage !== 'result' || performance.now() - (this.resultAt || 0) > 900; }
  setGoods() {}
  dispose() { this.clear(); }
}
