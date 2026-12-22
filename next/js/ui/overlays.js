// 中間跳出的面板：抵達新地點、這站結束、魔王出現、結局、斷線暫停、升級。
import { STATS, STAT_NAME, RULES, TIER_NAME, EVENTS, FACTIONS, FACE_STAT, SKILLS, skillsForJob } from '../data.js';
import { P, tnBase, tnLevelUp, bossTn, bonusOf } from '../engine.js';
import { BOSS_ART, artUrl, jobBody, jobVariant } from '../art.js';
import { esc, icon, face, faces, clean } from './kit.js';
import { die } from './icons.js';

const nameOf = p => `<b class="nametag">${esc(p.name)}</b>`;
// 等大家按確認：自己沒按就給按鈕，按了就列出還在等誰
export function gateBox(v, g, label) {
  const gt = g.gate; if (!gt) return '';
  if (v.me && !v.me.isAI && !gt.ok[v.s.myPid]) return gt.kind === 'stopEnd' && v.me.growth?.length ? '' : `<button type="button" class="btn go cta" data-ok="${gt.id}">${label}</button>`;
  const w = g.players.filter(p => !p.isAI && !gt.ok[p.pid]); return `<span class="ev-wait">${w.length ? `等 ${faces(g, w)} 按下去…` : '馬上開始…'}</span>`;
}

export function introHtml(v, g) {
  const vt = g.lastVote, res = vt && vt.chosen === g.stop.locId ? vt.tally.filter(x => x.n).sort((a, b) => b.n - a.n).map(x => `${esc(x.name)} ${x.n} 票`).join('、') + (vt.tie ? '，同票抽籤決定' : '') : '';
  const more = [`12 + 第 ${g.stopNo} 站`, tnLevelUp(g.stopNo) ? `大家等級變高 +${tnLevelUp(g.stopNo)}` : '', g.stop.diff ? `地點 ${g.stop.diff > 0 ? '+' : ''}${g.stop.diff}` : '', g.factions.demon >= 50 ? `魔王軍 +${g.factions.demon >= 65 ? 2 : 1}` : ''].filter(Boolean).join('、');
  return `<div class="intro">${icon(g.stop.locId, 'gold')}<div class="n">第 ${g.stopNo} 站</div><h1>${esc(g.stop.name)}</h1><div class="rule"></div>${res ? `<p>投票結果：${res}</p>` : ''}<p>${g.stop.maxRounds} 回合內走到終點</p><p class="mut">這站的目標值 ${tnBase(g)}（${more}）<br>體力、魔力回滿，命運變轉回復 1 次</p><div class="acts"><button type="button" class="btn go cta" data-ok="local" data-go="${g.stopNo}">出發！</button></div></div>`;
}

const growBtn = (me, gr, k) => { const a = bonusOf(me.stats[k]), b = bonusOf(me.stats[k] + 1); return `<button type="button" class="card grow-btn" data-grow="${gr.id}" data-k="${k}">${icon(k)}<span><b>${STAT_NAME[k]}</b>${b > a ? `<small>判定 +${a} 變 +${b}</small>` : ''}</span><span class="v">${me.stats[k]} <em>→ ${me.stats[k] + 1}</em></span></button>`; };
export function growBox(me, gr, title, left) {
  const ka = FACE_STAT[gr.a], kb = FACE_STAT[gr.b];
  return `<div class="grow"><div class="gl"><b class="se" style="font-size:18px;color:var(--gold)">${title}</b>${die(gr.a, 'ivory')}${die(gr.b, 'ivory')}<span>選一項 +1${left > 1 ? `　<span class="mut">還有 ${left} 次</span>` : ''}</span></div><div class="gb">${growBtn(me, gr, ka)}${ka === kb ? '' : growBtn(me, gr, kb)}</div></div>`;
}

export function stopEndHtml(v, g) {
  const me = v.me, rows = g.stopSummary.players.slice().sort((a, b) => (b.arrived - a.arrived) || (a.order - b.order) || (b.pos - a.pos)).map(x => { const p = P(g, x.pid);
    return `<div class="se-row ${x.pid === v.s.myPid ? 'me' : ''}">${face(g, p, 'mini')}${nameOf(p)}<span>${x.arrived ? `${icon('goal', 'gold')} 第 ${x.order} 個到終點` : `停在第 ${x.pos} 格`}${p.growth.length ? '<span class="mut">　選成長中…</span>' : ''}</span><span>${icon('exp', 'gold')} 經驗 +${x.exp ?? 0}</span><b class="num">Lv ${p.lv}</b></div>`; }).join('');
  const n = me?.growth?.length || 0;
  return `<h2>${icon(v.stopLoc || g.stop.locId, 'gold')} ${esc(g.stopSummary.name)}　結束</h2><div class="rule"></div>${rows}${n ? growBox(me, me.growth[0], '成長骰', n) : `<p class="mut" style="text-align:center;margin-top:10px">世界在你們看不到的地方悄悄變化……</p>`}
    <div class="foot">${n > 1 ? '<button type="button" class="btn" data-growauto="1">都交給電腦選</button>' : ''}${gateBox(v, g, '繼續')}</div>`;
}

export function bossHtml(v, g) {
  return `<img src="${artUrl(BOSS_ART)}" alt="魔王"><h1>魔王出現了！</h1><div class="rule" style="background-position:left"></div><p>最後一戰在魔王城。三回合都是全隊合力，目標值 ${bossTn(g)}，看能打出什麼結局。<br>體力、魔力回滿。</p><div class="acts" style="justify-content:flex-start">${gateBox(v, g, '開打！')}</div>`;
}
export const finalLine = g => g.final.rounds.map(r => `${esc(EVENTS[r.defId].name)} <b class="t-${r.tier}">${TIER_NAME[r.tier]}</b>`).join('　');

export function pauseHtml(v, g, pz) {
  const room = v.s.room, gone = pz.pids.map(pid => P(g, pid)).filter(Boolean), my = pz.votes[v.s.myPid], host = v.s.role === 'host';
  if (pz.resumeAt) return `<h2>人到齊了，準備繼續</h2><div class="countdown" data-countdown="${pz.resumeAt}">3</div>`;
  const b = (k, n, off) => `<button type="button" class="btn ${my === k ? 'on' : ''}" data-pz="${k}" ${off ? 'disabled' : ''}>${n}</button>`;
  return `<h2>${gone.map(p => esc(p.name)).join('、')} 斷線了</h2><div class="rule"></div><p>遊戲先暫停。可以用邀請碼回來：<button type="button" class="btn" data-copy="${room.code}"><span class="code">${room.code}</span></button></p>
    <div class="acts">${b('wait', '再等等')}${b('ai', '電腦代打')}${b('open', pz.opened ? '已開放' : '開放席位', pz.opened)}</div>
    ${host ? `<div class="acts"><button type="button" class="btn red" data-pz="forceAI">直接讓電腦代打</button><button type="button" class="btn red" data-pz="forceOpen" ${pz.opened ? 'disabled' : ''}>直接開放席位</button></div>` : ''}
    ${pz.opened ? '<p class="mut">席位已開放：任何人用邀請碼進來，就會接手這個位置。</p>' : ''}
    <div class="rowz" style="margin-top:8px">${room.members.filter(m => m.connected).map(m => `<span>${v.app.nameOf(m.pid)} ${{ wait: '再等等', ai: '電腦代打', open: '開放席位' }[pz.votes[m.pid]] || '還沒選'}</span>`).join('')}</div><p class="mut">大家都選一樣的就會照做，隨時可以改。</p>`;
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
  return [{ id: 'world', brk: true, blocks: [`<div><h1>${esc(e.world.title)}</h1><div class="rule"></div><p>${esc(clean(e.world.text))}</p><p class="mut" style="font-size:16px;margin-top:8px">最後一戰得分 ${e.score}。旅途中，勢力也跟出發時不一樣了：</p><div class="fx-list">${fx}</div></div>`] }, { id: 'people', brk: true, blocks: rows }, { id: 'end', blocks: [reb, `<div class="acts tail">${btns}</div>`] }];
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
