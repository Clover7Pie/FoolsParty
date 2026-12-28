// 受傷、賠錢、昏倒、賺錢的「感覺」：數字從頭像飛出來、頭像抖一下閃紅光、金幣一枚一枚掉、昏倒的人整塊變灰。
//   遊戲一結算數字就已經改了，但畫面還在演；所以先把舊的數字扣住（held），等演到被打的那一下才放開。
//   放開的時機：舞台通知 theatre.onHurt(pid)、大標題掉下來、或結果板出來，看哪個先到。
//   shown(p)：名牌現在該顯示的 { hp, mp, coins, fainted }；sync(g, ev)：每次更新先叫；tick(now)：每一格，金幣數字慢慢跑
import { P } from '../engine.js';
import { play } from '../audio.js';
import { icon } from './icons.js';
import { gotTier } from './events.js';

const calm = () => matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const keep = p => ({ hp: p.hp, mp: p.mp, coins: p.coins, fainted: !!p.fainted });

export class Feel {
  constructor(v) { this.v = v; this.held = new Map(); this.done = null; this.gold = new Map(); this.was = new Map(); this.lossAt = 0; }
  shown(p) { return this.held.get(p.pid)?.old || keep(p); }
  plate(pid) { return this.v.el(`.plate[data-peek="${pid}"]`); }
  sync(g, ev) {
    const res = g.events.filter(e => e.stage === 'result' && e.results && e.kind !== 'shop');
    if (!this.done) { this.done = new Set(res.map(e => e.id)); return; } // 剛進畫面：已經出來的結果不重演
    for (const e of res) if (!this.done.has(e.id)) {
      this.done.add(e.id);
      for (const r of e.results) { const d = r.delta, p = P(g, r.pid); if (!d || !p || !(d.hp || d.mp || d.coins || d.faint)) continue;
        this.held.set(r.pid, { eid: e.id, d, tier: gotTier(r), stop: g.stopNo, old: { hp: p.hp - d.hp, mp: p.mp - d.mp, coins: p.coins - d.coins, fainted: p.fainted && !d.faint } }); }
    }
    for (const [pid, h] of this.held) { const e = g.events.find(x => x.id === h.eid), seen = e && ev?.id === h.eid && ev.stage === 'result' && ['ban', 'panel'].includes(this.v.resPhase(ev)), away = !e || g.stopNo !== h.stop || (this.v.featured(g)?.id !== h.eid) || (this.v.isHidden(g, e)); if (seen || away) this.hit(pid); }
    // 事件以外的變化：買東西、到終點拿到的金幣、花掉的魔力（小小的數字就好）
    for (const p of g.players) {
      const s = this.shown(p), w = this.was.get(p.pid); this.was.set(p.pid, { ...s, stop: g.stopNo, lv: p.lv });
      if (!w || w.stop !== g.stopNo || w.quiet) continue; const up = w.fainted && !s.fainted; // 昏倒的人站起來：回多少體力、付多少錢
      if (up && s.hp > w.hp) { this.fly(p.pid, 'hp', s.hp - w.hp, 'pos', 1); play('potion', { vol: p.pid === this.v.s.myPid ? 1 : .5 }); } if (s.coins !== w.coins) { this.fly(p.pid, 'coin', s.coins - w.coins, up ? 'neg' : 'sm'); if (up) this.spill(this.plate(p.pid), w.coins - s.coins); } if (s.mp < w.mp && w.lv === p.lv) this.fly(p.pid, 'mp', s.mp - w.mp, 'sm');
    }
  }
  release(eid) { for (const [pid, h] of this.held) if (h.eid === eid) this.hit(pid); }
  // 演到被打（或拿到獎勵）的那一下
  hit(pid) {
    const h = this.held.get(pid); if (!h) return; this.held.delete(pid); const g = this.v.g, p = g && P(g, pid), el = this.plate(pid); if (!p || !el) return;
    const d = h.d, me = pid === this.v.s.myPid, bad = d.hp < 0 || d.mp < 0 || d.coins < 0 || d.faint, big = d.faint || h.tier === 'bigFail', vol = me ? 1 : .55;
    this.was.set(pid, { ...keep(p), stop: g.stopNo, lv: p.lv }); let i = 0;
    const base = d.coins + (d.faintCoins || 0), lost = Math.max(0, -base) + (d.faintCoins || 0), won = Math.max(0, base); // 一邊拿獎金一邊昏倒掉錢：分開飛
    for (const [k, n] of [['hp', d.hp], ['coin', -lost], ['mp', d.mp]]) if (n < 0) this.fly(pid, k, n, big ? 'neg xl' : 'neg', i++);
    for (const [k, n] of [['coin', won], ['hp', d.hp], ['mp', d.mp]]) if (n > 0) this.fly(pid, k, n, 'pos', i++);
    if (lost) this.spill(el, lost);
    if (bad) {
      this.lossAt = performance.now();
      this.flash(el, big); if (me) this.edge(big);
      play(big ? 'heavy' : d.hp < 0 ? 'hit' : 'thud', { vol }); if (lost) play('coins', { vol, delay: .16 }); if (d.faint) { play('slide_down', { vol, delay: .12 }); play('faint', { vol, delay: .5 }); }
    } else if (d.coins > 0) play('coin', { vol: vol * .8 });
    if (!this.v.inUp) this.v.update();
  }
  fly(pid, kind, n, cls, i = 0) {
    const el = this.plate(pid); if (!el || !n) return; const e = document.createElement('span'); e.className = `fl ${n < 0 ? 'neg' : 'pos'} ${cls} k-${kind}`; e.style.setProperty('--i', i); e.innerHTML = `${icon(kind)}<b>${n < 0 ? '−' : '+'}${Math.abs(n)}</b>`; el.append(e); setTimeout(() => e.remove(), 2300 + i * 200);
  }
  flash(el, big) {
    const r = document.createElement('i'); r.className = `pl-red ${big ? 'xl' : ''}`; el.append(r); setTimeout(() => r.remove(), 900); if (calm()) return;
    const a = big ? 9 : 5, f = [0, -1, 1, -.8, .7, -.5, .35, -.15, 0].map((k, i) => ({ translate: `${(k * a).toFixed(1)}px ${(i % 2 ? -1 : 1) * Math.abs(k) * a * .3}px` })); el.animate(f, { duration: big ? 620 : 420, easing: 'linear' });
  }
  // 被魔王軍嚇到：頭像抖、畫面邊緣發紫
  scare(pid) { const el = this.plate(pid); if (!el) return; this.flash(el, false); const e = document.createElement('i'); e.className = 'redv vio'; this.v.game.append(e); setTimeout(() => e.remove(), 1300); }
  edge(big) { const e = document.createElement('i'); e.className = `redv ${big ? 'xl' : ''}`; this.v.game.append(e); setTimeout(() => e.remove(), 1000); }
  // 金幣從口袋掉出來
  spill(el, n) {
    if (calm()) return; const g = el.querySelector('.pl-g'), x = g.offsetLeft + 6, y = g.offsetTop + 4;
    for (let i = 0; i < Math.min(7, n + 1); i++) { const c = document.createElement('i'); c.className = 'coin-d'; c.innerHTML = icon('coin'); c.style.left = `${x}px`; c.style.top = `${y}px`; el.append(c); const vx = (Math.random() - .35) * 70, up = 14 + Math.random() * 18, an = c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${vx * .4}px,${-up}px) rotate(140deg)`, opacity: 1, offset: .3, easing: 'cubic-bezier(.5,0,1,.6)' }, { transform: `translate(${vx}px,120px) rotate(520deg)`, opacity: 0 }], { duration: 850 + Math.random() * 300, delay: i * 55, fill: 'both', easing: 'ease-out' }); an.onfinish = () => c.remove(); setTimeout(() => c.remove(), 1900); }
  }
  tick(now) {
    const g = this.v.g; if (!g) return;
    for (const p of g.players) { const b = this.plate(p.pid)?.querySelector('.pl-g b'); if (!b) continue; const to = this.shown(p).coins; let q = this.gold.get(p.pid);
      if (!q) this.gold.set(p.pid, q = { at: to, from: to, to, t: 0 }); if (q.to !== to) Object.assign(q, { from: q.at, to, t: now, d: Math.min(900, 260 + Math.abs(to - q.at) * 90) });
      if (q.at !== q.to) { const k = Math.min(1, (now - q.t) / q.d); q.at = k >= 1 ? q.to : Math.round(q.from + (q.to - q.from) * k); } const s = String(q.at), m = q.at === q.to ? '' : q.to < q.from ? 'dn' : 'gu'; if (b.textContent !== s) b.textContent = s; if (b.className !== m) b.className = m; }
  }
}
