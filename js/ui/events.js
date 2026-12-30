// 事件面板：上面是 3D 演出，下面是對話框。
//   決定（要擲幾以上、藥水、技能）→ 骰桌 → 改骰子 → 結果
// 這裡只產生 HTML；畫面狀態（選起來的藥水、演出播完了沒）放在 GameView。
import { STAT_NAME, RULES, POTIONS, EVENTS, TIER_NAME } from '../data.js';
import {
  P, judgeInfo, partTotal, partTier, fateTier, canReroll, canFate, rerollCostFor, chanceAtLeast, declarables, canSpark, canDream,
  swapTargets, inheritTargets, tierWith, rerollPayer, failCoins, failDamage, hasSkill, teamChance, isFailTier,
} from '../engine.js';
import { esc, div, icon, face, faces, changeChip, clean } from './kit.js';
import { item, die } from './icons.js';
import { jobBody, jobVariant, monsterArt, SHOP_ART, artUrl, MONSTER_ART } from '../art.js';
import { colorSolid } from '../data.js';

const pcText = c => (c <= 0 ? 0 : c >= 1 ? 100 : Math.min(99, Math.max(1, Math.round(c * 100))));

// 一個人這次判定的算式：2D6＋等級＋能力加成＋骰子加成＝2D6＋7＋藥水。目標值N，要擲N以上，約N%
// potion：試算喝這瓶會怎樣（不給就看他已經用掉的）
export function potionPlus(g, ev, pt, id) { return judgeInfo(g, ev, { ...pt, potion: id }).base - judgeInfo(g, ev, { ...pt, potion: null }).base; }
export function formula(g, ev, pt, potion = pt.potion) {
  const p = P(g, pt.pid);
  const sg = v => `${v < 0 ? '－' : '＋'}${Math.abs(v)}`;
  const base = judgeInfo(g, ev, { ...pt, potion: null });
  const cur = { ...pt, potion };
  const info = potion ? judgeInfo(g, ev, cur) : base;
  const plus = info.base - base.base;
  // items：等級、能力（或戰術指導）、骰數，其他（怪物抗性、遺物、技能）有加減才會在裡面
  const name = n => esc(clean(n.replace(/（.*）/, '')));
  const dice = base.items.find(([n]) => /^骰數\d/.test(n));
  const [, stat, ...rest] = base.items;
  const statName = stat[0].startsWith('戰術指導') ? '戰術指導' : STAT_NAME[base.stat];
  const extra = rest.filter(x => x !== dice).map(([n, v]) => `${v < 0 ? '－' : '＋'}${name(n)}${Math.abs(v)}`).join('');
  // 身上有這次能加點數的藥水、還沒選：算式後面留「＋藥水」
  const canAdd = !potion && ev.stage === 'potion' && !pt.decided && p.potions.some(id => potionPlus(g, ev, pt, id) > 0);
  const tail = plus ? `<b class="fx-pot">${sg(plus)}</b>` : canAdd ? '<span class="fx-q">＋藥水</span>' : '';
  const text = `2D6＋等級${p.lv}${stat[1] < 0 ? '－' : '＋'}${statName}${Math.abs(stat[1])}＋骰子加成${dice ? dice[1] : 0}${extra}＝2D6${sg(base.base)}${tail}。${chanceText(g, ev, info, cur)}`;
  return { info, plus, text, cur };
}
// 合力事件看全隊，其他看自己。6-6 一定成功、1-1 一定失敗，所以要擲的數字在 3～12 之間
const needOf = info => Math.min(12, Math.max(3, info.tn - info.base));
function chanceText(g, ev, info, pt) {
  if (EVENTS[ev.defId].mode === 'pool') return `目標值<b>${ev.tn}</b>，全隊約${pcText(teamChance(g, ev, pt))}%`;
  const need = needOf(info);
  return `目標值<b>${info.tn}</b>，要擲<b>${need}</b>以上，約${pcText(chanceAtLeast(need))}%`;
}
export function odds(g, ev, pt, potion = pt.potion) {
  const { info, cur } = formula(g, ev, pt, potion), pool = EVENTS[ev.defId].mode === 'pool', need = needOf(info), c = pcText(pool ? teamChance(g, ev, cur) : chanceAtLeast(need));
  return { pool, need, c, tn: pool ? ev.tn : info.tn, html: `<div class="odds ${c >= 60 ? 'hi' : c < 35 ? 'lo' : ''}">${pool ? `<span>全隊合力，目標 <b>${ev.tn}</b></span>` : `<span>要擲 <b>${need}</b> 以上</span>`}<span class="pc">${pool ? '全隊約' : '約'} <b>${c}%</b></span>${ev.stage === 'potion' ? stakeHtml(ev, pt) : ''}</div>` };
}
// 失敗會怎樣：受傷、賠幾枚金幣（先講清楚，失敗才有感覺）
export function stakeHtml(ev, pt) {
  const def = EVENTS[ev.defId], pulled = pt.role === 'crisis' && pt.pid !== ev.owner, L = ev.level, fight = def.type === 'fight', hurt = !(pt.role === 'crisis' && def.lossCoins && def.type === 'crisis'), dmg = `${failDamage('fail', L)}～${failDamage('bigFail', L)}`;
  const pay = !def.boss && (def.lossCoins || !pulled) && !((def.outcomes?.fail?.coinsAdd || 0) < 0);
  return hurt || pay ? `<span class="stake">失敗：${hurt ? `${icon(def.type === 'crisis' && def.stat === 'spi' ? 'mp' : 'hp')}${fight ? '受傷' : `扣 ${dmg}`}` : ''}${pay ? `${icon('coin', 'stk')}賠 ${failCoins('fail', L)}～${failCoins('bigFail', L)}` : ''}</span>` : '';
}
// 選到不會加點數的藥水時，寫它會做什麼
function potionNote(g, ev, pt, id) {
  if (!id) return '';
  const d = POTIONS[id];
  if (id === 'p_smoke' && pt.pid === ev.owner) return '事件是你踩到的，不能溜走，喝了沒有效果。';
  if (d.stat && !potionPlus(g, ev, pt, id)) return `這次用${STAT_NAME[judgeInfo(g, ev, pt).stat]}判定，喝${d.name}不會加點數。`;
  return d.stat || id === 'p_dice' ? '' : d.desc;
}
// 會隨藥水預覽變動的那一塊：故事（或藥水說明）、要擲幾以上、算式
export function fxHtml(g, ev, pt, id) {
  const note = potionNote(g, ev, pt, id), def = EVENTS[ev.defId];
  return `${note ? `<div class="ev-story" style="color:#ffd9a0">${esc(note)}</div>` : `<div class="ev-story">${esc(clean(def.intro))}</div>`}${odds(g, ev, pt, id || null).html}<div class="fx-line">${formula(g, ev, pt, id || null).text}</div>`;
}

// 選藥水那一步可以宣告的技能（再按一次取消）
const DECL = {
  allin: ['c_allin', '孤注一擲', '超過 2 就大成功，沒成功就大失敗'],
  brute: ['c_brute', '蠻幹', '改用力量，目標值 +2'],
  sacrifice: ['c_sacrifice', '捨身', '判定 +4，但照失敗受傷'],
  slip: ['c_slip', '腳底抹油', '溜走，往前 1 格'],
};
function declareBtns(g, ev, pt) {
  const can = declarables(g, ev, pt);
  if (!can.length) return '';
  return `<div class="decl">${can.map(w => `<button type="button" class="btn ${pt[w] ? 'on' : ''}" data-declare="${w}" data-eid="${ev.id}" aria-pressed="${!!pt[w]}" title="${DECL[w][2]}">${icon(DECL[w][0], 'gold')}${DECL[w][1]}</button>`).join('')}</div>`;
}
const waitLine = (g, ev, test, what) => { const l = ev.parts.filter(test).map(pt => P(g, pt.pid)); return l.length ? `<div class="ev-wait">等 ${faces(g, l)} ${what}…</div>` : ''; };

// ---------- 決定 ----------
export function decideHtml(v, g, ev, mine) {
  const def = EVENTS[ev.defId], me = P(g, mine.pid);
  if (ev.stage === 'reveal' || def.type === 'free') {
    const o = P(g, ev.owner), rest = ev.parts.filter(x => x.pid !== ev.owner).map(x => P(g, x.pid)), lie = (ev.downs || []).map(id => P(g, id));
    const who = ev.boss ? '' : ev.owner !== mine.pid ? `${face(g, o, 'mini')} ${esc(o.name)} 把你拉進來了！` : rest.length ? `${faces(g, rest)} 也被你拉進來了！` : '', lies = lie.length ? `${who && '<br>'}${faces(g, lie)} 昏倒了，躺在旁邊` : '';
    return `<div class="ev-story big">${esc(clean(def.intro))}</div><div class="ev-wait" style="font-size:18px;color:#ffe0a0">${who}${lies}</div>`;
  }
  const on = ['allin', 'brute', 'sacrifice'].filter(w => mine[w]).map(w => `${DECL[w][1]}：${DECL[w][2]}`).join('；');
  if (ev.stage !== 'potion' || mine.decided) {
    const used = mine.potion ? `<div class="ev-wait">${item(mine.potion)} 用了${POTIONS[mine.potion].name}</div>` : '';
    return `<div class="fx" data-eid="${ev.id}">${fxHtml(g, ev, mine, mine.potion)}</div><div class="ev-act" style="flex-wrap:wrap;align-items:center">${used}${on ? `<div class="ev-wait">${on}</div>` : ''}${ev.stage === 'potion' ? waitLine(g, ev, x => !x.decided, '決定') : ''}</div>`;
  }
  const decl = declareBtns(g, ev, mine);
  if (mine.slip) return `<div class="fx" data-eid="${ev.id}"><div class="ev-story">${esc(clean(def.intro))}</div><div class="odds"><span>腳底抹油，溜走！</span></div><div class="fx-line">不參加、沒損失，往前走 1 格（這站剩 ${me.slipLeft} 次）。</div></div>${decl}<div class="ev-act"><button type="button" class="btn go cta" data-potion="" data-eid="${ev.id}">溜！</button></div>`;
  const sel = v.selectedPotion(ev, me), many = me.potions.length > 3;
  const pots = me.potions.map((id, i) => {
    const d = POTIONS[id], off = (d.stat && !potionPlus(g, ev, mine, id)) || (id === 'p_smoke' && ev.owner === mine.pid);
    return `<button type="button" class="card pot ${off ? 'meh' : ''} ${many ? 's5' : ''} ${sel?.i === i ? 'on' : ''}" data-potsel="${id}" data-eid="${ev.id}" data-i="${i}" aria-pressed="${sel?.i === i}" title="${esc(d.name)}：${esc(d.desc)}">${item(id)}<span><span class="pn">${esc(d.name)}</span><span class="pd">${off ? '能喝，沒效果' : d.short || `${STAT_NAME[d.stat]} +${RULES.POTION_BONUS + (hasSkill(me, 'r_brew') ? 1 : 0)}`}</span></span></button>`;
  }).join('');
  const go = !me.potions.length ? '擲骰' : !sel ? '不喝，擲骰' : sel.id === 'p_smoke' && ev.owner !== mine.pid ? '丟煙霧彈溜走' : '用掉，擲骰';
  return `<div class="fx" data-eid="${ev.id}">${fxHtml(g, ev, mine, sel?.id)}</div>${decl}<div class="ev-act">${pots}<button type="button" class="btn go cta" ${sel || many ? 'style="font-size:18px;min-width:150px"' : ''} data-potion="${sel ? sel.id : ''}" data-eid="${ev.id}">${icon('die')}${go}</button></div>`;
}

// ---------- 改骰子 ----------
// 碰到魔王軍：擲骰前先比精神，輸了就被嚇到。擲骰的時候寫在骰桌上面
export const scareHtml = pt => (!pt.fear ? '' : `<span class="scare ${pt.fear.ok ? 'ok' : ''}">精神判定 ${die(pt.fear.a, 'ivory')}${die(pt.fear.b, 'ivory')} ${pt.fear.ok ? '過關，沒被嚇到' : '沒過：<b>你被嚇到了！</b>這場不能用魔力重丟'}</span>`);
// 花魔力重丟：{ ok, cost, by（誰幫忙付）, why（不能丟的原因） }
export function rerollInfo(g, ev, pt) {
  const p = P(g, pt.pid), cost = rerollCostFor(g, ev, pt), ok = canReroll(g, ev, pt), payer = ok && cost ? rerollPayer(g, ev, pt) : null;
  const why = ok ? '' : pt.spark ? '用了靈光一閃，不能再改骰子' : pt.noMp ? '被魔王軍嚇到了，這場不能用魔力重丟' : p.mp < cost ? `魔力不夠：重丟要 ${cost}，你有 ${p.mp}` : '現在不能重丟';
  return { ok, cost, by: payer && payer !== p ? payer : null, why };
}
export function adjustParts(g, ev, mine) {
  const me = P(g, mine.pid), t = partTier(g, ev, mine), tot = partTotal(g, ev, mine), tn = judgeInfo(g, ev, mine).tn, open = !mine.adjusted, col = colorSolid(me.color);
  const q = rerollInfo(g, ev, mine), rr = open && q.ok;
  // 骰子和「重丟」永遠都在；不能丟就變灰，按了會說為什麼（原因也直接寫在下面）
  const dice = `<div class="dd">${mine.dice.map((v, k) => `<button type="button" data-die="${k}" class="${rr ? 'can' : 'no'}" ${rr ? `data-reroll="${k}" data-eid="${ev.id}"` : open ? `data-norr="${esc(q.why)}"` : 'disabled'} aria-label="重丟 ${v} 這顆${rr ? '' : `（${esc(q.why)}）`}">${die(v, '', col)}${open ? `<small>${q.cost ? `重丟 ${icon('mp')}${q.cost}` : '免費重丟'}</small>` : ''}</button>`).join('')}</div>${open ? `<div class="dw ${q.ok ? 'ok' : ''}">${q.ok ? (q.by ? `點一顆骰子重丟，${esc(q.by.name)} 用心靈連結幫你付` : q.cost ? `點一顆骰子，花 ${q.cost} 魔力重丟（你有 ${me.mp}）` : '點一顆骰子重丟，這次免費') : esc(q.why)}</div>` : ''}`;
  let mid = `<div class="tot">達成值 <b class="t-${t}">${tot}</b> / ${tn}</div><div class="tr t-${t}">${TIER_NAME[t]}</div>`;
  // 搶先事件：現在誰的點數最大
  if (EVENTS[ev.defId].mode === 'race' && ev.parts.length > 1) { const S = x => x.dice[0] + x.dice[1], o = ev.parts.filter(x => x !== mine && x.dice && !x.slip).sort((a, b) => S(b) - S(a))[0], my = S(mine); if (o) mid += `<div class="rc">你 <b>${my}</b> 點${my > S(o) ? '，現在最快' : `<br>${my === S(o) ? '一樣快' : '最快'}：${face(g, P(g, o.pid), 'mini')} <b>${S(o)}</b> 點`}</div>`; }
  if (!open) return { dice, mid, skills: [waitLine(g, ev, x => !x.adjusted, '決定要不要改骰子') || '<div class="ev-wait">馬上揭曉…</div>'], go: '' };
  const sk = [], b = (attr, ic, name, note, off) => sk.push(`<button type="button" class="btn" ${attr} ${off ? 'disabled' : ''}>${icon(ic, 'gold')}<span>${name}<br><span class="mut" style="font-weight:500">${note}</span></span></button>`);
  const to = x => `變<span class="t-${x}">${TIER_NAME[x]}</span>`, cf = canFate(g, ev, mine);
  b(`data-fate="${ev.id}"`, 'fate', '命運變轉', cf ? `翻成 ${mine.dice.map(x => 7 - x).join('、')}，${to(fateTier(g, ev, mine))}` : me.fate ? '這次不能用' : '這站用過了', !cf);
  // 共通技能：祈願、靈光一閃、預知夢、偷天換日、傳承
  if (hasSkill(me, 'c_wish') && cf) mine.dice.forEach((x, k) => b(`data-fate="${ev.id}" data-k="${k}"`, 'c_wish', `祈願翻 ${x}`, `變 ${7 - x}，${to(fateTier(g, ev, mine, k))}`));
  if (canSpark(g, ev, mine)) b(`data-spark="${ev.id}"`, 'c_spark', '靈光一閃', `花 ${me.lv} 魔力，直接成功`);
  if (canDream(g, ev, mine)) b(`data-dream="${ev.id}"`, 'c_dream', '預知夢', `換成 ${me.dream.join('、')}，${to(tierWith(g, ev, mine, me.dream))}`);
  for (const o of swapTargets(g, ev, mine)) b(`data-swap="${o.pid}" data-eid="${ev.id}"`, 'c_swap', `跟 ${esc(P(g, o.pid).name)} 交換`, `你${to(tierWith(g, ev, mine, o.dice))}，對方${to(tierWith(g, ev, o, mine.dice))}`);
  for (const o of inheritTargets(g, ev, mine)) b(`data-fategive="${o.pid}" data-eid="${ev.id}"`, 'c_inherit', `傳承給 ${esc(P(g, o.pid).name)}`, `翻成 ${o.dice.map(x => 7 - x).join('、')}，${to(fateTier(g, ev, o))}`);
  const rows = []; if (sk.length > 2) for (let i = 0; i < sk.length; i += 2) rows.push(`<div class="sk" style="grid-template-columns:1fr 1fr;margin-bottom:5px" data-two="1">${sk[i]}${sk[i + 1] || ''}</div>`); else rows.push(...sk.map(x => `<div class="sk" style="margin-bottom:5px">${x}</div>`));
  return { dice, mid, skills: rows, go: `<button type="button" class="btn go" data-adjdone="${ev.id}">就這樣</button>` };
}

// ---------- 結果 ----------
// 大標題要寫什麼：合力和戰鬥看全隊，其他看自己
// 看「拿到什麼」（reward），不是擲出什麼：搶先事件擲得再好，被別人先搶走就是「沒搶到」
export const gotTier = r => (r ? r.reward || r.tier : null);
export function headTier(ev, me) {
  const def = EVENTS[ev.defId]; if (def.type === 'free' || !ev.results) return null;
  return gotTier(ev.results.find(r => r.pid === me)) || ev.groupTier || gotTier(ev.results[0]);
}
const raceWinner = ev => ev.results.find(r => !['miss', 'fail', 'bigFail', 'escaped'].includes(gotTier(r)));
// 搶先事件：照出手順序，[{ p, sum（兩顆骰子合計）, r }]
export const raceOrder = (g, ev) => (EVENTS[ev.defId]?.mode === 'race' && ev.order ? ev.order.map(pid => ({ p: P(g, pid), r: ev.results?.find(r => r.pid === pid) })).filter(x => x.r?.dice).map(x => ({ ...x, sum: x.r.dice[0] + x.r.dice[1] })) : []);
// 演的時候寫在下面：誰的點數最大、誰先出手
export function raceLine(g, ev) { const L = raceOrder(g, ev); return L.length < 2 ? '' : `<span class="rl">${L.map((x, i) => `<span class="${i ? '' : 'f'}">${face(g, x.p, 'mini')}<b>${x.sum}</b> 點${i ? '' : '，最快！'}</span>`).join('')}</span>`; }
// 為什麼是這個人搶到
function raceNote(g, ev, me) {
  const L = raceOrder(g, ev); if (L.length < 2) return ''; const w = raceWinner(ev), i = L.findIndex(x => x.p.pid === w?.pid), F = L[0], W = L[i], n = x => (x.p.pid === me ? '你' : esc(x.p.name)), M = L.find(x => x.p.pid === me);
  if (!w) return `${n(F)}的點數最大（${F.sum}），最先出手，可是大家都失手了`;
  if (i === 0) { const tie = M && M !== W && M.sum === W.sum; return `${n(W)}${tie ? `跟你一樣是 ${W.sum} 點，搶先一步出手` : `的點數最大（${W.sum}），最先出手`}，搶到了${M && gotTier(M.r) === 'miss' ? '！你只拿到經驗' : '！'}`; }
  return `${i === 1 ? `${n(F)}的點數最大（${F.sum}）` : `點數比較大的 ${i} 個人`}，可是失手了，換${n(W)}（${W.sum}）搶到！${M && gotTier(M.r) === 'miss' ? '你只拿到經驗' : ''}`;
}
export function headNote(g, ev, me) {
  const def = EVENTS[ev.defId], mine = ev.results?.find(r => r.pid === me);
  if (mine?.tier === 'escaped' || (mine?.role === 'crisis' && def.type !== 'crisis')) return '';
  if (def.mode === 'race') return raceNote(g, ev, me);
  if (def.mode === 'pool' && ev.pool) return `代表 ${esc(P(g, ev.pool.rep).name)}，加上 ${ev.pool.helpers} 個幫手，${ev.pool.val} / ${ev.tn}`;
  if (def.type === 'fight') return isFailTier(ev.groupTier) ? '全部失敗，各自照自己的結果' : '全隊最好的結果大家都拿，自己成功的人再多拿成功獎勵';
  return '';
}
// 損失排最前面、用實際少掉的數字（r.delta）；自己的放大。用掉的那幾條從 ch 拿掉，才不會寫兩次
function losses(r, ch, big, down) {
  const d = r.delta; if (!d) return ''; const out = [], c = big ? ' big' : '', cut = re => { for (let i = ch.length - 1; i >= 0; i--) if (re.test(ch[i])) ch.splice(i, 1); };
  if (!d.hp && down) cut(/^體力 [−-]\d+$/); // 本來就昏倒了，沒有體力可以再扣
  if (d.hp < 0) { out.push(`<span class="chip hp neg${c}">${icon('hp')}−${-d.hp}</span>`); cut(/^體力 [−-]\d+$|^魔力透支/); }
  const base = d.coins + (d.faintCoins || 0); // 昏倒掉的錢另外寫
  if (base < 0) { out.push(`<span class="chip coin neg${c}">${icon('coin')}−${-base}</span>`); cut(/^-\d+ 金幣$/); }
  if (d.mp < 0) { out.push(`<span class="chip mp neg${c}">${icon('mp')}−${-d.mp}</span>`); cut(/^魔力 [−-]\d+$/); }
  if (d.faint) { out.push(`<span class="chip ko${c}">${icon('faint')}昏倒${d.faintCoins ? `，掉了 ${d.faintCoins} 金幣` : ''}</span>`); cut(/昏倒了！/); if (big) ch.push('下次輪到你才站起來'); }
  return out.join('');
}
export function resultBlocks(g, ev, me) {
  const def = EVENTS[ev.defId], groups = [], note = headNote(g, ev, me), out = [], race = def.mode === 'race', RO = raceOrder(g, ev);
  // 同一段故事的人排在一起（你那段先），故事和它的人放在同一塊
  for (const r of ev.results.slice().sort((a, b) => (b.pid === me) - (a.pid === me))) {
    let gp = groups.find(x => x.text === (r.text || '')); if (!gp) groups.push(gp = { text: r.text || '', rows: [] });
    const p = P(g, r.pid), team = def.mode === 'pool' || def.type === 'fight', show = race ? gotTier(r) : r.tier, ch = r.changes.slice();
    // 回滿的只寫在故事裡，這裡補成看得到的標籤
    const heal = r.role !== 'crisis' && def.outcomes?.[gotTier(r)]?.heal; if (heal) ch.unshift(heal === 'hp' ? '體力回滿' : '魔力回滿');
    if (r.pid !== me) for (let i = ch.length - 1; i >= 0; i--) if (/可以升到/.test(ch[i])) ch.splice(i, 1); // 別人能不能升級不用寫
    const mineRow = r.pid === me, L = losses(r, ch, mineRow, p.fainted);
    gp.rows.push(`<div class="er-c-row ${mineRow ? 'me' : ''}">${face(g, p, 'mini')}<b class="nametag">${esc(p.name)}</b>${def.type === 'free' ? '' : `<span class="tb t-${show}">${TIER_NAME[show]}</span>`}${RO.length > 1 && r.dice ? `<span class="chip fast ${RO[0].p.pid === r.pid ? 'f1' : ''}">第 ${RO.findIndex(x => x.p.pid === r.pid) + 1} 快　${r.dice[0] + r.dice[1]} 點</span>` : ''}${r.val != null && !(team && def.mode === 'pool') ? `<small class="mut">${r.val}/${r.tn}</small>` : ''}${r.reward && r.reward !== r.tier && !team && !race ? `<small class="mut">拿${TIER_NAME[r.reward]}的獎勵</small>` : ''}${L}${ch.length ? ch.map(changeChip).join('') : L ? '' : '<small class="mut">沒有變化</small>'}</div>`);
  }
  // 每個人的故事都不一樣時排緊一點，一頁看得完大家
  const cls = groups.length > 2 ? ' tight' : ev.results.length > 3 ? ' mid' : '';
  groups.forEach((gp, i) => out.push(`<div class="er-grp${cls}">${gp.text ? div('er-t', esc(clean(gp.text))) : ''}${i ? '' : div('er-note', note)}${gp.rows.join('')}</div>`));
  return out;
}

// 對話框左邊的立繪
export function portrait(g, ev, me) {
  if (ev.kind === 'shop') return { url: artUrl(SHOP_ART.keeper), w: 230, by: -96 };
  if (ev.stage !== 'result' && (ev.boss || (EVENTS[ev.defId].type === 'fight' && MONSTER_ART[ev.defId]))) return { url: monsterArt(ev.defId, ev.boss), w: 230, by: -56 };
  const p = P(g, ev.parts.some(x => x.pid === me) ? me : ev.owner);
  return { url: jobBody(p.job, jobVariant(g.players, p.pid)), w: 250, by: -84 };
}
