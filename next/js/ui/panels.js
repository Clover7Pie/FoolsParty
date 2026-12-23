// 選單和從選單打開的視窗：怎麼玩、紀錄、素材出處。大廳和遊戲中共用。
import { RULES, EVENTS, TIER_NAME } from '../data.js';
import { P } from '../engine.js';
import { gotTier } from './events.js';
import { settings, applySettings, unlock, play } from '../audio.js';
import { copyText, toast, esc, store } from '../util.js';
import { icon, rich, clean } from './icons.js';
import { openModal } from './widgets.js';
import { Pager } from './pager.js';
import { VERSION } from '../version.js';

// 一份可以翻頁的文件：blocks 是 HTML 字串
export function openDoc(title, glyph, blocks) {
  const m = openModal(`<h2>${icon(glyph, 'gold')} ${title}</h2><div class="rule"></div><div class="dp"></div>`, { cls: 'doc-modal' });
  m.el.firstElementChild.classList.add('doc');
  const pager = new Pager(m.el.querySelector('.dp'));
  pager.update(title, [{ id: 'a', blocks }]);
  m.pager = pager; return m;
}

const HOWTO = [
  ['目標', ['大家是一支<b>勇者團</b>，一起旅行，直到魔王出現、打完最後一戰。沒有輸贏，看你們走到哪個結局。', `每一站有 ${RULES.ROUNDS} 回合，走到終點或回合用完就結束，再一起<b>投票</b>選下一站。`]],
  ['一個回合', ['大家<b>一起擲骰</b>：每人 2 顆自己的骰子，丟到同一張桌上。金框的 2 顆是<b>共用骰</b>，被撞到才會換點數。', '<b>落後的人先選</b>：挑自己的一顆骰子，走那麼多格。點發光的格子就可以。', '隊友的骰子也有你選的點數，就會被<b>拉進你的事件</b>。桌上有幾顆這個點數（共用骰也算），就是你的<b>骰數</b>，多 1 顆判定 +2。']],
  ['判定', [`丟 2 顆骰子，加上等級、能力和骰數，跟<b>目標值</b>比。超過 4 以上大成功，達到就成功，差 4 以內失敗，再低就大失敗。`, '兩顆 6 一定大成功，兩顆 1 一定大失敗。', '丟完還能改：花<b>魔力</b>重丟 1 顆，或用每站一次的<b>命運變轉</b>，把兩顆都翻到背面（1 變 6、2 變 5、3 變 4）。']],
  ['事件', ['<b>戰鬥</b>：每人照職業攻擊一次，獎勵看全隊最好的結果，不是大成功的人都會受傷。', '<b>挑戰</b>：用指定的能力，分成各自判定、合力和搶先。', '<b>危機</b>：用耐力、精神或靈巧躲開，失敗會扣體力。被拉進別人的壞事件，也是做危機判定。']],
  ['成長', ['經驗夠了，你的<b>名牌會發光</b>，點「升級」就升級，還會多 2 顆成長骰，選一項能力 +1。', '職業在 <b>3、5、7 級</b>自動學會技能；商店也買得到誰都能學的<b>共通技能</b>，最多 3 張。', '體力歸零會昏倒，下次只能走 1 格。每站開始體力、魔力回滿。', '打完魔王角色會<b>轉生</b>：這局的大成功、大失敗會變成能力加減（每項最多 ±3），帶到下一局。']],
];
export const openHowto = () => openDoc('怎麼玩', 'howto', HOWTO.flatMap(([t, li]) => [`<div class="sec-t">${t}</div>`, ...li.map(x => `<div class="li">${x}</div>`)]));

// 遊戲記的是每個人「擲出」什麼；搶先事件要寫「拿到」什麼，才不會跟結果板說的不一樣
const logFix = new Map();
export function fixLog(g, ev) {
  const def = EVENTS[ev.defId]; if (def?.mode !== 'race' || !ev.results?.some(r => r.reward === 'miss')) return;
  const line = f => `${def.emoji} ${def.name}（${P(g, ev.owner).name}）：${ev.results.map(r => `${P(g, r.pid).name}${TIER_NAME[f(r)]}`).join('、')}`; logFix.set(line(r => r.tier), line(gotTier));
}
export const logFixes = { save: () => [...logFix].slice(-30), load: a => { logFix.clear(); for (const [k, v] of a || []) logFix.set(k, v); } };
export const openLog = g => openDoc('旅途紀錄', 'log', g.log.slice(-60).reverse().map(l => ({ ...l, t: logFix.get(l.t) || l.t })).map(l => `<div class="log-l ${l.c === 'good' || l.c === 'bad' ? `l${l.c}` : esc(l.c || '')}">${rich(l.t)}</div>`));

const CREDITS = [
  ['角色與怪物立繪', ['ジュエルセイバーFREE<br>http://www.jewel-s.jp/']],
  ['圖示', ['game-icons.net（CC BY 3.0）：Lorc、Delapouite、Skoll、sbed、DarkZaitzev、Caro Asercion、Guard13007']],
  ['道具像素圖', ['藥水、書、卷軸、金幣：Dungeon Crawl Stone Soup 美術團隊（CC0）。其他道具和旅途風景由本遊戲用程式繪製。']],
  ['字型', ['Noto Serif TC、Noto Sans TC（SIL Open Font License 1.1），Google／Adobe']],
  ['程式', ['three.js（MIT）、PeerJS（MIT）']],
];
// 其他部分（場景、像素角色、音樂）的出處寫在 CREDITS-*.md，這裡把裡面的表格讀進來一起顯示
let extra = null;
async function moreCredits() {
  if (extra) return extra; const out = [];
  for (const [f, t] of [['CREDITS-actors.md', '像素角色與特效'], ['CREDITS-world.md', '場景'], ['CREDITS-audio.md', '音樂與音效']]) {
    try { const r = await fetch(new URL(`../../${f}`, import.meta.url)); if (!r.ok) continue;
      const li = (await r.text()).split('\n').map(x => x.trim()).filter(x => x && !/^#|^\|?[\s:|-]+$/.test(x)).map(x => x.replace(/^\||\|$/g, '').split('|').map(y => y.trim()).filter(Boolean).join('　')).map(x => x.replace(/[*`]/g, '').replace(/^- /, ''));
      if (li.length) out.push([t, li]); } catch { /* 讀不到就略過 */ }
  }
  return (extra = out);
}
export async function openCredits() {
  const blocks = list => list.flatMap(([t, li]) => [`<div class="sec-t">${t}</div>`, ...li.map(x => `<p>${x}</p>`)]);
  const m = openDoc('素材出處', 'info', blocks(CREDITS));
  const more = (await moreCredits()).map(([t, li]) => [t, li.map(esc)]);
  if (more.length && m.el.isConnected) m.pager.update('素材出處', [{ id: 'a', blocks: blocks([...CREDITS, ...more]) }]);
}

const GFX = { auto: '自動', low: '低', mid: '中', high: '高' };
// 選單：g 有給就是遊戲中（多了紀錄、離開）
export function openMenu(app, { g, onLeave } = {}) {
  const row = (id, glyph, label, val = '') => `<button type="button" class="mi" data-m="${id}">${icon(glyph)}<span>${label}</span>${val === '' ? '' : `<em>${val}</em>`}</button>`;
  const code = app.session?.room?.code, solo = !code; // 連線時大家要同步，不能調電腦的速度
  const html = () => `<h2>選單</h2><div class="rule"></div>
    ${code ? `<button type="button" class="mi" data-m="code">${icon('invite')}<span>邀請碼</span><em class="code">${esc(code)}</em></button>` : ''}
    ${row('music', settings.music ? 'music' : 'soundoff', '音樂', settings.music ? '開' : '關')}${row('sfx', settings.sfx ? 'sound' : 'soundoff', '音效', settings.sfx ? '開' : '關')}
    ${solo ? row('ai', 'ai', '電腦隊友速度', store.get('aiSpeed') === 'fast' ? '快' : '一般') : ''}${row('gfx', 'gfx', '畫質', GFX[app.gfx])}${row('full', document.fullscreenElement ? 'shrink' : 'full', '全螢幕', document.fullscreenElement ? '開' : '關')}
    ${row('howto', 'howto', '怎麼玩')}${g ? row('log', 'log', '旅途紀錄') : ''}${row('credits', 'info', '素材出處')}${onLeave ? row('leave', 'exit', '離開遊戲') : ''}`;
  const m = openModal(`<div class="mm">${html()}</div>`, {
    onClick: (e, close) => {
      const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; play('click');
      if (k === 'music' || k === 'sfx') { settings[k] = !settings[k]; applySettings(); unlock(); }
      if (k === 'ai') store.set('aiSpeed', store.get('aiSpeed') === 'fast' ? 'normal' : 'fast');
      if (k === 'gfx') { const o = Object.keys(GFX); app.setGfx(o[(o.indexOf(app.gfx) + 1) % o.length]); }
      if (k === 'full') { app.toggleFullscreen(); setTimeout(() => { const x = m.el.querySelector('.mm'); if (x) x.innerHTML = html(); }, 300); }
      if (k === 'code') copyText(code).then(ok => toast(ok ? '已複製邀請碼' : `邀請碼 ${code}`));
      if (k === 'howto') { close(); openHowto(); return; } if (k === 'log') { close(); openLog(g); return; } if (k === 'credits') { close(); openCredits(); return; }
      if (k === 'leave') { close(); onLeave(); return; }
      const x = m.el.querySelector('.mm'); if (x) x.innerHTML = html();
    },
  });
  m.el.firstElementChild.classList.add('menu'); return m;
}
export { VERSION, clean };
