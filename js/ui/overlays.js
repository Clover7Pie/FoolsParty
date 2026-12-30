// 中間跳出的面板：抵達新地點、這站結束、魔王出現、結局、斷線暫停、升級。
import { STATS, STAT_NAME, RULES, TIER_NAME, EVENTS, FACTIONS, FACE_STAT, SKILLS, skillsForJob, RELICS, POTIONS } from '../data.js';
import { P, tnBase, tnLevelUp, bossTn, knightHelp, bonusOf, hpMax, isFailTier, showScore } from '../engine.js';
import { BOSS_ART, artUrl, jobBody, jobVariant } from '../art.js';
import { esc, icon, face, faces, clean } from './kit.js';
import { die, item } from './icons.js';
import { crownImg } from '../crown.js';

const nameOf = p => `<b class="nametag">${esc(p.name)}</b>`;
// 等大家按確認：自己沒按就給按鈕，按了就列出還在等誰
export function gateBox(v, g, label) {
  const gt = g.gate; if (!gt) return '';
  if (v.me && !v.me.isAI && !gt.ok[v.s.myPid]) return gt.kind === 'stopEnd' && v.me.growth?.length ? '' : `<button type="button" class="btn go cta" data-ok="${gt.id}">${label}</button>`;
  const w = g.players.filter(p => !p.isAI && !gt.ok[p.pid]); return `<span class="ev-wait">${w.length ? `等 ${faces(g, w)} 按下去…` : '馬上開始…'}</span>`;
}

// 坐大的勢力：這站剛坐大的寫出帶來什麼（最多兩行），其他的只列名字
function strongHtml(g) {
  const risen = (g.stop.risen || []).slice(0, 2), rest = (g.stop.strong || []).filter(k => !risen.includes(k)); if (!risen.length && !rest.length) return '';
  return `<div class="str">${risen.map(k => `<p>${icon(k, 'gold')}<b>${FACTIONS[k].name}坐大了！</b>${FACTIONS[k].rise}</p>`).join('')}${rest.length ? `<p class="mut">${risen.length ? '還有' : '還是很強'}：${rest.map(k => `${icon(k)}${FACTIONS[k].name}`).join('　')}</p>` : ''}</div>`;
}

export function introHtml(v, g) {
  const more = [`12 + 第 ${g.stopNo} 站`, tnLevelUp(g.stopNo) ? `大家等級變高 +${tnLevelUp(g.stopNo)}` : '', g.stop.diff ? `地點 ${g.stop.diff > 0 ? '+' : ''}${g.stop.diff}` : '', g.factions.demon >= 50 ? `魔王軍 +${g.factions.demon >= 65 ? 2 : 1}` : ''].filter(Boolean).join('、');
  return `<div class="intro"><div class="n">${icon(g.stop.locId, 'gold')}第 ${g.stopNo} 站</div><h1>${esc(g.stop.name)}</h1><div class="rule"></div><p>${g.stop.maxRounds} 回合內走到終點</p><p class="mut">這站的目標值 ${tnBase(g)}（${more}）</p>${strongHtml(g)}<p>${g.stopNo === 1 ? '體力、魔力全滿' : g.stop.strong?.includes('elf') ? '精靈的祝福：體力<b>回滿</b>，魔力回滿' : `體力<b>回復一半</b>${v.me ? `（現在 ${v.me.hp}/${hpMax(v.me)}）` : ''}<br>魔力回滿`}，命運變轉回復 ${v.me?.fate || 1} 次</p>${(v.me?.gifts || []).map(q => `<p>${item(q.relic)} ${esc(RELICS[q.relic].name)}${q.potion ? `長出 ${item(q.potion)}<b>${esc(POTIONS[q.potion].name)}</b>` : `開獎：<b>+${q.coins} 金幣</b>`}</p>`).join('')}<div class="acts"><button type="button" class="btn go cta" data-ok="local" data-go="${g.stopNo}">出發！</button>${g.stopNo === 1 ? '<button type="button" class="btn sub" data-opening="1">看開場故事</button>' : ''}</div></div>`;
}

const growBtn = (me, gr, k) => { const a = bonusOf(me.stats[k]), b = bonusOf(me.stats[k] + 1); return `<button type="button" class="card grow-btn" data-grow="${gr.id}" data-k="${k}">${icon(k)}<span><b>${STAT_NAME[k]}</b>${b > a ? `<small>判定 +${a} 變 +${b}</small>` : ''}</span><span class="v">${me.stats[k]} <em>→ ${me.stats[k] + 1}</em></span></button>`; };
export function growBox(me, gr, title, left) {
  const ka = FACE_STAT[gr.a], kb = FACE_STAT[gr.b];
  return `<div class="grow"><div class="gl"><b class="se" style="font-size:18px;color:var(--gold)">${title}</b>${die(gr.a, 'ivory')}${die(gr.b, 'ivory')}<span>選一項 +1${left > 1 ? `　<span class="mut">還有 ${left} 次</span>` : ''}</span></div><div class="gb">${growBtn(me, gr, ka)}${ka === kb ? '' : growBtn(me, gr, kb)}</div></div>`;
}

// 六項表現的表格：這站結束、結局回顧共用。rows：[{ p, sub, crown, n（六個數字）, last }]，已經排好名次
const COLS = [['bigS', '大成功', 't-bigSuccess'], ['ok', '成功', 't-success'], ['ng', '失敗', 't-fail'], ['bigF', '大失敗', 't-bigFail'], ['drag', '帶了幾人', ''], ['ko', '昏倒', 'kn']];
function showTable(v, g, rows, last, wait) {
  const top = Object.fromEntries(COLS.map(([k]) => [k, Math.max(...rows.map(r => r.n[k] || 0))]));
  return `<div class="pf ${wait ? 'in' : ''}" style="--n:${rows.length}"><div class="pf-r pf-h"><span></span><span></span><span></span>${COLS.map(([, t]) => `<span>${t}</span>`).join('')}<span>${last}</span></div>${rows.map((r, i) => `<div class="pf-r ${r.p.pid === v.s.myPid ? 'me' : ''} ${i ? '' : 'top'}" style="--i:${i}"><b class="rk">${i + 1}</b><span class="fc">${face(g, r.p, 'mini')}${r.crown ? crownImg() : ''}</span><span class="nm"><b>${esc(r.p.name)}</b><small>${r.sub}</small></span>${COLS.map(([k, , c]) => { const n = r.n[k] || 0; return `<b class="n ${n ? c : 'z'} ${n && n === top[k] ? 'mx' : ''}">${n}</b>`; }).join('')}<b class="n la">${r.last}</b></div>`).join('')}</div>`;
}
// 這站結束，第一頁：每個人這站的表現，最好的人戴王冠。內容不會變，揭曉的動畫才不會重播；會變的按鈕放在 .se-f（stopEndFoot）
export function stopEndHtml(v, g) {
  const q = g.stopSummary, best = P(g, q.crown), hd = t => `<div class="hd fr">${icon(v.stopLoc || g.stop.locId, 'gold')}${esc(q.name)}　${t}</div>`;
  if (v.me?.growth?.length && v.sePage === g.stopNo) { const n = v.me.growth.length; return `${hd('選成長骰')}<div class="se-g">${growBox(v.me, v.me.growth[0], '成長骰', n)}<div class="se-gf"><button type="button" class="btn" data-sepage="0">看這站的表現</button>${n > 1 ? '<button type="button" class="btn" data-growauto="1">都交給電腦選</button>' : ''}</div></div>`; }
  const rows = q.players.map(x => ({ p: P(g, x.pid), n: x, crown: x.pid === q.crown, last: `+${x.got}`, sub: `${x.arrived ? `${icon('goal', 'gold')}第 ${x.order} 個到` : `停在第 ${x.pos} 格`}，經驗 +${x.exp}` }));
  return `${hd('這站誰最厲害')}<p class="se-n">大成功算 2 次成功，一樣多就比這站經驗</p><div class="l">${showTable(v, g, rows, '這站經驗', v.seSeen !== g.stopNo)}</div>
    <div class="r"><div class="best ${v.seSeen !== g.stopNo ? 'in' : ''}"><span class="bf">${face(g, best)}${crownImg()}</span><small>這站表現最好</small><b>${esc(best.name)}</b></div><div class="se-f"></div></div>`;
}
export function stopEndFoot(v, g) {
  if (v.me?.growth?.length) return v.sePage === g.stopNo ? '' : `<button type="button" class="btn go cta" data-sepage="${g.stopNo}">選成長骰</button>`;
  return gateBox(v, g, '繼續');
}

export function bossHtml(v, g) {
  return `<img src="${artUrl(BOSS_ART)}" alt="魔王"><h1>魔王出現了！</h1><div class="rule" style="background-position:left"></div><p class="key">打三回合，<b>合計 ${RULES.BOSS_SCORE} 分</b>就打倒魔王！</p><p>大成功 2 分，成功 1 分，失敗 0 分，大失敗扣 1 分。</p><p>每回合都是全隊合力，目標值 ${bossTn(g)}。<br>${knightHelp(g) ? "王國騎士團來幫忙，目標值<b>已經減 1</b>。<br>" : ""}體力、魔力全部回滿。</p><div class="acts" style="justify-content:flex-start">${gateBox(v, g, '開打！')}</div>`;
}
// 魔王戰三回合的分數：每回合拿幾分、還差幾分打倒。done：現在這回合的結果已經看到了
const PTS = { bigSuccess: 2, success: 1, fail: 0, bigFail: -1 }, sgn = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export function roundsHtml(g, ev, done) {
  const rs = g.final.rounds.map(r => PTS[r.tier] ?? 0); if (ev && done && g.final.round === rs.length) rs.push(PTS[ev.groupTier] ?? 0);
  const sum = rs.reduce((a, b) => a + b, 0), now = rs.length, need = RULES.BOSS_SCORE - sum;
  return `<div class="b-rounds" aria-label="現在 ${sum} 分">${[0, 1, 2].map(i => `<span class="br ${i < now ? (rs[i] > 0 ? 'r-w' : 'r-l') : i === now ? 'r-n' : ''}"><span class="bi">${i < now ? sgn(rs[i]) : i + 1}</span></span>`).join('')}<em>${need <= 0 ? '打倒魔王！' : now >= 3 ? `得了 ${sum} 分` : need > (3 - now) * 2 ? '打不倒了，拚同歸於盡' : `再拿 ${need} 分就打倒`}</em></div>`;
}

export function pauseHtml(v, g, pz) {
  const room = v.s.room, gone = pz.pids.map(pid => P(g, pid)).filter(Boolean), my = pz.votes[v.s.myPid], host = v.s.role === 'host';
  // 改由電腦代打的人還是不在：不能說「人到齊了」
  const off = room.members.filter(m => !m.connected);
  if (pz.resumeAt) return `<h2>${off.length ? `${off.map(m => esc(m.name)).join('、')} 交給電腦代打，準備繼續` : '人到齊了，準備繼續'}</h2><div class="countdown" data-countdown="${pz.resumeAt}">3</div>`;
  // 一個建議的做法＋兩個其他做法。房主按了就照做；其他人是投票，大家都選一樣的才會照做
  const b = (k, n, sub, off, cls = '') => `<button type="button" class="btn ${cls} ${my === k ? 'on' : ''}" data-pz="${k}" ${off ? 'disabled' : ''}>${n}<small>${sub}</small></button>`, names = gone.map(p => esc(p.name)).join('、');
  const votes = room.members.filter(m => m.connected && pz.votes[m.pid]).map(m => `<span>${v.app.nameOf(m.pid)} 想${{ wait: '再等等', ai: '讓電腦代打', open: '開放位置' }[pz.votes[m.pid]]}</span>`).join('');
  return `<h2>${names} 斷線了，先暫停</h2><div class="rule"></div>
    <div class="pz-go">${b(host ? 'forceAI' : 'ai', '讓電腦代打，繼續玩', host ? '人回來了還是可以接回去' : '大家都同意就馬上繼續', false, 'go cta')}</div>
    <div class="pz-or"><span>或是</span></div>
    <div class="pz-two">${b('wait', '再等等', '等人用邀請碼回來')}${b(host ? 'forceOpen' : 'open', pz.opened ? '位置已開放' : '讓別人接手', pz.opened ? '有人加入就繼續' : '有邀請碼的人都能坐這個位置', pz.opened)}</div>
    <p>邀請碼 <button type="button" class="btn" data-copy="${room.code}"><span class="code">${room.code}</span></button></p>${votes ? `<div class="rowz">${votes}</div>` : ''}`;
}

// 結局：世界 → 大家的稱號 → 轉生（可以翻頁）
export function endingSections(v, g) {
  const e = g.ending, me = v.s.myPid;
  const fx = Object.entries(e.factions).map(([k, x]) => { const f = FACTIONS[k], d = x - (f?.start ?? x); return `<span>${icon(k, 'gold')}${f?.name || k}<b>${x}</b><small class="${d > 0 ? 'up' : d < 0 ? 'down' : 'mut'}">${d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '沒變'}</small></span>`; }).join('');
  const rows = e.personal.slice().sort((a, b) => (b.pid === me) - (a.pid === me)).map(x => { const p = P(g, x.pid), cr = STATS.filter(k => e.bests[k].includes(x.pid)).map(k => STAT_NAME[k]).join('、');
    return `<div class="end-p">${face(g, p)}<div>${nameOf(p)}<span class="end-title">${esc(x.title)}</span></div><div>${esc(clean(x.story))}${cr ? `　<span style="color:var(--gold)">${icon('host')} ${cr}第一</span>` : ''}</div><div class="mut">Lv${p.lv}　${STATS.map(k => `${STAT_NAME[k]} ${p.stats[k]}`).join('　')}</div></div>`; });
  const mine = e.personal.find(x => x.pid === me), my = v.me;
  const reb = mine ? `<div class="rebirth"><h3 class="se" style="font-size:22px;color:var(--gold);text-align:center">${icon('rebirth')} 轉生</h3><p style="font-size:16px">這局的大成功和大失敗，變成角色身上的加減（每項最多 ±3），換職業也會跟著走。</p><div class="rb6">${STATS.map(k => { const x = mine.rebirth[k] || 0, d = x - (my?.mods?.[k] || 0); return `<div class="st">${icon(k)}<span class="n">${STAT_NAME[k]}</span><span class="v ${x > 0 ? 'up' : x < 0 ? 'down' : ''}">${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x)}${d ? `<small class="${d > 0 ? 'up' : 'down'}" style="font-size:15px"> ${d > 0 ? '+' : '−'}${Math.abs(d)}</small>` : ''}</span></div>`; }).join('')}</div><p class="mut" style="font-size:15px">已經存到你的角色。</p></div>` : '';
  const btns = v.s.role === 'host' ? '<button type="button" class="btn go" data-act="backToRoom">回到房間</button>' : v.s.role === 'guest' ? '<span class="ev-wait">等房主帶大家回房間…</span><button type="button" class="btn" data-act="exit">離開房間</button>'
    : `<button type="button" class="btn" data-act="lobby">回標題</button>${v.app.fromMulti ? '' : '<button type="button" class="btn go" data-act="again">再玩一局</button>'}`;
  // 整趟旅程的表現：六項合計（包含魔王戰），還有戴過幾次王冠
  const most = Math.max(...g.players.map(p => p.c.crown)), all = g.players.slice().sort((a, b) => b.c.crown - a.c.crown || showScore(b.c) - showScore(a.c) || b.exp - a.exp).map(p => ({ p, n: p.c, crown: most > 0 && p.c.crown === most, last: `${p.c.crown}`, sub: `Lv ${p.lv}` }));
  const recap = `<div class="recap"><h3 class="se">這趟旅程誰最厲害</h3>${showTable(v, g, all, '王冠', false)}</div>`;
  return [{ id: 'world', brk: true, blocks: [`<div><h1>${esc(e.world.title)}</h1><div class="rule"></div><p>${esc(clean(e.world.text))}</p><p class="mut" style="font-size:16px;margin-top:8px">最後一戰得了 ${e.score} 分。旅途中，勢力也跟出發時不一樣了：</p><div class="fx-list">${fx}</div></div>`] }, { id: 'recap', brk: true, blocks: [recap] }, { id: 'people', brk: true, blocks: rows }, { id: 'end', blocks: [reb, `<div class="acts tail">${btns}</div>`] }];
}

// 升級：說明這次拿到什麼，選成長骰
export function levelHtml(v, g, u) {
  const me = v.me, n = u.to - u.from, gains = {}; for (const k of u.gains) gains[k] = (gains[k] || 0) + 1;
  const roll = (u.rolls || []).filter(r => !r.auto && me.growth.some(x => x.id === r.id)), cur = roll.length ? me.growth.find(x => x.id === roll[0].id) : null;
  const auto = (u.rolls || []).filter(r => r.auto).map(r => `${die(r.a, 'ivory')}${die(r.b, 'ivory')} 兩顆一樣，${STAT_NAME[r.auto]} +1`);
  const next = skillsForJob(me.job).find(k => !me.skills?.includes(k.id));
  return `<div class="art"><img src="${jobBody(me.job, jobVariant(g.players, me.pid))}" alt=""></div><h2>升到 ${u.to} 級！</h2><div class="rule" style="background-position:left"></div>
    <div class="g"><span>${icon('die', 'gold')} 所有判定 +${n}</span>${Object.entries(gains).map(([k, x]) => `<span>${icon(k, 'gold')} ${STAT_NAME[k]} +${x}</span>`).join('')}<span>${icon('hp', 'gold')} 體力上限 +${n * RULES.HP_PER_LV + (u.learned.includes('w_tough') ? 6 : 0)}</span><span>${icon('mp', 'gold')} 魔力上限 +${n * RULES.MP_PER_LV}</span>${auto.map(x => `<span class="wd">${x}</span>`).join('')}</div>
    ${u.learned.map(id => `<div class="sk"><b>${icon(id, 'gold')}學會「${esc(SKILLS[id].name)}」</b>${esc(SKILLS[id].desc)}</div>`).join('')}
    ${cur ? growBox(me, cur, '成長骰', roll.length) : `<div class="nx">${next ? `下一個技能：Lv${next.lv}「${esc(next.name)}」` : '三個職業技能都學會了！'}</div>`}
    ${cur ? '' : `<div class="acts"><button type="button" class="btn go cta" data-lvclose="${u.id}">好！</button></div>`}`;
}
