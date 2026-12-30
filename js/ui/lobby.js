// 標題、創角色、房間：三個畫面都浮在 3D 村子前面。
import { GAME_NAME, COLORS, RULES, STATS, STAT_NAME, PAIR_OF, JOBS, baseOf, jobStats, skillsForJob, colorSolid } from '../data.js';
import { statsFrom, bonusOf } from '../engine.js';
import { store, esc, nameTag, nameSuffixes, copyText, toast, h, CODE_CHARS } from '../util.js';
import { play } from '../audio.js';
import { usedByOtherTab } from '../session.js';
import { icon } from './icons.js';
import { nameInput, colorPicker, saveChar, infoBtn, chatBox, ask } from './widgets.js';
import { openMenu, openHowto, openCredits, VERSION } from './panels.js';
import { jobBody, jobFace, jobVariant, ART_CREDIT } from '../art.js';

const JOB_IDS = Object.keys(JOBS);
// 創角色用的短說明（一行放得下）
const USE = { str: '戰士、騎士的攻擊', end: '體力，擋物理傷害', int: '法師、僧侶的攻擊', spi: '魔力，擋魔法傷害', agi: '遊俠、盜賊的攻擊', dex: '擋刺擊，買東西便宜' };

// ---------------- 標題選單 ----------------
export function titleView(app, msg) {
  const lastCode = store.get('lastCode', '') || '', sv = app.saved(), sg = sv?.game, sm = sg?.players.find(p => p.pid === sv.pid), fin = sg?.phase === 'final', rm = app.savedRoom(), rg = rm?.game;
  const el = h(`<div class="title"><div class="shade"></div>
    <div class="logo" style="left:60px;top:62px"><h1 aria-label="${GAME_NAME}">${[...GAME_NAME].map((c, i) => `<span class="lc" style="--i:${i}"><b>${c}</b><i aria-hidden="true">${c}</i></span>`).join('')}</h1><div class="rule"></div><p>四個笨蛋，一起去打魔王</p></div>
    <nav class="t-menu ${sg || rm ? 'six' : ''} ${sg && rm ? 'seven' : ''}">
      ${rm ? `<button type="button" class="mi" data-a="room">${icon('host')}回到房間<em>${rm.code}　${rg ? (rg.phase === 'final' ? '魔王城' : `${esc(rg.stop.name)}　第 ${Math.min(rg.round, rg.stop.maxRounds)} 回合`) : '等待出發'}</em></button>` : ''}
      ${sg ? `<button type="button" class="mi" data-a="resume">${icon('start')}繼續冒險<em>${fin ? '魔王城' : `${esc(sg.stop.name)}　第 ${Math.min(sg.round, sg.stop.maxRounds)} 回合`}　Lv ${sm?.lv || 1}</em></button>` : ''}
      <button type="button" class="mi" data-a="solo">${icon('sheet')}單人冒險</button>
      <button type="button" class="mi" data-a="host">${icon('people')}開房間</button>
      <button type="button" class="mi" data-a="joinOpen">${icon('door')}加入房間</button>
      <button type="button" class="mi" data-a="howto">${icon('howto')}怎麼玩</button>
      <button type="button" class="mi" data-a="menu">${icon('menu')}設定</button>
    </nav>
    <div class="lobby-msg">${esc(msg || '')}</div>
    <div class="t-credit">${esc(ART_CREDIT)}<br><button type="button" data-a="credits" style="text-decoration:underline;min-height:24px">全部素材出處</button></div><div class="t-ver">${VERSION}</div></div>`);
  const joinForm = () => {
    const nav = el.querySelector('.t-menu');
    nav.innerHTML = `<div class="se" style="font-size:20px;margin-bottom:10px">輸入朋友給你的邀請碼</div><div class="join"><input class="inp code-in" maxlength="6" placeholder="6 個字" autocomplete="off" spellcheck="false" aria-label="邀請碼"><button type="button" class="btn go" data-a="join" style="min-width:120px">加入</button></div><button type="button" class="mi" data-a="back" style="margin-top:16px">${icon('exit')}回上一頁</button>`;
    const inp = nav.querySelector('.code-in'); inp.value = lastCode; inp.focus();
    let composing = false;
    const cl = v => v.toUpperCase().split('').filter(ch => CODE_CHARS.includes(ch) || /[A-Z0-9]/.test(ch)).join('').slice(0, 6);
    inp.addEventListener('compositionstart', () => { composing = true; });
    inp.addEventListener('compositionend', () => { composing = false; inp.value = cl(inp.value); });
    inp.addEventListener('input', () => { if (!composing) inp.value = cl(inp.value); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (composing || e.isComposing || e.keyCode === 229) return; app.joinRoom(inp.value); } });
  };
  if (rm) usedByOtherTab(`host:${rm.code}`).then(y => { if (y) { el.querySelector('[data-a="room"]')?.remove(); el.querySelector('.t-menu').classList.remove('seven'); } }); // 房間正在另一個分頁開著，不用回去
  el.querySelectorAll('.t-menu .mi').forEach((b, i) => b.style.setProperty('--i', i));
  el.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a || el.classList.contains('pre')) return; play('click');
    if (a === 'resume') app.resumeSolo(); if (a === 'room') app.resumeRoom();
    if (a === 'solo') { if (sg && !await ask('要開新的一局嗎？', '開新的', '取消', '上次的冒險還沒結束。新的一局出發後，舊的進度就會不見。')) return; app.showCreate(); } if (a === 'host') app.createRoom(); if (a === 'joinOpen') joinForm(); if (a === 'join') app.joinRoom(el.querySelector('.code-in').value);
    if (a === 'back') app.showLobby(); if (a === 'howto') openHowto(); if (a === 'menu') openMenu(app); if (a === 'credits') openCredits();
  });
  return el;
}

// ---------------- 創角色（一頁） ----------------
// me：{ name, color, char }；taken：別人用掉的顏色；onDone：按下出發／好了；onBack
export function createView(me, { title = '創角色', done = '出發冒險', backLabel = '回標題', taken = [], locked = false, onName, onColor, onChar, onDone, onBack, onHero, lookNow }) {
  const el = h(`<div class="cc"><div class="shade" style="background:linear-gradient(90deg,rgba(5,8,24,.72),rgba(5,8,24,.18) 34%,rgba(5,8,24,.2) 54%,rgba(5,8,24,.72))"></div>
    <div class="cc-top"><h2>${title}<small class="gen"></small></h2></div>
    <div class="cc-art"></div><button type="button" class="btn cc-look" data-look></button><div class="jobs" role="group" aria-label="職業"></div><div class="cc-id"></div>
    <div class="cc-r pan"></div>
    <div class="cc-go"><button type="button" class="btn" data-back>${backLabel}</button><button type="button" class="btn go cta" data-title-start>${done}</button></div></div>`);
  const $ = s => el.querySelector(s), char = me.char;
  $('.cc-id').append(nameInput(me.name, v => { me.name = v; onName?.(v); }));
  const colors = () => { const c = colorPicker(me.color, taken, x => { me.color = x; onColor?.(x); colors(); render(); }); $('.cc-id .colors')?.remove(); $('.cc-id').append(c); };
  colors();
  let artJob = null; const look = () => (char.look === 0 || char.look === 1 ? char.look : lookNow?.(char) || 0); // 沒選過的照房間裡排到的那一種
  const render = () => {
    char.base = baseOf(char.job, char.mods);
    const left = RULES.FREE_POINTS - STATS.reduce((a, k) => a + (char.alloc[k] || 0), 0), st = statsFrom(char.base, char.alloc), js = jobStats(char.job), main = JOBS[char.job].main;
    $('.gen').textContent = `第 ${char.gen || 1} 世`;
    $('.jobs').innerHTML = JOB_IDS.map(j => `<button type="button" class="card job ${char.job === j ? 'on' : ''}" data-job="${j}" aria-pressed="${char.job === j}">${icon(j)}<span>${JOBS[j].name}<small>${STAT_NAME[JOBS[j].main]}、${STAT_NAME[PAIR_OF[JOBS[j].main]]}高</small></span></button>`).join('');
    const lk = look(), ak = char.job + lk; if (artJob !== ak) { artJob = ak; $('.cc-art').innerHTML = `<img src="${jobBody(char.job, lk)}" alt="${JOBS[char.job].name}">`; $('.cc-look').innerHTML = `<img src="${jobFace(char.job, 1 - lk)}" alt="" draggable="false"><span>換外觀</span>`; }
    $('.cc-art').style.setProperty('--pc', colorSolid(me.color));
    const reborn = STATS.some(k => char.mods[k]);
    $('.cc-r').innerHTML = `<div class="left"><span>自由分配能力，還有 <b>${left}</b> 點</span><span style="font-size:14px;color:var(--green)">判定加成</span></div>${STATS.map(k => {
      const md = char.mods[k] || 0, a = char.alloc[k] || 0;
      return `<div class="cp-row ${k === main || k === PAIR_OF[main] ? 'main' : ''}">${icon(k)}<span class="cn">${STAT_NAME[k]}</span><span class="cd">${USE[k]}${md ? `<br><span class="${md > 0 ? 'up' : 'down'}">轉生 ${md > 0 ? '+' : ''}${md}</span>` : ''}</span>
        <button type="button" class="pm" data-k="${k}" data-d="-1" aria-label="${STAT_NAME[k]} −1" ${locked || a <= 0 ? 'disabled' : ''}><span>−</span></button><b class="tot" title="職業 ${js[k]}">${st[k]}</b>
        <button type="button" class="pm" data-k="${k}" data-d="1" aria-label="${STAT_NAME[k]} +1" ${locked || left <= 0 || st[k] >= RULES.CREATE_CAP ? 'disabled' : ''}><span>＋</span></button><span class="bn" title="判定加成">+${bonusOf(st[k])}</span></div>`;
    }).join('')}
      <div class="cp-sk">${skillsForJob(char.job).map(k => infoBtn('skill', k.id, `${icon(k.id, 'gold')}<span>${esc(k.name)}</span><small>Lv${k.lv}</small>`, 'card it-b')).join('')}</div>
      <div style="display:flex;justify-content:flex-end;gap:14px;margin-top:4px;font-size:15px">${locked ? '' : `<button type="button" data-reset style="min-height:40px;color:var(--gold)">重新分配</button>${reborn ? '<button type="button" data-new style="min-height:40px;color:var(--gold)">開新角色</button>' : ''}`}</div>`;
    onHero?.({ job: char.job, color: colorSolid(me.color), alt: look() === 1 });
  };
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.dataset.info || b.classList.contains('swatch')) return;
    if ('back' in b.dataset) { play('click'); onBack(); return; }
    if ('titleStart' in b.dataset) { play('great'); document.activeElement?.blur?.(); onDone(); return; }
    if (locked) return;
    if ('look' in b.dataset) char.look = 1 - look();
    else if (b.dataset.job) char.job = b.dataset.job;
    else if (b.dataset.k) {
      const k = b.dataset.k, d = +b.dataset.d, used = STATS.reduce((a, x) => a + (char.alloc[x] || 0), 0);
      if (d > 0 && (used >= RULES.FREE_POINTS || statsFrom(baseOf(char.job, char.mods), char.alloc)[k] >= RULES.CREATE_CAP)) return;
      char.alloc[k] = Math.max(0, (char.alloc[k] || 0) + d);
    } else if ('reset' in b.dataset) { for (const k of STATS) char.alloc[k] = 0; } else if ('new' in b.dataset) {
      if (!await ask('開新角色會清掉轉生留下的加減，確定嗎？', '開新角色')) return;
      for (const k of STATS) { char.mods[k] = 0; char.alloc[k] = 2; } char.gen = 1; char.lastMarks = null;
    } else return;
    // 換職業後超過上限的點數收回來
    const base = baseOf(char.job, char.mods); for (const k of STATS) char.alloc[k] = Math.max(0, Math.min(char.alloc[k] || 0, RULES.CREATE_CAP - base[k]));
    play('click'); char.base = base; saveChar(char); render(); onChar?.(char);
  });
  render(); return el;
}

// ---------------- 房間 ----------------
export function roomView(app, me) {
  const s = app.session, myM = () => s.room.members.find(m => m.pid === s.myPid);
  const el = h(`<div class="room"><div class="shade" style="background:rgba(5,8,24,.5)"></div>
    <div class="cc-top"><h2>等待出發</h2><span class="mut">邀請碼</span><button type="button" class="btn" data-copy style="min-width:190px"><span class="code">${esc(s.room.code)}</span></button><button type="button" class="btn" data-a="menu" aria-label="選單" style="padding:0 12px">${icon('menu')}</button><button type="button" class="btn" data-a="exit">離開</button></div>
    <div class="rm-seats"></div><div class="rm-b"><div class="rm-o"></div><div class="rm-a"><button type="button" class="btn" data-a="char">調整角色</button><button type="button" class="btn go" data-a="ready"></button></div></div>
    <div class="rm-side pan"></div><div class="room-cd"></div></div>`);
  const $ = q => el.querySelector(q);
  const chat = chatBox(s, (pid, name, color) => app.nameOf(pid, name, color)); $('.rm-side').append(chat.el);
  const seats = L => L.map((m, i) => ({ pid: m.pid, job: m.char?.job, look: m.char?.look, seat: i }));
  const update = () => {
    const r = s.room, sfx = nameSuffixes(r.members), list = r.members.slice().sort((a, b) => (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0) || a.joinOrder - b.joinOrder), mine = myM();
    const seat = m => `<div class="seat pan" style="--pc:${colorSolid(m.color)};--bw:18px">${m.isHost ? icon('host', 'hst') : ''}${m.char?.job ? icon(m.char.job, 'sj gold') : ''}<div class="im">${m.char?.job ? `<img src="${jobBody(m.char.job, jobVariant(seats(list), m.pid))}" alt="">` : ''}</div><div class="sn">${nameTag(m.name, m.color, sfx[m.pid])}${m.pid === s.myPid ? '<span style="color:var(--gold);font-size:14px">（你）</span>' : ''}</div><div class="sr ${m.connected !== false && m.ready ? 'ok' : ''}">${m.connected === false ? '重新連線中' : m.ready ? '準備好了' : '還沒準備'}</div></div>`;
    const empty = `<div class="seat pan empty" style="--bw:18px"><div class="im">${icon(r.fillAI ? 'ai' : 'people')}</div><div class="sn">${r.fillAI ? '電腦隊友' : '空位'}</div><div class="sr">${r.fillAI ? '自動加入' : '等朋友加入'}</div></div>`;
    $('.rm-seats').innerHTML = list.map(seat).join('') + empty.repeat(Math.max(0, RULES.MAX_PLAYERS - list.length));
    const host = s.role === 'host', tm = r.turnMode === 'simul' ? 'simul' : 'turn', dis = !host || r.countdown ? 'disabled' : '';
    $('.rm-o').innerHTML = `<button type="button" class="tg-l" data-o="ai" ${dis}><span class="ck">${r.fillAI ? icon('success') : ''}</span>不到 ${RULES.MAX_PLAYERS} 人時，用電腦隊友補滿</button>
      <button type="button" class="tg-l" data-o="turn" ${dis}><span class="ck rd ${tm === 'turn' ? 'on' : ''}"></span>輪流：一個人的事件結束，才換下一個</button>
      <button type="button" class="tg-l" data-o="simul" ${dis}><span class="ck rd ${tm === 'simul' ? 'on' : ''}"></span>同時：大家的事件可以一起進行</button>${host ? '' : '<div class="mut">由房主設定</div>'}`;
    const rb = $('[data-a="ready"]'); rb.textContent = mine?.ready ? '取消準備' : '準備好了'; rb.classList.toggle('cta', !mine?.ready); rb.classList.toggle('go', !mine?.ready);
    chat.render();
  };
  el.addEventListener('click', e => {
    if (e.target.closest('[data-copy]')) { copyText(s.room.code).then(ok => toast(ok ? '已複製邀請碼' : `邀請碼 ${s.room.code}`)); return; }
    const o = e.target.closest('[data-o]')?.dataset.o; if (o) { play('click'); if (o === 'ai') s.setFillAI(!s.room.fillAI); else s.setTurnMode(o); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; play('click');
    if (a === 'exit') app.leave(); if (a === 'menu') openMenu(app); if (a === 'ready') s.setReady(!myM()?.ready); if (a === 'char') openChar();
  });
  const openChar = () => {
    const taken = s.room.members.filter(m => m.pid !== s.myPid).map(m => m.color); me.color = myM()?.color || me.color;
    const v = createView(me, { title: '調整角色', done: '好了', backLabel: '回房間', taken, onName: x => { app.saveMe(); s.setName(x); }, onColor: x => { app.saveMe(); s.setColor(x); }, onChar: c => s.setChar(c), onDone: () => close(), onBack: () => close(), onHero: app.titleHero, lookNow: c => { const L = s.room.members.slice().sort((a, b) => (b.isHost ? 1 : 0) - (a.isHost ? 1 : 0) || a.joinOrder - b.joinOrder); return jobVariant(seats(L).map(x => (x.pid === s.myPid ? { ...x, job: c.job, look: undefined } : x)), s.myPid); } });
    // 開著的時候，後面的房間按不到，方向鍵也選不到
    const behind = [...el.children], close = () => { v.remove(); behind.forEach(x => { x.inert = false; }); update(); }; behind.forEach(x => { x.inert = true; });
    v.style.zIndex = 10; v.style.background = 'rgba(5,8,24,.9)'; v.style.pointerEvents = 'auto'; el.append(v);
  };
  // 滑鼠位置給其他人看
  let last = 0;
  el.addEventListener('mousemove', e => { const n = performance.now(); if (n - last < 60) return; last = n; s.cursor(e.clientX / innerWidth, e.clientY / innerHeight); });
  let lastN = null;
  const timer = setInterval(() => {
    const cd = s.room?.countdown, box = $('.room-cd'); if (!cd) { box.classList.remove('show'); lastN = null; return; }
    const n = Math.max(1, Math.ceil((cd.endsAt - s.now()) / 1000)); box.classList.add('show'); if (n !== lastN) { lastN = n; box.innerHTML = `<div class="countdown">${n}</div><p>按「取消準備」可以停下來</p>`; play('beep'); }
  }, 50);
  requestAnimationFrame(() => chat.render());
  update(); return { el, update, chat, destroy: () => clearInterval(timer) };
}
export { COLORS, jobFace };
