// 事件畫面：背景＋被捲進事件的角色＋怪物（戰鬥）或商店櫃台（商店）
// 用到的圖都從 art.js 的清單拿，換圖只要改那份清單。
import { jobBody, monsterArt, bgArt, artUrl, SHOP_ART } from '../art.js';
import { colorSolid } from '../data.js';
import { esc } from '../util.js';

// 角色站位（左緣佔畫面寬度的百分比）：第 1、3 人在左，第 2、4 人在右，右邊的人轉身面向中間
const SLOTS = [
  { left: 13, back: false, flip: false },
  { left: 63, back: false, flip: true },
  { left: 0, back: true, flip: false },
  { left: 76, back: true, flip: true },
];

function hero(p, i, anim) {
  const s = SLOTS[i] || SLOTS[i % 4];
  const src = jobBody(p.job);
  const c = colorSolid(p.color);
  const img = src ? `<img src="${src}" alt="" draggable="false">` : `<div class="sc-noart" style="background:${c}">${esc(p.name.slice(0, 1))}</div>`;
  return `<div class="sc-actor ${s.back ? 'back' : ''} ${s.flip ? 'flip' : ''} ${anim}" style="left:${s.left}%;--c:${c};animation-delay:${i * 0.2}s">
    ${img}<span class="sc-name">${esc(p.name)}</span></div>`;
}

// o: { locId, kind: 'fight' | 'shop' | 'event', heroes: [{ name, color, job }], defId, boss, emoji, title, sub, tier, tierName, toggle }
export function sceneHtml(o) {
  const fight = o.kind === 'fight' || o.boss;
  const anim = fight ? 'lunge' : 'bob';
  const heroes = o.heroes.slice(0, 4).map((p, i) => hero(p, i, anim)).join('');
  let middle = '', bg = '';
  if (o.kind === 'shop') {
    const k = artUrl(SHOP_ART.keeper);
    bg = `<div class="sc-shop"><div class="sc-shelf s1"><span>🧪🧪⚗️🧪🍶🧪⚗️</span></div><div class="sc-shelf s2"><span>📦🛡️💍📜🔮💍📜</span></div></div>`;
    middle = `${k ? `<div class="sc-keeper"><img src="${k}" alt="" draggable="false"></div>` : ''}<div class="sc-counter"></div>`;
  } else {
    bg = `<div class="sc-bg" style="background-image:url(${bgArt(o.locId)})"></div><div class="sc-floor"></div>`;
    if (fight) {
      middle = `<div class="sc-monster bob"><img src="${monsterArt(o.defId, o.boss)}" alt="" draggable="false"></div>`
        + (o.heroes.length ? '<div class="sc-spark" style="left:36%"></div>' : '') + (o.heroes.length > 1 ? '<div class="sc-spark" style="left:55%;animation-delay:.2s"></div>' : '');
    } else middle = `<div class="sc-sign bob">${o.emoji || '❓'}</div>`;
  }
  const tier = o.tier ? `<div class="sc-tier tier-${o.tier}">${esc(o.tierName)}</div>` : '';
  return `<div class="scene ${o.kind === 'shop' ? 'shop' : ''}">${bg}${middle}${heroes}
    <div class="sc-cap">${esc(o.emoji || '')} ${esc(o.title)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div>${tier}${o.toggle || ''}</div>`;
}
