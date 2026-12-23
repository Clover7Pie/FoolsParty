// 劇情用的對話框：名牌＋立繪（隊友）或像素特寫（村民），字一個一個出來。
// 點一下（或 Enter、空白鍵）：字還沒出完就先出完，出完了才換下一句；右上角永遠有「跳過」。不會自己往下走。
import { h, esc } from '../util.js';
import { play } from '../audio.js';
import { icon } from './icons.js';
import { SHEETS } from '../world/sprites/data.js';
import { loadSheet, storyHead } from '../world/actors.js';

const REST = { '，': 110, '、': 80, '。': 190, '！': 170, '？': 170, '…': 90, '：': 110 };

// 村民的特寫：把像素小人的上半身放大
export function pixelFace(id, W = 40) {
  const c = document.createElement('canvas'); c.width = W; c.height = W; const s = SHEETS[id], f = s && (s.a.blink_d ? s.a.idle_d : s.a.idle_r || Object.values(s.a)[0])?.[1];
  if (f) loadSheet(s.file).then(im => { if (!im) return; const [x, y, w, hh] = f, k = c.getContext('2d'); k.imageSmoothingEnabled = false; const sh = Math.min(hh, W - 3); k.drawImage(im, x, y, w, sh, Math.round((W - w) / 2), W - sh, w, sh); });
  return c;
}

// 一行放不下就在最靠近中間的標點換行，不會剩兩三個字掉到第二行
export function breakLine(s, max = 30) {
  if (s.includes('\n') || [...s].length <= max) return s; const c = [...s], mid = c.length / 2; let best = 0;
  for (let i = 4; i < c.length - 3; i++) if ('，。！？…：'.includes(c[i]) && !'」』…。！？'.includes(c[i + 1]) && i + 1 <= max && c.length - i - 1 <= max) { const w = Math.abs(i + 1 - mid) - ('。！？…'.includes(c[i]) ? 5 : 0); if (!best || w < best[1]) best = [i + 1, w]; }
  return best ? `${c.slice(0, best[0]).join('')}\n${c.slice(best[0]).join('')}` : s;
}

export class Talk {
  constructor(root, { onSkip, skipLabel = '跳過' } = {}) {
    this.onSkip = onSkip; this.dead = false;
    this.el = h(`<div class="flow talk hit"><div class="bar-t"></div><div class="bar-b"></div>
      <div class="dlg pan"><div class="ev-pt"></div><div class="dlg-f"></div><div class="dlg-n fr"></div><p class="dlg-t"></p><span class="dlg-more">${icon('next')}</span></div>
      <button type="button" class="btn dlg-skip" data-skip="1">${skipLabel}${icon('next')}</button></div>`);
    this.q = s => this.el.querySelector(s); root.append(this.el);
    this.el.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('[data-skip]')) { play('click'); this.skip(); } else this.tap(); });
  }
  // 說一句。who：{ name, img }（立繪）或 { name, npc }（像素特寫）；沒有 who 就是旁白。回傳 'next' 或 'skip'
  say(who, text) {
    if (this.dead) return Promise.resolve('skip'); clearTimeout(this.timer);
    const d = this.q('.dlg'), n = this.q('.dlg-n'), t = this.q('.dlg-t'), key = who ? who.img || who.npc : '';
    d.classList.add('show'); d.classList.toggle('narr', !who); d.classList.toggle('npc', !!who?.npc); n.hidden = !who; if (who) { n.textContent = who.name; n.style.setProperty('--pc', who.color || 'transparent'); }
    if (this.key !== key) { this.key = key; this.q('.ev-pt').innerHTML = who?.img ? `<img src="${who.img}" alt="" style="--bw2:250px;--by:-84px">` : ''; this.q('.dlg-f').replaceChildren(...(who?.npc ? [storyHead(who.npc) || pixelFace(who.npc)] : [])); }
    // 整句先排好版（還沒出來的字是透明的），字出來時才不會換行跳動
    t.innerHTML = breakLine(text).split('\n').map(l => `<span class="ln">${[...l].map(c => `<i>${esc(c)}</i>`).join('')}</span>`).join(''); this.is = [...t.querySelectorAll('i')]; this.at = 0; this.typing = true; this.el.classList.remove('ready');
    const step = () => { if (this.dead || !this.typing) return; const i = this.is[this.at++]; if (!i) { this.finish(); return; } i.className = 'on'; if (this.at % 3 === 1 && !REST[i.textContent]) play('type'); this.timer = setTimeout(step, 30 + (REST[i.textContent] || 0)); }; step();
    return new Promise(r => { this.res = r; });
  }
  finish() { this.typing = false; clearTimeout(this.timer); this.is?.forEach(i => { i.className = 'on'; }); this.el.classList.add('ready'); }
  tap() { if (this.dead) return; if (this.typing) { this.finish(); return; } if (this.res) { play('click'); const r = this.res; this.res = null; r('next'); } }
  skip() { if (this.dead) return; this.dead = true; clearTimeout(this.timer); const r = this.res; this.res = null; r?.('skip'); this.onSkip?.(); }
  // 鍵盤；處理掉了就回傳 true
  key_(e) { if (this.dead) return false; if (e.key === 'Escape') { this.skip(); return true; } if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { this.tap(); return true; } return false; }
  hide() { this.q('.dlg').classList.remove('show'); }
  remove() { this.dead = true; clearTimeout(this.timer); const r = this.res; this.res = null; r?.('skip'); this.el.classList.add('off'); setTimeout(() => this.el.remove(), 260); }
}
