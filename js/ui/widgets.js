// 共用元件：名字輸入、顏色選擇、創角色、事件試玩場、聊天室
import { STATS, STAT_NAME, STAT_DESC, PAIRS, RULES, COLORS, EVENTS, POTIONS, TIER_NAME } from '../data.js';
import { statsFrom, tierOf } from '../engine.js';
import { strWidth, truncWidth, esc, store, nameTag, h } from '../util.js';
import { play } from '../audio.js';

// ---------------- 名字輸入（支援注音、倉頡、日文選字） ----------------
export function nameInput(value, onCommit) {
  const el = h(`<input class="name-input" type="text" autocomplete="off" spellcheck="false" placeholder="遊戲 ID">`);
  el.value = value;
  let composing = false;
  const enforce = () => {
    if (strWidth(el.value) > 16) {
      const pos = el.selectionStart;
      el.value = truncWidth(el.value, 16);
      try { el.setSelectionRange(Math.min(pos, el.value.length), Math.min(pos, el.value.length)); } catch { /* */ }
    }
    el.parentElement?.querySelector('.name-count')?.replaceChildren(document.createTextNode(`${strWidth(el.value)}/16`));
  };
  el.addEventListener('compositionstart', () => { composing = true; });
  el.addEventListener('compositionend', () => { composing = false; enforce(); });
  el.addEventListener('input', e => { if (composing || e.isComposing) return; enforce(); });
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (composing || e.isComposing || e.keyCode === 229) return; // 選字中的 Enter 不做任何事
      el.blur();
    }
  });
  const commit = () => { const v = el.value.trim() || value; el.value = v; value = v; onCommit(v); };
  el.addEventListener('change', commit);
  el.addEventListener('blur', commit);
  const wrap = h(`<div class="name-wrap"></div>`);
  wrap.append(el, h(`<span class="name-count">${strWidth(value)}/16</span>`));
  return wrap;
}

export function colorPicker(current, taken, onPick) {
  const wrap = h(`<div class="colors"></div>`);
  for (const c of COLORS) {
    const isTaken = taken.includes(c.id);
    const b = h(`<button class="swatch ${c.id === current ? 'on' : ''} ${isTaken ? 'taken' : ''}" title="${c.name}${isTaken ? '（已被選）' : ''}" style="background:${c.css}" ${isTaken ? 'disabled' : ''}>${isTaken ? '🚫' : ''}</button>`);
    b.addEventListener('click', () => { play('click'); onPick(c.id); });
    wrap.append(b);
  }
  return wrap;
}

// ---------------- 創角色 ----------------
export function loadChar() {
  const c = store.get('char');
  if (c && c.base && c.alloc) return c;
  const base = Object.fromEntries(STATS.map(k => [k, RULES.BASE_STAT]));
  const alloc = { str: 2, end: 2, int: 2, spi: 2, agi: 2, dex: 2 };
  return { base, alloc, gen: 1, lastMarks: null };
}
export function saveChar(c) { store.set('char', c); }

export function charPanel(char, onChange, { locked = false } = {}) {
  const el = h(`<section class="panel char-panel"><h3>創角色 <small>第 ${char.gen || 1} 世</small></h3><div class="cp-body"></div></section>`);
  const body = el.querySelector('.cp-body');
  const render = () => {
    const used = STATS.reduce((a, k) => a + (char.alloc[k] || 0), 0);
    const left = RULES.FREE_POINTS - used;
    const st = statsFrom(char.base, char.alloc);
    const rows = STATS.map(k => {
      const b = char.base[k], a = char.alloc[k] || 0;
      const diff = b - RULES.BASE_STAT;
      return `<div class="cp-row">
        <span class="cp-name" title="${STAT_DESC[k]}">${STAT_NAME[k]}</span>
        <span class="cp-base ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}" title="基礎">${b}</span>
        <button data-k="${k}" data-d="-1" ${locked || a <= 0 ? 'disabled' : ''}>−</button>
        <span class="cp-alloc">+${a}</span>
        <button data-k="${k}" data-d="1" ${locked || left <= 0 ? 'disabled' : ''}>＋</button>
        <b class="cp-total">${st[k]}</b>
        <span class="cp-desc">${STAT_DESC[k]}</span>
      </div>`;
    }).join('');
    const reborn = STATS.some(k => char.base[k] !== RULES.BASE_STAT);
    body.innerHTML = `${rows}
      <div class="cp-foot">剩下 <b>${left}</b> 點可分配 · 每項基礎 ${RULES.BASE_STAT}${reborn ? '（轉生後有變化）' : ''}
      ${locked ? '' : `<button class="small" data-reset>重新分配</button>${reborn ? '<button class="small" data-new>開新角色</button>' : ''}`}</div>
      ${char.lastMarks ? `<div class="cp-marks">上一世留下的標記：${STATS.filter(k => char.lastMarks[k]).map(k => `${STAT_NAME[k]} ${char.lastMarks[k] > 0 ? '+' : ''}${char.lastMarks[k]}`).join('、') || '沒有'}</div>` : ''}`;
  };
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked) return;
    if (b.dataset.k) {
      const k = b.dataset.k, d = +b.dataset.d;
      const used = STATS.reduce((a, x) => a + (char.alloc[x] || 0), 0);
      if (d > 0 && used >= RULES.FREE_POINTS) return;
      char.alloc[k] = Math.max(0, (char.alloc[k] || 0) + d);
    } else if (b.hasAttribute('data-reset')) {
      for (const k of STATS) char.alloc[k] = 0;
    } else if (b.hasAttribute('data-new')) {
      if (!confirm('開新角色會把轉生後的基礎數值改回每項 8，確定嗎？')) return;
      for (const k of STATS) { char.base[k] = RULES.BASE_STAT; char.alloc[k] = 2; }
      char.gen = 1; char.lastMarks = null;
      el.querySelector('h3 small').textContent = '第 1 世';
    }
    play('click');
    saveChar(char);
    render();
    onChange?.(char);
  });
  render();
  return el;
}

// ---------------- 事件試玩場（取代規格裡的打怪測試場） ----------------
export function arenaPanel(getChar) {
  const el = h(`<section class="panel arena"><h3>事件試玩場 <small>用你現在的角色試跑一個事件</small></h3><div class="ar-body"></div></section>`);
  const body = el.querySelector('.ar-body');
  const evIds = Object.keys(EVENTS).filter(id => !EVENTS[id].boss && EVENTS[id].mode !== 'free');
  let st = { ev: 'boar', stop: 1, dice: null, pick: null, potion: false, result: null };
  const roll = () => { const d = () => 1 + Math.floor(Math.random() * 6); st.dice = { shared: [d(), d()], own: [d(), d()] }; st.pick = null; st.result = null; play('roll'); };
  const render = () => {
    const ev = EVENTS[st.ev];
    const stats = statsFrom(getChar().base, getChar().alloc);
    const opts = evIds.map(id => `<option value="${id}" ${id === st.ev ? 'selected' : ''}>${EVENTS[id].emoji} ${EVENTS[id].name}</option>`).join('');
    const stops = [1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === st.stop ? 'selected' : ''}>第 ${n} 站</option>`).join('');
    let dice = '';
    if (st.dice) {
      dice = `<div class="ar-dice">共用 ${st.dice.shared.map(v => `<span class="die-chip shared">${v}</span>`).join('')}
        　你的 ${st.dice.own.map(v => `<button class="die-chip own ${st.pick === v ? 'on' : ''}" data-pick="${v}">${v}</button>`).join('')}</div>`;
    }
    let calc = '';
    if (st.pick) {
      const cnt = st.dice.shared.filter(v => v === st.pick).length + st.dice.own.filter(v => v === st.pick).length;
      const val = stats[ev.pair] + cnt * RULES.DIE_BONUS + (st.potion ? RULES.POTION_BONUS : 0);
      calc = `<div class="ar-calc">${STAT_NAME[ev.pair]} ${stats[ev.pair]} ＋ 骰數 ${cnt}×${RULES.DIE_BONUS} ${st.potion ? `＋ 藥水 ${RULES.POTION_BONUS}` : ''} ＝ <b>${val}</b>
        <label><input type="checkbox" data-potion ${st.potion ? 'checked' : ''}> 喝 ${STAT_NAME[ev.pair]}藥水</label>
        <button class="primary small" data-run>判定</button></div>`;
    }
    let res = '';
    if (st.result) {
      const r = st.result;
      res = `<div class="ar-result tier-${r.tier}"><b>${TIER_NAME[r.tier]}</b>（${r.val} ÷ 難度 ${r.diff} ＝ ${(r.val / r.diff).toFixed(2)} 倍）<br>${esc(ev.outcomes[r.tier]?.text || '')}
        ${r.def ? `<br><small>${STAT_NAME[PAIRS[ev.pair]]}防禦 ${r.def.val} ${r.def.ok ? '≥' : '<'} ${r.def.need}：${r.def.ok ? '損失減半' : '損失照扣'}</small>` : ''}</div>`;
    }
    body.innerHTML = `<div class="ar-row"><select data-ev>${opts}</select><select data-stop>${stops}</select>
      <button class="small" data-roll>擲骰</button><button class="small" data-reset>刷新</button></div>
      <div class="ar-intro">${ev.emoji} ${esc(ev.intro)}<br><small>判定：${STAT_NAME[ev.pair]}（失敗時用${STAT_NAME[PAIRS[ev.pair]]}減損）· 難度約 ${12 + 6 * (st.stop - 1)}～${16 + 6 * (st.stop - 1)}</small></div>
      ${dice}${calc}${res}`;
  };
  body.addEventListener('change', e => {
    if (e.target.matches('[data-ev]')) { st.ev = e.target.value; st.result = null; }
    if (e.target.matches('[data-stop]')) { st.stop = +e.target.value; st.result = null; }
    if (e.target.matches('[data-potion]')) { st.potion = e.target.checked; st.result = null; }
    render();
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-roll')) roll();
    if (b.hasAttribute('data-reset')) st = { ev: st.ev, stop: st.stop, dice: null, pick: null, potion: false, result: null };
    if (b.dataset.pick) { st.pick = +b.dataset.pick; st.result = null; play('click'); }
    if (b.hasAttribute('data-run')) {
      const ev = EVENTS[st.ev];
      const stats = statsFrom(getChar().base, getChar().alloc);
      const cnt = st.dice.shared.filter(v => v === st.pick).length + st.dice.own.filter(v => v === st.pick).length;
      const val = stats[ev.pair] + cnt * RULES.DIE_BONUS + (st.potion ? RULES.POTION_BONUS : 0);
      const diff = 12 + 6 * (st.stop - 1) + Math.floor(Math.random() * 5);
      const tier = tierOf(val / diff);
      let def = null;
      if (tier === 'fail' || tier === 'bigFail') {
        const dv = stats[PAIRS[ev.pair]] + cnt * RULES.DIE_BONUS;
        const need = Math.ceil(diff * RULES.DEFENSE_RATIO);
        def = { val: dv, need, ok: dv >= need };
      }
      st.result = { tier, val, diff, def };
      play(tier === 'bigSuccess' ? 'great' : tier === 'success' ? 'good' : tier === 'fail' ? 'bad' : 'awful');
    }
    render();
  });
  render();
  return el;
}

// ---------------- 聊天室 ----------------
export function chatBox(session, nameOf) {
  const el = h(`<div class="chat open"><div class="chat-head">聊天室 <button class="small chat-toggle">－</button></div><div class="chat-log"></div><div class="chat-input-row"><input class="chat-input" maxlength="200" placeholder="說點什麼…（Enter 送出）"></div></div>`);
  const logEl = el.querySelector('.chat-log');
  const input = el.querySelector('.chat-input');
  let composing = false;
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; });
  input.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (composing || e.isComposing || e.keyCode === 229) return;
    const t = input.value.trim(); if (!t) return;
    session.chat(t); input.value = '';
  });
  input.addEventListener('keyup', e => e.stopPropagation());
  el.querySelector('.chat-toggle').addEventListener('click', () => {
    el.classList.toggle('open');
    el.querySelector('.chat-toggle').textContent = el.classList.contains('open') ? '－' : '＋';
  });
  const render = () => {
    const msgs = session.room?.chat || [];
    const atBottom = logEl.scrollTop + logEl.clientHeight >= logEl.scrollHeight - 20;
    logEl.innerHTML = msgs.map(m => m.sys ? `<div class="cm sys">${esc(m.text)}</div>`
      : `<div class="cm">${nameOf(m.pid, m.name, m.color)}<span class="cm-t">${esc(m.text)}</span></div>`).join('');
    if (atBottom) logEl.scrollTop = logEl.scrollHeight;
  };
  render();
  return { el, render };
}

export { POTIONS };
