// 遊戲規則引擎：純邏輯，房主（或單人模式的本機）執行，訪客只收狀態。
import {
  STATS, STAT_NAME, PAIRS, FACE_STAT, STAT_TITLE, RULES, POTIONS, RELICS, EVENTS, BOSS_EVENTS,
  FACTIONS, LOCATIONS, LUCKY_EVENTS, TIER_NAME, JOBS, MOD_CAP,
} from './data.js';
import { rollTable, initialShared } from './physics.js';

export const TIMING = {
  ROLL: 2400, PICK: 5000, REVEAL: 1800, POTION: 5000, RESULT: 3800, SHOP: 15000, SHOP_RESULT: 1500,
  STOPEND: 7000, VOTE: 15000, BOSS_INTRO: 4500, ENDING_MIN: 0,
};
// 目前沒有任何限時：選點數、藥水、商店、投票、看結果、換站都等玩家自己按。
// 上面只剩擲骰和翻牌這種純動畫的時間，以及只有電腦隊友參與時的自動前進。

// ---------------- 等大家按確認 ----------------
function openGate(s, kind) { s.gate = { id: s.seq++, kind, ok: {} }; }
function gatePassed(s) { return !!s.gate && s.players.every(p => p.isAI || s.gate.ok[p.pid]); }
export function doOk(s, pid, gid) {
  if (!s.gate || s.gate.id !== gid || !P(s, pid)) return false;
  s.gate.ok[pid] = true;
  return true;
}

const rnd = n => Math.floor(Math.random() * n);
const d6 = () => 1 + rnd(6);
const pickOne = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }

export function statsFrom(base, alloc) {
  const s = {};
  for (const k of STATS) s[k] = (base?.[k] ?? RULES.BASE_STAT) + (alloc?.[k] ?? 0);
  return s;
}

export function tierOf(ratio) {
  if (ratio >= RULES.BIG_SUCCESS) return 'bigSuccess';
  if (ratio >= 1) return 'success';
  if (ratio >= RULES.FAIL) return 'fail';
  return 'bigFail';
}
const isFailTier = t => t === 'fail' || t === 'bigFail';

function log(s, text, cls = '') {
  s.log.push({ t: text, c: cls, id: s.seq++ });
  if (s.log.length > 80) s.log.splice(0, s.log.length - 80);
}

export const P = (s, pid) => s.players.find(p => p.pid === pid);

// ---------------------------------------------------------------------------
export function createGame(setup, now) {
  const s = {
    phase: 'start', seq: 1, stopNo: 0, stopsDone: 0, visited: [], round: 0,
    // turn：大家一起擲骰後一人一個回合，事件結束才換下一個人；simul：事件同時進行
    turnMode: setup.turnMode === 'simul' ? 'simul' : 'turn',
    tableShared: initialShared(2),
    factions: Object.fromEntries(Object.entries(FACTIONS).map(([k, f]) => [k, f.start])),
    players: setup.players.map((pl, i) => ({
      pid: pl.pid, name: pl.name, color: pl.color, isAI: !!pl.isAI, seat: i,
      job: JOBS[pl.job] ? pl.job : null, mods: { ...(pl.mods || {}) },
      base: { ...pl.base }, alloc: { ...pl.alloc }, stats: statsFrom(pl.base, pl.alloc),
      coins: 5, potions: [], relics: [], pos: 0, arrived: false, arrivedOrder: 0, stuffed: 0,
      marks: Object.fromEntries(STATS.map(k => [k, 0])),
      c: { events: 0, pulled: 0, bigS: 0, bigF: 0, potions: 0, shops: 0, earned: 0, smoke: 0 },
    })),
    dice: null, pick: null, events: [], queue: [], log: [], vote: null, final: null, ending: null,
    stop: null, lastMove: null, news: [], ai: {}, phaseEnd: 0, gate: null,
  };
  // 開局每人一瓶隨機能力藥水
  for (const p of s.players) p.potions.push(pickOne(['p_str', 'p_int', 'p_agi', 'p_end', 'p_spi', 'p_dex']));
  log(s, `${'勇者團'}出發了！`, 'big');
  startStop(s, 'village', now);
  return s;
}

function variantOf(s, locId) {
  const loc = LOCATIONS[locId];
  return loc.variant(s.factions) || {};
}

function genPath(locId) {
  const loc = LOCATIONS[locId];
  const n = RULES.PATH_LEN;
  const types = new Array(n + 1).fill(null);
  types[0] = { type: 'start' };
  types[n] = { type: 'goal' };
  const inner = [];
  for (let i = 1; i < n; i++) inner.push(i);
  // 商店盡量分散
  const shopSlots = [];
  for (let k = 0; k < loc.shops; k++) {
    const seg = Math.floor((n - 2) / Math.max(1, loc.shops));
    const at = 2 + k * seg + rnd(Math.max(1, seg - 1));
    if (at > 0 && at < n && !shopSlots.includes(at)) shopSlots.push(at);
  }
  for (const at of shopSlots) types[at] = { type: 'shop' };
  const free = inner.filter(i => !types[i]);
  const luckySlots = shuffle(free).slice(0, 3);
  for (const at of luckySlots) types[at] = { type: 'event', ev: pickOne(LUCKY_EVENTS), lucky: true };
  let bag = [];
  for (let i = 1; i < n; i++) {
    if (types[i]) continue;
    if (!bag.length) bag = shuffle(loc.events.concat(loc.events.length < 6 ? ['scout'] : []));
    types[i] = { type: 'event', ev: bag.pop() };
  }
  return types;
}

function startStop(s, locId, now) {
  s.stopNo++;
  const loc = LOCATIONS[locId];
  const v = variantOf(s, locId);
  s.stop = {
    locId, name: v.name || loc.name, emoji: loc.emoji, diff: v.diff || 0, coinBonus: v.coins || 0,
    priceMod: v.priceMod || 0, path: genPath(locId), maxRounds: RULES.ROUNDS,
  };
  s.visited.push(locId);
  s.round = 1;
  s.events = []; s.queue = []; s.lastMove = null;
  let order = 0;
  for (const p of s.players) { p.pos = 0; p.arrived = false; p.arrivedOrder = 0; }
  void order;
  s.phase = 'stopIntro';
  openGate(s, 'stopIntro');
  log(s, `第 ${s.stopNo} 站：${s.stop.emoji} ${s.stop.name}`, 'big');
}

function startRoll(s, now) {
  s.ai = {};
  const throwers = [];
  for (const p of s.players) {
    const n = p.stuffed > 0 ? 1 : 2;
    if (p.stuffed > 0) p.stuffed--;
    throwers.push({ pid: p.pid, edge: p.seat, n });
  }
  // 自己的骰子收回來重丟；共用骰留在桌上，被撞到才會變
  const r = rollTable(s.tableShared || initialShared(2), throwers);
  s.tableShared = r.shared;
  const own = {};
  for (const pid in r.own) own[pid] = r.own[pid].map(d => d.v);
  s.dice = {
    id: (s.dice?.id || 0) + 1, shared: r.shared.map(d => d.v), own,
    pos: { shared: r.shared, own: r.own }, track: r.track, hits: r.hits,
  };
  s.phase = 'roll';
  s.phaseEnd = now + Math.round(r.dur * 1000) + 700;
  s.pick = null;
  s.gate = null;
}

function dropTrack(s) { if (s.dice) { delete s.dice.track; delete s.dice.hits; } }

// 輪流模式：前一個人的事件（含商店）結束才換下一個人選
export function canPickNow(s) {
  if (s.phase !== 'pick' || !s.pick || s.pick.idx >= s.pick.order.length) return false;
  return s.turnMode === 'simul' || (!s.events.length && !s.queue.length);
}

function beginPick(s, now) {
  dropTrack(s);
  const rot = s.round % s.players.length;
  const order = s.players.filter(p => !p.arrived)
    .sort((a, b) => a.pos - b.pos || ((a.seat - rot + 99) % s.players.length) - ((b.seat - rot + 99) % s.players.length))
    .map(p => p.pid);
  s.phase = 'pick';
  s.pick = { order, idx: 0, choices: {} };
}

export function countFor(s, pid, value) {
  const own = s.dice.own[pid] || [];
  const p = P(s, pid);
  let c = s.dice.shared.filter(v => v === value).length + own.filter(v => v === value).length;
  if (p.relics.includes('r_pair') && own.length === 2 && own[0] === own[1] && own[0] === value) c += 1;
  return c;
}

export function isLast(s, pid) {
  const live = s.players.filter(p => !p.arrived);
  const p = P(s, pid);
  return live.length > 1 && live.every(q => q.pos >= p.pos) && live.some(q => q.pos > p.pos);
}

export function stepsFor(s, pid, value) {
  const p = P(s, pid);
  return value + (p.relics.includes('r_slipper') && isLast(s, pid) ? 1 : 0);
}

// 選這個點數會拉到誰
export function pullsFor(s, pid, value) {
  return s.players.filter(q => q.pid !== pid && (s.dice.own[q.pid] || []).includes(value)).map(q => q.pid);
}

function eventDifficulty(s, stage) {
  const base = 12 + 6 * (stage - 1) + rnd(5);
  const demon = s.factions.demon;
  return base + (s.stop?.diff || 0) + (demon >= 65 ? 2 : demon >= 50 ? 1 : 0);
}

function makeShopOffers(s) {
  const mod = (s.stop?.priceMod || 0) + (s.factions.goblin >= 75 ? 1 : s.factions.goblin <= 30 ? -1 : 0);
  const pots = shuffle(Object.keys(POTIONS)).slice(0, 3).map(id => ({ kind: 'potion', id, price: Math.max(1, POTIONS[id].price + mod) }));
  const rels = shuffle(Object.keys(RELICS)).slice(0, 2).map(id => ({ kind: 'relic', id, price: Math.max(3, RELICS[id].price + mod) }));
  return pots.concat(rels);
}

function overlaps(s, ev) {
  const busy = new Set();
  for (const e of s.events) for (const pt of e.parts) busy.add(pt.pid);
  return ev.parts.some(pt => busy.has(pt.pid));
}

function startEvent(s, ev, now) {
  ev.stage = 'reveal';
  ev.stageEnd = now + TIMING.REVEAL;
  s.events.push(ev);
}

function createEvent(s, owner, square, value, now) {
  const pids = [owner.pid, ...pullsFor(s, owner.pid, value)];
  const ev = {
    id: s.seq++, kind: square.type === 'shop' ? 'shop' : 'event', defId: square.ev || null, owner: owner.pid,
    value, square: owner.pos, stage: 'queued', stageEnd: 0, diff: 0, results: null, summary: '',
    parts: pids.map(pid => ({ pid, count: Math.max(1, countFor(s, pid, value)), potion: null, decided: false, done: false, bought: [] })),
  };
  if (s.pick) {
    s.pick.joined ||= {};
    for (const pt of ev.parts) (s.pick.joined[pt.pid] ||= []).push(ev.square);
  }
  if (ev.kind === 'shop') ev.offers = makeShopOffers(s);
  else ev.diff = eventDifficulty(s, s.stopNo);
  const names = ev.parts.slice(1).map(pt => P(s, pt.pid).name);
  const what = ev.kind === 'shop' ? '🛒 商店' : `${EVENTS[ev.defId].emoji} ${EVENTS[ev.defId].name}`;
  log(s, `${owner.name} 選 ${value} 點，踩到 ${what}${names.length ? `，拉進了 ${names.join('、')}` : ''}`);
  if (overlaps(s, ev) || s.queue.length) s.queue.push(ev);
  else startEvent(s, ev, now);
}

export function doPick(s, pid, value, now) {
  if (s.phase !== 'pick' || !s.pick) return false;
  if (s.pick.order[s.pick.idx] !== pid) return false;
  if (!canPickNow(s)) return false;
  const own = s.dice.own[pid] || [];
  if (!own.includes(value)) return false;
  const p = P(s, pid);
  const steps = stepsFor(s, pid, value);
  const from = p.pos;
  p.pos = Math.min(p.pos + steps, RULES.PATH_LEN);
  s.pick.choices[pid] = value;
  s.lastMove = { pid, from, to: p.pos, value, at: now, id: s.seq++ };
  if (p.pos >= RULES.PATH_LEN) {
    p.arrived = true;
    p.arrivedOrder = s.players.filter(q => q.arrived).length;
    const bonus = p.arrivedOrder === 1 ? 3 : 2;
    p.coins += bonus; p.c.earned += bonus;
    log(s, `🏁 ${p.name} 抵達終點！拿到 ${bonus} 金幣。`, 'good');
  } else if (s.pick.joined?.[pid]?.includes(p.pos)) {
    // 這回合已經跟著處理過這格的事件了：改從這個地點的一般事件裡另抽一個（PP 2026-12-18 決定）
    const sq = s.stop.path[p.pos];
    const loc = LOCATIONS[s.stop.locId];
    const others = (loc?.events || []).filter(id => id !== sq.ev && EVENTS[id]);
    const alt = { type: 'event', ev: others.length ? pickOne(others) : (sq.ev || 'scout') };
    log(s, `${p.name} 走到第 ${p.pos} 格，這格這回合已經處理過，改遇到別的事`, 'sys');
    createEvent(s, p, alt, value, now);
  } else {
    createEvent(s, p, s.stop.path[p.pos], value, now);
  }
  s.pick.idx++;
  return true;
}

// ---------------- 事件結算 ----------------
function judgeValue(s, ev, pt, stat) {
  const p = P(s, pt.pid);
  const def = EVENTS[ev.defId];
  let v = p.stats[stat] + pt.count * RULES.DIE_BONUS;
  if (pt.potion && POTIONS[pt.potion].stat === stat) v += RULES.POTION_BONUS;
  if (pt.potion === 'p_dice') v += RULES.DIE_BONUS;
  if (stat === def.pair) {
    if (p.relics.includes('r_nose') && def.animal) v += 3;
    if (p.relics.includes('r_three') && ev.value === 3) v += 2;
    if (p.relics.includes('r_flag') && ev.owner === pt.pid) v += 2 * (ev.parts.length - 1);
  }
  return v;
}

// 每次事件依結果長的能力 [攻擊, 防禦]
const GROWTH = { bigSuccess: [3, 1], success: [2, 1], fail: [1, 1], miss: [1, 0], bigFail: [0, 0] };

function deltaFrom(outcome) {
  return { coins: outcome?.coins || 0, stats: { ...(outcome?.stats || {}) } };
}
function halveLosses(d) {
  if (d.coins < 0) d.coins = Math.trunc(d.coins / 2);
  for (const k in d.stats) if (d.stats[k] < 0) d.stats[k] = Math.trunc(d.stats[k] / 2);
}
function lossesOnly(d) {
  const o = { coins: Math.min(0, d.coins), stats: {} };
  for (const k in d.stats) if (d.stats[k] < 0) o.stats[k] = d.stats[k];
  return o;
}
function stripLosses(d) {
  if (d.coins < 0) d.coins = 0;
  for (const k in d.stats) if (d.stats[k] < 0) d.stats[k] = 0;
}
function applyDelta(s, p, d, changes) {
  if (d.coins) {
    const before = p.coins;
    p.coins = Math.max(0, p.coins + d.coins);
    const real = p.coins - before;
    if (real > 0) p.c.earned += real;
    if (real) changes.push(`${real > 0 ? '+' : ''}${real} 金幣`);
  }
  for (const k in d.stats) {
    if (!d.stats[k]) continue;
    const before = p.stats[k];
    p.stats[k] = Math.max(1, p.stats[k] + d.stats[k]);
    const real = p.stats[k] - before;
    if (real) changes.push(`${STAT_NAME[k]} ${real > 0 ? '+' : ''}${real}`);
  }
}
function giveRelic(s, p, changes) {
  const pool = Object.keys(RELICS).filter(r => !p.relics.includes(r));
  if (!pool.length) { p.coins += 3; changes.push('+3 金幣（遺物收集完了）'); return; }
  const r = pickOne(pool);
  p.relics.push(r);
  changes.push(`得到遺物 ${RELICS[r].emoji}${RELICS[r].name}`);
}
function givePotion(s, p, n, changes) {
  for (let i = 0; i < n; i++) {
    if (p.potions.length >= RULES.MAX_POTIONS) { changes.push('藥水滿了，多的丟掉'); break; }
    const id = pickOne(Object.keys(POTIONS));
    p.potions.push(id);
    changes.push(`得到藥水 ${POTIONS[id].emoji}${POTIONS[id].name}`);
  }
}

function resolveEvent(s, ev) {
  const def = EVENTS[ev.defId];
  const atk = def.pair, dfs = PAIRS[def.pair];
  const active = ev.parts.filter(pt => !(pt.potion === 'p_smoke' && pt.pid !== ev.owner));
  const results = [];
  for (const pt of ev.parts) if (!active.includes(pt)) {
    results.push({ pid: pt.pid, tier: 'escaped', text: '丟出煙霧彈，溜走了。', changes: [] });
    P(s, pt.pid).c.smoke++;
  }
  const n = active.length;
  const tiers = {};
  const vals = {};
  let groupTier = 'success';
  let diffShown = ev.diff;
  if (def.mode === 'pool') {
    const total = active.reduce((a, pt) => a + (vals[pt.pid] = judgeValue(s, ev, pt, atk)), 0);
    const diff = Math.round(ev.diff * (1 + 0.6 * (n - 1)));
    diffShown = diff;
    groupTier = tierOf(total / diff);
    ev.total = total;
    for (const pt of active) tiers[pt.pid] = groupTier;
  } else if (def.mode === 'each') {
    for (const pt of active) { vals[pt.pid] = judgeValue(s, ev, pt, atk); tiers[pt.pid] = tierOf(vals[pt.pid] / ev.diff); }
    groupTier = tiers[ev.owner] || tiers[active[0]?.pid] || 'fail';
  } else if (def.mode === 'race') {
    const order = active.slice().sort((a, b) => b.count - a.count || judgeValue(s, ev, b, atk) - judgeValue(s, ev, a, atk));
    let winner = null;
    for (const pt of order) {
      vals[pt.pid] = judgeValue(s, ev, pt, atk);
      const t = tierOf(vals[pt.pid] / ev.diff);
      if (!winner && !isFailTier(t)) { winner = pt.pid; tiers[pt.pid] = t; }
    }
    for (const pt of order) if (pt.pid !== winner) tiers[pt.pid] = winner ? 'miss' : tierOf(vals[pt.pid] / ev.diff);
    groupTier = winner ? tiers[winner] : 'fail';
    ev.order = order.map(pt => pt.pid);
  } else { // free
    for (const pt of active) tiers[pt.pid] = pt.count >= 3 ? 'bigSuccess' : 'success';
    groupTier = 'success';
  }
  ev.groupTier = groupTier;
  ev.diffShown = diffShown;

  const pending = [];
  for (const pt of active) {
    const p = P(s, pt.pid);
    const tier = tiers[pt.pid];
    const outcome = def.outcomes[tier];
    const d = deltaFrom(outcome);
    const changes = [];
    let defended = false, defVal = null;
    if (isFailTier(tier) && def.mode !== 'free') {
      defVal = judgeValue(s, ev, pt, dfs);
      const per = def.mode === 'pool' ? ev.diff : ev.diff;
      if (defVal >= per * RULES.DEFENSE_RATIO) { halveLosses(d); defended = true; }
      if (pt.potion === 'p_cure') halveLosses(d);
      if (p.relics.includes('r_rod') && pt.pid !== ev.owner && def.nature === 'bad') halveLosses(d);
      if (def.rabbit && p.relics.includes('r_carrot')) { stripLosses(d); changes.push('兔子放過你了'); }
      if (pt.potion === 'p_blame') {
        const others = active.filter(o => o.pid !== pt.pid);
        if (others.length) {
          const target = pickOne(others);
          pending.push({ to: target.pid, from: p.name, d: lossesOnly(d) });
          stripLosses(d);
          changes.push(`把損失甩給 ${P(s, target.pid).name}`);
        }
      }
    }
    if (!isFailTier(tier) && pt.pid !== ev.owner && def.nature === 'good' && p.relics.includes('r_ride') && d.coins > 0) {
      d.coins = Math.ceil(d.coins * 1.5);
    }
    if (!isFailTier(tier) && s.stop?.coinBonus && d.coins > 0) d.coins += s.stop.coinBonus;
    // 成長：照事件用到的能力配對長能力（文件：每站大約多 20 點）
    if (!def.boss && def.mode !== 'free') {
      const g = GROWTH[tier];
      if (g) { d.stats[atk] = (d.stats[atk] || 0) + g[0]; d.stats[dfs] = (d.stats[dfs] || 0) + g[1]; }
    }
    applyDelta(s, p, d, changes);
    if (outcome?.potion) givePotion(s, p, outcome.potion, changes);
    if (outcome?.relic) giveRelic(s, p, changes);
    if (outcome?.stuffed) p.stuffed = 1;
    // 轉生標記
    if (def.mode !== 'free' && !def.boss) {
      if (tier === 'bigSuccess') p.marks[atk]++;
      if (tier === 'bigFail') p.marks[atk]--;
    }
    if (outcome?.marks) for (const k in outcome.marks) p.marks[k] += outcome.marks[k];
    // 統計
    p.c.events++;
    if (pt.pid !== ev.owner) p.c.pulled++;
    if (tier === 'bigSuccess') p.c.bigS++;
    if (tier === 'bigFail') p.c.bigF++;
    if (pt.potion) p.c.potions++;
    results.push({ pid: pt.pid, tier, val: vals[pt.pid] ?? null, defVal, defended, potion: pt.potion, count: pt.count, text: outcome?.text || '', changes });
  }
  for (const pd of pending) {
    const r = results.find(x => x.pid === pd.to);
    const p = P(s, pd.to);
    const ch = [];
    applyDelta(s, p, pd.d, ch);
    if (r) r.changes.push(`被 ${pd.from} 甩鍋：${ch.join('、') || '沒事'}`);
  }
  // 勢力
  const fx = def.faction?.[groupTier];
  if (fx) for (const k in fx) s.factions[k] = clamp(s.factions[k] + fx[k], 0, 100);
  ev.results = results;
  const owner = P(s, ev.owner);
  const summary = def.mode === 'pool' || def.mode === 'free' ? TIER_NAME[groupTier]
    : results.map(r => `${P(s, r.pid).name}${TIER_NAME[r.tier]}`).join('、');
  log(s, `${def.emoji} ${def.name}（${owner.name}）：${summary}`, isFailTier(groupTier) ? 'bad' : 'good');
}

function finishShop(s, ev) {
  const bought = ev.parts.filter(pt => pt.bought.length).map(pt => `${P(s, pt.pid).name} 買了 ${pt.bought.map(b => (b.kind === 'potion' ? POTIONS[b.id] : RELICS[b.id]).name).join('、')}`);
  log(s, `🛒 商店：${bought.length ? bought.join('；') : '大家只是看看'}`);
}

// ---------------- 玩家行動 ----------------
export function doPotion(s, pid, eid, potion) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'potion') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.decided) return false;
  const p = P(s, pid);
  if (potion) {
    const i = p.potions.indexOf(potion);
    if (i < 0) return false;
    if (potion === 'p_smoke' && pid === ev.owner) return false;
    p.potions.splice(i, 1);
    pt.potion = potion;
  }
  pt.decided = true;
  return true;
}

export function doBuy(s, pid, eid, idx) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'shop') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.done) return false;
  const item = ev.offers[idx];
  const p = P(s, pid);
  if (!item || p.coins < item.price) return false;
  if (item.kind === 'potion' && p.potions.length >= RULES.MAX_POTIONS) return false;
  if (item.kind === 'relic' && p.relics.includes(item.id)) return false;
  p.coins -= item.price;
  if (item.kind === 'potion') p.potions.push(item.id); else p.relics.push(item.id);
  pt.bought.push({ kind: item.kind, id: item.id });
  if (pt.bought.length === 1) p.c.shops++;
  return true;
}

export function doShopDone(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'shop') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt) return false;
  pt.done = true;
  return true;
}

export function doAck(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'result') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt) return false;
  pt.ack = true;
  return true;
}

export function doVote(s, pid, locId) {
  if (s.phase !== 'vote' || !s.vote) return false;
  if (!s.vote.options.some(o => o.locId === locId)) return false;
  s.vote.votes[pid] = locId;
  return true;
}

export function applyAction(s, pid, a, now) {
  switch (a?.type) {
    case 'pick': return doPick(s, pid, a.value, now);
    case 'potion': return doPotion(s, pid, a.eid, a.potion || null);
    case 'buy': return doBuy(s, pid, a.eid, a.idx);
    case 'shopDone': return doShopDone(s, pid, a.eid);
    case 'vote': return doVote(s, pid, a.locId);
    case 'ok': return doOk(s, pid, a.gid);
    case 'ack': return doAck(s, pid, a.eid);
    default: return false;
  }
}

// ---------------- AI ----------------
function aiReady(s, key, now, min = 700, max = 1800) {
  if (!(key in s.ai)) s.ai[key] = now + min + rnd(max - min);
  return now >= s.ai[key];
}

export function aiChoosePick(s, pid) {
  const own = [...new Set(s.dice.own[pid] || [])];
  const p = P(s, pid);
  let best = own[0], bestScore = -1e9;
  for (const v of own) {
    const to = Math.min(p.pos + stepsFor(s, pid, v), RULES.PATH_LEN);
    const sq = s.stop.path[to];
    let score = v * 1.2 + Math.random() * 3;
    if (sq?.type === 'shop') score += p.coins >= 6 ? 4 : -2;
    if (sq?.lucky) score += 2;
    if (sq?.type === 'goal') score += 5;
    score += pullsFor(s, pid, v).length * 0.8;
    // 落後時偏好大點數
    const remainRounds = s.stop.maxRounds - s.round + 1;
    if ((RULES.PATH_LEN - p.pos) / Math.max(1, remainRounds) > 3.5) score += v * 0.8;
    if (score > bestScore) { bestScore = score; best = v; }
  }
  return best;
}

function aiPotion(s, ev, pt) {
  const p = P(s, pt.pid);
  const def = EVENTS[ev.defId];
  if (!p.potions.length) return null;
  if (pt.pid !== ev.owner && def.nature === 'bad' && p.potions.includes('p_smoke') && Math.random() < 0.6) return 'p_smoke';
  const val = judgeValue(s, ev, pt, def.pair);
  const need = def.mode === 'pool' ? ev.diff : ev.diff;
  const ratio = val / need;
  if (ratio < 1.05 && ratio > 0.6) {
    const statPot = p.potions.find(x => POTIONS[x].stat === def.pair);
    if (statPot) return statPot;
    if (p.potions.includes('p_dice')) return 'p_dice';
  }
  if (ratio < 0.85 && p.potions.includes('p_cure')) return 'p_cure';
  if (ratio < 0.85 && ev.parts.length > 1 && p.potions.includes('p_blame')) return 'p_blame';
  return null;
}

function aiShop(s, ev, pt) {
  const p = P(s, pt.pid);
  const opts = ev.offers.map((o, i) => ({ ...o, i }))
    .filter(o => o.price <= p.coins - 1)
    .filter(o => (o.kind === 'potion' ? p.potions.length < RULES.MAX_POTIONS : !p.relics.includes(o.id)));
  const relic = opts.find(o => o.kind === 'relic');
  if (relic && Math.random() < 0.7) return relic.i;
  if (opts.length && p.potions.length < 2) return pickOne(opts.filter(o => o.kind === 'potion').concat(opts)).i;
  return -1;
}

// ---------------- 主迴圈 ----------------
function humansIn(s, pids) { return pids.filter(pid => !P(s, pid).isAI); }

function stepEvents(s, now) {
  let changed = false;
  for (const ev of s.events.slice()) {
    const def = ev.defId ? EVENTS[ev.defId] : null;
    if (ev.stage === 'reveal' && now >= ev.stageEnd) {
      changed = true;
      if (ev.kind === 'shop') { ev.stage = 'shop'; ev.stageEnd = now + TIMING.SHOP; }
      else if (def.mode === 'free') { resolveEvent(s, ev); ev.stage = 'result'; ev.stageEnd = now + TIMING.RESULT; }
      else { ev.stage = 'potion'; ev.stageEnd = now + TIMING.POTION; }
    }
    if (ev.stage === 'potion') {
      for (const pt of ev.parts) {
        const p = P(s, pt.pid);
        if (!pt.decided && p.isAI && aiReady(s, `pot${ev.id}${pt.pid}`, now, 500, 2200)) {
          doPotion(s, pt.pid, ev.id, aiPotion(s, ev, pt)); changed = true;
        }
      }
      if (ev.parts.every(pt => pt.decided)) {
        for (const pt of ev.parts) pt.decided = true;
        resolveEvent(s, ev);
        ev.stage = 'result'; ev.stageEnd = now + TIMING.RESULT; changed = true;
      }
    }
    if (ev.stage === 'shop') {
      for (const pt of ev.parts) {
        const p = P(s, pt.pid);
        if (!pt.done && p.isAI && aiReady(s, `shop${ev.id}${pt.pid}${pt.bought.length}`, now, 900, 2500)) {
          const i = aiShop(s, ev, pt);
          if (i >= 0 && doBuy(s, pt.pid, ev.id, i)) { /* 可能再買 */ } else pt.done = true;
          changed = true;
        }
      }
      if (ev.parts.every(pt => pt.done)) {
        for (const pt of ev.parts) pt.done = true;
        finishShop(s, ev);
        ev.stage = 'result'; ev.stageEnd = now + TIMING.SHOP_RESULT; changed = true;
      }
    }
    // 結果：有真人在事件裡就等他們按「知道了」；只有電腦隊友就自動收掉
    const humans = ev.kind === 'shop' ? [] : ev.parts.filter(pt => !P(s, pt.pid).isAI);
    if (ev.stage === 'result' && (humans.length ? humans.every(pt => pt.ack) : now >= ev.stageEnd)) {
      s.events.splice(s.events.indexOf(ev), 1);
      if (ev.boss) s.final.lastResult = ev;
      changed = true;
    }
  }
  // 排隊中的事件：照順序，沒有撞到進行中的人就開始
  for (const ev of s.queue.slice()) {
    if (!overlaps(s, ev)) { s.queue.splice(s.queue.indexOf(ev), 1); startEvent(s, ev, now); changed = true; }
    else break;
  }
  return changed;
}

function endRound(s, now) {
  for (const p of s.players) {
    if (p.arrived) {
      const face = (s.dice.own[p.pid] || [])[0] || d6();
      const k = FACE_STAT[face];
      p.stats[k]++;
      log(s, `🎲 ${p.name} 在終點擲出 ${face}：${STAT_NAME[k]} +1`);
    }
    if (p.relics.includes('r_bank')) { p.coins++; p.c.earned++; }
  }
  s.round++;
  if (s.players.every(p => p.arrived) || s.round > s.stop.maxRounds) {
    s.phase = 'stopEnd';
    openGate(s, 'stopEnd');
    const late = s.players.filter(p => !p.arrived);
    log(s, `📍 ${s.stop.name} 結束。${late.length ? `${late.map(p => p.name).join('、')} 沒走到終點。` : '大家都到了！'}`, 'big');
    s.stopSummary = {
      name: s.stop.name, emoji: s.stop.emoji,
      players: s.players.map(p => ({ pid: p.pid, arrived: p.arrived, order: p.arrivedOrder, pos: p.pos })),
    };
  } else { s.phase = 'ready'; openGate(s, 'roll'); }
}

function worldTick(s) {
  const f = s.factions;
  const before = { ...f };
  f.demon = clamp(f.demon + 8, 0, 100);
  const others = ['dragon', 'goblin', 'elf', 'kingdom'];
  const strongest = others.slice().sort((a, b) => f[b] - f[a])[0];
  f[strongest] = clamp(f[strongest] + 3, 0, 100);
  for (const k of others) f[k] = clamp(f[k] + rnd(5) - 2, 0, 100);
  s.stopsDone++;
  s.factionHistory = s.factionHistory || [];
  s.factionHistory.push({ stop: s.stopNo, before, after: { ...f } });
}

function bossTime(s) {
  return (s.stopsDone >= 3 && s.factions.demon >= 70) || s.stopsDone >= 5;
}

function startVote(s, now) {
  const f = s.factions;
  let pool = Object.keys(LOCATIONS).filter(id => id !== 'village' && !s.visited.includes(id) && (!LOCATIONS[id].needs || LOCATIONS[id].needs(f)));
  if (pool.length < 2) pool = pool.concat(Object.keys(LOCATIONS).filter(id => id !== 'village' && id !== s.stop.locId && !pool.includes(id) && (!LOCATIONS[id].needs || LOCATIONS[id].needs(f))));
  const n = pool.length >= 3 && Math.random() < 0.6 ? 3 : 2;
  const options = shuffle(pool).slice(0, n).map(locId => {
    const loc = LOCATIONS[locId];
    const v = loc.variant(f) || {};
    return { locId, name: v.name || loc.name, emoji: loc.emoji, rumor: v.rumor || loc.rumor(f) };
  });
  s.vote = { options, votes: {} };
  s.phase = 'vote';
}

function finishVote(s, now) {
  const tally = {};
  for (const o of s.vote.options) tally[o.locId] = 0;
  for (const v of Object.values(s.vote.votes)) tally[v]++;
  const max = Math.max(...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  const chosen = pickOne(top);
  log(s, `🗳️ 投票結果：前往 ${LOCATIONS[chosen].emoji} ${s.vote.options.find(o => o.locId === chosen).name}`, 'big');
  s.vote = null;
  startStop(s, chosen, now);
}

function startFinal(s, now) {
  s.phase = 'final';
  s.final = { round: 0, score: 0, sub: 'intro', subEnd: 0, rounds: [] };
  openGate(s, 'boss');
  s.events = []; s.queue = [];
  log(s, '😈 魔王出現了！最後一戰在魔王城。', 'big');
}

function stepFinal(s, now) {
  const fi = s.final;
  if (fi.sub === 'intro' && (fi.round === 0 ? gatePassed(s) : now >= fi.subEnd)) {
    startRoll(s, now); s.phase = 'final'; fi.sub = 'roll'; fi.subEnd = s.phaseEnd; return true;
  }
  if (fi.sub === 'roll' && now >= fi.subEnd) {
    dropTrack(s);
    const defId = BOSS_EVENTS[fi.round];
    const stage = s.stopNo;
    const ev = {
      id: s.seq++, kind: 'event', defId, owner: s.players[0].pid, value: 0, square: 0, boss: true,
      stage: 'queued', stageEnd: 0, results: null,
      diff: 12 + 6 * (stage - 1) + Math.max(0, Math.floor((s.factions.demon - 60) / 4)),
      parts: s.players.map(p => {
        let best = 1;
        for (let v = 1; v <= 6; v++) best = Math.max(best, countFor(s, p.pid, v));
        return { pid: p.pid, count: best, potion: null, decided: false, done: false, bought: [] };
      }),
    };
    startEvent(s, ev, now);
    fi.sub = 'event';
    return true;
  }
  if (fi.sub === 'event' && !s.events.length && fi.lastResult) {
    const ev = fi.lastResult;
    fi.lastResult = null;
    const pts = { bigSuccess: 2, success: 1, fail: 0, bigFail: -1 }[ev.groupTier] ?? 0;
    fi.score += pts;
    fi.rounds.push({ defId: ev.defId, tier: ev.groupTier });
    if (ev.groupTier === 'success' || ev.groupTier === 'bigSuccess') s.factions.demon = clamp(s.factions.demon - 8, 0, 100);
    fi.round++;
    if (fi.round >= BOSS_EVENTS.length) { makeEnding(s, now); }
    else { fi.sub = 'intro'; fi.subEnd = now + 1500; }
    return true;
  }
  return false;
}

// ---------------- 結局與轉生 ----------------
// 轉生：這局的標記換成加減（每局最多 ±3），記在角色身上，累計每項最多 ±3
export function rebirthMods(p) {
  const nm = {};
  for (const k of STATS) nm[k] = clamp((p.mods?.[k] || 0) + clamp(p.marks[k] || 0, -3, 3), -MOD_CAP, MOD_CAP);
  return nm;
}

function makeEnding(s, now) {
  const score = s.final.score;
  const f = s.factions;
  const others = ['dragon', 'goblin', 'elf', 'kingdom'];
  const top = others.slice().sort((a, b) => f[b] - f[a])[0];
  let world;
  if (score >= 3) {
    world = { key: 'victory', title: '打倒魔王！', text: '勇者團把魔王打得落荒而逃，世界和平了（暫時）。' };
    if (f[top] >= 75) world.text += ` 不過 ${FACTIONS[top].name} 趁亂變得很強，下一個麻煩大概就是他們。`;
  } else if (score >= 1) {
    world = { key: 'draw', title: '同歸於盡？', text: '勇者團和魔王一起倒下……其實大家只是暈過去，醒來時魔王已經跑了，城堡也塌了一半。' };
  } else {
    world = { key: 'defeat', title: '打輸了', text: `勇者團被魔王打飛到城外。最後是 ${FACTIONS[top].name} 出手收拾了魔王，現在世界歸 ${FACTIONS[top].name} 管。` };
  }
  // 個人結局：最高能力 + 這局最誇張的事
  const feats = [
    { key: 'pulled', adj: '被全隊拖下水的', story: n => `被拉進別人的事件 ${n} 次` },
    { key: 'bigF', adj: '一路搞砸的', story: n => `大失敗 ${n} 次` },
    { key: 'bigS', adj: '傳說中的', story: n => `大成功 ${n} 次` },
    { key: 'potions', adj: '藥罐子', story: n => `喝了 ${n} 瓶藥水` },
    { key: 'earned', adj: '很會賺錢的', story: n => `一共賺了 ${n} 金幣` },
    { key: 'shops', adj: '購物狂', story: n => `逛街買了 ${n} 次東西` },
    { key: 'smoke', adj: '最會落跑的', story: n => `丟煙霧彈溜走 ${n} 次` },
  ];
  const personal = s.players.map(p => {
    const topStat = STATS.slice().sort((a, b) => p.stats[b] - p.stats[a])[0];
    let best = null, bestScore = 0;
    for (const ft of feats) {
      const mine = p.c[ft.key] || 0;
      if (!mine) continue;
      const avg = s.players.reduce((a, q) => a + (q.c[ft.key] || 0), 0) / s.players.length;
      const sc = mine / Math.max(0.5, avg) + mine * 0.05;
      if (sc > bestScore) { bestScore = sc; best = ft; }
    }
    const adj = best ? best.adj : '平凡的';
    const title = `${adj}${STAT_TITLE[topStat]}勇者`;
    const story = `${STAT_NAME[topStat]}最高（${p.stats[topStat]}）${best ? `，這局${best.story(p.c[best.key])}` : ''}。`;
    return { pid: p.pid, title, story, rebirth: rebirthMods(p), marks: { ...p.marks } };
  });
  const bests = {};
  for (const k of STATS) {
    const mx = Math.max(...s.players.map(p => p.stats[k]));
    bests[k] = s.players.filter(p => p.stats[k] === mx).map(p => p.pid);
  }
  s.ending = { world, personal, bests, score, factions: { ...f } };
  s.phase = 'ending';
  log(s, `🏆 結局：${world.title}`, 'big');
}

export function step(s, now) {
  let changed = false;
  if (s.phase === 'stopIntro' && gatePassed(s)) { startRoll(s, now); changed = true; }
  if (s.phase === 'ready' && gatePassed(s)) { startRoll(s, now); changed = true; }
  if (s.phase === 'roll' && now >= s.phaseEnd) { beginPick(s, now); changed = true; }
  if (s.phase === 'pick') {
    const pk = s.pick;
    if (pk.idx < pk.order.length) {
      const pid = pk.order[pk.idx];
      const p = P(s, pid);
      if (p.isAI && canPickNow(s) && aiReady(s, `pick${s.dice.id}${pid}`, now, 900, 1900)) { doPick(s, pid, aiChoosePick(s, pid), now); changed = true; }
    }
  }
  if (s.phase === 'pick' || s.phase === 'final') changed = stepEvents(s, now) || changed;
  if (s.phase === 'pick' && s.pick.idx >= s.pick.order.length && !s.events.length && !s.queue.length) { endRound(s, now); changed = true; }
  if (s.phase === 'final') changed = stepFinal(s, now) || changed;
  if (s.phase === 'stopEnd' && gatePassed(s)) {
    s.gate = null;
    worldTick(s);
    if (bossTime(s)) startFinal(s, now); else startVote(s, now);
    changed = true;
  }
  if (s.phase === 'vote') {
    for (const p of s.players) {
      if (p.isAI && !s.vote.votes[p.pid] && aiReady(s, `vote${s.stopNo}${p.pid}`, now, 1500, 4000)) {
        s.vote.votes[p.pid] = pickOne(s.vote.options).locId; changed = true;
      }
    }
    const allVoted = s.players.every(p => s.vote.votes[p.pid]);
    if (allVoted) { finishVote(s, now); changed = true; }
  }
  return changed;
}

// 暫停後把所有計時往後推
export function shiftDeadlines(s, dt) {
  if (!dt) return;
  if (s.phaseEnd) s.phaseEnd += dt;
  for (const e of s.events) e.stageEnd += dt;
  if (s.final) s.final.subEnd += dt;
  for (const k in s.ai) s.ai[k] += dt;
  if (s.lastMove) s.lastMove.at += dt;
}

export function setAI(s, pid, on) { const p = P(s, pid); if (p) p.isAI = on; }

// 目前輪到誰需要做什麼（給 UI 用）
export function pendingFor(s, pid) {
  const out = [];
  if (canPickNow(s) && s.pick.order[s.pick.idx] === pid) out.push({ type: 'pick' });
  for (const ev of s.events) {
    const pt = ev.parts.find(x => x.pid === pid);
    if (!pt) continue;
    if (ev.stage === 'potion' && !pt.decided) out.push({ type: 'potion', eid: ev.id });
    if (ev.stage === 'shop' && !pt.done) out.push({ type: 'shop', eid: ev.id });
    if (ev.stage === 'result' && ev.kind !== 'shop' && !pt.ack) out.push({ type: 'ack', eid: ev.id });
  }
  if (s.gate && !s.gate.ok[pid]) out.push({ type: 'ok', gid: s.gate.id, kind: s.gate.kind });
  if (s.phase === 'vote' && s.vote && !s.vote.votes[pid]) out.push({ type: 'vote' });
  return out;
}

export { judgeValue };
