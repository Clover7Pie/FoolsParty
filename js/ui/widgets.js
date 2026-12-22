// 共用元件：名字輸入、顏色選擇、創角色、說明小彈窗、聊天室
import { STATS, STAT_NAME, STAT_DESC, PAIR_OF, RULES, COLORS, POTIONS, RELICS, SKILLS, skillsForJob, JOBS, MOD_CAP, baseOf, jobStats, CSKILLS, cskillReqText } from '../data.js';
import { statsFrom, bonusOf } from '../engine.js';
import { strWidth, truncWidth, esc, store, h } from '../util.js';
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
// 角色：職業（固定數值）＋轉生加減（記在角色身上，每項最多 ±3）＋12 點自由分配
const JOB_IDS = Object.keys(JOBS);
const clampMod = v => Math.max(-MOD_CAP, Math.min(MOD_CAP, Math.round(v || 0)));
// v0.2.0 職業改名：以前的盜賊（敏捷）變成遊俠，工匠（靈巧）變成盜賊
const OLD_JOB = { rogue: 'ranger', artisan: 'rogue' };
export function normalizeChar(c) {
  if (c && c.ver !== 2 && c.job && OLD_JOB[c.job]) c = { ...c, job: OLD_JOB[c.job] };
  const out = { ver: 2, job: JOBS[c?.job] ? c.job : null, mods: {}, alloc: {}, gen: c?.gen || 1, lastMarks: c?.lastMarks || null };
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

export function charPanel(char, onChange, { locked = false } = {}) {
  const el = h(`<section class="panel char-panel"><h3>創角色 <small>第 ${char.gen || 1} 世</small></h3><div class="cp-body"></div></section>`);
  const body = el.querySelector('.cp-body');
  const render = () => {
    char.base = baseOf(char.job, char.mods);
    const used = STATS.reduce((a, k) => a + (char.alloc[k] || 0), 0);
    const left = RULES.FREE_POINTS - used;
    const st = statsFrom(char.base, char.alloc);
    const js = jobStats(char.job);
    const jobs = JOB_IDS.map(j => {
      const m = JOBS[j].main;
      return `<button class="${char.job === j ? 'on' : ''}" data-job="${j}" ${locked ? 'disabled' : ''} title="${STAT_NAME[m]} 14、${STAT_NAME[PAIR_OF[m]]} 10、其他 6；戰鬥用${STAT_NAME[JOBS[j].atk]}攻擊">${JOBS[j].emoji} ${JOBS[j].name}<small>（${STAT_NAME[m]}）</small></button>`;
    }).join('');
    const rows = STATS.map(k => {
      const md = char.mods[k] || 0, a = char.alloc[k] || 0;
      return `<div class="cp-row">
        <span class="cp-name" title="${STAT_DESC[k]}">${STAT_NAME[k]}</span>
        <span class="cp-base" title="職業數值${md ? '＋轉生加減' : ''}">${js[k]}${md ? `<small class="cp-mod ${md > 0 ? 'up' : 'down'}">${md > 0 ? '+' : ''}${md}</small>` : ''}</span>
        <button data-k="${k}" data-d="-1" ${locked || a <= 0 ? 'disabled' : ''}>−</button>
        <span class="cp-alloc">+${a}</span>
        <button data-k="${k}" data-d="1" ${locked || left <= 0 || st[k] >= RULES.CREATE_CAP ? 'disabled' : ''}>＋</button>
        <b class="cp-total" title="判定加成 +${bonusOf(st[k])}">${st[k]}<small>+${bonusOf(st[k])}</small></b>
        <span class="cp-desc">${STAT_DESC[k]}</span>
      </div>`;
    }).join('');
    const reborn = STATS.some(k => char.mods[k]);
    body.innerHTML = `<div class="cp-jobs">${jobs}</div>${jobSkillsRow(char.job)}${rows}
      <div class="cp-foot">剩下 <b>${left}</b> 點可分配 · 職業：主能力 14、配對能力 10、其他 6，每項最多 ${RULES.CREATE_CAP} · 小字是判定加成（能力÷3）· 升級時單數級主能力 +1、雙數級配對能力 +1，再丟 2 顆成長骰選一項 +1 · 體力＝等級×2＋耐力、魔力＝等級×2＋精神 · 3、5、7 級自動學會職業技能（經驗夠了頭像會發光，點一下升級）${reborn ? ' · 綠色紅色是轉生留下的加減' : ''}
      ${locked ? '' : `<button class="small" data-reset>重新分配</button>${reborn ? '<button class="small" data-new>開新角色</button>' : ''}`}</div>
      ${char.lastMarks ? `<div class="cp-marks">上一世留下的標記：${STATS.filter(k => char.lastMarks[k]).map(k => `${STAT_NAME[k]} ${char.lastMarks[k] > 0 ? '+' : ''}${char.lastMarks[k]}`).join('、') || '沒有'}</div>` : ''}`;
  };
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked || b.dataset.info) return;
    if (b.dataset.job) {
      char.job = b.dataset.job;
    } else if (b.dataset.k) {
      const k = b.dataset.k, d = +b.dataset.d;
      const used = STATS.reduce((a, x) => a + (char.alloc[x] || 0), 0);
      if (d > 0 && used >= RULES.FREE_POINTS) return;
      if (d > 0 && statsFrom(baseOf(char.job, char.mods), char.alloc)[k] >= RULES.CREATE_CAP) return;
      char.alloc[k] = Math.max(0, (char.alloc[k] || 0) + d);
    } else if (b.hasAttribute('data-reset')) {
      for (const k of STATS) char.alloc[k] = 0;
    } else if (b.hasAttribute('data-new')) {
      if (!confirm('開新角色會清掉轉生留下的加減，確定嗎？')) return;
      for (const k of STATS) { char.mods[k] = 0; char.alloc[k] = 2; }
      char.gen = 1; char.lastMarks = null;
      el.querySelector('h3 small').textContent = '第 1 世';
    } else return;
    play('click');
    char.base = baseOf(char.job, char.mods);
    saveChar(char);
    render();
    onChange?.(char);
  });
  render();
  return el;
}

// ---------------- 說明小彈窗（v0.9.0：藥水、遺物、技能點一下看效果） ----------------
// 按鈕寫法：<button class="info-b" data-info="potion:p_str">…</button>；技能可加 data-have="1|0"
export function infoBtn(kind, id, inner, cls = '', have) {
  const d = kind === 'potion' ? POTIONS[id] : kind === 'relic' ? RELICS[id] : kind === 'cskill' ? CSKILLS[id] : SKILLS[id];
  if (!d) return '';
  return `<button type="button" class="info-b ${kind} ${cls}" data-info="${kind}:${id}"${have === undefined ? '' : ` data-have="${have ? 1 : 0}"`} aria-label="${esc(d.name)}的說明">${inner}</button>`;
}
function infoBody(kind, id, have) {
  if (kind === 'potion') {
    const d = POTIONS[id];
    return { d, type: '🧪 藥水', when: '一次性，事件翻開後才能用。' };
  }
  if (kind === 'relic') {
    const d = RELICS[id];
    return { d, type: '🏺 遺物', when: '一直有效，不用自己按。' };
  }
  if (kind === 'cskill') {
    const d = CSKILLS[id];
    if (!d) return {};
    const state = have === '1' ? '已經學會。' : have === '0' ? '還沒學會。' : '';
    return { d, type: '📘 共通技能（商店買）', when: `條件 ${cskillReqText(id)}・商店價格約 ${d.price} 金幣。${d.use} ${state}`, off: have === '0' };
  }
  const d = SKILLS[id];
  const job = JOBS[d.job];
  const state = have === '1' ? '已經學會。' : have === '0' ? '還沒學會。' : '';
  return { d, type: `✨ ${job ? job.emoji + job.name : ''}技能`, when: `Lv${d.lv} 學會，學會後一直有效。${state}`, off: have === '0' };
}
export function showInfo(kind, id, have) {
  const app = document.getElementById('app') || document.body;
  app.querySelector('.info-modal')?.remove();
  const b = infoBody(kind, id, have);
  if (!b.d) return;
  const m = h(`<div class="modal show info-modal"><div class="ov-card info-card ${b.off ? 'off' : ''}" role="dialog" aria-modal="true">
    <button type="button" class="small modal-x" data-info-close>✕ 關閉</button>
    <div class="info-h"><span class="info-e">${b.d.emoji}</span><b>${esc(b.d.name)}</b></div>
    <div class="info-type">${b.type}</div>
    <p class="info-desc">${esc(b.d.desc)}</p>
    <p class="info-when">${esc(b.when)}</p>
  </div></div>`);
  m.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === m || e.target.closest('[data-info-close]')) { play('click'); m.remove(); }
  });
  app.append(m);
}
// 同樣的小彈窗，內容自己給（事件類型的規則說明）
export function showRule({ emoji, name, type, lines }) {
  const app = document.getElementById('app') || document.body;
  app.querySelector('.info-modal')?.remove();
  const m = h(`<div class="modal show info-modal"><div class="ov-card info-card rule" role="dialog" aria-modal="true">
    <button type="button" class="small modal-x" data-info-close>✕ 關閉</button>
    <div class="info-h"><span class="info-e">${emoji}</span><b>${esc(name)}</b></div>
    <div class="info-type">${esc(type)}</div>
    ${lines.map(l => `<p class="info-line">${esc(l)}</p>`).join('')}
  </div></div>`);
  m.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === m || e.target.closest('[data-info-close]')) { play('click'); m.remove(); }
  });
  app.append(m);
}
// 整頁共用一個點擊監聽：大廳、房間、遊戲畫面都能點
let infoBound = false;
export function bindInfo() {
  if (infoBound) return;
  infoBound = true;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-info]');
    if (!b || e.target.closest('.info-modal')) return;
    const [kind, id] = b.dataset.info.split(':');
    play('click');
    showInfo(kind, id, b.dataset.have);
  });
}
// 創角色：這個職業 3、5、7 級的技能
export function jobSkillsRow(job) {
  const list = skillsForJob(job);
  if (!list.length) return '';
  return `<div class="cp-skills"><span class="label">${JOBS[job].emoji}${esc(JOBS[job].name)}的技能：</span>${list.map(k => infoBtn('skill', k.id, `<small>Lv${k.lv}</small> ${k.emoji}${esc(k.name)}`, 'sk')).join('')}<small class="muted">點一下看效果</small></div>`;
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
