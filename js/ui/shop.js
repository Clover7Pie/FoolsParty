// 商店：3D 貨架就是商店，點架上的東西或下面的卡片選起來，看說明、買。
import { POTIONS, CSKILLS, MAX_CSKILLS, cskillReqText } from '../data.js';
import { P, priceFor, buyBlock, itemDef, canRestock, canBrew, brewCost, canLearn, pendingFor } from '../engine.js';
import { esc, icon, face, faces, clean, itemData } from './kit.js';
import { thing, item } from './icons.js';

export const kindName = o => (o.kind === 'relic' ? (o.id === 'r_book' ? '遺物，永遠 1 金幣' : '遺物，一直有效') : o.kind === 'skill' ? `共通技能，條件 ${cskillReqText(o.id)}` : '藥水，用一次');

export function shopHtml(v, g, ev, mine) {
  const me = P(g, mine.pid), open = ev.stage === 'shop' && !mine.done, purse = `<div class="purse">${item('coin')}${me.coins}</div>`;
  if (ev.stage === 'reveal') return `<div class="ev-story big">歡迎光臨！${ev.passBy ? '只有你順路進來，可以買 1 樣。' : ''}</div>`;
  // 共通技能 3 張滿了：先選要忘掉哪張
  const fp = v.forgetPick && v.forgetPick.eid === ev.id && open && ev.offers[v.forgetPick.idx]?.id === v.forgetPick.id ? v.forgetPick : null;
  if (fp) { const d = CSKILLS[fp.id];
    return `<div class="sub-t">共通技能最多 ${MAX_CSKILLS} 張：要學「${esc(d.name)}」，得先忘掉一張</div><div class="ev-wait" style="font-size:15px">忘掉的不退錢，之後在別間商店可以再買回來。</div><div class="ev-act" style="right:0">${me.cskills.map(id => `<button type="button" class="card pot" data-forget="${id}" data-buy="${fp.idx}" data-eid="${ev.id}">${thing('skill', id)}<span><span class="pn">忘掉${esc(CSKILLS[id].name)}</span><span class="pd">${cskillReqText(id)}</span></span></button>`).join('')}<button type="button" class="btn" style="margin-left:auto" data-forgetno="1">不學了</button></div>`; }
  // 調藥：選要換哪瓶
  if (open && v.brewing === ev.id && canBrew(g, ev, me.pid)) { const used = brewCost(me).map(u => POTIONS[u.id].name).join('、');
    return `<div class="sub-t">調藥：用掉 ${esc(used)}，換 1 瓶</div><button type="button" class="btn" style="position:absolute;right:0;top:-6px;min-height:40px;padding:2px 16px" data-brewno="1">不調了</button><div class="gopts">${Object.entries(POTIONS).map(([id, d]) => `<button type="button" class="btn" data-brew="${id}" data-eid="${ev.id}">${item(id)}${esc(d.name)}</button>`).join('')}</div>`; }
  const sel = v.goodSel?.eid === ev.id && ev.offers[v.goodSel.i] ? v.goodSel.i : -1;
  const goods = ev.offers.map((o, i) => { const d = itemData(o), why = buyBlock(g, ev, me, o), got = why === '已有' || why === '已學會';
    return `<button type="button" class="card good ${sel === i ? 'on' : ''} ${why && why !== '錢不夠' ? 'off' : ''} ${got ? 'sold' : ''}" data-good="${i}" aria-pressed="${sel === i}" aria-label="${esc(d.name)}">${thing(o.kind, o.id)}<span class="pr">${got ? why : `${icon('coin')}${priceFor(me, o)}`}</span></button>`; }).join('');
  let det = `<div class="hint">${open ? `點架上的東西，看它能做什麼${cheapHtml(g)}` : `你逛完了。等 ${faces(g, ev.parts.filter(x => !x.done).map(x => P(g, x.pid)))} 逛完…`}</div>`;
  if (sel >= 0) { const o = ev.offers[sel], d = itemDef(o), why = buyBlock(g, ev, me, o), full = o.kind === 'skill' && me.cskills.length >= MAX_CSKILLS;
    // 技能：隊上誰學得了
    const can = o.kind === 'skill' ? ev.parts.map(x => P(g, x.pid)).filter(p => ['', '錢不夠'].includes(buyBlock(g, ev, p, o))) : null;
    det = `<div class="gt"><h3>${esc(d.name)}<small>${kindName(o)}${can ? `　${can.length ? `學得了 ${can.map(p => face(g, p, 'mini')).join('')}` : '還沒人學得了'}` : ''}</small></h3><p>${esc(clean(d.desc))}</p></div>${open ? `<button type="button" class="btn go" data-buy="${sel}" data-eid="${ev.id}" ${why ? 'disabled' : ''}>${why || (full ? '換學' : '買')}<small>${priceFor(me, o)} 金幣</small></button>` : ''}`; }
  return `<div class="goods">${goods}</div><div class="gd">${det}</div><div class="sh-r">${purse}${open ? `<button type="button" class="btn" data-shopdone="${ev.id}">${icon('exit', 'gold')}逛完了</button>` : ''}</div>`;
}
// 殺價、調藥：放在面板上緣右邊
export function shopTools(v, g, ev, mine) {
  if (ev.stage !== 'shop' || mine.done || v.brewing === ev.id) return ''; const me = mine.pid;
  return `${canRestock(g, ev, me) ? `<button type="button" class="btn" data-restock="${ev.id}">${icon('c_haggle', 'gold')}殺價，換一批貨</button>` : ''}${canBrew(g, ev, me) ? `<button type="button" class="btn" data-brewopen="${ev.id}">${icon('c_brew', 'gold')}調藥</button>` : ''}`;
}

// 哥布林坐大：全部便宜（黑市再便宜 1）
const cheapHtml = g => (g.stop.strong?.includes('goblin') ? `<br><b>哥布林坐大，東西便宜 ${1 - (g.stop.priceMod || 0)} 金幣</b>` : '');

// 我不在店裡：站在外面看架上有什麼（只能看、不能買）。ff：快轉鈕，還沒挑東西看的時候才放
export function watchHtml(v, g, ev, ff) {
  const me = v.me, sel = v.goodSel?.eid === ev.id && ev.offers[v.goodSel.i] ? v.goodSel.i : -1;
  const goods = ev.offers.map((o, i) => `<button type="button" class="card good ${sel === i ? 'on' : ''}" data-good="${i}" aria-pressed="${sel === i}" aria-label="${esc(itemData(o).name)}">${thing(o.kind, o.id)}<span class="pr">${icon('coin')}${priceFor(me, o)}</span></button>`).join('');
  const got = ev.parts.filter(x => x.bought.length).map(x => `${face(g, P(g, x.pid), 'mini')} 買了 ${x.bought.map(b => thing(b.kind, b.id)).join('')}`).join('　');
  let det = `<div class="hint">點架上的東西，看它能做什麼${cheapHtml(g)}${got ? `<br>${got}` : ''}</div>`;
  if (sel >= 0) { const o = ev.offers[sel], d = itemDef(o), can = o.kind === 'skill' ? g.players.filter(p => canLearn(p, o.id)) : null, has = can && g.players.filter(p => p.cskills.includes(o.id));
    det = `<div class="gt"><h3>${esc(d.name)}<small>${kindName(o)}${can ? `　${can.length ? `學得了 ${faces(g, can)}` : has.length ? '' : '還沒人學得了'}${has.length ? `　已經會 ${faces(g, has)}` : ''}` : ''}</small></h3><p>${esc(clean(d.desc))}</p></div>`; }
  return `<div class="goods">${goods}</div><div class="gd">${det}</div><div class="sh-r">${sel >= 0 ? '<button type="button" class="btn go" data-lookdone="1">看完了</button>'.replace('看完了<', pendingFor(g, me.pid).some(x => !['grow', 'levelUp'].includes(x.type)) ? '看完了<small>大家在等你</small><' : '看完了<') : ff}</div>`;
}
