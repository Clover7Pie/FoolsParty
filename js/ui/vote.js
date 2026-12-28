// 投票選下一站：地圖上插著能去的地方，下面一排是每個地方的傳聞和「去這裡」。
// 點地圖上的旗子或下面的卡片，鏡頭會靠過去看一眼；按「去這裡」才是投票（沒走之前都能改）。
import { esc, icon, faces, clean } from './kit.js';
import { P } from '../engine.js';
import { FACTIONS, LOCATIONS } from '../data.js';
import { breakLine } from './talk.js';

// 不去的話誰會變強：另一個選項也是同一個勢力的話，兩個都不去才會
const mainOf = id => LOCATIONS[id].main;
function skipLine(vt, o) {
  const k = mainOf(o.locId), twin = vt.options.some(x => x !== o && mainOf(x.locId) === k);
  return `<p class="vk">${icon(k)}${twin ? '兩個都不去' : '不去的話'}，<b>${FACTIONS[k].name}</b>會變強</p>`;
}

export function voteHtml(v, g) {
  const me = v.s.myPid, vt = g.vote, done = vt.votes[me], wait = g.players.filter(p => !vt.votes[p.pid]);
  const cards = vt.options.map(o => {
    const who = Object.entries(vt.votes).filter(([, x]) => x === o.locId).map(([pid]) => P(g, pid)).filter(Boolean), mine = done === o.locId;
    return `<div class="vc card ${mine ? 'on' : ''} ${v.voteSel === o.locId ? 'sel' : ''}" data-vsel="${o.locId}"><h3>${icon(o.locId, 'gold')}${esc(o.name)}</h3><p>${esc(breakLine(clean(o.rumor), 18)).replace('\n', '<br>')}</p>${skipLine(vt, o)}<div class="vf"><span class="vv">${faces(g, who)}</span><button type="button" class="btn ${mine ? 'on' : 'go'}" data-vote="${o.locId}" aria-pressed="${mine}">${mine ? `${icon('success')}已選這裡` : '去這裡'}</button></div></div>`;
  }).join('');
  const lore = vt.lore?.[me]; // 博學：只有自己看得到
  return `<div class="vote-h"><h2>下一站要去哪裡？</h2><p>${done ? (wait.length ? `等 ${faces(g, wait)} 選好就出發，還可以改` : '出發！') : '大家一起投票，票數一樣就抽籤'}</p></div>${lore ? `<p class="vote-lore">${icon('c_lore', 'gold')}<span>博學：聽說${esc(clean(lore.rumor))}另外，${esc(clean(lore.faction))}。</span></p>` : ''}<div class="vote-r n${vt.options.length}">${cards}</div>`;
}
