// 遊戲規則引擎：純邏輯，房主（或單人模式的本機）執行，訪客只收狀態。
// 判定照「笨蛋冒險團 數值系統設計」：2D6 + 等級 + 能力÷3 +（骰數−1）×2 + 道具，對目標值 12 + 事件等級。
import {
  STATS, STAT_NAME, PAIR_OF, FACE_STAT, STAT_TITLE, RULES, POTIONS, RELICS, EVENTS, BOSS_EVENTS,
  FACTIONS, LOCATIONS, LUCKY_EVENTS, TIER_NAME, JOBS, MOD_CAP, LEVEL_EXP, DMG_NAME, SKILLS, TN_LEVEL_UP,
} from './data.js';
import { rollTable, initialShared } from './physics.js';

export const TIMING = {
  REVEAL: 1500, RESULT: 3800, SHOP_RESULT: 1500,
};
// 目前沒有任何限時：選點數、藥水、改骰子、商店、投票、看結果、換站都等玩家自己按。
// 只有擲骰、翻牌這種純動畫的時間，以及只有電腦隊友參與時的自動前進。

// ---------------- 等大家按確認 ----------------
function openGate(s, kind) { s.gate = { id: s.seq++, kind, ok: {} }; }
function gatePassed(s) { return !!s.gate && s.players.every(p => p.isAI || s.gate.ok[p.pid]); }
export function doOk(s, pid, gid) {
  if (!s.gate || s.gate.id !== gid || !P(s, pid)) return false;
  // 成長擲骰要先選完：v0.8.0 起只有「這站結束」要先選完，在終點休息的成長骰留到這站結束一起選
  if (P(s, pid).growth?.length && s.gate.kind === 'stopEnd') return false;
  s.gate.ok[pid] = true;
  return true;
}

const rnd = n => Math.floor(Math.random() * n);
const d6 = () => 1 + rnd(6);
const pickOne = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }
const half = n => Math.ceil(n / 2);

export function statsFrom(base, alloc) {
  const s = {};
  for (const k of STATS) s[k] = (base?.[k] ?? RULES.BASE_STAT) + (alloc?.[k] ?? 0);
  return s;
}

// ---------------- 數值公式 ----------------
export const bonusOf = v => Math.floor(v / 3);
export const hasSkill = (p, id) => !!p?.skills?.includes(id);
export const hpMax = p => p.lv * RULES.HP_PER_LV + p.stats.end + (hasSkill(p, 'w_tough') ? 6 : 0);
export const mpMax = p => p.lv * RULES.MP_PER_LV + p.stats.spi;
export const rerollCost = L => 2 * L + 4;
export const expToNext = p => (p.lv >= RULES.MAX_LV ? null : LEVEL_EXP[p.lv + 1]);
// 經驗夠升到幾級（升級要自己點頭像，所以 p.lv 可能比這個低）
export function levelFromExp(exp) {
  let lv = 1;
  while (lv < RULES.MAX_LV && exp >= LEVEL_EXP[lv + 1]) lv++;
  return lv;
}
export const pendingLevels = p => Math.max(0, levelFromExp(p.exp) - p.lv);
// 2D6 擲到 need 以上的機率
const P2 = [1, 1, 1, 35 / 36, 33 / 36, 30 / 36, 26 / 36, 21 / 36, 15 / 36, 10 / 36, 6 / 36, 3 / 36, 1 / 36];
export const chanceAtLeast = need => (need <= 2 ? 1 : need > 12 ? 0 : P2[need]);

export function tierOf(a, b, total, tn, bsMargin = RULES.MARGIN) {
  if (a === 6 && b === 6) return 'bigSuccess';
  if (a === 1 && b === 1) return 'bigFail';
  if (total >= tn + bsMargin) return 'bigSuccess';
  if (total >= tn) return 'success';
  if (total >= tn - RULES.MARGIN) return 'fail';
  return 'bigFail';
}
const isFailTier = t => t === 'fail' || t === 'bigFail';
const ORDER = { bigFail: 0, fail: 1, miss: 1, success: 2, bigSuccess: 3 };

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
    players: setup.players.map((pl, i) => {
      const p = {
        pid: pl.pid, name: pl.name, color: pl.color, isAI: !!pl.isAI, seat: i,
        job: JOBS[pl.job] ? pl.job : 'warrior', mods: { ...(pl.mods || {}) },
        base: { ...pl.base }, alloc: { ...pl.alloc }, stats: statsFrom(pl.base, pl.alloc),
        lv: 1, exp: 0, hp: 0, mp: 0, fate: 1, fainted: false, growth: [], bsStop: 0,
        skills: [], lvUp: null, freeRe: 1, blessUsed: false, endureUsed: false,
        coins: 5, potions: [], relics: [], pos: 0, arrived: false, arrivedOrder: 0, stuffed: 0,
        marks: Object.fromEntries(STATS.map(k => [k, 0])),
        c: { events: 0, pulled: 0, bigS: 0, bigF: 0, potions: 0, shops: 0, earned: 0, smoke: 0, ko: 0, fate: 0, mpUse: 0 },
      };
      p.hp = hpMax(p); p.mp = mpMax(p);
      return p;
    }),
    dice: null, pick: null, events: [], queue: [], log: [], vote: null, final: null, ending: null,
    stop: null, lastMove: null, news: [], ai: {}, phaseEnd: 0, gate: null, jrollSeq: 0,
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
  for (const p of s.players) {
    p.pos = 0; p.arrived = false; p.arrivedOrder = 0;
    // 每站開始：體力、魔力回滿，命運變轉回復
    p.hp = hpMax(p); p.mp = mpMax(p); p.fate = 1; p.fainted = false; p.bsStop = 0;
    p.freeRe = 1; p.blessUsed = false; p.endureUsed = false;
  }
  s.phase = 'stopIntro';
  openGate(s, 'stopIntro');
  log(s, `第 ${s.stopNo} 站：${s.stop.emoji} ${s.stop.name}（目標值 ${tnBase(s)}）`, 'big');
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
  if (p.fainted) return 1; // 昏倒：被隊友拖著走，只能走 1 格
  return value + (p.relics.includes('r_slipper') && isLast(s, pid) ? 1 : 0);
}

// 選這個點數會拉到誰
export function pullsFor(s, pid, value) {
  return s.players.filter(q => q.pid !== pid && (s.dice.own[q.pid] || []).includes(value)).map(q => q.pid);
}

// 事件等級 = 第幾站；目標值 = 12 + 事件等級 + 地點變化 + 魔王軍
export function eventLevel(s) { return Math.max(1, s.stopNo); }
export const tnLevelUp = L => TN_LEVEL_UP[Math.min(L, TN_LEVEL_UP.length - 1)] || 0;
export function tnBase(s) {
  const demon = s.factions.demon;
  return RULES.TN_BASE + eventLevel(s) + tnLevelUp(eventLevel(s)) + (s.stop?.diff || 0) + (demon >= 65 ? 2 : demon >= 50 ? 1 : 0);
}

function makeShopOffers(s) {
  const mod = (s.stop?.priceMod || 0) + (s.factions.goblin >= 75 ? 1 : s.factions.goblin <= 30 ? -1 : 0);
  const pots = shuffle(Object.keys(POTIONS)).slice(0, 3).map(id => ({ kind: 'potion', id, price: Math.max(1, POTIONS[id].price + mod) }));
  const rels = shuffle(Object.keys(RELICS)).slice(0, 2).map(id => ({ kind: 'relic', id, price: Math.max(3, RELICS[id].price + mod) }));
  return pots.concat(rels);
}
// 靈巧折扣：每樣東西便宜 靈巧÷9 金幣，最低 1
export const priceFor = (p, item) => Math.max(1, item.price - Math.floor(p.stats.dex / 9));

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

// 每個參加者這次做哪一種判定
function roleFor(def, pid, owner) {
  if (def.type === 'fight') return 'fight';
  if (def.type === 'crisis') return 'crisis';
  if (def.type === 'challenge' && def.nature === 'bad' && def.mode !== 'pool' && pid !== owner) return 'crisis'; // 被捲進別人的壞事件
  return 'main';
}

function makeParts(s, pids, value, def, owner) {
  return pids.map(pid => {
    const role = def ? roleFor(def, pid, owner) : 'main';
    // 影走：被拉進別人的壞事件，目標值再 −2（事件裡不能升級，所以在這裡決定就好）
    const shadow = role === 'crisis' && pid !== owner && hasSkill(P(s, pid), 'g_shadow');
    return {
      pid, count: Math.max(1, countFor(s, pid, value)), potion: null, decided: false, done: false, bought: [],
      role, dice: null, rerolls: 0, mpRerolls: 0, fated: false, adjusted: false, noMp: false, shadow,
    };
  });
}

function createEvent(s, owner, square, value, now) {
  const pids = [owner.pid, ...pullsFor(s, owner.pid, value)];
  const def = square.type === 'shop' ? null : EVENTS[square.ev];
  const ev = {
    id: s.seq++, kind: square.type === 'shop' ? 'shop' : 'event', defId: square.ev || null, owner: owner.pid,
    value, square: owner.pos, stage: 'queued', stageEnd: 0, tn: 0, level: eventLevel(s), results: null, summary: '',
    parts: makeParts(s, pids, value, def, owner.pid),
  };
  if (s.pick) {
    s.pick.joined ||= {};
    for (const pt of ev.parts) (s.pick.joined[pt.pid] ||= []).push(ev.square);
  }
  if (ev.kind === 'shop') ev.offers = makeShopOffers(s);
  else ev.tn = tnBase(s) + (def?.type === 'fight' ? RULES.FIGHT_TN : 0);
  const names = ev.parts.slice(1).map(pt => P(s, pt.pid).name);
  const what = ev.kind === 'shop' ? '🛒 商店' : `${def.emoji} ${def.name}`;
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
  if (p.fainted) {
    p.fainted = false;
    p.hp = Math.max(1, Math.ceil(hpMax(p) / 2));
    log(s, `💫 ${p.name} 被隊友拖著走了 1 格，醒過來了（體力 ${p.hp}）`, 'sys');
  }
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

// ---------------- 判定 ----------------
// 這個人這次用哪項能力
export function statFor(ev, pt, p) {
  const def = EVENTS[ev.defId];
  if (pt.role === 'fight') return JOBS[p.job]?.atk || 'str';
  if (pt.role === 'crisis' && def.type !== 'crisis') return PAIR_OF[def.stat];
  return def.stat;
}
export function tnFor(ev, pt) {
  return ev.tn + (pt.role === 'crisis' && pt.pid !== ev.owner ? RULES.PULLED_TN : 0) + (pt.shadow ? -2 : 0);
}
// 大成功要超過目標值幾分（先制：戰鬥 3）
export function bsMarginFor(s, ev, pt) {
  return pt.role === 'fight' && hasSkill(P(s, pt.pid), 'r_quick') ? 3 : RULES.MARGIN;
}
// 基準值（2D6 以外的部分）和每一項加減，給 UI 顯示
export function judgeInfo(s, ev, pt) {
  const p = P(s, pt.pid);
  const def = EVENTS[ev.defId];
  const stat = statFor(ev, pt, p);
  const items = [['等級', p.lv], [`${STAT_NAME[stat]}${p.stats[stat]}÷3`, bonusOf(p.stats[stat])]];
  const cnt = pt.count + (pt.potion === 'p_dice' ? 1 : 0);
  if (cnt > 1) items.push([`骰數${cnt}`, (cnt - 1) * RULES.DIE_BONUS]);
  if (pt.potion && POTIONS[pt.potion]?.stat === stat) items.push(hasSkill(p, 'r_brew') ? ['藥水（藥水大師）', RULES.POTION_BONUS + 1] : ['藥水', RULES.POTION_BONUS]);
  if (pt.role === 'fight' && hasSkill(p, 'w_power')) items.push(['全力一擊', 2]);
  if (pt.role === 'crisis' && hasSkill(p, 'r_survive')) items.push(['求生', 2]);
  if (pt.mpRerolls > 0 && hasSkill(p, 'm_burst')) items.push(['魔力擊', 2]);
  if (pt.role !== 'crisis') {
    if (p.relics.includes('r_nose') && def.animal) items.push(['豬鼻子', 2]);
    if (p.relics.includes('r_three') && ev.value === 3) items.push(['三的護符', 1]);
    if (p.relics.includes('r_flag') && ev.owner === pt.pid && ev.parts.length > 1) items.push(['號召旗', ev.parts.length - 1]);
  }
  if (pt.role === 'fight' && def.monster) {
    let r = def.monster.race === 'goblin' ? 0 : def.monster.resist?.[stat] || 0;
    if (r && stat === 'int' && hasSkill(p, 'm_weak')) {
      r = r > 0 ? r * 2 : Math.trunc(r / 2);
      if (r) items.push(['怪物抗性（弱點看破）', r]);
    } else if (r) items.push(['怪物抗性', r]);
  }
  const base = items.reduce((a, [, v]) => a + v, 0);
  return { stat, base, items, tn: tnFor(ev, pt) };
}
export function partTotal(s, ev, pt) {
  if (!pt.dice) return null;
  return pt.dice[0] + pt.dice[1] + judgeInfo(s, ev, pt).base;
}
export function partTier(s, ev, pt) {
  if (!pt.dice) return null;
  return tierOf(pt.dice[0], pt.dice[1], partTotal(s, ev, pt), tnFor(ev, pt), bsMarginFor(s, ev, pt));
}
// 判定骰全部翻面後會變成什麼
export function fateTier(s, ev, pt) {
  if (!pt.dice) return null;
  const a = 7 - pt.dice[0], b = 7 - pt.dice[1];
  return tierOf(a, b, a + b + judgeInfo(s, ev, pt).base, tnFor(ev, pt), bsMarginFor(s, ev, pt));
}
// 匠之技：每站一次免費重丟（嚇到了也可以，因為不花魔力）
const freeReroll = (p) => hasSkill(p, 'g_master') && p.freeRe > 0;
export function rerollCostFor(s, ev, pt) {
  const p = P(s, pt.pid);
  if (freeReroll(p)) return 0;
  return Math.max(1, rerollCost(ev.level) - (hasSkill(p, 'm_save') ? 2 : 0));
}
export function canReroll(s, ev, pt) {
  const p = P(s, pt.pid);
  if (freeReroll(p)) return true;
  return !pt.noMp && p.mp >= rerollCostFor(s, ev, pt);
}
export function canFate(s, ev, pt) { return P(s, pt.pid).fate > 0 && !pt.fated; }

function activeParts(ev) { return ev.parts.filter(pt => !(pt.potion === 'p_smoke' && pt.pid !== ev.owner)); }

// 大家在判定骰桌上一起丟 2 顆判定骰
function startJudgeRoll(s, ev, now) {
  const def = EVENTS[ev.defId];
  const act = activeParts(ev);
  if (def.monster?.race === 'demon') {
    // 恐懼：開戰前先做精神判定，失敗的人這場不能用魔力重丟
    for (const pt of act) {
      const p = P(s, pt.pid);
      const a = d6(), b = d6();
      const t = tierOf(a, b, a + b + p.lv + bonusOf(p.stats.spi), ev.tn - RULES.FIGHT_TN);
      pt.fear = { a, b, ok: !isFailTier(t) };
      if (isFailTier(t)) pt.noMp = true;
    }
  }
  const r = rollTable([], act.map(pt => ({ pid: pt.pid, edge: P(s, pt.pid).seat, n: 2 })));
  for (const pt of act) pt.dice = r.own[pt.pid].map(d => d.v);
  ev.jroll = { id: ++s.jrollSeq, pos: { shared: [], own: r.own }, track: r.track, hits: r.hits };
  ev.stage = 'jroll';
  ev.stageEnd = now + Math.round(r.dur * 1000) + 500;
}
function syncJudgeDice(ev, pt) {
  const pos = ev.jroll?.pos?.own?.[pt.pid];
  if (pos && pt.dice) pos.forEach((d, k) => { d.v = pt.dice[k]; });
}

// ---------------- 經驗、體力、魔力 ----------------
function raiseStat(p, k, n = 1) {
  p.stats[k] += n;
  if (k === 'end') p.hp += n;
  if (k === 'spi') p.mp += n;
}
function addExp(s, p, n, changes) {
  if (!n) return;
  const before = pendingLevels(p);
  p.exp += n;
  changes.push(`經驗 +${n}`);
  const now = pendingLevels(p);
  if (now > before) {
    // v0.6.0：升級不會自動套用，頭像發光，玩家自己點（電腦隊友在 step 裡自己點）
    changes.push(`⬆️ 可以升到 ${p.lv + now} 級了！點你的頭像升級`);
    if (!p.isAI) log(s, `✨ ${p.name} 可以升到 ${p.lv + now} 級了`, 'good');
  }
}
// 這個人現在在事件裡（選了移動、或被拉進還沒結算的事件）就不能升級，等事件做完
export function inEventNow(s, pid) {
  if (s.queue.some(ev => ev.parts.some(pt => pt.pid === pid))) return true;
  return s.events.some(ev => ev.stage !== 'result' && ev.parts.some(pt => pt.pid === pid));
}
export function canLevelUp(s, pid) {
  const p = P(s, pid);
  if (!p || !pendingLevels(p)) return false;
  if (s.phase === 'ending') return false;
  // 輪到自己而且已經選了點數：等這個事件做完
  return !inEventNow(s, pid);
}
// 點頭像：一次把能升的級全部升上去
export function doLevelUp(s, pid) {
  if (!canLevelUp(s, pid)) return false;
  const p = P(s, pid);
  p.skills ||= [];
  const from = p.lv;
  const gains = [], learned = [], rolls = [];
  const main = JOBS[p.job].main;
  while (pendingLevels(p) > 0) {
    p.lv++;
    const k = p.lv % 2 === 1 ? main : PAIR_OF[main];
    p.hp += RULES.HP_PER_LV; p.mp += RULES.MP_PER_LV;
    raiseStat(p, k);
    gains.push(k);
    // v0.7.0：職業 +1 之外，每升 1 級再丟 2 顆成長骰選 1 項 +1（PP 2026-12-20 決定）
    const gr = addGrowth(s, p, `升到 ${p.lv} 級`);
    rolls.push({ id: gr.id, a: gr.a, b: gr.b, lv: p.lv, auto: gr.auto || null });
    for (const [id, sk] of Object.entries(SKILLS)) {
      if (sk.job === p.job && sk.lv === p.lv && !p.skills.includes(id)) {
        p.skills.push(id);
        learned.push(id);
        if (id === 'w_tough') p.hp += 6;
      }
    }
  }
  p.lvUp = { id: s.seq++, from, to: p.lv, gains, learned, rolls };
  const sk = learned.map(id => `${SKILLS[id].emoji}${SKILLS[id].name}`).join('、');
  log(s, `⬆️ ${p.name} 升到 ${p.lv} 級！${gains.map(k => `${STAT_NAME[k]} +1`).join('、')}${sk ? `，學會 ${sk}` : ''}`, 'good');
  return true;
}
function faint(s, p, changes) {
  if (p.hp > 0 || p.fainted) { p.hp = Math.max(0, p.hp); return; }
  if (hasSkill(p, 'k_endure') && !p.endureUsed) {
    p.endureUsed = true; p.hp = 1;
    changes.push('🔥 不屈：撐住了，留 1 點體力');
    return;
  }
  p.hp = 0; p.fainted = true; p.c.ko++;
  changes.push('💫 昏倒了！下次輪到你只能走 1 格');
  log(s, `💫 ${p.name} 昏倒了`, 'bad');
}
// 扣體力（魔法、精神類先扣魔力，不夠的部分魔力透支 × 2 扣體力）
function applyDamage(s, p, dmg, type, changes) {
  if (dmg <= 0) return;
  if (type === 'end' && hasSkill(p, 'k_wall')) dmg = Math.max(1, dmg - 2);
  if (type === 'spi' && hasSkill(p, 'o_ward')) dmg = Math.max(1, dmg - 3);
  let hpLoss = dmg;
  if (type === 'spi') {
    const take = Math.min(p.mp, dmg);
    p.mp -= take;
    const over = dmg - take;
    hpLoss = over * 2;
    if (take) changes.push(`魔力 −${take}`);
    if (over) changes.push(`魔力透支 ${over}，體力 −${hpLoss}`);
  } else changes.push(`體力 −${hpLoss}`);
  if (hpLoss) { p.hp -= hpLoss; faint(s, p, changes); }
}
function addCoins(s, p, n, changes) {
  if (!n) return;
  const before = p.coins;
  p.coins = Math.max(0, p.coins + n);
  const real = p.coins - before;
  if (real > 0) p.c.earned += real;
  if (real) changes.push(`${real > 0 ? '+' : ''}${real} 金幣`);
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

// 每種結果的金幣與經驗（L = 事件等級）
export const COINS_BY_TIER = { bigSuccess: L => 2 + L, success: L => 1 + half(L), fail: () => 0, bigFail: L => -half(L), miss: () => 0 };
export const EXP_BY_TIER = { bigSuccess: L => L + 1, success: L => L, fail: L => half(L), bigFail: () => 1, miss: L => half(L) };

// ---------------- 事件結算 ----------------
function resolveEvent(s, ev) {
  const def = EVENTS[ev.defId];
  const L = ev.level;
  const act = activeParts(ev);
  const results = [];
  for (const pt of ev.parts) if (!act.includes(pt)) {
    results.push({ pid: pt.pid, tier: 'escaped', text: '丟出煙霧彈，溜走了。', changes: [] });
    P(s, pt.pid).c.smoke++;
  }
  // 每個人自己的判定結果
  const own = {}, totals = {};
  for (const pt of act) {
    if (def.type === 'free') { own[pt.pid] = pt.count >= 3 ? 'bigSuccess' : 'success'; continue; }
    totals[pt.pid] = partTotal(s, ev, pt);
    own[pt.pid] = partTier(s, ev, pt);
  }
  // 祝福：每站一次，同事件第一個大失敗改成失敗
  const blesser = act.map(pt => P(s, pt.pid)).find(q => hasSkill(q, 'o_bless') && !q.blessUsed);
  const blessed = blesser && act.find(pt => own[pt.pid] === 'bigFail');
  if (blessed) {
    own[blessed.pid] = 'fail';
    blesser.blessUsed = true;
    log(s, `🙏 ${blesser.name} 的祝福：${P(s, blessed.pid).name} 的大失敗變成失敗`, 'good');
  }
  // 戰鬥技能：橫掃（有戰士成功以上，大家傷害 −3）、掩護（騎士幫體力最低的受傷隊友擋一半）
  const isFight = def.type === 'fight';
  const sweep = isFight && act.some(pt => hasSkill(P(s, pt.pid), 'w_sweep') && ORDER[own[pt.pid]] >= ORDER.success);
  const coverer = isFight ? act.map(pt => P(s, pt.pid)).find(q => hasSkill(q, 'k_cover') && !q.fainted) : null;
  const coverTarget = coverer ? act.filter(pt => pt.pid !== coverer.pid && own[pt.pid] !== 'bigSuccess')
    .map(pt => P(s, pt.pid)).sort((a, b) => a.hp - b.hp)[0] : null;
  // 照事件方式決定每個人拿哪一種結果（reward）
  const reward = {};
  let groupTier = null;
  const mains = act.filter(pt => pt.role === 'main' || pt.role === 'fight');
  if (def.type === 'free') { for (const pt of act) reward[pt.pid] = own[pt.pid]; groupTier = 'success'; }
  else if (def.type === 'fight') {
    // 獲勵看全隊最好的結果；全部失敗就各自照自己的結果
    const best = act.reduce((b, pt) => (ORDER[own[pt.pid]] > ORDER[b] ? own[pt.pid] : b), 'bigFail');
    groupTier = best;
    for (const pt of act) reward[pt.pid] = isFailTier(best) ? own[pt.pid] : best;
  } else if (def.type === 'crisis') {
    for (const pt of act) reward[pt.pid] = own[pt.pid];
    groupTier = own[ev.owner] || own[act[0]?.pid] || 'fail';
  } else if (def.mode === 'pool') {
    // 合力：達成值最高的人當代表，其他人達成值 ≥ 目標值 − 4 每人幫 +1（最多 +3）
    const key = pt => (pt.dice[0] === 6 && pt.dice[1] === 6 ? 999 : totals[pt.pid]);
    const rep = mains.slice().sort((a, b) => key(b) - key(a))[0];
    if (rep) {
      const helpers = Math.min(3, mains.filter(pt => pt !== rep && totals[pt.pid] >= tnFor(ev, pt) - RULES.MARGIN).length);
      const val = totals[rep.pid] + helpers;
      groupTier = tierOf(rep.dice[0], rep.dice[1], val, ev.tn);
      ev.pool = { rep: rep.pid, helpers, val };
    } else groupTier = 'fail';
    for (const pt of mains) reward[pt.pid] = groupTier;
  } else if (def.mode === 'race') {
    // 搶：照骰數多到少的順序判，第一個成功的人拿走獎勵
    const order = mains.slice().sort((a, b) => b.count - a.count || totals[b.pid] - totals[a.pid]);
    let winner = null;
    for (const pt of order) {
      if (!winner && !isFailTier(own[pt.pid])) { winner = pt.pid; reward[pt.pid] = own[pt.pid]; }
      else reward[pt.pid] = winner && !isFailTier(own[pt.pid]) ? 'miss' : own[pt.pid];
    }
    groupTier = winner ? own[winner] : (own[ev.owner] || 'fail');
    ev.order = order.map(pt => pt.pid);
  } else { // each
    for (const pt of mains) reward[pt.pid] = own[pt.pid];
    groupTier = own[ev.owner] || own[mains[0]?.pid] || 'fail';
  }
  for (const pt of act) if (!(pt.pid in reward)) reward[pt.pid] = own[pt.pid]; // 被捲入的危機判定
  ev.groupTier = groupTier;

  const pending = [];
  for (const pt of act) {
    const p = P(s, pt.pid);
    const tier = reward[pt.pid];
    const mine = own[pt.pid];
    const crisisRole = pt.role === 'crisis';
    const outcome = crisisRole && def.type !== 'crisis' ? null : def.outcomes[tier];
    const changes = [];
    const pulled = pt.pid !== ev.owner;
    let coins = 0, dmg = 0, dmgType = null, exp = 0;
    // 好處
    if (def.type === 'free') {
      coins = outcome?.coins || 0; exp = 1;
    } else if (crisisRole) {
      exp = EXP_BY_TIER[mine](L); // 危機只給經驗（躲過就是賺到）
      const stat = statFor(ev, pt, p);
      if (isFailTier(mine)) {
        if (def.lossCoins) coins = mine === 'bigFail' ? -(L + 1) : -half(L);
        else { dmg = mine === 'bigFail' ? 2 * L + 4 : L + 2; dmgType = stat; }
      }
    } else {
      exp = EXP_BY_TIER[tier](L);
      coins = outcome?.noCoins ? 0 : COINS_BY_TIER[tier](L);
      if (def.hoard && tier === 'bigSuccess') coins *= 2; // 龍的寶庫：大成功金幣翻倍
      if (isFight && !isFailTier(tier) && hasSkill(p, 'g_loot')) { coins += 2; changes.push('💰 尋寶 +2 金幣'); }
      coins += outcome?.coinsAdd || 0;
      if (def.type === 'fight' && mine !== 'bigSuccess') {
        // 受傷：怪物攻擊力 2L+6，成功減半、失敗照算、大失敗 +L+2，再減防禦÷3，最少 1
        const m = def.monster;
        const atk = 2 * L + 6 + (m.race === 'goblin' ? 2 : 0);
        let base = mine === 'success' ? Math.floor(atk / 2) : mine === 'fail' ? atk : atk + L + 2;
        if (mine === 'bigFail' && m.race === 'dragon') base = Math.floor(base * 1.5);
        if (hasSkill(p, 'w_power')) base += 2;
        dmgType = m.dmg;
        dmg = Math.max(1, base - bonusOf(p.stats[m.dmg]) - (sweep ? 3 : 0));
        if (sweep) changes.push('🌪️ 橫掃：傷害 −3');
        if (coverTarget && coverTarget.pid === p.pid && dmg > 1) {
          const moved = Math.floor(dmg / 2);
          dmg -= moved;
          pending.push({ to: coverer.pid, from: p.name, coins: 0, dmg: moved, dmgType, cover: true });
          changes.push(`🛡️ ${coverer.name} 幫你擋了 ${moved} 點`);
        }
        if (mine === 'bigFail' && m.race === 'goblin') coins -= 1;
      }
      if (def.boss) {
        // 魔王戰：只算分數，不給金幣；合力失敗大家一起受傷（用配對的防禦能力那一種）
        coins = 0;
        if (isFailTier(tier)) { dmg = tier === 'bigFail' ? 2 * L + 4 : L + 2; dmgType = PAIR_OF[def.stat]; }
      }
    }
    const losing = coins < 0 || dmg > 0;
    if (losing) {
      if (pt.potion === 'p_cure') { coins = coins < 0 ? Math.trunc(coins / 2) : coins; dmg = Math.floor(dmg / 2); changes.push('萬能藥：損失減半'); }
      if (p.relics.includes('r_rod') && pulled && def.nature === 'bad') { coins = coins < 0 ? Math.trunc(coins / 2) : coins; dmg = Math.floor(dmg / 2); }
      if (def.rabbit && p.relics.includes('r_carrot')) { if (coins < 0) coins = 0; dmg = 0; changes.push('兔子放過你了'); }
      if (pt.potion === 'p_blame' && (coins < 0 || dmg > 0)) {
        const others = act.filter(o => o.pid !== pt.pid);
        if (others.length) {
          const target = pickOne(others);
          pending.push({ to: target.pid, from: p.name, coins: Math.min(0, coins), dmg, dmgType });
          if (coins < 0) coins = 0;
          dmg = 0;
          changes.push(`把損失甩給 ${P(s, target.pid).name}`);
        }
      }
    } else if (pt.potion === 'p_cure') { p.hp = Math.max(p.hp, hpMax(p)); changes.push('萬能藥：體力回滿'); }
    if (coins > 0 && pulled && def.nature === 'good' && p.relics.includes('r_ride')) coins = Math.ceil(coins * 1.5);
    if (coins > 0 && s.stop?.coinBonus && def.type !== 'free') coins += s.stop.coinBonus;
    addCoins(s, p, coins, changes);
    if (dmg > 0) applyDamage(s, p, dmg, dmgType, changes);
    if (outcome?.heal === 'hp') { p.hp = Math.max(p.hp, hpMax(p)); if (p.fainted) p.fainted = false; }
    if (outcome?.heal === 'mp') p.mp = Math.max(p.mp, mpMax(p));
    if (!crisisRole) {
      if (outcome?.potion) givePotion(s, p, outcome.potion, changes);
      if (outcome?.relic) giveRelic(s, p, changes);
      if (def.type !== 'free' && tier === 'bigSuccess' && !outcome?.relic && !outcome?.potion) {
        // 大成功：挑戰抽 1 瓶藥水；戰鬥掉戰利品（三分之一是遺物）
        if (def.type === 'fight' && Math.random() < 1 / 3) giveRelic(s, p, changes);
        else givePotion(s, p, 1, changes);
      }
      if (outcome?.stuffed) p.stuffed = 1;
    }
    addExp(s, p, exp, changes);
    // 轉生標記：用到的能力大成功 +1、大失敗 −1
    if (def.type !== 'free' && !def.boss && pt.dice) {
      const stat = statFor(ev, pt, p);
      if (mine === 'bigSuccess') p.marks[stat]++;
      if (mine === 'bigFail') p.marks[stat]--;
    }
    if (outcome?.marks) for (const k in outcome.marks) p.marks[k] += outcome.marks[k];
    // 統計
    p.c.events++;
    if (pulled) p.c.pulled++;
    if (mine === 'bigSuccess') { p.c.bigS++; p.bsStop++; }
    if (mine === 'bigFail') p.c.bigF++;
    if (pt.potion) p.c.potions++;
    const text = crisisRole && def.type !== 'crisis'
      ? (isFailTier(mine) ? '被捲進去，跟著倒楣了。' : '被捲進去，還好躲開了。')
      : outcome?.text || '';
    const info = pt.dice ? judgeInfo(s, ev, pt) : null;
    results.push({
      pid: pt.pid, tier: mine, reward: tier, val: totals[pt.pid] ?? null, tn: info?.tn ?? null, stat: info?.stat ?? null,
      dice: pt.dice ? pt.dice.slice() : null, role: pt.role, potion: pt.potion, count: pt.count, text, changes,
      fear: pt.fear || null, blessed: blessed === pt,
    });
  }
  for (const pd of pending) {
    const r = results.find(x => x.pid === pd.to);
    const p = P(s, pd.to);
    const ch = [];
    addCoins(s, p, pd.coins, ch);
    if (pd.dmg) applyDamage(s, p, pd.dmg, pd.dmgType, ch);
    if (r) r.changes.push(pd.cover ? `🛡️ 替 ${pd.from} 擋傷害：${ch.join('、') || '沒事'}` : `被 ${pd.from} 甩鍋：${ch.join('、') || '沒事'}`);
  }
  // 治療：僧侶在的戰鬥結束後，沒昏倒的人回 3 體力
  if (isFight && act.some(pt => hasSkill(P(s, pt.pid), 'o_heal'))) {
    for (const pt of act) {
      const q = P(s, pt.pid);
      if (q.fainted) continue;
      const before = q.hp;
      q.hp = Math.min(hpMax(q), q.hp + 3);
      const r = results.find(x => x.pid === pt.pid);
      if (r && q.hp > before) r.changes.push(`💚 治療：體力 +${q.hp - before}`);
    }
  }
  // 勢力
  const fx = def.faction?.[groupTier];
  if (fx) for (const k in fx) s.factions[k] = clamp(s.factions[k] + fx[k], 0, 100);
  ev.results = results;
  const owner = P(s, ev.owner);
  const summary = def.mode === 'pool' || def.type === 'free' ? TIER_NAME[groupTier]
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
    if (potion === 'p_hourglass') p.fate++;
  }
  pt.decided = true;
  return true;
}

export function doReroll(s, pid, eid, k) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'adjust') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.adjusted || !pt.dice || (k !== 0 && k !== 1) || !canReroll(s, ev, pt)) return false;
  const p = P(s, pid);
  if (freeReroll(p)) p.freeRe--;
  else { p.mp -= rerollCostFor(s, ev, pt); pt.mpRerolls++; p.c.mpUse++; }
  pt.dice[k] = d6();
  pt.rerolls++;
  syncJudgeDice(ev, pt);
  return true;
}

export function doFate(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'adjust') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.adjusted || !pt.dice || !canFate(s, ev, pt)) return false;
  const p = P(s, pid);
  p.fate--; p.c.fate++;
  pt.dice = pt.dice.map(v => 7 - v);
  pt.fated = true;
  syncJudgeDice(ev, pt);
  return true;
}

export function doAdjustDone(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'adjust') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.adjusted) return false;
  pt.adjusted = true;
  return true;
}

export function doBuy(s, pid, eid, idx) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'shop') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.done) return false;
  const item = ev.offers[idx];
  const p = P(s, pid);
  if (!item) return false;
  const price = priceFor(p, item);
  if (p.coins < price) return false;
  if (item.kind === 'potion' && p.potions.length >= RULES.MAX_POTIONS) return false;
  if (item.kind === 'relic' && p.relics.includes(item.id)) return false;
  p.coins -= price;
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

// 成長擲骰：兩顆骰子各對應一項能力，選一項 +1
export function doGrow(s, pid, gid, k) {
  const p = P(s, pid);
  if (!p) return false;
  const g = p.growth.find(x => x.id === gid);
  if (!g || (FACE_STAT[g.a] !== k && FACE_STAT[g.b] !== k)) return false;
  p.growth.splice(p.growth.indexOf(g), 1);
  raiseStat(p, k);
  log(s, `🌱 ${p.name} 的成長擲骰（${g.a}・${g.b}）：${STAT_NAME[k]} +1`);
  return true;
}
// 還沒選的成長骰全部照電腦隊友的選法選掉（加成會變高的優先，再來是攻擊能力）
function doGrowAuto(s, pid) {
  const p = P(s, pid);
  if (!p || !p.growth.length) return false;
  for (const g of p.growth.slice()) doGrow(s, pid, g.id, aiGrowPick(p, g));
  return true;
}
function addGrowth(s, p, why) {
  const a = d6(), b = d6();
  const g = { id: s.seq++, a, b, why };
  if (FACE_STAT[a] === FACE_STAT[b]) {
    raiseStat(p, FACE_STAT[a]);
    log(s, `🌱 ${p.name} 的成長擲骰（${a}・${b}）：${STAT_NAME[FACE_STAT[a]]} +1`);
    return { ...g, auto: FACE_STAT[a] };
  }
  p.growth.push(g);
  if (p.isAI) doGrow(s, p.pid, g.id, aiGrowPick(p, g));
  return g;
}

export function applyAction(s, pid, a, now) {
  switch (a?.type) {
    case 'pick': return doPick(s, pid, a.value, now);
    case 'potion': return doPotion(s, pid, a.eid, a.potion || null);
    case 'reroll': return doReroll(s, pid, a.eid, a.k);
    case 'fate': return doFate(s, pid, a.eid);
    case 'adjustDone': return doAdjustDone(s, pid, a.eid);
    case 'buy': return doBuy(s, pid, a.eid, a.idx);
    case 'shopDone': return doShopDone(s, pid, a.eid);
    case 'vote': return doVote(s, pid, a.locId);
    case 'ok': return doOk(s, pid, a.gid);
    case 'ack': return doAck(s, pid, a.eid);
    case 'grow': return doGrow(s, pid, a.gid, a.k);
    case 'growAuto': return doGrowAuto(s, pid);
    case 'levelUp': return doLevelUp(s, pid);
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
  const info = judgeInfo(s, ev, pt);
  const ch = chanceAtLeast(info.tn - info.base);
  if (ch < 0.85 && ch > 0.25) {
    const statPot = p.potions.find(x => POTIONS[x].stat === info.stat);
    if (statPot) return statPot;
    if (p.potions.includes('p_dice')) return 'p_dice';
  }
  if (ch < 0.5 && p.fate === 0 && p.potions.includes('p_hourglass')) return 'p_hourglass';
  if (ch < 0.4 && p.potions.includes('p_cure')) return 'p_cure';
  if (ch < 0.4 && ev.parts.length > 1 && p.potions.includes('p_blame')) return 'p_blame';
  return null;
}

// 失敗時：魔力夠就重丟比較小的那顆（3 以下），還是失敗而翻面會變好就用命運變轉
function aiAdjustStep(s, ev, pt) {
  const t = partTier(s, ev, pt);
  if (isFailTier(t)) {
    const lo = pt.dice[0] <= pt.dice[1] ? 0 : 1;
    if (canReroll(s, ev, pt) && pt.dice[lo] <= 3) return doReroll(s, pt.pid, ev.id, lo);
    if (canFate(s, ev, pt) && ORDER[fateTier(s, ev, pt)] > ORDER[t]) return doFate(s, pt.pid, ev.id);
  }
  return doAdjustDone(s, pt.pid, ev.id);
}
// 還有沒有東西可以改：沒有就不用讓真人等
function hasAdjustOptions(s, ev, pt) {
  if (partTier(s, ev, pt) === 'bigSuccess') return false;
  return canReroll(s, ev, pt) || canFate(s, ev, pt);
}

function aiGrowPick(p, g) {
  const ka = FACE_STAT[g.a], kb = FACE_STAT[g.b];
  const atk = JOBS[p.job]?.atk;
  const gain = k => (bonusOf(p.stats[k] + 1) - bonusOf(p.stats[k])) * 10 + (k === atk ? 3 : 0) - p.stats[k] * 0.1;
  return gain(ka) >= gain(kb) ? ka : kb;
}

function aiShop(s, ev, pt) {
  const p = P(s, pt.pid);
  const opts = ev.offers.map((o, i) => ({ ...o, i, price: priceFor(p, o) }))
    .filter(o => o.price <= p.coins - 1)
    .filter(o => (o.kind === 'potion' ? p.potions.length < RULES.MAX_POTIONS : !p.relics.includes(o.id)));
  const relic = opts.find(o => o.kind === 'relic');
  if (relic && Math.random() < 0.7) return relic.i;
  if (opts.length && p.potions.length < 2) return pickOne(opts.filter(o => o.kind === 'potion').concat(opts)).i;
  return -1;
}

// ---------------- 主迴圈 ----------------
function stepEvents(s, now) {
  let changed = false;
  for (const ev of s.events.slice()) {
    const def = ev.defId ? EVENTS[ev.defId] : null;
    if (ev.stage === 'reveal' && now >= ev.stageEnd) {
      changed = true;
      if (ev.kind === 'shop') ev.stage = 'shop';
      else if (def.type === 'free') { resolveEvent(s, ev); ev.stage = 'result'; ev.stageEnd = now + TIMING.RESULT; }
      else {
        ev.stage = 'potion';
        // 沒有藥水的人不用按「不用」
        for (const pt of ev.parts) if (!P(s, pt.pid).potions.length) pt.decided = true;
      }
    }
    if (ev.stage === 'potion') {
      for (const pt of ev.parts) {
        const p = P(s, pt.pid);
        if (!pt.decided && p.isAI && aiReady(s, `pot${ev.id}${pt.pid}`, now, 500, 1600)) {
          doPotion(s, pt.pid, ev.id, aiPotion(s, ev, pt)); changed = true;
        }
      }
      if (ev.parts.every(pt => pt.decided)) { startJudgeRoll(s, ev, now); changed = true; }
    }
    if (ev.stage === 'jroll' && now >= ev.stageEnd) {
      delete ev.jroll.track; delete ev.jroll.hits;
      ev.stage = 'adjust';
      for (const pt of activeParts(ev)) if (!hasAdjustOptions(s, ev, pt)) pt.adjusted = true;
      for (const pt of ev.parts) if (!activeParts(ev).includes(pt)) pt.adjusted = true;
      changed = true;
    }
    if (ev.stage === 'adjust') {
      for (const pt of ev.parts) {
        if (pt.adjusted) continue;
        const p = P(s, pt.pid);
        if (p.isAI) {
          if (aiReady(s, `adj${ev.id}${pt.pid}${pt.rerolls}${pt.fated}`, now, 500, 1200)) { aiAdjustStep(s, ev, pt); changed = true; }
        } else if (!hasAdjustOptions(s, ev, pt)) { pt.adjusted = true; changed = true; }
      }
      if (ev.parts.every(pt => pt.adjusted)) {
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
        for (const pt of ev.parts) addExp(s, P(s, pt.pid), 1, []); // 商店也給 1 經驗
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
    // 已經到終點的人：每回合丟 2 顆成長骰選 1
    if (p.arrived) addGrowth(s, p, '在終點休息');
    if (p.relics.includes('r_bank')) { p.coins++; p.c.earned++; }
  }
  s.round++;
  if (s.players.every(p => p.arrived) || s.round > s.stop.maxRounds) {
    s.phase = 'stopEnd';
    openGate(s, 'stopEnd');
    const late = s.players.filter(p => !p.arrived);
    log(s, `📍 ${s.stop.name} 結束。${late.length ? `${late.map(p => p.name).join('、')} 沒走到終點。` : '大家都到了！'}`, 'big');
    const L = eventLevel(s);
    const exp = {};
    for (const p of s.players) {
      // 到站結算：經驗 3 + 第幾站（沒走到終點拿一半），再丟成長骰
      const n = p.arrived ? 3 + L : Math.floor((3 + L) / 2);
      exp[p.pid] = n;
      addExp(s, p, n, []);
      addGrowth(s, p, '這站結束');
      if (p.bsStop >= 2) addGrowth(s, p, '這站大成功 2 次以上，多丟一次');
    }
    s.stopSummary = {
      name: s.stop.name, emoji: s.stop.emoji,
      players: s.players.map(p => ({ pid: p.pid, arrived: p.arrived, order: p.arrivedOrder, pos: p.pos, exp: exp[p.pid] })),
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
  // 下一站開頭的卡片會寫出投票結果
  s.lastVote = { chosen, tie: top.length > 1, tally: s.vote.options.map(o => ({ locId: o.locId, emoji: o.emoji, name: o.name, n: tally[o.locId] })) };
  s.vote = null;
  startStop(s, chosen, now);
}

export function bossTn(s) { return RULES.BOSS_TN + Math.max(0, Math.floor((s.factions.demon - 60) / 10)); }

function startFinal(s, now) {
  s.phase = 'final';
  s.final = { round: 0, score: 0, sub: 'intro', subEnd: 0, rounds: [] };
  for (const p of s.players) { p.hp = hpMax(p); p.mp = mpMax(p); p.fate = 1; p.fainted = false; p.freeRe = 1; p.blessUsed = false; p.endureUsed = false; }
  openGate(s, 'boss');
  s.events = []; s.queue = [];
  log(s, `😈 魔王出現了！最後一戰在魔王城（目標值 ${bossTn(s)}）。`, 'big');
}

function stepFinal(s, now) {
  const fi = s.final;
  if (fi.sub === 'intro' && (fi.round === 0 ? gatePassed(s) : now >= fi.subEnd)) {
    startRoll(s, now); s.phase = 'final'; fi.sub = 'roll'; fi.subEnd = s.phaseEnd; return true;
  }
  if (fi.sub === 'roll' && now >= fi.subEnd) {
    dropTrack(s);
    const defId = BOSS_EVENTS[fi.round];
    const def = EVENTS[defId];
    const ev = {
      id: s.seq++, kind: 'event', defId, owner: s.players[0].pid, value: 0, square: 0, boss: true,
      stage: 'queued', stageEnd: 0, results: null, level: eventLevel(s), tn: bossTn(s),
      parts: makeParts(s, s.players.map(p => p.pid), 0, def, s.players[0].pid).map(pt => {
        let best = 1;
        for (let v = 1; v <= 6; v++) best = Math.max(best, countFor(s, pt.pid, v));
        return { ...pt, count: best };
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
    { key: 'ko', adj: '最常昏倒的', story: n => `昏倒 ${n} 次` },
    { key: 'potions', adj: '藥罐子', story: n => `喝了 ${n} 瓶藥水` },
    { key: 'earned', adj: '很會賺錢的', story: n => `一共賺了 ${n} 金幣` },
    { key: 'shops', adj: '購物狂', story: n => `逛街買了 ${n} 次東西` },
    { key: 'smoke', adj: '最會落跑的', story: n => `丟煙霧彈溜走 ${n} 次` },
    { key: 'mpUse', adj: '魔力用光光的', story: n => `花魔力重丟 ${n} 次` },
  ];
  const personal = s.players.map(p => {
    const topStat = STATS.slice().sort((a, b) => p.stats[b] - p.stats[a])[0];
    let best = null, bestScore = 0;
    for (const ft of feats) {
      const mine = p.c[ft.key] || 0;
      if (!mine) continue;
      const avg = s.players.reduce((a, q) => a + (q.c[ft.key] || 0), 0) / s.players.length;
      const sc = mine / Math.max(0.5, avg) + Math.min(mine, 10) * 0.05;
      if (sc > bestScore) { bestScore = sc; best = ft; }
    }
    const adj = best ? best.adj : '平凡的';
    const title = `${adj}${STAT_TITLE[topStat]}勇者`;
    const story = `${p.lv} 級，${STAT_NAME[topStat]}最高（${p.stats[topStat]}）${best ? `，這局${best.story(p.c[best.key])}` : ''}。`;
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
  // 電腦隊友：能升級就馬上升
  for (const p of s.players) if (p.isAI && canLevelUp(s, p.pid)) { doLevelUp(s, p.pid); changed = true; }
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

// AI 代理接手時：還沒選的成長擲骰也幫忙選
export function setAI(s, pid, on) {
  const p = P(s, pid);
  if (!p) return;
  p.isAI = on;
  if (on) for (const g of p.growth.slice()) doGrow(s, pid, g.id, aiGrowPick(p, g));
  if (on && canLevelUp(s, pid)) doLevelUp(s, pid);
}

// 目前輪到誰需要做什麼（給 UI 用）
export function pendingFor(s, pid) {
  const out = [];
  if (canPickNow(s) && s.pick.order[s.pick.idx] === pid) out.push({ type: 'pick' });
  for (const ev of s.events) {
    const pt = ev.parts.find(x => x.pid === pid);
    if (!pt) continue;
    if (ev.stage === 'potion' && !pt.decided) out.push({ type: 'potion', eid: ev.id });
    if (ev.stage === 'adjust' && !pt.adjusted) out.push({ type: 'adjust', eid: ev.id });
    if (ev.stage === 'shop' && !pt.done) out.push({ type: 'shop', eid: ev.id });
    if (ev.stage === 'result' && ev.kind !== 'shop' && !pt.ack) out.push({ type: 'ack', eid: ev.id });
  }
  const p = P(s, pid);
  if (p?.growth.length) out.push({ type: 'grow' });
  if (canLevelUp(s, pid)) out.push({ type: 'levelUp' });
  if (s.gate && !s.gate.ok[pid]) out.push({ type: 'ok', gid: s.gate.id, kind: s.gate.kind });
  if (s.phase === 'vote' && s.vote && !s.vote.votes[pid]) out.push({ type: 'vote' });
  return out;
}

export { isFailTier, DMG_NAME };
