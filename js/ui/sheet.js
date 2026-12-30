// 角色資料（點名牌打開）和通用技能手冊。都用分頁標籤，不捲動。
import { STATS, STAT_NAME, JOBS, POTIONS, RELICS, SKILLS, skillsForJob, LEVEL_EXP, CSKILLS, MAX_CSKILLS, CSKILL_GROUPS, cskillGroup, cskillReqText, cskillGap, colorSolid, PAIR_OF } from '../data.js';
import { hpMax, mpMax, bonusOf, expToNext, maxPotions, pendingLevels, canLevelUp } from '../engine.js';
import { esc, icon, bar, clean } from './kit.js';
import { thing, die } from './icons.js';
import { infoBtn } from './widgets.js';
import { crownImg } from '../crown.js';
import { jobBody, jobVariant } from '../art.js';

export function sheetHtml(v, g, p) {
  const hm = hpMax(p), mm = mpMax(p), nx = expToNext(p), prev = LEVEL_EXP[p.lv] || 0, tab = v.sheetTab || 'stat', main = JOBS[p.job].main, me = p.pid === v.s.myPid;
  const lvn = pendingLevels(p), tabs = [['stat', '能力'], ['item', '道具'], ['skill', '技能']].map(([k, n]) => `<button type="button" class="tab ${tab === k ? 'on' : ''}" data-tab="${k}" role="tab" aria-selected="${tab === k}">${n}</button>`).join('');
  let body = '';
  if (tab === 'stat') body = `<div class="st6">${STATS.map(k => `<div class="st ${k === main || k === PAIR_OF[main] ? 'main' : ''}">${icon(k)}<span class="n">${STAT_NAME[k]}<small>判定 +${bonusOf(p.stats[k])}</small></span><span class="v">${p.stats[k]}</span></div>`).join('')}</div>
    <div class="sh-x"><span>${icon('coin', 'gold')} 金幣 <b>${p.coins}</b></span><span>${icon('fate', 'gold')} 命運變轉 <b>${p.fate}</b> 次</span><span>${icon(p.arrived ? 'goal' : 'start', 'gold')} ${p.arrived ? `第 ${p.arrivedOrder} 個到終點` : `第 ${p.pos} 格`}</span></div>`;
  if (tab === 'item') { const mx = maxPotions(p), pots = p.potions.map(id => infoBtn('potion', id, `${thing('potion', id)}<span>${esc(POTIONS[id].name)}</span>`, 'card it-b')), rel = p.relics.map(id => (id === 'r_book' ? `<button type="button" class="card it-b" data-book="${p.pid}">${thing('relic', id)}<span>${esc(RELICS[id].name)}</span></button>` : infoBtn('relic', id, `${thing('relic', id)}<span>${esc(RELICS[id].name)}</span>`, 'card it-b')));
    // 遺物很多時只放圖，一樣點得開
    const tight = rel.length > 9 - (mx > 3 ? 3 : 0), per = mx > 3 ? 14 : 21, pages = tight ? Math.ceil(rel.length / per) : 1, pg = Math.min(pages - 1, v.relPage || 0); // 一頁放不下就分頁，不捲動
    body = `<div class="its-t">藥水 ${p.potions.length} / ${mx}<small>事件裡用，一次一瓶</small></div><div class="its">${pots.join('')}${Array.from({ length: Math.max(0, Math.min(3, mx) - pots.length) }, () => '<div class="card it-b nil">空位</div>').join('')}</div><div class="its-t" style="margin-top:6px">遺物<small>${rel.length ? '一直有效' : '還沒有。商店買得到，有些事件也會給'}</small>${pages > 1 ? `<button type="button" class="btn" data-relpage="${(pg + 1) % pages}" style="margin-left:auto;min-height:32px;padding:0 14px;font-size:15px">第 ${pg + 1} / ${pages} 頁${icon('next')}</button>` : ''}</div><div class="its ${tight ? 'rl' : ''}">${tight ? p.relics.slice(pg * per, pg * per + per).map(id => (id === 'r_book' ? `<button type="button" class="card it-b" data-book="${p.pid}" aria-label="手冊">${thing('relic', id)}</button>` : infoBtn('relic', id, thing('relic', id), 'card it-b'))).join('') : rel.join('')}</div>`; }
  if (tab === 'skill') { const next = skillsForJob(p.job).find(k => !p.skills?.includes(k.id)), cs = p.cskills || [];
    body = `<div class="its-t">${JOBS[p.job].name}的技能<small>${next ? (p.exp < LEVEL_EXP[next.lv] ? `再 ${LEVEL_EXP[next.lv] - p.exp} 經驗學會${esc(SKILLS[next.id].name)}` : '升級就學會下一個') : '都學會了'}</small></div><div class="its">${skillsForJob(p.job).map(k => { const have = !!p.skills?.includes(k.id); return infoBtn('skill', k.id, `${icon(k.id, have ? 'gold' : '')}<span>${esc(k.name)}</span><small>${have ? '' : `Lv${k.lv}`}</small>`, `card it-b ${have ? '' : 'nil'}`, have); }).join('')}</div>
      <div class="its-t" style="margin-top:8px">共通技能 ${cs.length} / ${MAX_CSKILLS}<small>商店買得到</small></div><div class="its">${cs.map(id => infoBtn('cskill', id, `${thing('cskill', id)}<span>${esc(CSKILLS[id].name)}</span>`, 'card it-b', true)).join('')}${Array.from({ length: MAX_CSKILLS - cs.length }, () => '<div class="card it-b nil">空位</div>').join('')}</div>
      ${p.dream ? `<div class="sh-x">${icon('c_dream', 'gold')} 預知夢 ${p.dream.map(x => die(x, 'ivory')).join(' ')}</div>` : ''}`; }
  return `<button type="button" class="xbtn" data-peek-close aria-label="關閉">${icon('close')}</button><div class="sh-art" style="--pc:${colorSolid(p.color)}"><img src="${jobBody(p.job, jobVariant(g.players, p.pid))}" alt="">${g.crown === p.pid ? crownImg() : ''}</div>
    <div class="sh-m"><div class="sh-n">${esc(p.name)}<small>${JOBS[p.job].name}　Lv ${p.lv}${me ? '　你' : p.isAI ? '　電腦' : ''}${p.fainted ? '　昏倒' : ''}</small>${me && lvn && canLevelUp(g, p.pid) ? '<button type="button" class="btn go cta" data-lvup="1" style="min-height:40px;margin-left:auto">升級</button>' : ''}</div>
    <div class="sh-g"><div><span>體力 <b>${p.hp} / ${hm}</b></span>${bar('hp', p.hp, hm)}</div><div><span>魔力 <b>${p.mp} / ${mm}</b></span>${bar('mp', p.mp, mm)}</div><div style="grid-column:span 2"><span>經驗 <b>${lvn ? `${p.exp}　夠升級了` : nx ? `${p.exp} / ${nx}` : '滿級'}</b></span>${bar('xp', nx ? p.exp - prev : 1, nx ? nx - prev : 1)}</div></div>
    <div class="tabs" role="tablist">${tabs}</div><div class="tb-b">${body}</div></div>`;
}

// 技能手冊：一頁一種條件，標出已學習／可學習／差幾點
export function bookHtml(v, g, p) {
  const key = v.bookTab || 'lv', gr = CSKILL_GROUPS.find(x => x.key === key), now = key === 'lv' ? `你現在 Lv${p.lv}` : `你現在 ${gr.name} ${p.stats[key]}`;
  const rows = Object.keys(CSKILLS).filter(id => cskillGroup(id) === key).map(id => { const d = CSKILLS[id], gap = cskillGap(p, id), have = p.cskills.includes(id);
    return `<div class="bk-row ${have ? 'have' : gap ? 'gap' : 'ok'}">${thing('cskill', id)}<div><h3>${esc(d.name)}<small>${cskillReqText(id)}，約 ${d.price} 金幣</small></h3><p>${esc(clean(d.desc))}</p></div>${have ? '<span class="bk-st have">已學習</span>' : gap ? `<span class="bk-st gap">還差 ${gap} ${d.req.lv ? '級' : '點'}</span>` : `<span class="bk-st ok">可學習${p.cskills.length >= MAX_CSKILLS ? '<br><small class="mut">已滿 3 張</small>' : ''}</span>`}</div>`; });
  return `<button type="button" class="xbtn" data-book-close aria-label="關閉">${icon('close')}</button><h2 class="se">通用技能手冊${p.pid === v.s.myPid ? '' : `（${esc(p.name)} 的）`}　<small class="mut" style="font:500 15px var(--sans)">共通技能 ${p.cskills.length}/${MAX_CSKILLS}，${now}</small></h2>
    <div class="tabs" role="tablist">${CSKILL_GROUPS.map(x => `<button type="button" class="tab ${x.key === key ? 'on' : ''}" data-booktab="${x.key}" role="tab" aria-selected="${x.key === key}">${x.name}</button>`).join('')}</div>${rows.join('')}`;
}
