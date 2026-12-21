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
    const pages = [];
    // 還看不到（被藏起來）就先全部放一頁，等看得到再重排
    this.dirty = !w || !hgt;
    if (this.dirty) {
      for (const s of sections) pages.push({ sec: s.id, k: 0, parts: [{ sec: s.id, k: 0 }], html: s.blocks.filter(Boolean).join(''), gate: !!s.gate });
      return pages;
    }
    const m = this.measure;
    m.style.width = `${w}px`; m.style.height = `${hgt}px`;
    m.innerHTML = '';
    let cur = [], parts = [], gate = false;
    const flush = () => {
      if (cur.length) pages.push({ sec: parts[0].sec, k: parts[0].k, parts, html: cur.join(''), gate });
      cur = []; parts = []; gate = false; m.innerHTML = '';
    };
    for (const s of sections) {
      let k = 0, started = false, at = 0; // at：這段在這頁的第一塊是 cur 的第幾個
      for (const b of s.blocks.filter(Boolean)) {
        m.insertAdjacentHTML('beforeend', b);
        if (m.scrollHeight > hgt + 1 && cur.length) {
          // 小標題不留在頁尾：跟著下一塊一起換頁
          const last = cur.length - 1;
          const head = started && last > 0 && last >= at && /^<div class="sec-t"/.test(cur[last]) ? cur.pop() : null;
          const onlyHead = head && last === at; // 這段在舊頁上只剩小標題
          if (onlyHead) parts.pop();
          flush();
          m.innerHTML = (head || '') + b;
          if (started && !onlyHead) k++;
          started = false;
          if (head) { parts.push({ sec: s.id, k }); started = true; at = 0; cur.push(head); }
        }
        if (!started) { parts.push({ sec: s.id, k }); started = true; at = cur.length; }
        cur.push(b);
      }
      // brk：這段結束後換頁（技能手冊一頁一類）
      if ((s.gate || s.brk) && started) { gate = !!s.gate; flush(); }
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
    this.nav.querySelector('.pg-hint').textContent = blocked && this.idx < n - 1 ? '先在上面選好' : later ? '下一頁有要你選的 ▶' : '';
    // 窄的訊息框沒有提示欄：被擋住時把頁碼換成「先選好」
    if (this.el.classList.contains('pg-compact') && blocked && this.idx < n - 1) this.nav.querySelector('.pg-num').textContent = '先選好';
    // 窄的訊息框沒有提示欄：被擋住時把頁碼換成「先選好」
    if (this.el.classList.contains('pg-compact') && blocked && this.idx < n - 1) this.nav.querySelector('.pg-num').textContent = '先選好';
  }

  // 外框大小變了（視窗縮放）就重排
  relayout() { this.dirty = true; const k = this.key; const s = this.sections; this.sig = ''; this.update(k, s); }
}
