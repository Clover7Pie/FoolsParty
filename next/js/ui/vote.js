// 投票選下一站：三張目的地卡片（之後會放到旅行地圖上）。
import { placeArt } from './placeart.js';
import { esc, icon, faces, clean } from './kit.js';
import { P } from '../engine.js';

export function voteHtml(v, g) {
  const me = v.s.myPid, vt = g.vote, done = vt.votes[me];
  const wait = g.players.filter(p => !vt.votes[p.pid]);
  const cards = vt.options.map(o => {
    const who = Object.entries(vt.votes).filter(([, x]) => x === o.locId).map(([pid]) => P(g, pid)), mine = done === o.locId;
    return `<button type="button" class="vo ${mine ? 'on' : ''}" data-vote="${o.locId}" aria-pressed="${mine}"><span class="pic" style="background-image:url('${placeArt(o.locId)}')"></span>${icon(o.locId, 'gold')}<h3>${esc(o.name)}</h3><p>${esc(clean(o.rumor))}</p><span class="vv">${faces(g, who)}</span><span class="vb">${mine ? '已選這裡' : '去這裡'}</span></button>`;
  }).join('');
  const lore = vt.lore?.[me]; // 博學：只有自己看得到
  return `<div class="vote-h"><h2>下一站要去哪裡？</h2><p class="mut">${done ? `等 ${faces(g, wait)} 選好就出發，還可以改` : '只聽得到傳聞。票數一樣就抽籤'}</p>${lore ? `<p class="vote-lore">${icon('c_lore', 'gold')} 博學：聽說${esc(clean(lore.rumor))}另外，${esc(clean(lore.faction))}。</p>` : ''}</div><div class="vote-r">${cards}</div>`;
}
