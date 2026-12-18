// 遊戲畫面
import { STATS, STAT_NAME, PAIRS, RULES, POTIONS, RELICS, EVENTS, TIER_NAME, LOCATIONS, colorSolid, GAME_NAME, JOBS, baseOf } from '../data.js';
import { stepsFor, pullsFor, countFor, judgeValue, P } from '../engine.js';
import { esc, nameTag, copyText, toast, h } from '../util.js';
import { play } from '../audio.js';
import { DiceTray } from './dice.js';
import { chatBox, loadChar, saveChar } from './widgets.js';
import { VERSION } from '../version.js';

const COLS = 7;
function cellOf(i) {
  const row = Math.floor(i / COLS), c = i % COLS;
  return { row: row + 1, col: (row % 2 === 0 ? c : COLS - 1 - c) + 1 };
}
const isFail = t => t === 'fail' || t === 'bigFail';

export class GameView {
  constructor(root, session, app) {
    this.root = root; this.s = session; this.app = app;
    this.cache = new Map();
    this.prev = { diceId: null, turn: false, moveId: null, results: new Set(), phase: null, saved: false, countdownBeep: null };
    root.innerHTML = `<div class="game">
      <header class="g-top"></header>
      <div class="g-main">
        <div class="g-left">
          <div class="board-wrap"><div class="board"></div><div class="tokens"></div></div>
          <div class="dice-wrap"><canvas class="dice"></canvas></div>
          <div class="g-action"></div>
          <div class="g-events"></div>
        </div>
        <aside class="g-side"><div class="g-players"></div><div class="g-log"></div></aside>
      </div>
      <div class="g-overlay"></div>
    </div>`;
    this.el = sel => root.querySelector(sel);
    this.tray = new DiceTray(this.el('canvas.dice'));
    if (session.role !== 'solo') {
      this.chat = chatBox(session, (pid, name, color) => app.nameOf(pid, name, color));
      root.querySelector('.game').append(this.chat.el);
    }
    root.addEventListener('click', e => this.onClick(e));
    root.addEventListener('mouseover', e => { const b = e.target.closest('[data-hl]'); this.tray.highlight(b ? +b.dataset.hl : this.defaultHl()); });
    root.addEventListener('mouseout', e => { if (e.target.closest('[data-hl]')) this.tray.highlight(this.defaultHl()); });
    this.onResize = () => { this.tray.resize(); this.cache.delete('tray'); this.update(); };
    window.addEventListener('resize', this.onResize);
    this.raf = requestAnimationFrame(() => this.tickTimers());
    this.update();
  }
  destroy() { cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.onResize); this.root.innerHTML = ''; }

  set(sel, html) { const el = this.el(sel); if (this.cache.get(sel) !== html) { this.cache.set(sel, html); el.innerHTML = html; } return el; }
  get g() { return this.s.game; }
  get me() { return this.g && P(this.g, this.s.myPid); }
  now() { return this.s.now(); }
  tag(pid) { const p = P(this.g, pid); return p ? nameTag(p.name, p.color, '', p.isAI ? 'ai' : '') : '?'; }
  defaultHl() { const g = this.g; if (g?.phase === 'pick' && g.pick && g.lastMove && g.pick.choices[g.lastMove.pid]) return g.lastMove.value; return null; }
  timer(end, total) { return `<div class="timer" data-end="${end}" data-total="${total}"><i></i><span></span></div>`; }
  // 等大家按確認：自己沒按就給按鈕，按了就列出還在等誰
  gateBox(g, label) {
    const gt = g.gate;
    if (!gt) return '';
    const waiting = g.players.filter(p => !p.isAI && !gt.ok[p.pid]);
    if (this.me && !this.me.isAI && !gt.ok[this.s.myPid]) return `<button class="primary big-btn" data-ok="${gt.id}">${label}</button>`;
    return `<div class="muted gate-wait">${waiting.length ? `等 ${waiting.map(p => this.tag(p.pid)).join('')} 按下去…` : '馬上開始…'}</div>`;
  }

  tickTimers() {
    const now = this.now();
    for (const t of this.root.querySelectorAll('.timer')) {
      const left = Math.max(0, +t.dataset.end - now);
      t.firstElementChild.style.width = `${Math.min(100, (left / +t.dataset.total) * 100)}%`;
      t.lastElementChild.textContent = `${Math.ceil(left / 1000)}`;
    }
    const cd = this.root.querySelector('[data-countdown]');
    if (cd) {
      const n = Math.max(1, Math.ceil((+cd.dataset.countdown - now) / 1000));
      if (cd.textContent !== String(n)) { cd.textContent = n; if (this.prev.countdownBeep !== n) { this.prev.countdownBeep = n; play('beep'); } }
    }
    this.raf = requestAnimationFrame(() => this.tickTimers());
  }

  // ---------------- 更新 ----------------
  update() {
    const g = this.g;
    if (!g) return;
    this.sounds(g);
    this.renderTop(g);
    this.renderBoard(g);
    this.renderTray(g);
    this.renderAction(g);
    this.renderEvents(g);
    this.renderPlayers(g);
    this.renderLog(g);
    this.renderOverlay(g);
    this.chat?.render();
  }

  sounds(g) {
    const pv = this.prev;
    if (g.lastMove && g.lastMove.id !== pv.moveId) { pv.moveId = g.lastMove.id; play('step'); }
    const myTurn = g.phase === 'pick' && g.pick?.order[g.pick.idx] === this.s.myPid;
    if (myTurn && !pv.turn) play('turn');
    pv.turn = myTurn;
    for (const ev of g.events) {
      if (ev.results && !pv.results.has(ev.id)) {
        pv.results.add(ev.id);
        const mine = ev.results.find(r => r.pid === this.s.myPid);
        const t = mine?.tier || ev.groupTier;
        play(t === 'bigSuccess' ? 'great' : t === 'success' ? 'good' : t === 'bigFail' ? 'awful' : t === 'fail' ? 'bad' : 'pop');
      }
    }
    if (g.phase !== pv.phase) {
      if (g.phase === 'stopIntro' || g.phase === 'final' || g.phase === 'ending') play('great');
      if (g.phase === 'vote') play('pop');
      pv.phase = g.phase;
    }
    if (g.phase === 'ending' && !pv.saved) this.saveRebirth(g);
  }

  saveRebirth(g) {
    this.prev.saved = true;
    const mine = g.ending?.personal.find(x => x.pid === this.s.myPid);
    if (!mine) return;
    const c = loadChar();
    c.mods = { ...mine.rebirth };
    c.base = baseOf(c.job, c.mods);
    c.gen = (c.gen || 1) + 1;
    c.lastMarks = mine.marks;
    saveChar(c);
  }

  renderTop(g) {
    const me = this.me;
    const phase = { stopIntro: '抵達新地點', ready: '準備擲骰', roll: '擲骰中', pick: '選點數', stopEnd: '這站結束', vote: '投票選下一站', final: '最後一戰', ending: '結局' }[g.phase] || '';
    this.set('.g-top', `<div class="gt-title">${GAME_NAME} <small>${VERSION}</small></div>
      <div class="gt-stop">${g.stop.emoji} 第 ${g.stopNo} 站・${esc(g.stop.name)}</div>
      ${g.phase === 'final' || g.phase === 'ending' ? '<div class="gt-round">魔王城</div>' : `<div class="gt-round">回合 ${Math.min(g.round, g.stop.maxRounds)} / ${g.stop.maxRounds}</div>`}
      <div class="gt-phase">${phase}</div>
      ${me ? `<div class="gt-me">💰 ${me.coins}</div>` : ''}
      ${this.s.room ? `<button class="small code-btn" data-copy="${this.s.room.code}" title="點一下複製邀請碼">邀請碼 ${this.s.room.code}</button>` : ''}
      <button class="small" data-act="exit">離開</button>`);
  }

  renderBoard(g) {
    const me = this.me;
    const ear = me?.relics.includes('r_ear');
    const targets = {};
    if (g.phase === 'pick' && g.pick?.order[g.pick.idx] === this.s.myPid) {
      for (const v of new Set(g.dice.own[this.s.myPid] || [])) {
        const to = Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN);
        (targets[to] ||= []).push(v);
      }
    }
    const rows = Math.ceil((RULES.PATH_LEN + 1) / COLS);
    const cells = g.stop.path.map((sq, i) => {
      const { row, col } = cellOf(i);
      let icon = '❓', title = '事件', cls = 'ev';
      if (sq.type === 'start') { icon = '🚩'; title = '起點'; cls = 'start'; }
      else if (sq.type === 'goal') { icon = '🏁'; title = '終點'; cls = 'goal'; }
      else if (sq.type === 'shop') { icon = '🛒'; title = '商店'; cls = 'shop'; }
      else if (sq.lucky) { icon = '🍀'; title = `好運：${EVENTS[sq.ev].name}`; cls = 'lucky'; }
      else if (ear) { icon = EVENTS[sq.ev].emoji; title = EVENTS[sq.ev].name; }
      const t = targets[i];
      return `<div class="sq ${cls} ${t ? 'target' : ''}" data-i="${i}" style="grid-row:${row};grid-column:${col}" title="${esc(title)}"><span class="sq-n">${i}</span><span class="sq-i">${icon}</span>${t ? `<span class="sq-t">${t.join('/')} 點</span>` : ''}</div>`;
    }).join('');
    const board = this.set('.board', cells);
    board.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    // 棋子
    const tokens = this.el('.tokens');
    for (const p of g.players) {
      let t = tokens.querySelector(`[data-pid="${p.pid}"]`);
      if (!t) { t = h(`<div class="token" data-pid="${p.pid}" title="${esc(p.name)}"></div>`); tokens.append(t); }
      t.style.background = colorSolid(p.color);
      t.textContent = p.name.slice(0, 1);
      t.classList.toggle('me', p.pid === this.s.myPid);
      const sq = board.querySelector(`[data-i="${p.pos}"]`);
      if (sq) {
        const same = g.players.filter(q => q.pos === p.pos);
        const k = same.indexOf(p);
        t.style.left = `${sq.offsetLeft + 6 + (k % 2) * 20}px`;
        t.style.top = `${sq.offsetTop + sq.offsetHeight - 26 - Math.floor(k / 2) * 18}px`;
      }
    }
  }

  renderTray(g) {
    // 還沒擲過骰：桌上只有共用骰
    const dice = g.dice || { id: 0, pos: { shared: g.tableShared || [], own: {} } };
    const look = { shared: { fill: '#fff8dc', pip: '#3e2723', ring: '#c9a227' } };
    for (const p of g.players) look[p.pid] = { fill: colorSolid(p.color), pip: '#fff' };
    const players = g.players.map(p => ({ seat: p.seat, color: colorSolid(p.color), label: p.name + (p.pid === this.s.myPid ? '（你）' : '') }));
    const key = JSON.stringify([dice.id, dice.pos, players, this.tray.W, this.tray.H]);
    if (this.cache.get('tray') === key) return;
    this.cache.set('tray', key);
    const fresh = dice.id !== this.prev.diceId;
    this.prev.diceId = dice.id;
    this.tray.set({ dice, look, players, rollId: dice.id, animate: fresh && (g.phase === 'roll' || (g.phase === 'final' && g.final?.sub === 'roll')) });
    this.tray.highlight(this.defaultHl());
  }

  renderAction(g) {
    const me = this.me;
    let html = '';
    if (g.phase === 'pick' && g.pick) {
      const pk = g.pick;
      const order = pk.order.map((pid, i) => {
        const st = i < pk.idx ? `✓ ${pk.choices[pid]} 點` : i === pk.idx ? (g.turnMode !== 'simul' && (g.events.length || g.queue.length) ? '下一個' : '▶ 選擇中') : '等待';
        return `<span class="po ${i === pk.idx ? 'cur' : ''} ${i < pk.idx ? 'done' : ''}">${this.tag(pid)}<small>${st}</small></span>`;
      }).join('<span class="po-arrow">›</span>');
      html += `<div class="pick-order"><span class="label">${g.turnMode === 'simul' ? '選擇順序（落後的先選）' : '輪流順序（落後的先選，走完事件才換下一個）'}</span>${order}</div>`;
      const cur = pk.order[pk.idx];
      const busy = g.turnMode !== 'simul' && (g.events.length || g.queue.length);
      if (cur && busy) {
        const owner = g.events[0] ? P(g, g.events[0].owner) : null;
        html += `<div class="pick-wait">${owner ? `${this.tag(owner.pid)} 的事件還沒結束，` : ''}結束後換 ${this.tag(cur)} 選點數…</div>`;
      } else if (cur === this.s.myPid) {
        const vals = [...new Set(g.dice.own[me.pid] || [])].sort((a, b) => a - b);
        const btns = vals.map(v => {
          const to = Math.min(me.pos + stepsFor(g, me.pid, v), RULES.PATH_LEN);
          const sq = g.stop.path[to];
          const where = sq.type === 'goal' ? '🏁 終點' : sq.type === 'shop' ? '🛒 商店' : sq.lucky ? `🍀 ${EVENTS[sq.ev].name}` : me.relics.includes('r_ear') ? `${EVENTS[sq.ev].emoji} ${EVENTS[sq.ev].name}` : '❓ 事件';
          const done = sq.type !== 'goal' && (g.pick?.joined?.[me.pid] || []).includes(to);
          const pulls = sq.type === 'goal' || done ? [] : pullsFor(g, me.pid, v);
          const info = done ? `這格這回合處理過了，會改遇到別的事 · 骰數 ${countFor(g, me.pid, v)}${pullsFor(g, me.pid, v).length ? ` · 會拉到 ${pullsFor(g, me.pid, v).map(pid => esc(P(g, pid).name)).join('、')}` : ''}`
            : `骰數 ${countFor(g, me.pid, v)}${pulls.length ? ` · 會拉到 ${pulls.map(pid => esc(P(g, pid).name)).join('、')}` : ' · 不會拉到人'}`;
          return `<button class="pick-btn" data-pick="${v}" data-hl="${v}"><b class="pv">${v}</b><span>走 ${to - me.pos} 格 → 第 ${to} 格 ${where}</span>
            <small>${info}</small></button>`;
        }).join('');
        html += `<div class="pick-me"><div class="label">輪到你了！選一顆自己的骰子（慢慢想，沒有限時）</div><div class="pick-btns">${btns}</div></div>`;
      } else if (cur) {
        html += `<div class="pick-wait">等 ${this.tag(cur)} 選點數…</div>`;
        if (me?.arrived) html += '<div class="hint">你已經到終點了，回合結束時會擲骰加能力，但還是可能被拉進別人的事件。</div>';
      } else html += `<div class="pick-wait">${g.events.length || g.queue.length ? '等事件結算完…' : '回合結束'}</div>`;
    } else if (g.phase === 'roll') html = '<div class="pick-wait big">🎲 大家一起擲骰！共用骰（金框）被撞到才會換點數</div>';
    else if (g.phase === 'ready') {
      html = `<div class="ready-box"><div class="label">第 ${g.round} / ${g.stop.maxRounds} 回合　看完上一回合了嗎？大家都按了才會一起擲骰</div>${this.gateBox(g, '🎲 擲骰！')}</div>`;
      if (this.me?.arrived) html += '<div class="hint">你已經到終點了，還是會擲骰，也還是可能被拉進別人的事件。</div>';
    }
    else if (g.phase === 'final' && g.final) {
      const fi = g.final;
      html = `<div class="final-bar">😈 最後一戰 第 ${Math.min(fi.round + 1, 3)} / 3 回合　目前戰果 ${fi.rounds.map(r => `${EVENTS[r.defId].emoji}${TIER_NAME[r.tier]}`).join(' ') || '—'}</div>`;
      if (fi.sub === 'roll') html += '<div class="pick-wait">大家擲骰，每人取自己出現最多的點數當骰數。</div>';
    }
    this.set('.g-action', html);
  }

  renderEvents(g) {
    const cards = g.events.map(ev => this.eventCard(g, ev)).join('');
    const q = g.queue.length ? `<div class="ev-queue">排隊中的事件：${g.queue.map(ev => `${ev.kind === 'shop' ? '🛒 商店' : `${EVENTS[ev.defId].emoji} ${EVENTS[ev.defId].name}`}（${esc(P(g, ev.owner).name)}）`).join('、')}<br><small>有人還在別的事件裡，等他結束再開始。</small></div>` : '';
    const el = this.set('.g-events', cards + q);
    el.classList.toggle('split', g.events.length > 1);
  }

  eventCard(g, ev) {
    const me = this.s.myPid;
    const mine = ev.parts.find(pt => pt.pid === me);
    const owner = P(g, ev.owner);
    if (ev.kind === 'shop') return this.shopCard(g, ev, mine);
    const def = EVENTS[ev.defId];
    const atk = def.pair, dfs = PAIRS[def.pair];
    const modeTxt = { pool: '合力挑戰（大家加總）', each: '各自判定', race: '搶先（骰數多的先出手）', free: '不用判定' }[def.mode];
    const stage = { reveal: '翻開事件', potion: '決定要不要用藥水', result: '結果' }[ev.stage] || '';
    const parts = ev.parts.map(pt => `<span class="ep">${this.tag(pt.pid)}<small>骰數 ${pt.count}${ev.stage === 'potion' ? (pt.decided ? ' ✓' : ' …') : ''}</small></span>`).join('');
    const diffTxt = def.mode === 'free' ? '' : def.mode === 'pool' ? `難度 ${ev.diffShown || Math.round(ev.diff * (1 + 0.6 * (ev.parts.length - 1)))}（${ev.diff} × 人數調整）` : `難度 ${ev.diff}`;
    let body = '';
    if (ev.stage === 'potion' && mine && !mine.decided) {
      const meP = P(g, me);
      const val = judgeValue(g, ev, mine, atk);
      const pots = meP.potions.map((id, i) => {
        const pdef = POTIONS[id];
        const dis = id === 'p_smoke' && ev.owner === me;
        const useful = pdef.stat ? (pdef.stat === atk || pdef.stat === dfs) : true;
        return `<button class="pot ${useful ? '' : 'meh'}" data-potion="${id}" data-eid="${ev.id}" data-i="${i}" ${dis ? 'disabled' : ''} title="${esc(pdef.desc)}">${pdef.emoji} ${pdef.name}</button>`;
      }).join('');
      body += `<div class="ev-me">你的${STAT_NAME[atk]}判定值 <b>${val}</b>（${STAT_NAME[atk]} ${meP.stats[atk]} ＋ 骰數 ${mine.count}×${RULES.DIE_BONUS}）
        <div class="pots">${pots}<button class="pot none" data-potion="" data-eid="${ev.id}">不用</button></div></div>`;
    } else if (ev.stage === 'potion' && mine) body += '<div class="ev-me muted">你決定好了，等其他人…</div>';
    if (ev.stage === 'result' && ev.results) {
      const group = def.mode === 'pool' ? `<div class="ev-tier tier-${ev.groupTier}">${TIER_NAME[ev.groupTier]}！<small>合計 ${ev.total} ÷ 難度 ${ev.diffShown}</small></div>` : '';
      const rows = ev.results.map(r => `<div class="er ${r.pid === me ? 'me' : ''}">${this.tag(r.pid)}
        <span class="tb tier-${r.tier}">${TIER_NAME[r.tier]}</span>
        ${r.val != null && def.mode !== 'pool' ? `<small>${r.val}/${ev.diff}</small>` : ''}
        ${r.potion ? `<small>${POTIONS[r.potion].emoji}</small>` : ''}
        ${r.defended ? `<small class="def">${STAT_NAME[dfs]}減損</small>` : ''}
        <div class="er-t">${esc(r.text)}</div>
        ${r.changes.length ? `<div class="er-c">${r.changes.map(esc).join('、')}</div>` : ''}</div>`).join('');
      body += group + rows;
      const humans = ev.parts.filter(pt => !P(g, pt.pid).isAI);
      if (mine && !this.me.isAI && !mine.ack) body += `<div class="ev-ack"><button class="primary small" data-ack="${ev.id}">知道了</button></div>`;
      else if (humans.length) {
        const left = humans.filter(pt => !pt.ack);
        body += `<div class="ev-ack muted">${left.length ? `等 ${left.map(pt => this.tag(pt.pid)).join('')} 看完…` : ''}</div>`;
      }
    }
    const tEnd = '';
    return `<div class="ev-card ${ev.boss ? 'boss' : ''} ${mine ? 'mine' : ''} stage-${ev.stage}">
      <div class="ev-head"><span class="ev-emoji">${def.emoji}</span><b>${esc(def.name)}</b>${ev.boss ? '' : `<small>${esc(owner.name)} 的事件</small>`}<span class="ev-stage">${stage}</span></div>
      ${tEnd}
      <div class="ev-intro">${esc(def.intro)}</div>
      <div class="ev-meta">${def.mode === 'free' ? '' : `判定 <b>${STAT_NAME[atk]}</b>，失敗時用 <b>${STAT_NAME[dfs]}</b> 減損 · `}${modeTxt}${diffTxt ? ` · ${diffTxt}` : ''}</div>
      <div class="ev-parts">${parts}</div>
      ${body}</div>`;
  }

  shopCard(g, ev, mine) {
    const me = this.s.myPid;
    const meP = P(g, me);
    const canShop = ev.stage === 'shop' && mine && !mine.done;
    const items = ev.offers.map((o, i) => {
      const d = o.kind === 'potion' ? POTIONS[o.id] : RELICS[o.id];
      const owned = o.kind === 'relic' && meP?.relics.includes(o.id);
      const full = o.kind === 'potion' && meP?.potions.length >= RULES.MAX_POTIONS;
      const can = canShop && meP.coins >= o.price && !owned && !full;
      return `<div class="si ${o.kind}"><span class="si-e">${d.emoji}</span><b>${d.name}</b><small>${o.kind === 'relic' ? '遺物' : '藥水'} · ${esc(d.desc)}</small>
        ${canShop ? `<button class="small" data-buy="${i}" data-eid="${ev.id}" ${can ? '' : 'disabled'}>${owned ? '已有' : full ? '滿了' : `買 💰${o.price}`}</button>` : `<span class="price">💰${o.price}</span>`}</div>`;
    }).join('');
    const who = ev.parts.map(pt => `<span class="ep">${this.tag(pt.pid)}<small>${pt.bought.length ? pt.bought.map(b => (b.kind === 'potion' ? POTIONS[b.id] : RELICS[b.id]).emoji).join('') : ''}${pt.done ? ' ✓' : ''}</small></span>`).join('');
    return `<div class="ev-card shop ${mine ? 'mine' : ''}">
      <div class="ev-head"><span class="ev-emoji">🛒</span><b>商店</b><small>${esc(P(g, ev.owner).name)} 踩到的</small><span class="ev-stage">${ev.stage === 'shop' ? '大家同時逛' : ev.stage === 'reveal' ? '開門中' : '打烊'}</span></div>
      <div class="ev-parts">${who}</div>
      <div class="shop-items">${items}</div>
      ${canShop ? `<button class="primary small" data-shopdone="${ev.id}">逛完了</button> <small>你有 💰${meP.coins}</small>` : ''}</div>`;
  }

  renderPlayers(g) {
    const html = g.players.map(p => {
      const stats = STATS.map(k => `<span class="ps" title="${STAT_NAME[k]}">${STAT_NAME[k][0]}<b>${p.stats[k]}</b></span>`).join('');
      const pots = p.potions.map(id => `<span title="${esc(POTIONS[id].name + '：' + POTIONS[id].desc)}">${POTIONS[id].emoji}</span>`).join('');
      const rels = p.relics.map(id => `<span title="${esc(RELICS[id].name + '：' + RELICS[id].desc)}">${RELICS[id].emoji}</span>`).join('');
      const member = this.s.room?.members.find(m => m.pid === p.pid);
      const off = member && !member.connected && !p.isAI;
      return `<div class="pc ${p.pid === this.s.myPid ? 'me' : ''}" style="--pc:${colorSolid(p.color)}">
        <div class="pc-h">${this.tag(p.pid)}${p.job ? `<span class="badge job">${JOBS[p.job].emoji}${JOBS[p.job].name}</span>` : ''}${p.isAI ? '<span class="badge">AI</span>' : ''}${off ? '<span class="badge off">斷線</span>' : ''}
        <span class="pc-pos">${p.arrived ? `🏁${p.arrivedOrder}` : `第 ${p.pos} 格`}</span><span class="pc-coin">💰${p.coins}</span></div>
        <div class="pc-stats">${stats}</div>
        <div class="pc-items">${pots || '<small>沒有藥水</small>'}<span class="sep"></span>${rels}</div></div>`;
    }).join('');
    this.set('.g-players', html);
  }

  renderLog(g) {
    this.set('.g-log', `<div class="log-h">紀錄</div>${g.log.slice(-30).reverse().map(l => `<div class="ll ${l.c}">${esc(l.t)}</div>`).join('')}`);
  }

  renderOverlay(g) {
    let html = '';
    const pz = this.s.room?.pause;
    if (pz && this.s.role !== 'solo') html = this.pauseOverlay(g, pz);
    else if (g.phase === 'stopIntro') html = `<div class="ov-card intro"><div class="big-emoji">${g.stop.emoji}</div><h2>第 ${g.stopNo} 站</h2><h1>${esc(g.stop.name)}</h1><p>${g.stop.maxRounds} 回合內走到終點 🏁</p>${this.gateBox(g, '出發！')}</div>`;
    else if (g.phase === 'stopEnd') {
      const rows = g.stopSummary.players.map(x => `<li>${this.tag(x.pid)} ${x.arrived ? `第 ${x.order} 個到終點` : `停在第 ${x.pos} 格`}</li>`).join('');
      html = `<div class="ov-card"><h2>${g.stopSummary.emoji} ${esc(g.stopSummary.name)} 結束</h2><ul class="plain">${rows}</ul><p class="muted">世界在你們看不到的地方悄悄變化……</p>${this.gateBox(g, '繼續')}</div>`;
    } else if (g.phase === 'vote' && g.vote) html = this.voteOverlay(g);
    else if (g.phase === 'final' && g.final?.sub === 'intro' && g.final.round === 0) html = '<div class="ov-card boss"><div class="big-emoji">😈</div><h1>魔王出現了！</h1><p>最後一戰在魔王城。三回合全隊合力，看能打出什麼結局。</p>' + this.gateBox(g, '開打！') + '</div>';
    else if (g.phase === 'ending' && g.ending) html = this.endingOverlay(g);
    const el = this.set('.g-overlay', html);
    el.classList.toggle('show', !!html);
  }

  pauseOverlay(g, pz) {
    const room = this.s.room;
    const gone = pz.pids.map(pid => this.tag(pid)).join('、');
    const myVote = pz.votes[this.s.myPid];
    const isHost = this.s.role === 'host';
    if (pz.resumeAt) {
      return `<div class="ov-card"><h2>人到齊了，準備繼續</h2><div class="countdown" data-countdown="${pz.resumeAt}">3</div></div>`;
    }
    const votes = room.members.filter(m => m.connected).map(m => `<li>${this.app.nameOf(m.pid)}：${{ wait: '等待', ai: 'AI 代理', open: '開放席位' }[pz.votes[m.pid]] || '還沒選'}</li>`).join('');
    return `<div class="ov-card pause"><h2>⏸ ${gone} 斷線了，遊戲暫停</h2>
      <p>原玩家可以用邀請碼回來：<button class="code-btn" data-copy="${room.code}">${room.code}</button></p>
      <div class="pz-btns">
        <button data-pz="wait" class="${myVote === 'wait' ? 'on' : ''}">等待</button>
        <button data-pz="ai" class="${myVote === 'ai' ? 'on' : ''}">AI 代理</button>
        <button data-pz="open" class="${myVote === 'open' ? 'on' : ''}" ${pz.opened ? 'disabled' : ''}>${pz.opened ? '已開放' : '開放席位'}</button>
      </div>
      ${isHost ? '<div class="pz-btns host"><button data-pz="forceAI" class="danger">強制 AI 代理</button><button data-pz="forceOpen" class="danger" ' + (pz.opened ? 'disabled' : '') + '>強制開放席位</button></div>' : ''}
      ${pz.opened ? '<p class="muted">席位已開放：任何人用邀請碼進來就會接手這個位置的資源。</p>' : ''}
      <ul class="plain">${votes}</ul><p class="muted">大家都選 AI 代理就繼續；都選開放席位就讓別人接手。選擇隨時可以改。</p></div>`;
  }

  voteOverlay(g) {
    const v = g.vote;
    const opts = v.options.map(o => {
      const voters = Object.entries(v.votes).filter(([, x]) => x === o.locId).map(([pid]) => this.tag(pid)).join('');
      const mine = v.votes[this.s.myPid] === o.locId;
      return `<div class="vo ${mine ? 'on' : ''}"><div class="vo-e">${o.emoji}</div><b>${esc(o.name)}</b><p>「${esc(o.rumor)}」</p>
        <div class="vo-v">${voters}</div><button class="${mine ? '' : 'primary'}" data-vote="${o.locId}">${mine ? '已投這裡' : '投這裡'}</button></div>`;
    }).join('');
    return `<div class="ov-card wide"><h2>🗳️ 下一站要去哪裡？</h2><p class="muted">只聽得到傳聞。大家都投完才會出發，票數一樣就抽籤。</p><div class="vote-opts">${opts}</div></div>`;
  }

  endingOverlay(g) {
    const e = g.ending;
    const rows = e.personal.map(x => {
      const p = P(g, x.pid);
      const crowns = STATS.filter(k => e.bests[k].includes(x.pid)).map(k => STAT_NAME[k]).join('、');
      return `<div class="end-p ${x.pid === this.s.myPid ? 'me' : ''}">${this.tag(x.pid)}<b class="end-title">「${esc(x.title)}」</b><div>${esc(x.story)}</div>
        ${crowns ? `<small>👑 ${crowns} 第一名</small>` : ''}
        <div class="stats-mini">${STATS.map(k => `${STAT_NAME[k]} ${p.stats[k]}`).join(' · ')}</div></div>`;
    }).join('');
    const mine = e.personal.find(x => x.pid === this.s.myPid);
    const me = this.me;
    const reb = mine ? `<div class="rebirth"><b>🔄 轉生</b>：角色身上的加減（跟職業分開，每項最多 ±3）${STATS.map(k => {
      const v = mine.rebirth[k] || 0, d = v - (me.mods?.[k] || 0);
      return `${STAT_NAME[k]} ${v > 0 ? '+' : ''}${v}${d ? `<small class="${d > 0 ? 'up' : 'down'}">(${d > 0 ? '+' : ''}${d})</small>` : ''}`;
    }).join(' · ')}<br><small>已存到你的角色。下一局可以換職業，加減會跟著角色走；也可以開新角色。</small></div>` : '';
    let btns = '';
    if (this.s.role === 'host') btns = '<button class="primary" data-act="backToRoom">回到房間</button>';
    else if (this.s.role === 'guest') btns = '<span class="muted">等房主帶大家回房間…</span> <button data-act="exit">離開房間</button>';
    else btns = `${this.app.fromMulti ? '' : '<button class="primary" data-act="again">再玩一局</button>'}<button data-act="lobby">回大廳</button>`;
    const fx = Object.entries(e.factions).map(([k, v]) => `${{ dragon: '🐉', goblin: '👺', elf: '🧝', kingdom: '👑', demon: '😈' }[k]} ${v}`).join('　');
    return `<div class="ov-card wide ending"><h1>${esc(e.world.title)}</h1><p>${esc(e.world.text)}</p>
      <p class="muted">最後一戰得分 ${e.score}　隱藏勢力最後是：${fx}</p>
      <div class="end-list">${rows}</div>${reb}<div class="end-btns">${btns}</div></div>`;
  }

  // ---------------- 操作 ----------------
  onClick(e) {
    const b = e.target.closest('button, [data-copy]');
    if (!b) return;
    const d = b.dataset;
    if (d.copy) { copyText(d.copy).then(() => toast('已複製邀請碼')); return; }
    if (d.pick) { play('click'); this.s.act({ type: 'pick', value: +d.pick }); return; }
    if (d.potion !== undefined && d.eid) { play('click'); this.s.act({ type: 'potion', eid: +d.eid, potion: d.potion || null }); return; }
    if (d.buy !== undefined && d.eid) { play('coin'); this.s.act({ type: 'buy', eid: +d.eid, idx: +d.buy }); return; }
    if (d.shopdone) { play('click'); this.s.act({ type: 'shopDone', eid: +d.shopdone }); return; }
    if (d.ok) { play('click'); this.s.act({ type: 'ok', gid: +d.ok }); return; }
    if (d.ack) { play('click'); this.s.act({ type: 'ack', eid: +d.ack }); return; }
    if (d.vote) { play('click'); this.s.act({ type: 'vote', locId: d.vote }); return; }
    if (d.pz) { play('click'); if (this.s.role === 'host') this.s.pauseVote('h', d.pz); else this.s.pauseVote(d.pz); return; }
    if (d.act === 'exit') { if (confirm('確定要離開遊戲嗎？')) this.app.leave(); return; }
    if (d.act === 'backToRoom') { this.s.backToRoom(); return; }
    if (d.act === 'again') { this.app.startSolo(); return; }
    if (d.act === 'lobby') { this.app.leave(); return; }
  }
}

export { LOCATIONS };
