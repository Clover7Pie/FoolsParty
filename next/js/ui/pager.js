// 分頁框：字太多時不捲動，改成「上一頁／下一頁」。
// 內容分成幾段（section），每段是一串區塊（HTML 字串）。放不下的區塊會換到下一頁。
// 要玩家選的按鈕也當成區塊放在那段的最後，所以會出現在文字最下方。
// gate：這段有你還沒做的決定時，翻不到後面的段落。
//
// fit: 'fixed' → 外框高度固定（事件彈窗、訊息框），內容照外框高度分頁。
//      'auto'  → 外框高度跟著內容，但最多 maxH（中間跳出的卡片）。

import { icon } from './icons.js';

// tail：一段最後只有按鈕（或「等誰…」）的區塊，不會自己佔一頁（v0.13.2）
const isTail = html => /^<div class="[^"]*\btail\b/.test(html);
const TAIL_GROW = 60; // 高度跟著內容的卡片，為了收尾按鈕最多可以再長高多少

// 把「劇情＋每個人的變化」那塊從第 n 個人後面切成兩塊（-1：只切下最後一個人）
function splitRows(html, n) {
  if (!html.startsWith('<div class="er-grp')) return null;
  const t = document.createElement('div');
  t.innerHTML = html;
  const a = t.firstElementChild, rows = [...a.children].filter(x => x.classList.contains('er-c-row'));
  const at = n < 0 ? rows.length + n : n;
  if (at < 1 || at >= rows.length) return null;
  const b = a.cloneNode(false);
  b.append(...rows.slice(at));
  return [a.outerHTML, b.outerHTML];
}

const DWELL = 2500; // 停在最後一頁超過這麼久，有新內容就自動翻過去

export class Pager {
  constructor(el, { fit = 'fixed', maxH = 560, compact = false } = {}) {
    this.el = el;
    this.fit = fit;
    this.maxH = maxH;
    el.classList.add('pager', fit === 'fixed' ? 'pg-fixed' : 'pg-auto');
    if (compact) el.classList.add('pg-compact');
    el.innerHTML = `<div class="pg-body pg-page"></div><div class="pg-measure pg-page" aria-hidden="true"></div>
      <div class="pg-nav"><button type="button" class="pg-btn pg-prev" data-pg="prev" aria-label="上一頁">${icon('next')}</button><span class="pg-num"></span><button type="button" class="pg-btn pg-next" data-pg="next" aria-label="下一頁">${icon('next')}</button><span class="pg-hint"></span></div>`;
    this.body = el.querySelector('.pg-body');
    this.measure = el.querySelector('.pg-measure');
    this.nav = el.querySelector('.pg-nav');
    // 框的大小一變（打開、變寬、轉向）就重新量；一開始還看不到的，看得到時也會在這裡重排
    this.ro = window.ResizeObserver && new ResizeObserver(() => { const w = this.body.clientWidth, hh = this.body.clientHeight; if (this.key != null && w && (this.dirty || w !== this.mw || (this.fit === 'fixed' && hh !== this.mh))) this.relayout(); });
    this.ro?.observe(this.body);
    this.key = null;
    this.sections = [];
    this.pages = [];
    this.idx = 0;
    this.seen = 0; // 看過的最後一頁
    this.at = 0; // 到目前這頁的時間
    this.sig = '';
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-pg]');
      if (b) { e.stopPropagation(); this.go(b.dataset.pg === 'next' ? 1 : -1); return; }
      // 點文字區（不是按鈕）也會翻到下一頁
      if (e.target.closest('.pg-body') && !e.target.closest('button, input, select, label, a, [data-copy], .nametag') && this.pages.length > 1) this.go(1);
    });
  }

  // key 變了（例如換了一個事件）就從第一頁開始
  update(key, sections) {
    sections = sections.filter(s => s.blocks.some(Boolean));
    const sig = JSON.stringify([key, sections]);
    const sameKey = key === this.key;
    if (sameKey && sig === this.sig && !this.dirty) return;
    const old = this.pages[this.idx];
    const wasAtEnd = this.pages.length > 0 && this.idx === this.pages.length - 1;
    this.sig = sig;
    this.sections = sections;
    this.pages = this.paginate(sections);
    if (!sameKey) {
      this.key = key; this.idx = 0; this.seen = 0; this.at = Date.now();
    } else if (old) {
      // 留在同一段的同一頁
      // 以這頁最後一段為準（一頁有好幾段時，最後一段才是剛在看的）
      const tail = old.parts[old.parts.length - 1];
      let i = this.pages.findIndex(p => this.has(p, tail.sec, tail.k));
      if (i < 0) i = this.pages.findIndex(p => this.has(p, tail.sec));
      if (i < 0) i = Math.min(this.idx, this.pages.length - 1);
      // 前面的內容變短，原本看的段落跑到前面的頁：不往回翻。有要你選的就翻到那頁，不然留在原本的頁數
      if (i < this.idx) {
        const gi = this.pages.findIndex(p => p.gate);
        i = gi >= 0 ? gi : Math.min(this.idx, this.pages.length - 1);
      }
      // 正在選的那頁重排後往後移（例如算式變成兩行）：跟著按鈕走
      if (old.gate && !this.pages[i]?.gate) {
        const gi = this.pages.findIndex(p => p.gate && this.has(p, tail.sec));
        if (gi >= 0) i = gi;
      }
      this.idx = Math.max(0, i);
      // 停在最後一頁一陣子了，後面又多了新的段落：自動翻過去
      const oldSecs = new Set(old.parts.map(q => q.sec));
      const firstNew = this.pages.findIndex((p, j) => j > this.idx && p.parts.some(q => q.k === 0 && !oldSecs.has(q.sec)));
      if (wasAtEnd && firstNew > 0 && Date.now() - this.at > DWELL && !this.blocked(this.idx)) this.jump(firstNew);
    }
    this.render();
  }

  // v0.8.0：放得下的段落會擠在同一頁（以前每一段都硬換頁，很多頁只有一兩行）。
  // 有你還沒做的決定（gate）的段落結束後一定換頁，後面的東西等你選完才看得到。
  paginate(sections) {
    const w = this.body.clientWidth;
    const hgt = this.fit === 'fixed' ? this.body.clientHeight : this.maxH;
    const pages = []; this.mw = w; this.mh = this.body.clientHeight;
    // 還看不到（被藏起來）就先全部放一頁，等看得到再重排
    this.dirty = !w || !hgt;
    if (this.dirty) {
      for (const s of sections) pages.push({ sec: s.id, k: 0, parts: [{ sec: s.id, k: 0 }], html: s.blocks.filter(Boolean).join(''), gate: !!s.gate });
      return pages;
    }
    const m = this.measure;
    m.style.width = `${w}px`; m.style.height = `${hgt}px`;
    m.innerHTML = '';
    // cur：這頁的區塊 [{ s: 段落, html }]；side：放到這頁右上角的收尾按鈕
    let cur = [], side = '';
    const draw = (list, sd) => { m.innerHTML = (sd ? `<div class="pg-side">${sd}</div>` : '') + list.map(x => x.html).join(''); return m.scrollHeight; };
    const isHead = x => /^<div class="sec-t"/.test(x.html);
    const flush = (gate = false) => {
      if (cur.length) {
        const parts = [];
        for (const x of cur) if (parts[parts.length - 1]?.sec !== x.s.id) parts.push({ sec: x.s.id, k: pages.filter(p => p.parts.some(q => q.sec === x.s.id)).length });
        pages.push({ sec: parts[0].sec, k: parts[0].k, parts, html: (side ? `<div class="pg-side">${side}</div>` : '') + cur.map(x => x.html).join(''), gate });
      }
      cur = []; side = ''; m.innerHTML = '';
    };
    for (const s of sections) {
      const bs = s.blocks.filter(Boolean);
      for (let i = 0; i < bs.length; i++) {
        const b = bs[i];
        m.insertAdjacentHTML('beforeend', b);
        const over = m.scrollHeight - hgt - 1;
        const it = { s, html: b };
        if (over <= 0) { cur.push(it); continue; }
        if (cur.length && isTail(b)) {
          // 卡片的高度跟著內容：長高一點就放得下
          if (this.fit === 'auto' && over <= TAIL_GROW) { cur.push(it); continue; }
          // 外框高度固定：放到這頁的右上角（就是它自己一頁時的位置），字會繞開它
          if (this.fit === 'fixed' && !side && draw(cur, b) <= hgt + 1) { side = b; continue; }
          // 還是放不下：把這頁最後一塊內容（連同它的小標題）一起帶到下一頁，按鈕旁邊一定有內容
          let n = cur.length - 1;
          if (n > 0 && isHead(cur[n - 1])) n--;
          if (n > 0 && draw([...cur.slice(n), it]) <= hgt + 1) {
            const carry = cur.slice(n);
            cur = cur.slice(0, n); flush();
            cur = [...carry, it]; draw(cur);
            continue;
          }
          // 整頁就是一大塊：把它的最後一個人帶過去
          const two = splitRows(cur[cur.length - 1].html, -1);
          if (two) {
            const cs = cur.pop().s;
            cur.push({ s: cs, html: two[0] }); flush();
            cur = [{ s: cs, html: two[1] }, it]; draw(cur);
            continue;
          }
        }
        // 小標題不留在頁尾：跟著下一塊一起換頁
        const last = cur.length - 1;
        const head = last >= 0 && cur[last].s === s && isHead(cur[last]) ? cur.pop() : null;
        flush();
        if (head) cur = [head];
        if (draw([...cur, it]) <= hgt + 1) { cur.push(it); continue; }
        // 自己一頁也放不下（很多人、每人好幾行）：照人拆開，剩下的接在後面
        let two = null;
        for (let n = 1, t; (t = splitRows(b, n)); n++) { if (draw([...cur, { html: t[0] }]) > hgt + 1) break; two = t; }
        if (two) { cur.push({ s, html: two[0] }); bs.splice(i + 1, 0, two[1]); } else cur.push(it);
        draw(cur);
      }
      // brk：這段結束後換頁（技能手冊一頁一類）
      if ((s.gate || s.brk) && bs.length) flush(!!s.gate);
    }
    flush();
    return pages;
  }

  countOf(sec) { return this.pages.filter(p => p.parts.some(q => q.sec === sec)).length; }
  has(p, sec, k) { return !!p && p.parts.some(q => q.sec === sec && (k === undefined || q.k === k)); }

  // 這一頁是有你還沒做決定的段落的最後一頁：不能往後翻
  blocked(i) { const p = this.pages[i]; return !!(p && p.gate); }

  jump(i) { this.idx = i; this.at = Date.now(); this.seen = Math.max(this.seen, i); }

  go(d) {
    const i = this.idx + d;
    if (i < 0 || i >= this.pages.length) return;
    if (d > 0 && this.blocked(this.idx)) return;
    this.jump(i);
    this.render();
  }

  // 程式要求翻到某一段（例如輪到你選擇時）
  goTo(sec) { const i = this.pages.findIndex(p => this.has(p, sec, 0)); if (i >= 0 && i !== this.idx) { this.jump(i); this.render(); } }

  render() {
    const p = this.pages[this.idx];
    const html = p ? p.html : '';
    if (this.body.innerHTML !== html && this.bodyHtml !== html) { this.body.innerHTML = html; this.bodyHtml = html; }
    const n = this.pages.length;
    const many = n > 1;
    this.el.classList.toggle('pg-many', many);
    this.nav.querySelector('.pg-num').textContent = many ? `${this.idx + 1} / ${n}` : '';
    const prev = this.nav.querySelector('.pg-prev'), next = this.nav.querySelector('.pg-next');
    prev.disabled = this.idx <= 0;
    const blocked = this.blocked(this.idx);
    next.disabled = this.idx >= n - 1 || blocked;
    next.classList.toggle('pulse', !blocked && this.idx < n - 1 && this.idx >= this.seen);
    // 後面的頁有要你選的：提醒往下翻
    const later = this.pages.some((q, j) => j > this.idx && q.gate);
    this.nav.querySelector('.pg-hint').textContent = blocked && this.idx < n - 1 ? '先在上面選好' : later ? '下一頁有要你選的' : '';
    this.onPage?.(this.idx, n);
  }

  // 外框大小變了（視窗縮放）就重排
  relayout() { this.dirty = true; const k = this.key; const s = this.sections; this.sig = ''; this.update(k, s); }
}
