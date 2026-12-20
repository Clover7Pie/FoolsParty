// 分頁框：字太多時不捲動，改成「上一頁／下一頁」。
// 內容分成幾段（section），每段是一串區塊（HTML 字串）。放不下的區塊會換到下一頁。
// 要玩家選的按鈕也當成區塊放在那段的最後，所以會出現在文字最下方。
// gate：這段有你還沒做的決定時，翻不到後面的段落。
//
// fit: 'fixed' → 外框高度固定（事件彈窗、訊息框），內容照外框高度分頁。
//      'auto'  → 外框高度跟著內容，但最多 maxH（中間跳出的卡片）。

const DWELL = 2500; // 停在最後一頁超過這麼久，有新內容就自動翻過去

export class Pager {
  constructor(el, { fit = 'fixed', maxH = 560, compact = false } = {}) {
    this.el = el;
    this.fit = fit;
    this.maxH = maxH;
    el.classList.add('pager', fit === 'fixed' ? 'pg-fixed' : 'pg-auto');
    if (compact) el.classList.add('pg-compact');
    el.innerHTML = `<div class="pg-body pg-page"></div><div class="pg-measure pg-page" aria-hidden="true"></div>
      <div class="pg-nav"><button class="small pg-prev" data-pg="prev" title="上一頁">${compact ? '▲' : '◀ 上一頁'}</button><span class="pg-num"></span><span class="pg-hint"></span><button class="small pg-next" data-pg="next" title="下一頁">${compact ? '▼' : '下一頁 ▶'}</button></div>`;
    this.body = el.querySelector('.pg-body');
    this.measure = el.querySelector('.pg-measure');
    this.nav = el.querySelector('.pg-nav');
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
      if (e.target.closest('.pg-body') && !e.target.closest('button, input, select, label, a, [data-copy], .nametag')) this.go(1);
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
      let i = this.pages.findIndex(p => p.sec === old.sec && p.k === Math.min(old.k, this.countOf(old.sec) - 1));
      if (i < 0) i = Math.min(this.idx, this.pages.length - 1);
      this.idx = Math.max(0, i);
      // 停在最後一頁一陣子了，後面又多了新的段落：自動翻過去
      const firstNew = this.pages.findIndex((p, j) => j > this.idx && p.sec !== old.sec && p.k === 0);
      if (wasAtEnd && firstNew > 0 && Date.now() - this.at > DWELL && !this.blocked(this.idx)) this.jump(firstNew);
    }
    this.render();
  }

  countOf(sec) { return this.pages.filter(p => p.sec === sec).length; }

  paginate(sections) {
    const w = this.body.clientWidth;
    const hgt = this.fit === 'fixed' ? this.body.clientHeight : this.maxH;
    const pages = [];
    // 還看不到（被藏起來）就先全部放一頁，等看得到再重排
    this.dirty = !w || !hgt;
    for (const s of sections) {
      const blocks = s.blocks.filter(Boolean);
      if (this.dirty) { pages.push({ sec: s.id, k: 0, html: blocks.join(''), gate: s.gate, last: true }); continue; }
      const m = this.measure;
      m.style.width = `${w}px`; m.style.height = `${hgt}px`;
      m.innerHTML = '';
      let cur = [];
      const out = [];
      for (const b of blocks) {
        m.insertAdjacentHTML('beforeend', b);
        if (m.scrollHeight > hgt + 1 && cur.length) { out.push(cur); cur = [b]; m.innerHTML = b; } else cur.push(b);
      }
      if (cur.length) out.push(cur);
      m.innerHTML = '';
      out.forEach((p, k) => pages.push({ sec: s.id, k, html: p.join(''), gate: s.gate, last: k === out.length - 1 }));
    }
    return pages;
  }

  // 這一頁是有你還沒做決定的段落的最後一頁：不能往後翻
  blocked(i) { const p = this.pages[i]; return !!(p && p.gate && p.last); }

  jump(i) { this.idx = i; this.at = Date.now(); this.seen = Math.max(this.seen, i); }

  go(d) {
    const i = this.idx + d;
    if (i < 0 || i >= this.pages.length) return;
    if (d > 0 && this.blocked(this.idx)) return;
    this.jump(i);
    this.render();
  }

  // 程式要求翻到某一段（例如輪到你選擇時）
  goTo(sec) { const i = this.pages.findIndex(p => p.sec === sec); if (i >= 0 && i !== this.idx) { this.jump(i); this.render(); } }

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
    this.nav.querySelector('.pg-hint').textContent = blocked && this.idx < n - 1 ? '先在上面選好' : later ? '下一頁有要你選的 ▶' : '';
  }

  // 外框大小變了（視窗縮放）就重排
  relayout() { this.dirty = true; const k = this.key; const s = this.sections; this.sig = ''; this.update(k, s); }
}
