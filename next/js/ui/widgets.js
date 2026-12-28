// 共用元件：名字輸入、顏色選擇、角色資料、說明小窗、確認小窗、聊天室
import { STATS, RULES, COLORS, POTIONS, RELICS, SKILLS, JOBS, MOD_CAP, baseOf, CSKILLS, cskillReqText } from '../data.js';
import { strWidth, truncWidth, esc, store, h } from '../util.js';
import { play } from '../audio.js';
import { icon, thing, clean } from './icons.js';

const host = () => document.getElementById('app') || document.body;

// ---------------- 名字輸入（支援注音、倉頡、日文選字） ----------------
export function nameInput(value, onCommit) {
  const el = h(`<input class="inp name-input" type="text" autocomplete="off" spellcheck="false" placeholder="你的名字" aria-label="你的名字">`);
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
  const wrap = h(`<div class="colors" role="group" aria-label="代表色"></div>`);
  for (const c of COLORS) {
    const isTaken = taken.includes(c.id);
    const b = h(`<button type="button" class="swatch ${c.id === current ? 'on' : ''} ${isTaken ? 'taken' : ''}" title="${c.name}${isTaken ? '（已被選）' : ''}" aria-label="${c.name}" style="--sw:${c.css}" ${isTaken ? 'disabled' : ''}></button>`);
    b.addEventListener('click', () => { play('click'); onPick(c.id); });
    wrap.append(b);
  }
  return wrap;
}

// ---------------- 角色資料 ----------------
// 角色：職業（固定數值）＋轉生加減（記在角色身上，每項最多 ±3）＋12 點自由分配
const JOB_IDS = Object.keys(JOBS);
const clampMod = v => Math.max(-MOD_CAP, Math.min(MOD_CAP, Math.round(v || 0)));
// v0.2.0 職業改名：以前的盜賊（敏捷）變成遊俠，工匠（靈巧）變成盜賊
const OLD_JOB = { rogue: 'ranger', artisan: 'rogue' };
export function normalizeChar(c) {
  if (c && c.ver !== 2 && c.job && OLD_JOB[c.job]) c = { ...c, job: OLD_JOB[c.job] };
  const out = { ver: 2, job: JOBS[c?.job] ? c.job : null, mods: {}, alloc: {}, gen: c?.gen || 1, lastMarks: c?.lastMarks || null };
  if (c?.look === 0 || c?.look === 1) out.look = c.look; // 自己選的長相
  for (const k of STATS) out.alloc[k] = Math.max(0, Math.round(c?.alloc?.[k] || 0));
  if (c?.mods) for (const k of STATS) out.mods[k] = clampMod(c.mods[k]);
  else for (const k of STATS) out.mods[k] = clampMod((c?.base?.[k] ?? RULES.BASE_STAT) - RULES.BASE_STAT); // 舊角色：轉生後的差值變成加減
  if (!out.job) {
    // 舊角色或新角色：挑最適合的職業（之後可以自己換）
    let best = JOB_IDS[Math.floor(Math.random() * JOB_IDS.length)], bs = 0;
    for (const j of JOB_IDS) { const m = JOBS[j].main; const sc = out.mods[m] + out.alloc[m]; if (sc > bs) { bs = sc; best = j; } }
    out.job = best;
  }
  let used = STATS.reduce((a, k) => a + out.alloc[k], 0);
  for (const k of STATS) { while (used > RULES.FREE_POINTS && out.alloc[k] > 0) { out.alloc[k]--; used--; } }
  out.base = baseOf(out.job, out.mods);
  // 創角時每項最多 17
  for (const k of STATS) out.alloc[k] = Math.max(0, Math.min(out.alloc[k], RULES.CREATE_CAP - out.base[k]));
  return out;
}
export function loadChar() {
  const c = store.get('char');
  if (c && (c.job || c.base)) return normalizeChar(c);
  return normalizeChar({ alloc: { str: 2, end: 2, int: 2, spi: 2, agi: 2, dex: 2 } });
}
export function saveChar(c) { store.set('char', c); }


// ---------------- 說明小窗：藥水、遺物、技能點一下看效果 ----------------
// 按鈕寫法：<button data-info="potion:p_str">…</button>；技能可加 data-have="1|0"
export function infoBtn(kind, id, inner, cls = '', have) {
  const d = kind === 'potion' ? POTIONS[id] : kind === 'relic' ? RELICS[id] : kind === 'cskill' ? CSKILLS[id] : SKILLS[id];
  if (!d) return '';
  return `<button type="button" class="${cls}" data-info="${kind}:${id}"${have === undefined ? '' : ` data-have="${have ? 1 : 0}"`} aria-label="${esc(d.name)}的說明">${inner}</button>`;
}
function infoBody(kind, id, have) {
  if (kind === 'potion') return { d: POTIONS[id], type: '藥水', when: '一次性，事件翻開後才能用。' };
  if (kind === 'relic') return { d: RELICS[id], type: '遺物', when: '一直有效，不用自己按。' };
  const state = have === '1' ? '已經學會。' : have === '0' ? '還沒學會。' : '';
  if (kind === 'cskill') {
    const d = CSKILLS[id];
    return d ? { d, type: '共通技能（商店買）', when: `條件 ${cskillReqText(id)}，商店價格約 ${d.price} 金幣。${d.use} ${state}` } : {};
  }
  const d = SKILLS[id];
  return { d, type: `${JOBS[d?.job]?.name || ''}的技能`, when: `Lv${d?.lv} 學會，學會後一直有效。${state}` };
}
// 開一個小窗：html 是框裡的內容；點框外、關閉鈕都會關
export function openModal(html, { cls = '', onClick, onClose, dismiss = true } = {}) {
  const m = h(`<div class="modal show ${cls}"><div class="pan win" role="dialog" aria-modal="true">${dismiss ? `<button type="button" class="xbtn" data-x aria-label="關閉">${icon('close')}</button>` : ''}${html}</div></div>`);
  const close = () => { m.remove(); onClose?.(); };
  m.addEventListener('click', e => {
    e.stopPropagation();
    if (dismiss && (e.target === m || e.target.closest('[data-x]'))) { play('click'); close(); return; }
    onClick?.(e, close);
  });
  host().append(m);
  return { el: m, close };
}
export function showInfo(kind, id, have) {
  host().querySelector('.info-modal')?.remove();
  const b = infoBody(kind, id, have);
  if (!b.d) return;
  const m = openModal(`<div class="ih">${thing(kind, id)}<div><h2 class="se">${esc(b.d.name)}</h2><div class="it">${b.type}</div></div></div><p>${esc(clean(b.d.desc))}</p><p class="w">${esc(clean(b.when))}</p>`, { cls: 'info-modal' });
  m.el.firstElementChild.classList.add('info');
}
export function showRule({ glyph, name, type, lines }) {
  host().querySelector('.info-modal')?.remove();
  const m = openModal(`<div class="ih">${icon(glyph, 'gold')}<div><h2 class="se">${esc(name)}</h2><div class="it">${esc(type)}</div></div></div>${lines.map(l => `<p>${esc(l)}</p>`).join('')}`, { cls: 'info-modal' });
  m.el.firstElementChild.classList.add('info', 'rule');
}
// 要確認的事（取代瀏覽器的 confirm）
export function ask(text, yes, no = '取消', note = '') {
  return new Promise(res => {
    openModal(`<h2>${esc(text)}</h2>${note ? `<p class="ask-n">${esc(note)}</p>` : ''}<div class="acts"><button type="button" class="btn" data-n>${no}</button><button type="button" class="btn go" data-y>${yes}</button></div>`, {
      cls: 'ask', dismiss: false, onClick: (e, close) => { const y = e.target.closest('[data-y]'), n = e.target.closest('[data-n]'); if (y || n) { play('click'); close(); res(!!y); } },
    });
  });
}
// 整頁共用一個點擊監聽：大廳、房間、遊戲畫面都能點
let infoBound = false;
export function bindInfo() {
  if (infoBound) return;
  infoBound = true;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-info]');
    if (!b) return;
    const [kind, id] = b.dataset.info.split(':');
    play('click');
    showInfo(kind, id, b.dataset.have);
  });
}

// ---------------- 聊天室 ----------------
export function chatBox(session, nameOf) {
  const el = h(`<div class="chat"><h3>聊天</h3><div class="chat-log"></div><input class="inp chat-input" maxlength="200" placeholder="說點什麼，Enter 送出" aria-label="聊天"></div>`);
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
  // 只留放得下的最新幾句（不捲動）
  const render = () => {
    const msgs = (session.room?.chat || []).slice(-24);
    logEl.innerHTML = msgs.map(m => m.sys ? `<div class="cm sys">${esc(m.text)}</div>`
      : `<div class="cm">${nameOf(m.pid, m.name, m.color)}<span class="cm-t">${esc(m.text)}</span></div>`).join('');
    while (logEl.scrollHeight > logEl.clientHeight + 1 && logEl.children.length > 1 && logEl.clientHeight) logEl.firstElementChild.remove();
  };
  render();
  return { el, render };
}
