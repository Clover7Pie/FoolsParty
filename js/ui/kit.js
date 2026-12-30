// 遊戲畫面各區共用的小零件：頭像、數值條、變化小標籤、格子說明、人名列。
import { STAT_NAME, RULES, EVENTS, colorSolid, RACE_TRAITS, DMG_NAME, PAIR_OF, POTIONS, RELICS, CSKILLS } from '../data.js';
import { failCoins, failDamage, OWN_BONUS } from '../engine.js';
import { esc } from '../util.js';
import { jobFace, jobVariant } from '../art.js';
import { icon, evIcon, rich, clean } from './icons.js';

export const face = (g, p, cls = '') => `<span class="face ${cls}" style="--pc:${colorSolid(p.color)}"><img src="${jobFace(p.job, jobVariant(g.players, p.pid))}" alt="" draggable="false"></span>`;
export const faces = (g, list) => list.map(p => face(g, p, 'mini')).join('');
export const pct = (v, m) => Math.max(0, Math.min(100, (v / Math.max(1, m)) * 100));
export const bar = (cls, v, m) => `<i class="bar ${cls} ${cls === 'hp' && v <= m * .34 ? 'low' : ''}"><i style="width:${pct(v, m)}%"></i></i>`;
export const div = (cls, html) => (html ? `<div class="${cls}">${html}</div>` : '');
export const itemData = o => (o.kind === 'potion' ? POTIONS[o.id] : o.kind === 'skill' ? CSKILLS[o.id] : RELICS[o.id]);

// 「經驗 +2」「-1 金幣」「體力 −5」變成圖示加數字，其他的照寫
export function changeChip(t) {
  let m;
  if ((m = t.match(/^🏅 (大?成功)獎勵：\+(\d+) 金幣、經驗 \+(\d+)$/))) return `<span class="chip own">${icon('bigSuccess')}${m[1]}獎勵 ${icon('coin')}+${m[2]} ${icon('exp')}+${m[3]}</span>`;
  if ((m = t.match(/^經驗 \+(\d+)$/))) return `<span class="chip exp">${icon('exp')}經驗 +${m[1]}</span>`;
  if ((m = t.match(/^([+\-−]?)(\d+) 金幣$/))) return `<span class="chip coin ${m[1] === '+' || !m[1] ? 'pos' : 'neg'}">${icon('coin')}${m[1] === '+' || !m[1] ? '+' : '−'}${m[2]}</span>`;
  if ((m = t.match(/^體力 ([+\-−])(\d+)$/))) return `<span class="chip hp ${m[1] === '+' ? 'pos' : 'neg'}">${icon('hp')}${m[1] === '+' ? '+' : '−'}${m[2]}</span>`;
  if ((m = t.match(/^魔力 ([+\-−])(\d+)$/))) return `<span class="chip mp ${m[1] === '+' ? 'pos' : 'neg'}">${icon('mp')}${m[1] === '+' ? '+' : '−'}${m[2]}</span>`;
  if ((m = t.match(/(體力|魔力)回滿$/))) return `<span class="chip ${m[1] === '體力' ? 'hp' : 'mp'} pos">${icon(m[1] === '體力' ? 'hp' : 'mp')}${rich(t)}</span>`;
  if ((m = t.match(/^魔力透支 (\d+)，體力 [−-](\d+)$/))) return `<span class="chip hp neg">${icon('hp')}−${m[2]}<small>魔力不夠</small></span>`;
  if ((m = t.match(/(體力|魔力) \+\d+$/))) return `<span class="chip long ${m[1] === '體力' ? 'hp' : 'mp'} pos">${rich(t)}</span>`;
  if ((m = t.match(/^得到(藥水|遺物) (.+)$/))) return `<span class="chip pos" title="得到${m[1]}">${rich(m[2])}</span>`;
  if ((m = t.match(/可以升到 (\d+) 級/))) return `<span class="chip pos">${icon('levelup')}可以升級</span>`;
  return `<span class="chip long">${rich(t)}</span>`;
}

// 一格是什麼：發光格子、骰子按鈕、小地圖共用
export function squareInfo(g, me, to) {
  const sq = g.stop.path[to];
  if (sq.type === 'goal') return { icon: 'goal', name: '終點' };
  if (sq.type === 'shop') return { icon: 'shop', name: '商店' };
  if (sq.type === 'start') return { icon: 'start', name: '起點' };
  if (sq.lucky) return { icon: 'lucky', name: EVENTS[sq.ev].name };
  if (me?.relics.includes('r_ear')) return { icon: evIcon(sq.ev), name: EVENTS[sq.ev].name };
  return { icon: 'event', name: '事件' };
}

// 事件類型：戰鬥事件、力量事件、智慧事件・合力…（點了看規則）
export const eventTypeName = def => (def.type === 'free' ? '劇情事件' : def.type === 'fight' ? '戰鬥事件' : `${STAT_NAME[def.stat]}事件${{ pool: '・合力', race: '・搶先' }[def.type === 'challenge' ? def.mode : ''] || ''}`);
export const eventTypeIcon = def => (def.type === 'free' ? 'free' : def.type === 'fight' ? 'fight' : def.stat);
const hit = ev => `扣 ${failDamage('fail', ev.level)} 體力（大失敗 ${failDamage('bigFail', ev.level)}）`;
const pay = ev => `賠 ${failCoins('fail', ev.level)} 金幣（大失敗 ${failCoins('bigFail', ev.level)}）`;
// 自己判定成功另外多拿的那份
const own = ev => { const a = OWN_BONUS.success(ev.level), b = OWN_BONUS.bigSuccess(ev.level); return `自己判定成功，另外多拿成功獎勵：${a.coins} 金幣、${a.exp} 經驗（大成功 ${b.coins} 金幣、${b.exp} 經驗）。`; };
export function eventRules(def, ev) {
  if (def.type === 'free') return ['不用判定，經驗 +1。'];
  if (def.type === 'fight') {
    const m = def.monster, gob = m.race === 'goblin';
    const res = ['str', 'int', 'agi'].map(k => { const v = gob ? 0 : m.resist[k] || 0; return `${STAT_NAME[k]} ${v < 0 ? '−' : '+'}${Math.abs(v)}`; }).join('、');
    return [
      '每人攻擊一次：戰士、騎士用力量，法師、僧侶用智慧，遊俠、盜賊用敏捷。',
      `打這隻怪物的加減：${res}。`,
      `怪物攻擊力 ${2 * ev.level + 6 + (gob ? 2 : 0)}，${DMG_NAME[m.dmg]}傷害，用${STAT_NAME[m.dmg]}÷3 減傷${m.dmg === 'spi' ? '，先扣魔力' : ''}。`,
      `獎勵看全隊最好的結果，不是大成功的人都會受傷。${ev.boss ? '' : `全隊都失敗就要${pay(ev)}。`}`,
      ...(ev.boss ? [] : [own(ev)]),
      ...(m.race ? [`${RACE_TRAITS[m.race]}。`] : []),
    ].map(clean);
  }
  if (def.type === 'crisis') return [`躲過拿經驗，失敗${def.lossCoins ? '扣金幣' : `扣體力${def.stat === 'spi' ? '（先扣魔力，不夠的部分 ×2 扣體力）' : ''}，還要${pay(ev)}`}。`, `被拉進來的人目標值 −2${def.lossCoins ? '' : '，只受傷、不賠錢'}。`, '達到目標值就成功；差 4 以內失敗，再低就大失敗，扣得更多。', own(ev)];
  const how = '達到目標值就成功，超過 4 以上大成功；差 4 以內失敗，再低就大失敗。' + `失敗${hit(ev)}${def.boss || (def.outcomes?.fail?.coinsAdd || 0) < 0 ? '' : `，還要${pay(ev)}`}。`;
  const out = [{ pool: '合力：最高的人當代表，其他人差 4 以內每人幫 +1（最多 +3）。', each: '各自判定，各拿各的結果。', race: '搶先：兩顆骰子加起來最大的人最快，先出手；失手就換下一個。' }[def.mode]];
  if (def.nature === 'bad' && def.mode !== 'pool') out.push(`被拉進來的人改用${STAT_NAME[PAIR_OF[def.stat]]}躲開，目標值 −2。`);
  return [...out, how, ...(def.boss ? [] : [own(ev)])];
}
export { esc, icon, clean, rich, RULES };
