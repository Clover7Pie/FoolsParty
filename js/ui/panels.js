// 選單和從選單打開的視窗：怎麼玩、紀錄、素材出處。大廳和遊戲中共用。
import { RULES, EVENTS, TIER_NAME } from '../data.js';
import { P } from '../engine.js';
import { gotTier } from './events.js';
import { settings, setVol, unlock, play } from '../audio.js';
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
  ['目標', [`大家是一支<b>勇者團</b>，一起旅行，直到魔王出現、打完最後一戰。魔王戰打三回合，大成功 2 分、成功 1 分、大失敗扣 1 分，<b>合計 ${RULES.BOSS_SCORE} 分</b>就打倒魔王；有 1 分是同歸於盡，沒有分數就輸了。`, `每一站有 ${RULES.ROUNDS} 回合，走到終點或回合用完就結束，再一起<b>投票</b>選下一站。`]],
  ['勢力', ['投票時<b>沒去的地方</b>，那裡的勢力會變強。事件打得怎樣，也會讓勢力變強或變弱。', '勢力夠強就會<b>坐大</b>：它的人每一站都會出現，也會帶來變化，像是哥布林讓商店便宜，王國派騎士幫忙打魔王。', '魔王軍每走一站都會變強，太強的話<b>魔王會提早出現</b>。']],
  ['一個回合', ['大家<b>一起擲骰</b>：每人 2 顆自己的骰子，丟到同一張桌上。金框的 2 顆是<b>共用骰</b>，被撞到才會換點數。', '<b>落後的人先選</b>：挑自己的一顆骰子，走那麼多格。點發光的格子就可以。', '隊友的骰子也有你選的點數，就會被<b>拉進你的事件</b>。桌上有幾顆這個點數（共用骰也算），就是你的<b>骰數</b>，多 1 顆判定 +2。']],
  ['判定', [`丟 2 顆骰子，加上等級、能力和骰數，跟<b>目標值</b>比。超過 4 以上大成功，達到就成功，差 4 以內失敗，再低就大失敗。`, '兩顆 6 一定大成功，兩顆 1 一定大失敗。', '丟完還能改：花<b>魔力</b>重丟 1 顆，或用每站一次的<b>命運變轉</b>，把兩顆都翻到背面（1 變 6、2 變 5、3 變 4）。']],
  ['事件', ['<b>戰鬥</b>：每人照職業攻擊一次，獎勵看全隊最好的結果，不是大成功的人都會受傷。', '<b>挑戰</b>：用指定的能力，分成各自判定、合力和搶先。<b>搶先</b>看兩顆骰子加起來，最大的人先出手。', '<b>危機</b>：用耐力、精神或靈巧躲開，失敗會受傷。被拉進別人的壞事件，也是做危機判定。', '<b>失敗會扣體力，還要賠金幣</b>，大失敗更多，越後面的站越多。被拉進別人的壞事件只會受傷，不用賠。', '<b>自己判定成功</b>，另外多拿一份<b>成功獎勵</b>（金幣和經驗），大成功拿更多。']],
  ['成長', ['經驗夠了，你的<b>名牌會發光</b>，點「升級」就升級，還會多 2 顆成長骰，選一項能力 +1。', '職業在 <b>3、5、7 級</b>自動學會技能；商店也買得到誰都能學的<b>共通技能</b>，最多 3 張。', '體力歸零會<b>昏倒</b>：隊友的事件你只能躺在旁邊。下次輪到你不能走，只能<b>站起來</b>：少一半金幣，體力回復自己骰子合計 × 10%（1 和 4 就是 50%）。', '<b>越早到終點，經驗越多</b>：第 1 站照順序是 7、5、4、3，沒走到是 1，之後每站都多 1。', '每站結束，<b>表現最好的人戴王冠</b>，戴到下一站結束：成功最多的人贏，大成功算 2 次。', '到新的一站，體力<b>只回復一半</b>，魔力回滿。魔王戰前全部回滿。', '打完魔王角色會<b>轉生</b>：這局的大成功、大失敗會變成能力加減（每項最多 ±3），帶到下一局。']],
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
  ['角色與怪物立繪', ['為本作設計，以 AI 繪圖工具（ChatGPT）繪製']],
  ['圖示', ['game-icons.net（CC BY 3.0）：Lorc、Delapouite、Skoll、sbed、DarkZaitzev、Caro Asercion、Guard13007']],
  ['道具像素圖', ['藥水、書、卷軸、金幣：Dungeon Crawl Stone Soup 美術團隊（CC0）。其他道具和旅途風景由本遊戲用程式繪製。']],
  ['字型', ['Noto Serif TC、Noto Sans TC（SIL Open Font License 1.1），Google／Adobe']],
  ['程式', ['three.js（MIT）、PeerJS（MIT）']],
];
// 其他部分（場景、像素角色、音樂）的出處寫在 CREDITS-*.md，這裡把裡面的表格讀進來一起顯示
let extra = null;
async function moreCredits() {
  if (extra) return extra; const out = [];
  for (const [f, t] of [['CREDITS-actors.md', '角色與特效'], ['CREDITS-world.md', '場景'], ['CREDITS-audio.md', '音樂與音效']]) {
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

// 音量拉桿：拖、點軌道、按 − ＋（一次 10%）、鍵盤左右都可以
const VOL = { music: ['musicVol', '音樂', 'music'], sfx: ['sfxVol', '音效', 'sound'] };
const volRow = k => { const [key, name, ic] = VOL[k], n = settings[key]; return `<div class="mi vol ${n ? '' : 'off'}" data-vol="${k}">${icon(n ? ic : 'soundoff')}<span>${name}</span><button type="button" class="vb-s" data-vs="-10" aria-label="${name}小聲一點">−</button><i class="vt" role="slider" tabindex="0" aria-label="${name}音量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" style="--v:${n / 100}"><i></i><b></b></i><button type="button" class="vb-s" data-vs="10" aria-label="${name}大聲一點">＋</button><em>${n}%</em></div>`; };
function bindVol(root) {
  const paint = row => { const k = row.dataset.vol, n = settings[VOL[k][0]], t = row.querySelector('.vt'), off = !n; t.style.setProperty('--v', n / 100); t.setAttribute('aria-valuenow', n); row.querySelector('em').textContent = `${n}%`; if (off !== row.classList.contains('off')) { row.classList.toggle('off', off); row.querySelector('.ic').outerHTML = icon(off ? 'soundoff' : VOL[k][2]); } };
  const put = (row, n, save, ring) => { const k = row.dataset.vol; unlock(); setVol(VOL[k][0], n, save); paint(row); if (ring && k === 'sfx') setTimeout(() => play('coin'), 60); };
  let drag = null; const at = e => { const r = drag.querySelector('.vt').getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 100); };
  root.addEventListener('pointerdown', e => { const t = e.target.closest('.vt'); if (!t || drag) return; e.preventDefault(); drag = t.closest('.vol'); t.setPointerCapture?.(e.pointerId); t.focus({ preventScroll: true }); drag.classList.add('drag'); put(drag, at(e), false); });
  root.addEventListener('pointermove', e => { if (drag) put(drag, at(e), false); });
  const end = e => { if (!drag) return; const d = drag; drag = null; d.classList.remove('drag'); put(d, settings[VOL[d.dataset.vol][0]], true, true); }; root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
  root.addEventListener('click', e => { const b = e.target.closest('[data-vs]'); if (!b) return; const row = b.closest('.vol'), k = VOL[row.dataset.vol][0], d = +b.dataset.vs, was = settings[k]; put(row, d > 0 ? Math.floor(was / 10) * 10 + 10 : Math.ceil(was / 10) * 10 - 10, true, true); if (row.dataset.vol === 'music') play('click'); });
  root.addEventListener('keydown', e => { const t = e.target.closest('.vt'), d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (!t || !d) return; e.preventDefault(); e.stopPropagation(); const row = t.closest('.vol'); put(row, settings[VOL[row.dataset.vol][0]] + d, true, true); });
}

const GFX = { auto: '自動', low: '低', mid: '中', high: '高' };
// 選單：g 有給就是遊戲中（多了紀錄、離開）
export function openMenu(app, { g, onLeave } = {}) {
  const row = (id, glyph, label, val = '') => `<button type="button" class="mi" data-m="${id}">${icon(glyph)}<span>${label}</span>${val === '' ? '' : `<em>${val}</em>`}</button>`;
  const code = app.session?.room?.code, solo = !code; // 連線時大家要同步，不能調電腦的速度
  const html = () => `<h2>選單</h2><div class="rule"></div>
    ${code ? `<button type="button" class="mi" data-m="code">${icon('invite')}<span>邀請碼</span><em class="code">${esc(code)}</em></button>` : ''}
    ${volRow('music')}${volRow('sfx')}
    ${solo ? row('ai', 'ai', '電腦隊友速度', store.get('aiSpeed') === 'fast' ? '快' : '一般') : ''}${row('gfx', 'gfx', '畫質', GFX[app.gfx])}${row('full', document.fullscreenElement ? 'shrink' : 'full', '全螢幕', document.fullscreenElement ? '開' : '關')}
    ${row('howto', 'howto', '怎麼玩')}${g ? row('log', 'log', '旅途紀錄') : ''}${row('credits', 'info', '素材出處')}${onLeave ? row('leave', 'exit', '離開遊戲') : ''}`;
  const m = openModal(`<div class="mm">${html()}</div>`, {
    onClick: (e, close) => {
      const b = e.target.closest('[data-m]'); if (!b) return; const k = b.dataset.m; play('click');
      if (k === 'ai') store.set('aiSpeed', store.get('aiSpeed') === 'fast' ? 'normal' : 'fast');
      if (k === 'gfx') { const o = Object.keys(GFX); app.setGfx(o[(o.indexOf(app.gfx) + 1) % o.length]); }
      if (k === 'full') { app.toggleFullscreen(); setTimeout(() => { const x = m.el.querySelector('.mm'); if (x) x.innerHTML = html(); }, 300); }
      if (k === 'code') copyText(code).then(ok => toast(ok ? '已複製邀請碼' : `邀請碼 ${code}`));
      if (k === 'howto') { close(); openHowto(); return; } if (k === 'log') { close(); openLog(g); return; } if (k === 'credits') { close(); openCredits(); return; }
      if (k === 'leave') { close(); onLeave(); return; }
      const x = m.el.querySelector('.mm'); if (x) x.innerHTML = html();
    },
  });
  m.el.firstElementChild.classList.add('menu'); bindVol(m.el); return m;
}
export { VERSION, clean };
