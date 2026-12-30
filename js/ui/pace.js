// 電腦隊友的節奏：只有電腦在動的時候可以快轉（按「快轉」或 Enter，或在選單把速度調成「快」）。
// 遊戲規則裡的計時只管電腦和純動畫（輪到玩家的事都沒有限時），單人時把 session.offset 往前推就是快轉，往後拉就是暫停。
// 有任何事等我決定的時候一律不動；連線時大家共用時間，只能跳過演出。
import { pendingFor } from '../engine.js';
import { store } from '../util.js';

const SHOW = 1900, SHOW_FAST = 900; // 電腦隊友的結果至少秀多久

export class Pace {
  constructor(v) { this.v = v; this.last = 0; this.shown = null; this.ff = null; }
  get solo() { return this.v.s.role === 'solo'; }
  get fast() { return store.get('aiSpeed') === 'fast'; }
  // 現在只有電腦在忙嗎？在忙什麼（key 變了就是換一件事）；要等我、或骰子還在滾就是 null
  job(g) {
    const v = this.v, me = v.s.myPid; if (!g || !this.solo || v.win || v.trayUp || v.jUp || v.moving || v.modalOn && g.phase !== 'vote') return null;
    if (pendingFor(g, me).some(x => !['grow', 'levelUp'].includes(x.type))) return null;
    const ev = v.featured(g); if (ev) { const mine = ev.parts.some(x => x.pid === me); return mine && !['potion', 'adjust', 'shop'].includes(ev.stage) ? null : { key: `e${ev.id}`, ev, mine }; }
    if (g.phase === 'pick' && g.pick && g.pick.idx < g.pick.order.length) return { key: `p${g.dice?.id}.${g.pick.idx}` };
    return g.phase === 'vote' ? { key: 'v' } : null;
  }
  can(g) { return !!this.v.waitingShow || !!this.job(g)?.ev; }
  // 點一下：演出先跳到底；只有電腦的事件一路快轉到看得到結果，已經看到結果就換下一件
  hurry() {
    const v = this.v, g = v.g; if (v.win) return; const j = this.job(g); v.skipAt = performance.now(); v.theatre.skip?.();
    if (v.waitingShow) { v.update(); return; } if (!j) return;
    if (j.ev?.stage === 'result' && (!j.ev.results || v.resOk.has(j.ev.id))) this.jump(g); else this.ff = j.key; // 結果至少要看得到一眼
  }
  // 跳到下一個計時：把時鐘往前推到最近的那一個
  jump(g) {
    const s = this.v.s, now = s.now(), ts = [...g.events.filter(e => ['reveal', 'jroll', 'result'].includes(e.stage)).map(e => e.stageEnd), ...Object.values(g.ai || {})].filter(t => t > now), t = Math.min(...ts);
    if (Number.isFinite(t)) s.offset += Math.ceil(t - now) + 1; s.tick?.();
  }
  tick(now) {
    const v = this.v, g = v.g, raw = Math.min(4000, now - (this.last || now)), dt = Math.min(200, raw); this.last = now; /* 停時鐘要用真正過了多久，慢的手機才不會漏 */ if (!this.solo || !g || document.hidden) return;
    if (v.win) { v.s.offset = v.win.off - Date.now(); this.ff = this.shown = null; return; } // 我在店外看商品：時鐘停住，等我看完
    // 事件的主人還在走：翻牌可以先跑，但不會跑到下一步（不然人還沒到，骰子就先丟了）
    if (v.popHold != null) { const e = g.events.find(x => x.id === v.popHold); if (e && !(e.stage === 'reveal' && e.stageEnd - v.now() > 420)) v.s.offset -= raw; return; }
    const j = this.job(g); if (this.ff && j?.key !== this.ff) this.ff = null; if (!j) { this.shown = null; return; }
    const ev = j.ev;
    // 結果：演出、大標題、字幕都看得到才往下走（原本時間一到就換，常常還沒演完就沒了）
    if (ev && ev.stage === 'result' && ev.results) {
      if (v.view?.id !== ev.id) { v.s.offset -= raw; return; } // 人還在走，等他走到再演
      if (!v.resOk.has(ev.id)) { v.s.offset -= raw; this.shown = null; if (this.ff) { v.skipAt = now; v.theatre.skip?.(); } if (this.fast && now - (v.resSt.get(ev.id)?.t || now) > 1500 && !(v.skipAt > v.resSt.get(ev.id).t)) { v.skipAt = now; v.theatre.skip?.(); } return; }
      if (this.shown?.id !== ev.id) this.shown = { id: ev.id, t: now }; if (now - this.shown.t < (this.fast ? SHOW_FAST : SHOW)) v.s.offset -= raw; else this.jump(g); return;
    }
    if (this.ff) { v.skipAt = now; v.theatre.skip?.(); this.jump(g); return; } if (this.fast) v.s.offset += dt * 2;
  }
}
