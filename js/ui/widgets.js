// 共用元件：名字輸入、顏色選擇、創角色、事件試玩場、聊天室
import { STATS, STAT_NAME, STAT_DESC, PAIR_OF, RULES, COLORS, EVENTS, POTIONS, TIER_NAME, JOBS, MOD_CAP, baseOf, jobStats, DMG_NAME } from '../data.js';
import { statsFrom, tierOf, bonusOf, chanceAtLeast, tnLevelUp } from '../engine.js';
// 事件試玩場：每一站大概會是幾級（v0.6.0 升級變快，照模擬的平均）
const ARENA_LV = [0, 2, 4, 5, 7, 8, 9];
import { strWidth, truncWidth, esc, store, nameTag, h } from '../util.js';
import { play } from '../audio.js';
import { sceneHtml } from './scene.js';
import { ART_CREDIT } from '../art.js';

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
    body.innerHTML = `<div class="cp-jobs">${jobs}</div>${rows}
      <div class="cp-foot">剩下 <b>${left}</b> 點可分配 · 職業：主能力 14、配對能力 10、其他 6，每項最多 ${RULES.CREATE_CAP} · 小字是判定加成（能力÷3）· 升級時單數級主能力 +1、雙數級配對能力 +1，再丟 2 顆成長骰選一項 +1 · 體力＝等級×2＋耐力、魔力＝等級×2＋精神 · 3、5、7 級自動學會職業技能（經驗夠了頭像會發光，點一下升級）${reborn ? ' · 綠色紅色是轉生留下的加減' : ''}
      ${locked ? '' : `<button class="small" data-reset>重新分配</button>${reborn ? '<button class="small" data-new>開新角色</button>' : ''}`}</div>
      ${char.lastMarks ? `<div class="cp-marks">上一世留下的標記：${STATS.filter(k => char.lastMarks[k]).map(k => `${STAT_NAME[k]} ${char.lastMarks[k] > 0 ? '+' : ''}${char.lastMarks[k]}`).join('、') || '沒有'}</div>` : ''}`;
  };
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || locked) return;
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

// ---------------- 事件試玩場（取代規格裡的打怪測試場） ----------------
// 用你現在的角色試跑一次判定：等級照那一站大概會到的等級
export function arenaPanel(getChar) {
  const el = h(`<section class="panel arena"><h3>事件試玩場 <small>用你現在的角色試跑一次判定（等級照那一站平均）</small></h3><div class="ar-body"></div></section>`);
  const body = el.querySelector('.ar-body');
  const evIds = Object.keys(EVENTS).filter(id => !EVENTS[id].boss && EVENTS[id].type !== 'free');
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  let st = { ev: 'boar', stop: 1, dice: null, pick: null, potion: false, jd: null, fate: false, mpUsed: 0 };
  const roll = () => { st.dice = { shared: [d6(), d6()], own: [d6(), d6()] }; st.pick = null; st.jd = null; st.fate = false; st.mpUsed = 0; play('roll'); };
  const calc = () => {
    const ev = EVENTS[st.ev];
    const c = getChar();
    const stats = statsFrom(c.base, c.alloc);
    const stat = ev.type === 'fight' ? JOBS[c.job].atk : ev.stat;
    const cnt = st.dice.shared.filter(v => v === st.pick).length + st.dice.own.filter(v => v === st.pick).length;
    const resist = ev.type === 'fight' && ev.monster.race !== 'goblin' ? ev.monster.resist[stat] || 0 : 0;
    const lv = ARENA_LV[st.stop] || st.stop;
    const base = lv + bonusOf(stats[stat]) + (cnt - 1) * RULES.DIE_BONUS + (st.potion ? RULES.POTION_BONUS : 0) + resist;
    const tn = RULES.TN_BASE + st.stop + tnLevelUp(st.stop) + (ev.type === 'fight' ? RULES.FIGHT_TN : 0);
    return { ev, stats, stat, cnt, resist, base, tn, lv };
  };
  const render = () => {
    const ev = EVENTS[st.ev];
    const opts = evIds.map(id => `<option value="${id}" ${id === st.ev ? 'selected' : ''}>${EVENTS[id].emoji} ${EVENTS[id].name}（${{ challenge: '挑戰', fight: '戰鬥', crisis: '危機' }[EVENTS[id].type]}）</option>`).join('');
    const stops = [1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === st.stop ? 'selected' : ''}>第 ${n} 站</option>`).join('');
    let dice = '';
    if (st.dice) {
      dice = `<div class="ar-dice">走路骰：共用 ${st.dice.shared.map(v => `<span class="die-chip shared">${v}</span>`).join('')}
        　你的 ${st.dice.own.map(v => `<button class="die-chip own ${st.pick === v ? 'on' : ''}" data-pick="${v}">${v}</button>`).join('')}</div>`;
    }
    let cl = '';
    if (st.pick) {
      const k = calc();
      cl = `<div class="ar-calc">用 <b>${STAT_NAME[k.stat]}</b>：2D6 ＋ 等級 ${k.lv} ＋ ${STAT_NAME[k.stat]} ${k.stats[k.stat]}÷3（${bonusOf(k.stats[k.stat])}）＋ 骰數 ${k.cnt}（${(k.cnt - 1) * RULES.DIE_BONUS}）${st.potion ? ` ＋ 藥水 ${RULES.POTION_BONUS}` : ''}${k.resist ? ` ＋ 抗性 ${k.resist}` : ''} ＝ 2D6 ＋ <b>${k.base}</b>，目標值 ${k.tn}（要擲 ${k.tn - k.base} 以上，約 ${Math.round(chanceAtLeast(k.tn - k.base) * 100)}%）
        <label><input type="checkbox" data-potion ${st.potion ? 'checked' : ''}> 喝 ${STAT_NAME[k.stat]}藥水</label>
        <button class="primary small" data-run>丟判定骰</button></div>`;
    }
    let res = '';
    if (st.jd) {
      const k = calc();
      const [a, b] = st.jd;
      const total = a + b + k.base;
      const tier = tierOf(a, b, total, k.tn);
      const L = st.stop;
      let extra = '';
      if (ev.type === 'fight' && tier !== 'bigSuccess') {
        const atk = 2 * L + 6 + (ev.monster.race === 'goblin' ? 2 : 0);
        let base = tier === 'success' ? Math.floor(atk / 2) : tier === 'fail' ? atk : atk + L + 2;
        if (tier === 'bigFail' && ev.monster.race === 'dragon') base = Math.floor(base * 1.5);
        extra = `受傷：${base} − ${STAT_NAME[ev.monster.dmg]}÷3（${bonusOf(k.stats[ev.monster.dmg])}）＝ ${Math.max(1, base - bonusOf(k.stats[ev.monster.dmg]))}（${DMG_NAME[ev.monster.dmg]}）`;
      } else if (ev.type === 'crisis' && (tier === 'fail' || tier === 'bigFail')) extra = ev.lossCoins ? `扣金幣 ${tier === 'bigFail' ? L + 1 : Math.ceil(L / 2)}` : `扣${ev.stat === 'spi' ? '魔力（不夠的部分 ×2 扣體力）' : '體力'} ${tier === 'bigFail' ? 2 * L + 4 : L + 2}`;
      const mpCost = 2 * L + 4;
      res = `<div class="ar-result tier-${tier}">判定骰 <span class="die-chip">${a}</span><span class="die-chip">${b}</span> ＋ ${k.base} ＝ ${total} / ${k.tn}：<b>${TIER_NAME[tier]}</b><br>${esc(ev.outcomes[tier]?.text || '')}${extra ? `<br><small>${extra}</small>` : ''}
        <div class="pots"><button class="small" data-reroll>🔷 重丟比較小的那顆（${mpCost} 魔力，已花 ${st.mpUsed}）</button><button class="small" data-fate ${st.fate ? 'disabled' : ''}>⭐ 命運變轉（翻成 ${7 - a}+${7 - b}）</button></div></div>`;
    }
    let tierNow = null;
    if (st.jd) { const k = calc(); tierNow = tierOf(st.jd[0], st.jd[1], st.jd[0] + st.jd[1] + k.base, k.tn); }
    const scene = sceneHtml({ locId: 'village', kind: ev.type === 'fight' ? 'fight' : 'event', defId: st.ev, heroes: [{ name: '你', color: 'blue', job: getChar().job }],
      emoji: ev.emoji, title: ev.name, sub: `第 ${st.stop} 站`, tier: tierNow, tierName: tierNow ? `${TIER_NAME[tierNow]}！` : '' });
    body.innerHTML = `<div class="ar-row"><select data-ev>${opts}</select><select data-stop>${stops}</select>
      <button class="small" data-roll>擲走路骰</button><button class="small" data-reset>刷新</button></div>
      <div class="ar-scene">${scene}</div>
      <div class="ar-intro">${ev.emoji} ${esc(ev.intro)}</div>
      ${dice}${cl}${res}<div class="g-credit">${esc(ART_CREDIT)}</div>`;
  };
  body.addEventListener('change', e => {
    if (e.target.matches('[data-ev]')) { st.ev = e.target.value; st.jd = null; }
    if (e.target.matches('[data-stop]')) { st.stop = +e.target.value; st.jd = null; }
    if (e.target.matches('[data-potion]')) { st.potion = e.target.checked; }
    render();
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-roll')) roll();
    if (b.hasAttribute('data-reset')) st = { ev: st.ev, stop: st.stop, dice: null, pick: null, potion: false, jd: null, fate: false, mpUsed: 0 };
    if (b.dataset.pick) { st.pick = +b.dataset.pick; st.jd = null; st.fate = false; st.mpUsed = 0; play('click'); }
    if (b.hasAttribute('data-run')) { st.jd = [d6(), d6()]; st.fate = false; st.mpUsed = 0; play('roll'); }
    if (b.hasAttribute('data-reroll') && st.jd) { const k = st.jd[0] <= st.jd[1] ? 0 : 1; st.jd[k] = d6(); st.mpUsed += 2 * st.stop + 4; play('roll'); }
    if (b.hasAttribute('data-fate') && st.jd && !st.fate) { st.jd = st.jd.map(v => 7 - v); st.fate = true; play('great'); }
    if (st.jd && (b.hasAttribute('data-run') || b.hasAttribute('data-reroll') || b.hasAttribute('data-fate'))) {
      const k = calc(); const t = tierOf(st.jd[0], st.jd[1], st.jd[0] + st.jd[1] + k.base, k.tn);
      play(t === 'bigSuccess' ? 'great' : t === 'success' ? 'good' : t === 'fail' ? 'bad' : 'awful');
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
