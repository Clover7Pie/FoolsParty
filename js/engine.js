// 遊戲規則引擎：純邏輯，房主（或單人模式的本機）執行，訪客只收狀態。
// 判定照「笨蛋冒險團 數值系統設計」：2D6 + 等級 + 能力÷3 +（骰數−1）×2 + 道具，對目標值 12 + 事件等級。
import {
  STATS, STAT_NAME, PAIR_OF, FACE_STAT, STAT_TITLE, RULES, POTIONS, RELICS, EVENTS, BOSS_EVENTS,
  FACTIONS, FACTION, LOCATIONS, LUCKY_EVENTS, TIER_NAME, JOBS, MOD_CAP, LEVEL_EXP, DMG_NAME, SKILLS, TN_LEVEL_UP,
  CSKILLS, MAX_CSKILLS, RANDOM_RELICS, cskillGap,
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

// ---------------- 等演出 ----------------
// v0.33.0：會自己往下走的步驟（電腦隊友走路、電腦隊友的事件、不用選東西的事件），要等看的人的畫面演完才換下一步。
// 每個人的畫面演完就送 seen；事件裡有真人就只等事件裡的人，沒有就等全部真人。有人的畫面卡住或切走了，最多等 CAP 毫秒，不會停在那裡。
const SEEN_RANK = { reveal: 1, jroll: 2, result: 3 };
const SEEN_CAP = { move: 8000, reveal: 9000, jroll: 5000, result: 13000 };
export function doSeen(s, pid, a) {
  if (!P(s, pid)) return false;
  const q = (s.seen ||= {})[pid] ||= { move: 0, ev: {} };
  if (Number.isInteger(a.move) && a.move <= (s.lastMove?.id || 0)) q.move = Math.max(q.move, a.move);
  if (SEEN_RANK[a.stage] && s.events.some(e => e.id === a.eid)) q.ev[a.eid] = Math.max(q.ev[a.eid] || 0, SEEN_RANK[a.stage]);
  return true;
}
function moveSeen(s, now) {
  const m = s.lastMove; if (!m || s.turnMode === 'simul' || now >= m.at + SEEN_CAP.move) return true;
  return s.players.every(p => p.isAI || (s.seen?.[p.pid]?.move || 0) >= m.id);
}
function evSeen(s, ev, stage, now) {
  if (now >= ev.stageEnd + SEEN_CAP[stage]) return true;
  const humans = s.players.filter(p => !p.isAI), inside = humans.filter(p => ev.parts.some(pt => pt.pid === p.pid));
  return (inside.length ? inside : humans).every(p => (s.seen?.[p.pid]?.ev[ev.id] || 0) >= SEEN_RANK[stage]);
}
// 進場以後，有沒有真人要選東西（要的話面板照時間出來，不用等進場演完）
const humanChooses = (s, ev, def) => ev.parts.some(pt => { const p = P(s, pt.pid); return !p.isAI && (ev.kind === 'shop' || (def.type !== 'free' && (p.potions.length || declarables(s, ev, pt).length))); });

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
// 職業技能（p.skills）和商店共通技能（p.cskills，v0.10.0）都用這個查
export const hasSkill = (p, id) => !!(p?.skills?.includes(id) || p?.cskills?.includes(id));
export const hasRelic = (p, id) => !!p?.relics?.includes(id);
// 每站可以用幾次命運變轉（備用懷錶多 1 次）
const fatePerStop = p => 1 + (hasRelic(p, 'r_watch') ? 1 : 0);
// 背得動：藥水最多 5 瓶
export const maxPotions = p => (hasSkill(p, 'c_pack') ? 5 : RULES.MAX_POTIONS);
// 這個共通技能現在能不能學（條件夠、還沒學）
export const canLearn = (p, id) => !!CSKILLS[id] && !p.cskills?.includes(id) && cskillGap(p, id) === 0;
export const hpMax = p => p.lv * RULES.HP_PER_LV + p.stats.end + (hasSkill(p, 'w_tough') ? 6 : 0);
export const mpMax = p => p.lv * RULES.MP_PER_LV + p.stats.spi;
export const rerollCost = L => 2 * L + 4;
// 到新的一站以後的體力：回上限的一半，不超過上限；第一站是滿的
export const stopHeal = (p, stopNo) => (stopNo <= 1 ? hpMax(p) : Math.min(hpMax(p), Math.max(0, p.hp) + Math.ceil(hpMax(p) * RULES.STOP_HEAL)));
// 事件失敗掉的金幣：失敗 事件等級÷2、大失敗 事件等級+1（本來就會扣錢的事件照原本的）
export const failCoins = (tier, L) => (tier === 'bigFail' ? L + 1 : tier === 'fail' ? half(L) : 0);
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
        job: JOBS[pl.job] ? pl.job : 'warrior', ...(pl.look === 0 || pl.look === 1 ? { look: pl.look } : {}), mods: { ...(pl.mods || {}) },
        base: { ...pl.base }, alloc: { ...pl.alloc }, stats: statsFrom(pl.base, pl.alloc),
        lv: 1, exp: 0, hp: 0, mp: 0, fate: 1, fainted: false, growth: [], bsStop: 0,
        skills: [], cskills: [], lvUp: null, freeRe: 1, blessUsed: false, endureUsed: false,
        coins: 5, potions: [], relics: [], pos: 0, arrived: false, arrivedOrder: 0, stuffed: 0,
        marks: Object.fromEntries(STATS.map(k => [k, 0])),
        c: { events: 0, pulled: 0, bigS: 0, bigF: 0, potions: 0, shops: 0, earned: 0, smoke: 0, ko: 0, fate: 0, mpUse: 0, ok: 0, ng: 0, drag: 0, crown: 0 }, st: newTally(0),
      };
      p.hp = hpMax(p); p.mp = mpMax(p);
      resetPerStop(p);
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

// 這一站的表現（v0.34.0）：自己判定的大成功、成功、失敗、大失敗，拉了幾個人進事件，昏倒幾次。exp0：進站時的經驗
const newTally = exp0 => ({ bigS: 0, ok: 0, ng: 0, bigF: 0, drag: 0, ko: 0, exp0 });
// 同一件事這站和整局各記一次
const mark = (p, k, n = 1) => { p.c[k] += n; p.st[k] += n; };
const TALLY = { bigSuccess: 'bigS', success: 'ok', fail: 'ng', bigFail: 'bigF' };
// 表現分數：大成功算 2 次成功
export const showScore = x => x.bigS * 2 + x.ok;
// 每站重來的次數（共通技能）
function resetPerStop(p) {
  p.flipLeft = 2; p.slipLeft = 2; p.nudgeLeft = 2; p.swapLeft = 2;
  p.holdUsed = false; p.sparkUsed = false; p.chaseUsed = false;
  // 預知夢：每站開始先丟 2 顆骰子記下來，大家都看得到
  p.dream = hasSkill(p, 'c_dream') ? [d6(), d6()] : null;
}

function variantOf(s, locId) {
  const loc = LOCATIONS[locId];
  return loc.variant(s.factions) || {};
}

// 現在坐大的勢力
export const strongOf = f => Object.keys(FACTIONS).filter(k => f[k] >= FACTION.HI);

function genPath(locId, strong = []) {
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
  // 坐大的勢力：它的人每一站都會出現，換掉幾格普通事件
  const sigs = strong.map(k => FACTIONS[k].sig), per = strong.length >= 3 ? 1 : FACTION.SIG;
  for (const ev of sigs) {
    const slots = shuffle(inner.filter(i => types[i].type === 'event' && !types[i].lucky && !sigs.includes(types[i].ev))).slice(0, per);
    for (const i of slots) types[i] = { type: 'event', ev };
  }
  return types;
}

// 到新的一站才有的遺物：藥草盆栽、彩券。p.gifts 給抵達的卡片寫出來
function stopGifts(s, p) {
  p.gifts = [];
  if (hasRelic(p, 'r_herb') && p.potions.length < maxPotions(p)) {
    const id = pickOne(Object.keys(POTIONS)); p.potions.push(id); p.gifts.push({ relic: 'r_herb', potion: id });
    log(s, `🪴 ${p.name} 的藥草盆栽長出一瓶 ${POTIONS[id].name}`, 'good');
  }
  if (hasRelic(p, 'r_lottery')) {
    const n = d6(); p.coins += n; p.c.earned += n; p.gifts.push({ relic: 'r_lottery', coins: n });
    log(s, `🎫 ${p.name} 的彩券開獎：+${n} 金幣`, 'good');
  }
}
function startStop(s, locId, now) {
  s.stopNo++;
  const loc = LOCATIONS[locId];
  const v = variantOf(s, locId);
  const strong = strongOf(s.factions), was = s.strong || [];
  const risen = strong.filter(k => !was.includes(k)), faded = was.filter(k => !strong.includes(k));
  s.strong = strong;
  s.stop = {
    locId, name: v.name || loc.name, emoji: loc.emoji, diff: v.diff || 0, coinBonus: v.coins || 0,
    priceMod: v.priceMod || 0, path: genPath(locId, strong), maxRounds: RULES.ROUNDS,
    strong, risen, // 這一站坐大的勢力、剛坐大的（整站固定，不會走到一半變掉）
  };
  s.visited.push(locId);
  s.round = 1;
  s.events = []; s.queue = []; s.lastMove = null;
  for (const p of s.players) {
    p.pos = 0; p.arrived = false; p.arrivedOrder = 0; p.st = newTally(p.exp);
    // 每站開始：體力回一半（第一站是滿的），魔力回滿，命運變轉回復
    if (!p.fainted) p.hp = strong.includes('elf') ? hpMax(p) : stopHeal(p, s.stopNo); // 精靈坐大：回滿； 上一站昏倒的人還躺著，輪到他才站起來
    p.mp = mpMax(p); p.fate = fatePerStop(p); p.bsStop = 0;
    p.freeRe = 1; p.blessUsed = false; p.endureUsed = false;
    resetPerStop(p);
    stopGifts(s, p);
  }
  s.phase = 'stopIntro';
  openGate(s, 'stopIntro');
  for (const k of faded) log(s, `${FACTIONS[k].emoji} ${FACTIONS[k].name}沒那麼強了。`);
  for (const k of risen) log(s, `${FACTIONS[k].emoji} ${FACTIONS[k].name}坐大了！${FACTIONS[k].rise}。`, 'big');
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
  s.pick = { order, idx: 0, choices: {}, cut: {}, flipped: {} };
  // 插隊：電腦隊友不是第一個時，有一半機率插到第一個
  for (const p of s.players) {
    if (p.isAI && hasSkill(p, 'c_cut') && order.indexOf(p.pid) > 0 && Math.random() < 0.5) doCut(s, p.pid, 'first');
  }
}

// 插隊：還沒輪到你之前，插到下一個選（first）或排到最後（last），每回合 1 次
export function canCut(s, pid) {
  const pk = s.pick;
  if (s.phase !== 'pick' || !pk || pk.cut?.[pid] || !hasSkill(P(s, pid), 'c_cut')) return false;
  const i = pk.order.indexOf(pid);
  return i > pk.idx || (i === pk.idx && !(pid in pk.choices) && pk.order.length - 1 > i);
}
export function doCut(s, pid, where) {
  if (!canCut(s, pid)) return false;
  const pk = s.pick;
  const i = pk.order.indexOf(pid);
  if (where === 'first') {
    if (i <= pk.idx) return false;
    pk.order.splice(i, 1);
    pk.order.splice(pk.idx, 0, pid);
  } else if (where === 'last') {
    if (i === pk.order.length - 1) return false;
    pk.order.splice(i, 1);
    pk.order.push(pid);
  } else return false;
  pk.cut[pid] = where;
  log(s, `⚡ ${P(s, pid).name} 插隊：${where === 'first' ? '下一個就換我選' : '我最後再選'}`);
  return true;
}
// 掀桌：選點數的時候，把共用骰全部重丟（每站 2 次、每回合 1 次）
export function canFlip(s, pid) {
  const p = P(s, pid);
  if (s.phase !== 'pick' || !s.pick || !hasSkill(p, 'c_flip') || p.flipLeft <= 0 || s.pick.flipped?.[pid]) return false;
  if (pid in s.pick.choices) return false;
  return s.turnMode === 'simul' || (!s.events.length && !s.queue.length);
}
export function doFlip(s, pid) {
  if (!canFlip(s, pid)) return false;
  const p = P(s, pid);
  p.flipLeft--;
  s.pick.flipped[pid] = true;
  const vals = s.dice.shared.map(() => d6());
  s.dice.shared = vals;
  s.dice.pos.shared.forEach((d, k) => { d.v = vals[k]; });
  (s.tableShared || []).forEach((d, k) => { d.v = vals[k]; });
  s.dice.flipId = s.seq++;
  log(s, `🪓 ${p.name} 掀桌！共用骰變成 ${vals.join('、')}`, 'big');
  return true;
}
// 手巧：還沒選點數時，把自己的一顆骰子 +1 或 −1（每站 2 次）
export function canNudge(s, pid) {
  const p = P(s, pid);
  if (s.phase !== 'pick' || !s.pick || !hasSkill(p, 'c_nimble')) return false;
  if (p.nudgeLeft <= 0 || pid in s.pick.choices || !s.pick.order.includes(pid)) return false;
  return true;
}
export function doNudge(s, pid, k, d) {
  if (!canNudge(s, pid) || (k !== 0 && k !== 1) || (d !== 1 && d !== -1)) return false;
  const own = s.dice.own[pid];
  if (!own || own[k] == null) return false;
  const v = own[k] + d;
  if (v < 1 || v > 6) return false;
  const p = P(s, pid);
  p.nudgeLeft--;
  own[k] = v;
  const pos = s.dice.pos.own?.[pid]?.[k];
  if (pos) pos.v = v;
  s.dice.flipId = s.seq++;
  log(s, `🎲 ${p.name} 手巧：把骰子轉成 ${v}`);
  return true;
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
  if (mustStand(p)) return 0; // 昏倒：這次只能站起來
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

function makeShopOffers(s, pids) {
  const mod = (s.stop?.priceMod || 0) + (s.stop?.strong?.includes('goblin') ? -1 : 0);
  // 進店的人（真人排前面，貨先照他們挑）
  const who = (pids || []).map(pid => P(s, pid)).filter(Boolean).sort((a, b) => !!a.isAI - !!b.isAI);
  const pots = shuffle(Object.keys(POTIONS)).slice(0, SHOP_SHELF.potion).map(id => ({ kind: 'potion', id, price: Math.max(1, POTIONS[id].price + mod) }));
  const skill = shopSkills(s, who, mod).map(id => ({ kind: 'skill', id, price: skillPrice(id, mod) }));
  // 技能手冊：固定一格，永遠 1 金幣，有人還沒買就擺
  const book = (pids || []).some(pid => !P(s, pid)?.relics.includes('r_book')) ? [{ kind: 'relic', id: 'r_book', price: 1 }] : [];
  // 遺物：先擺進店的人還沒有的。大家都有手冊以後，空出來的那格也擺遺物
  const lack = id => who.filter(p => !p.relics.includes(id)).length;
  const rels = shuffle(RANDOM_RELICS).sort((a, b) => !!lack(b) - !!lack(a)).slice(0, SHOP_SHELF.relic + (book.length ? 0 : 1)).map(id => ({ kind: 'relic', id, price: Math.max(3, RELICS[id].price + mod) }));
  return pots.concat(rels, skill, book);
}
// 貨架一共 8 格：藥水 2、遺物 2、共通技能 3、手冊 1
const SHOP_SHELF = { potion: 2, relic: 2, skill: 3 };
const skillPrice = (id, mod) => Math.max(3, CSKILLS[id].price + mod);
// v0.33.0：3 張共通技能。先讓每個進店的人都有一張現在學得了、也買得起的；都買不起就擺他學得了裡面最便宜的
function shopSkills(s, who, mod) {
  const ids = shuffle(Object.keys(CSKILLS)), out = [], pay = (p, id) => canLearn(p, id) && p.coins >= priceFor(p, { price: skillPrice(id, mod) });
  for (const p of who) {
    if (out.length >= SHOP_SHELF.skill) break;
    if (out.some(id => pay(p, id))) continue;
    const can = ids.filter(id => !out.includes(id) && canLearn(p, id)), rich = can.filter(id => pay(p, id));
    if (rich.length) out.push(rich[0]); else if (can.length && !out.some(id => canLearn(p, id))) out.push(can.sort((a, b) => CSKILLS[a].price - CSKILLS[b].price)[0]);
  }
  // 剩下的格子：進店的人學得了的 → 隊友學得了的 → 進店的人差最少的（當作下一個目標）
  const gap = id => Math.min(...(who.length ? who : s.players).map(p => (p.cskills.includes(id) ? 99 : cskillGap(p, id))));
  const rest = ids.filter(id => !out.includes(id)).map(id => ({ id, k: who.some(p => canLearn(p, id)) ? 0 : s.players.some(p => canLearn(p, id)) ? 1 : 2 + gap(id) })).sort((a, b) => a.k - b.k);
  return out.concat(rest.slice(0, SHOP_SHELF.skill - out.length).map(x => x.id));
}
// 靈巧折扣：每樣東西便宜 靈巧÷9 金幣，最低 1
export const priceFor = (p, item) => Math.max(1, item.price - Math.floor(p.stats.dex / 9) - (hasRelic(p, 'r_card') ? 2 : 0));

function overlaps(s, ev) {
  const busy = new Set();
  for (const e of s.events) for (const pt of e.parts) busy.add(pt.pid);
  return ev.parts.some(pt => busy.has(pt.pid));
}

// 昏倒的人被拉進來只會躺在旁邊，不算參加（不判定、不拿東西、也不會再受傷）
function layDown(s, ev) {
  const lie = ev.parts.filter(pt => P(s, pt.pid).fainted);
  if (!lie.length) return;
  ev.downs = (ev.downs || []).concat(lie.map(pt => pt.pid));
  ev.parts = ev.parts.filter(pt => !lie.includes(pt));
}
function startEvent(s, ev, now) {
  layDown(s, ev); // 排隊的時候才昏倒的也一樣
  if (!ev.parts.length) return;
  mark(P(s, ev.owner), 'drag', ev.boss ? 0 : ev.parts.filter(pt => pt.pid !== ev.owner).length); // 帶了幾個人進事件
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
    // 搶快：搶先事件裡骰數多算 1 顆（判定 +2），點數一樣大時先出手
    const dash = !!def && def.mode === 'race' && role === 'main' && hasSkill(P(s, pid), 'c_dash');
    return {
      pid, count: Math.max(1, countFor(s, pid, value)) + (dash ? 1 : 0), potion: null, decided: false, done: false, bought: [],
      role, dice: null, rerolls: 0, mpRerolls: 0, fated: false, adjusted: false, noMp: false, shadow, dash,
      allin: false, brute: false, sacrifice: false, slip: false, spark: false, tactic: null, lastMp: null,
    };
  });
}

function createEvent(s, owner, square, value, now, opt = {}) {
  // alone：乘勝追擊多走的那格、順路採買的店，只有自己
  const pids = opt.alone ? [owner.pid] : [owner.pid, ...pullsFor(s, owner.pid, value)];
  const def = square.type === 'shop' ? null : EVENTS[square.ev];
  const ev = {
    id: s.seq++, kind: square.type === 'shop' ? 'shop' : 'event', defId: square.ev || null, owner: owner.pid,
    value, square: owner.pos, stage: 'queued', stageEnd: 0, tn: 0, level: eventLevel(s), results: null, summary: '',
    parts: makeParts(s, pids, value, def, owner.pid), downs: [],
  };
  layDown(s, ev);
  if (s.pick) {
    s.pick.joined ||= {};
    for (const pt of ev.parts) (s.pick.joined[pt.pid] ||= []).push(ev.square);
  }
  if (ev.kind === 'shop') { ev.offers = makeShopOffers(s, pids); ev.restocked = {}; if (opt.passBy) ev.passBy = true; }
  else ev.tn = tnBase(s) + (def?.type === 'fight' ? RULES.FIGHT_TN : 0);
  const names = ev.parts.slice(1).map(pt => P(s, pt.pid).name), lying = ev.downs.map(id => P(s, id).name);
  const what = ev.kind === 'shop' ? (opt.passBy ? '🛒 商店（順路採買）' : '🛒 商店') : `${def.emoji} ${def.name}`;
  log(s, `${owner.name} ${opt.why || (value ? `選 ${value} 點，` : '')}${opt.passBy ? '經過' : '踩到'} ${what}${names.length ? `，拉進了 ${names.join('、')}` : ''}${lying.length ? `，${lying.join('、')} 躺在旁邊` : ''}`);
  if (overlaps(s, ev) || s.queue.length) s.queue.push(ev);
  else startEvent(s, ev, now);
}

// 走到終點
function arrive(s, p) {
  p.pos = RULES.PATH_LEN;
  if (p.arrived) return;
  p.arrived = true;
  p.arrivedOrder = s.players.filter(q => q.arrived).length;
  const bonus = p.arrivedOrder === 1 ? 3 : 2;
  p.coins += bonus; p.c.earned += bonus;
  log(s, `🏁 ${p.name} 抵達終點！拿到 ${bonus} 金幣。`, 'good');
  if (hasRelic(p, 'r_picnic') && !p.fainted) { p.hp = Math.max(p.hp, hpMax(p)); p.mp = Math.max(p.mp, mpMax(p)); log(s, `🧺 ${p.name} 打開野餐籃：體力和魔力回滿`, 'good'); }
}
// 會不會停在壞事件格（踩點用）
export function isBadSquare(sq) {
  return sq?.type === 'event' && !sq.lucky && EVENTS[sq.ev]?.nature === 'bad';
}
// 踩點：這個點數可不可以改停前一格
export function canScout(s, pid, value) {
  const p = P(s, pid);
  if (!hasSkill(p, 'c_scout')) return false;
  const to = Math.min(p.pos + stepsFor(s, pid, value), RULES.PATH_LEN);
  return to < RULES.PATH_LEN && to - 1 > p.pos && isBadSquare(s.stop.path[to]);
}

export function doPick(s, pid, value, now, short = false) {
  if (s.phase !== 'pick' || !s.pick) return false;
  if (s.pick.order[s.pick.idx] !== pid) return false;
  if (!canPickNow(s)) return false;
  const own = s.dice.own[pid] || [];
  if (!own.includes(value)) return false;
  if (mustStand(P(s, pid))) return false;
  if (short && !canScout(s, pid, value)) return false;
  const p = P(s, pid);
  const steps = stepsFor(s, pid, value) - (short ? 1 : 0);
  const from = p.pos;
  if (p.fainted) standUp(s, p); // 打不倒：站起來就直接走
  // 扛人：同一格昏倒的隊友一起扛走
  const carried = hasSkill(p, 'c_carry') ? s.players.filter(q => q !== p && q.fainted && !q.arrived && q.pos === from) : [];
  p.pos = Math.min(p.pos + steps, RULES.PATH_LEN);
  s.pick.choices[pid] = value;
  s.lastMove = { pid, from, to: p.pos, value, at: now, id: s.seq++ };
  if (short) log(s, `💨 ${p.name} 踩點：前面是壞事，改停在第 ${p.pos} 格`);
  if (value === 1 && hasSkill(p, 'c_meditate')) {
    const before = p.mp;
    p.mp = Math.min(mpMax(p), p.mp + p.lv + 2);
    if (p.mp > before) log(s, `🧘 ${p.name} 冥想：魔力 +${p.mp - before}`);
  }
  for (const q of carried) {
    q.fainted = false;
    q.hp = Math.max(1, Math.ceil(hpMax(q) / 2));
    q.pos = p.pos;
    const i = s.pick.order.indexOf(q.pid);
    if (i > s.pick.idx) { s.pick.order.splice(i, 1); s.pick.choices[q.pid] = 0; s.pick.order.splice(s.pick.idx, 0, q.pid); s.pick.idx++; }
    log(s, `🏋️ ${p.name} 把昏倒的 ${q.name} 扛到第 ${p.pos} 格，${q.name} 醒過來了`, 'sys');
    if (q.pos >= RULES.PATH_LEN) arrive(s, q);
  }
  // 順路採買：經過（沒停下）商店格，開一間只給自己逛、只能買 1 樣的店
  if (hasSkill(p, 'c_detour')) {
    for (let i = from + 1; i < p.pos; i++) {
      if (s.stop.path[i]?.type === 'shop') { createEvent(s, p, { type: 'shop' }, value, now, { alone: true, passBy: true }); break; }
    }
  }
  if (p.pos >= RULES.PATH_LEN) {
    arrive(s, p);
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
// 戰鬥用哪項攻擊：照職業；十八般武藝改用力量、智慧、敏捷裡算起來最好的
function fightStat(def, p) {
  const job = JOBS[p.job]?.atk || 'str';
  if (!hasSkill(p, 'c_arms')) return job;
  const m = def.monster;
  const val = k => bonusOf(p.stats[k]) + (m && m.race !== 'goblin' ? m.resist?.[k] || 0 : 0) + (k === job ? 0.1 : 0);
  return ['str', 'int', 'agi'].sort((a, b) => val(b) - val(a))[0];
}
export function statFor(ev, pt, p) {
  const def = EVENTS[ev.defId];
  if (pt.role === 'fight') return fightStat(def, p);
  if (pt.role === 'crisis' && def.type !== 'crisis') return PAIR_OF[def.stat];
  if (pt.brute) return 'str';
  return def.stat;
}
export function tnFor(ev, pt) {
  return ev.tn + (pt.role === 'crisis' && pt.pid !== ev.owner ? RULES.PULLED_TN : 0) + (pt.shadow ? -2 : 0) + (pt.brute ? 2 : 0);
}
// 合力事件全隊成功的機率（還沒決定的人先當作不用藥水）。over：把某個人換成另一種選擇來試算
export function teamChance(s, ev, over) {
  const act = activeParts({ ...ev, parts: ev.parts.map(pt => (over && pt.pid === over.pid ? over : pt)) }).filter(pt => pt.role === 'main');
  if (!act.length) return 0;
  const info = act.map(pt => { const i = judgeInfo(s, ev, pt); return { base: i.base, help: i.tn - (hasSkill(P(s, pt.pid), 'c_porter') ? 6 : RULES.MARGIN) }; });
  const roll = [];
  let ok = 0;
  const walk = (k, w) => {
    if (k < act.length) { for (let r = 2; r <= 12; r++) { roll[k] = r; walk(k + 1, w * (6 - Math.abs(r - 7)) / 36); } return; }
    // 跟 resolveEvent 的合力算法一樣：最高的人當代表，其他人差 4 以內每人幫 +1（最多 +3）
    let rep = 0, best = -Infinity;
    for (let i = 0; i < k; i++) { const v = roll[i] === 12 ? 999 : roll[i] + info[i].base; if (v > best) { best = v; rep = i; } }
    if (roll[rep] === 12) { ok += w; return; }
    if (roll[rep] === 2) return;
    let helpers = 0;
    for (let i = 0; i < k; i++) if (i !== rep && roll[i] + info[i].base >= info[i].help) helpers++;
    if (roll[rep] + info[rep].base + Math.min(3, helpers) >= ev.tn) ok += w;
  };
  walk(0, 1);
  return ok;
}
// 大成功要超過目標值幾分（先制：戰鬥 3；孤注一擲：2）
export function bsMarginFor(s, ev, pt) {
  if (pt.allin) return 2;
  return pt.role === 'fight' && hasSkill(P(s, pt.pid), 'r_quick') ? 3 : RULES.MARGIN;
}
const STAT_RELICS = [['r_workglove', ['str', 'end']], ['r_glasses', ['int', 'spi']], ['r_spring', ['agi', 'dex']]];
// 基準值（2D6 以外的部分）和每一項加減，給 UI 顯示
export function judgeInfo(s, ev, pt) {
  const p = P(s, pt.pid);
  const def = EVENTS[ev.defId];
  const stat = statFor(ev, pt, p);
  const items = [['等級', p.lv]];
  // 戰術指導：用隊友的智慧÷3 代替自己的攻擊加成
  if (pt.tactic && pt.role === 'fight') items.push([`戰術指導（${pt.tactic.name} 智慧${pt.tactic.int}÷3）`, bonusOf(pt.tactic.int)]);
  else items.push([`${STAT_NAME[stat]}${p.stats[stat]}÷3`, bonusOf(p.stats[stat])]);
  const cnt = pt.count + (pt.potion === 'p_dice' ? 1 : 0) + (pt.sacrifice ? 2 : 0);
  if (cnt > 1) items.push([`骰數${cnt}`, (cnt - 1) * RULES.DIE_BONUS]);
  if (pt.potion && POTIONS[pt.potion]?.stat === stat) items.push(hasSkill(p, 'r_brew') ? ['藥水（藥水大師）', RULES.POTION_BONUS + 1] : ['藥水', RULES.POTION_BONUS]);
  if (pt.role === 'fight' && hasSkill(p, 'w_power')) items.push(['全力一擊', 2]);
  if (pt.role === 'crisis' && hasSkill(p, 'r_survive')) items.push(['求生', 2]);
  if (pt.mpRerolls > 0 && hasSkill(p, 'm_burst')) items.push(['魔力擊', 2]);
  if (hasSkill(p, 'c_grit') && p.hp * 2 <= hpMax(p)) items.push(['越挫越勇', 2]);
  if (ev.boss && hasSkill(p, 'c_legend')) { const n = Math.min(4, Math.floor(p.coins / 5)); if (n) items.push([`傳說的冒險者（${p.coins} 金幣）`, n]); }
  if (pt.role !== 'crisis') {
    if (p.relics.includes('r_nose') && def.animal) items.push(['豬鼻子', 2]);
    if (p.relics.includes('r_three') && ev.value === 3) items.push(['三的護符', 1]);
    if (p.relics.includes('r_flag') && ev.owner === pt.pid && ev.parts.length > 1) items.push(['號召旗', ev.parts.length - 1]);
  }
  if (pt.role === 'fight' && hasRelic(p, 'r_glove')) items.push(['拳擊手套', 1]);
  if (ev.boss && hasRelic(p, 'r_photo')) items.push(['魔王的舊照片', 2]);
  if (pt.role !== 'fight' && !ev.boss) for (const [id, ks] of STAT_RELICS) if (hasRelic(p, id) && ks.includes(stat)) items.push([RELICS[id].name, 2]);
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
// 某一組判定骰會是什麼結果（孤注一擲：沒成功就是大失敗）
export function tierWith(s, ev, pt, dice) {
  if (!dice) return null;
  const t = tierOf(dice[0], dice[1], dice[0] + dice[1] + judgeInfo(s, ev, pt).base, tnFor(ev, pt), bsMarginFor(s, ev, pt));
  return pt.allin && isFailTier(t) ? 'bigFail' : t;
}
export function partTier(s, ev, pt) {
  if (!pt.dice) return null;
  if (pt.spark) return 'success'; // 靈光一閃
  return tierWith(s, ev, pt, pt.dice);
}
// 判定骰全部翻面後會變成什麼（祈願：k = 只翻那一顆）
export function fateTier(s, ev, pt, k) {
  if (!pt.dice) return null;
  return tierWith(s, ev, pt, pt.dice.map((v, i) => (k === undefined || k === i ? 7 - v : v)));
}
// 匠之技：每站一次免費重丟（嚇到了也可以，因為不花魔力）
const freeReroll = (p) => hasSkill(p, 'g_master') && p.freeRe > 0;
export function rerollCostFor(s, ev, pt) {
  const p = P(s, pt.pid);
  if (freeReroll(p)) return 0;
  return Math.max(1, rerollCost(ev.level) - (hasSkill(p, 'm_save') ? 2 : 0));
}
// 誰付魔力：自己夠就自己，不夠就找同事件有心靈連結、魔力夠的隊友
export function rerollPayer(s, ev, pt) {
  const p = P(s, pt.pid);
  if (pt.noMp || pt.spark) return null;
  const cost = rerollCostFor(s, ev, pt);
  if (p.mp >= cost) return p;
  return activeParts(ev).map(o => P(s, o.pid)).find(q => q !== p && hasSkill(q, 'c_link') && q.mp >= cost) || null;
}
export function canReroll(s, ev, pt) {
  const p = P(s, pt.pid);
  if (pt.spark) return false;
  if (freeReroll(p)) return true;
  return !!rerollPayer(s, ev, pt);
}
export function canFate(s, ev, pt) { return P(s, pt.pid).fate > 0 && !pt.fated && !pt.spark; }
// 靈光一閃：只差 1～2 沒成功，每站一次，花 等級 點魔力
export function canSpark(s, ev, pt) {
  const p = P(s, pt.pid);
  if (!hasSkill(p, 'c_spark') || p.sparkUsed || pt.spark || !pt.dice || p.mp < p.lv) return false;
  const t = tierWith(s, ev, pt, pt.dice);
  const gap = tnFor(ev, pt) - partTotal(s, ev, pt);
  return isFailTier(t) && gap >= 1 && gap <= 2;
}
// 預知夢：每站一組，換掉丟出來的判定骰
export function canDream(s, ev, pt) {
  const p = P(s, pt.pid);
  return hasSkill(p, 'c_dream') && !!p.dream && !!pt.dice && !pt.spark;
}
// 偷天換日：可以跟誰交換判定骰
export function swapTargets(s, ev, pt) {
  const p = P(s, pt.pid);
  if (!hasSkill(p, 'c_swap') || p.swapLeft <= 0 || !pt.dice || pt.spark) return [];
  return activeParts(ev).filter(o => o !== pt && o.dice && !o.spark);
}
// 傳承：把自己的命運變轉給同事件的隊友用
export function inheritTargets(s, ev, pt) {
  const p = P(s, pt.pid);
  if (!hasSkill(p, 'c_inherit') || p.fate <= 0) return [];
  return activeParts(ev).filter(o => o !== pt && o.dice && !o.fated && !o.spark);
}

function activeParts(ev) { return ev.parts.filter(pt => !(pt.potion === 'p_smoke' && pt.pid !== ev.owner) && !pt.slip); }
// 選藥水那一步可以宣告的技能
export function declarables(s, ev, pt) {
  const p = P(s, pt.pid);
  const def = EVENTS[ev.defId];
  if (!def || def.type === 'free') return [];
  const out = [];
  if (hasSkill(p, 'c_allin')) out.push('allin');
  if (hasSkill(p, 'c_brute') && def.type === 'challenge' && pt.role === 'main' && def.stat !== 'str') out.push('brute');
  if (hasSkill(p, 'c_sacrifice') && pt.role === 'fight') out.push('sacrifice');
  if (hasSkill(p, 'c_slip') && pt.pid !== ev.owner && def.nature === 'bad' && !ev.boss && (p.slipLeft > 0 || pt.slip)) out.push('slip');
  return out;
}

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
  // 戰術指導：每場幫一個隊友，選加成提高最多的那個
  if (def.type === 'fight') {
    for (const tp of act) {
      const t = P(s, tp.pid);
      if (!hasSkill(t, 'c_tactics')) continue;
      let best = null, gain = 0;
      for (const o of act) {
        if (o === tp || o.tactic) continue;
        const q = P(s, o.pid);
        const g = bonusOf(t.stats.int) - bonusOf(q.stats[statFor(ev, o, q)]);
        if (g > gain) { gain = g; best = o; }
      }
      if (best) best.tactic = { pid: t.pid, name: t.name, int: t.stats.int };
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
  p.hp = 0; p.fainted = true; mark(p, 'ko');
  changes.push('💫 昏倒了！躺著不能參加事件，下次輪到你才站起來');
  log(s, `💫 ${p.name} 昏倒了`, 'bad');
}
// 站起來要付的錢（身上一半，無條件捨去）和回多少體力（自己的骰子合計 × 10%）——PP 2026-12-23 決定
export function standInfo(s, pid) {
  const p = P(s, pid), sum = (s.dice?.own?.[pid] || []).reduce((a, v) => a + v, 0);
  const pct = Math.min(100, Math.max(sum * 10, hasRelic(p, 'r_tumbler') ? 50 : 0));
  return { sum, coins: hasRelic(p, 'r_tumbler') ? 0 : Math.floor(p.coins / 2), pct, hp: Math.max(1, Math.min(hpMax(p), Math.ceil(hpMax(p) * pct / 100))) };
}
function standUp(s, p) {
  const q = standInfo(s, p.pid);
  p.fainted = false; p.hp = q.hp; p.coins -= q.coins;
  log(s, `💫 ${p.name} 站起來繼續冒險（骰子合計 ${q.sum}，體力回到 ${q.hp}${q.coins ? `，少了 ${q.coins} 金幣` : ''}）`, 'sys');
}
// 昏倒的人輪到選點數：不能選、不移動，站起來就換下一個人（打不倒的人站起來後照常走）
export const mustStand = p => !!p?.fainted && !hasSkill(p, 'c_tough');
export function doStand(s, pid) {
  if (!canPickNow(s) || s.pick.order[s.pick.idx] !== pid || !mustStand(P(s, pid))) return false;
  standUp(s, P(s, pid));
  s.pick.choices[pid] = 0; s.pick.idx++;
  return true;
}
// 扣體力（魔法、精神類先扣魔力，不夠的部分魔力透支 × 2 扣體力）
function applyDamage(s, p, dmg, type, changes) {
  if (dmg <= 0) return;
  if (type === 'end' && hasSkill(p, 'k_wall')) dmg = Math.max(1, dmg - 2);
  if (type === 'spi' && hasSkill(p, 'o_ward')) dmg = Math.max(1, dmg - 3);
  // 魔力護體：物理、刺擊傷害先用魔力擋
  if ((type === 'end' || type === 'dex') && hasSkill(p, 'c_shield') && p.mp > 0) {
    const block = Math.min(p.mp, dmg);
    p.mp -= block; dmg -= block;
    changes.push(`🌌 魔力護體：魔力 −${block} 擋掉 ${block} 點`);
    if (dmg <= 0) return;
  }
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
  // 以傷換錢：扣金幣改扣體力（1 金幣 2 體力），扣到剩 1 點體力就停，不會因此昏倒
  if (n < 0 && hasSkill(p, 'c_hurt') && !p.fainted) {
    const conv = Math.min(-n, p.coins, Math.floor((p.hp - 1) / 2));
    if (conv > 0) {
      p.hp -= conv * 2; n += conv;
      changes.push(`🩸 以傷換錢：體力 −${conv * 2} 代替 ${conv} 金幣`);
      if (!n) return;
    }
  }
  const before = p.coins;
  p.coins = Math.max(0, p.coins + n);
  const real = p.coins - before;
  if (real > 0) p.c.earned += real;
  if (real) changes.push(`${real > 0 ? '+' : ''}${real} 金幣`);
}
function giveRelic(s, p, changes) {
  const pool = RANDOM_RELICS.filter(r => !p.relics.includes(r));
  if (!pool.length) { p.coins += 3; changes.push('+3 金幣（遺物收集完了）'); return; }
  const r = pickOne(pool);
  p.relics.push(r);
  changes.push(`得到遺物 ${RELICS[r].emoji}${RELICS[r].name}`);
}
function givePotion(s, p, n, changes) {
  for (let i = 0; i < n; i++) {
    if (p.potions.length >= maxPotions(p)) { changes.push('藥水滿了，多的丟掉'); break; }
    const id = pickOne(Object.keys(POTIONS));
    p.potions.push(id);
    changes.push(`得到藥水 ${POTIONS[id].emoji}${POTIONS[id].name}`);
  }
}

// 每種結果的金幣與經驗（L = 事件等級）
// 失敗扣多少體力（危機、挑戰、魔王戰）：失敗 等級+2，大失敗 等級×2+4
export const failDamage = (tier, L) => (tier === 'bigFail' ? 2 * L + 4 : L + 2);
export const COINS_BY_TIER = { bigSuccess: L => 2 + L, success: L => 1 + half(L), fail: () => 0, bigFail: L => -half(L), miss: () => 0 };
export const EXP_BY_TIER = { bigSuccess: L => L + 1, success: L => L, fail: () => 1, bigFail: () => 1, miss: L => L };
// v0.33.0：自己的判定成功，另外多拿一份（戰鬥、合力拿的還是全隊最好的結果，這份只有自己成功的人有）
export const OWN_BONUS = { success: L => ({ exp: L + 1, coins: 1 }), bigSuccess: L => ({ exp: 2 * L + 1, coins: 2 }) };

// 到終點的經驗：照名次給固定的數字，每過一站全部 +1；沒走到的人第 1 站 1 點，之後也是每站 +1（PP 2026-12-30）
export const finishExp = (order, L) => (order ? [7, 5, 4, 3][Math.min(order, 4) - 1] : 1) + L - 1;
// 搶先事件比誰快：最後那兩顆骰子的合計
export const raceSum = pt => (pt.dice ? pt.dice[0] + pt.dice[1] : 0);

// ---------------- 事件結算 ----------------
function resolveEvent(s, ev, now) {
  const def = EVENTS[ev.defId];
  const L = ev.level;
  const act = activeParts(ev);
  const results = [];
  for (const pt of ev.parts) if (!act.includes(pt)) {
    const q = P(s, pt.pid);
    if (pt.slip) {
      // 腳底抹油：溜走，往前走 1 格（不觸發那格）
      q.slipLeft--;
      const ch = [];
      if (!q.arrived) {
        q.pos = Math.min(q.pos + 1, RULES.PATH_LEN);
        ch.push(`往前走到第 ${q.pos} 格`);
        if (q.pos >= RULES.PATH_LEN) { arrive(s, q); ch.push('走到終點了！'); }
      }
      results.push({ pid: pt.pid, tier: 'escaped', text: '🏃 腳底抹油，溜走了。', changes: ch });
    } else results.push({ pid: pt.pid, tier: 'escaped', text: '丟出煙霧彈，溜走了。', changes: [] });
    q.c.smoke++;
  }
  // 每個人自己的判定結果
  const own = {}, totals = {};
  for (const pt of act) {
    if (def.type === 'free') { own[pt.pid] = pt.count >= 3 ? 'bigSuccess' : 'success'; continue; }
    totals[pt.pid] = partTotal(s, ev, pt);
    own[pt.pid] = partTier(s, ev, pt);
  }
  const rawTier = { ...own }; // 還沒被安全帽、祝福改過的
  const notes = {}; // pid → 這次技能、遺物帶來的變化
  const note = (pid, t) => (notes[pid] ||= []).push(t);
  // 安全帽：自己的大失敗當成失敗
  const helmet = pid => hasRelic(P(s, pid), 'r_helmet');
  for (const pt of act) if (own[pt.pid] === 'bigFail' && helmet(pt.pid)) { own[pt.pid] = 'fail'; note(pt.pid, '⛑️ 安全帽：大失敗變成失敗'); }
  // 祝福：每站一次，同事件第一個大失敗改成失敗
  const blesser = act.map(pt => P(s, pt.pid)).find(q => hasSkill(q, 'o_bless') && !q.blessUsed);
  const blessed = blesser && act.find(pt => own[pt.pid] === 'bigFail');
  if (blessed) {
    own[blessed.pid] = 'fail';
    blesser.blessUsed = true;
    log(s, `🙏 ${blesser.name} 的祝福：${P(s, blessed.pid).name} 的大失敗變成失敗`, 'good');
  }
  // 解謎大師：用智慧判定的事件裡有人大成功，同場隊友的失敗、大失敗都改成成功
  if (def.type !== 'free') {
    const solver = act.find(pt => own[pt.pid] === 'bigSuccess' && pt.dice && statFor(ev, pt, P(s, pt.pid)) === 'int' && hasSkill(P(s, pt.pid), 'c_puzzle'));
    if (solver) {
      for (const pt of act) if (pt !== solver && isFailTier(own[pt.pid])) {
        own[pt.pid] = 'success';
        note(pt.pid, `🔦 ${P(s, solver.pid).name} 解開了謎題：改成成功`);
      }
    }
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
      // 搬運工：差 6 以內就算幫忙
      const helpers = Math.min(3, mains.filter(pt => pt !== rep && totals[pt.pid] >= tnFor(ev, pt) - (hasSkill(P(s, pt.pid), 'c_porter') ? 6 : RULES.MARGIN)).length);
      const val = totals[rep.pid] + helpers;
      groupTier = rep.spark && isFailTier(tierOf(rep.dice[0], rep.dice[1], val, ev.tn)) ? 'success' : tierOf(rep.dice[0], rep.dice[1], val, ev.tn);
      if (rep.allin && isFailTier(groupTier)) groupTier = 'bigFail';
      ev.pool = { rep: rep.pid, helpers, val };
    } else groupTier = 'fail';
    // 頂住：每站一次，合力失敗時扣 等級+2 體力改成成功（體力夠扣才頂）
    if (isFailTier(groupTier)) {
      const holder = mains.map(pt => P(s, pt.pid)).find(q => hasSkill(q, 'c_hold') && !q.holdUsed && q.hp > q.lv + 2);
      if (holder) {
        holder.holdUsed = true;
        holder.hp -= holder.lv + 2;
        groupTier = 'success';
        ev.pool.hold = holder.pid;
        note(holder.pid, `🧱 頂住：體力 −${holder.lv + 2}，合力改成成功`);
        log(s, `🧱 ${holder.name} 頂住了！合力改成成功`, 'good');
      }
    }
    for (const pt of mains) reward[pt.pid] = groupTier;
  } else if (def.mode === 'race') {
    // 搶：事件那兩顆骰子合計最大的人最快，照順序判，第一個成功的人拿走獎勵（PP 2026-12-30）。一樣大：有「搶快」的先，再比達成值
    const order = mains.slice().sort((a, b) => raceSum(b) - raceSum(a) || !!b.dash - !!a.dash || totals[b.pid] - totals[a.pid]);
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
  for (const pt of act) if (reward[pt.pid] === 'bigFail' && helmet(pt.pid)) { reward[pt.pid] = 'fail'; if (!notes[pt.pid]?.some(t => t.includes('安全帽'))) note(pt.pid, '⛑️ 安全帽：大失敗變成失敗'); } // 合力大失敗
  // 拆陷阱：危機判定成功以上的人，幫同場做危機判定的隊友免掉損失
  const disarmer = act.find(pt => pt.role === 'crisis' && !isFailTier(own[pt.pid]) && hasSkill(P(s, pt.pid), 'c_disarm'));

  const pending = [];
  const was = {}; for (const pt of act) { const p = P(s, pt.pid); was[pt.pid] = { hp: p.hp, mp: p.mp, coins: p.coins, fainted: p.fainted }; }
  for (const pt of act) {
    const p = P(s, pt.pid);
    const tier = reward[pt.pid];
    const mine = own[pt.pid];
    const crisisRole = pt.role === 'crisis';
    const outcome = crisisRole && def.type !== 'crisis' ? null : def.outcomes[tier];
    const changes = [];
    const pulled = pt.pid !== ev.owner;
    let coins = 0, dmg = 0, dmgType = null, exp = 0;
    for (const t of notes[pt.pid] || []) changes.push(t);
    // 好處
    if (def.type === 'free') {
      coins = outcome?.coins || 0; exp = 1;
    } else if (crisisRole) {
      exp = EXP_BY_TIER[mine](L); // 危機只給經驗（躲過就是賺到）
      const stat = statFor(ev, pt, p);
      if (isFailTier(mine) && disarmer && disarmer !== pt) changes.push(`🪤 ${P(s, disarmer.pid).name} 拆掉了陷阱：沒有損失`);
      else if (isFailTier(mine)) {
        if (def.lossCoins) coins = mine === 'bigFail' ? -(L + 1) : -half(L);
        else { dmg = failDamage(mine, L); dmgType = stat; if (!pulled) coins = -failCoins(mine, L); } // 被別人拖下水的只受傷，不賠錢
      }
    } else {
      exp = EXP_BY_TIER[tier](L);
      coins = outcome?.noCoins ? 0 : COINS_BY_TIER[tier](L);
      if (isFailTier(tier) && !((outcome?.coinsAdd || 0) < 0)) coins = -failCoins(tier, L); // 失敗要賠錢
      if (def.hoard && tier === 'bigSuccess') coins *= 2; // 龍的寶庫：大成功金幣翻倍
      if (isFight && !isFailTier(tier) && hasSkill(p, 'g_loot')) { coins += 2; changes.push('💰 尋寶 +2 金幣'); }
      coins += outcome?.coinsAdd || 0;
      // 捨身：不管結果都照失敗受傷
      const hurtTier = pt.sacrifice && mine !== 'bigFail' ? 'fail' : mine;
      if (def.type === 'fight' && hurtTier !== 'bigSuccess') {
        // 受傷：怪物攻擊力 2L+6，成功減半、失敗照算、大失敗 +L+2，再減防禦÷3，最少 1
        const m = def.monster;
        const atk = 2 * L + 6 + (m.race === 'goblin' ? 2 : 0);
        let base = hurtTier === 'success' ? Math.floor(atk / 2) : hurtTier === 'fail' ? atk : atk + L + 2;
        if (pt.sacrifice) changes.push('🦾 捨身：照失敗受傷');
        if (hurtTier === 'bigFail' && m.race === 'dragon') base = Math.floor(base * 1.5);
        if (hasSkill(p, 'w_power')) base += 2;
        dmgType = m.dmg;
        dmg = Math.max(1, base - bonusOf(p.stats[m.dmg]) - (sweep ? 3 : 0));
        if (sweep) changes.push('🌪️ 橫掃：傷害 −3');
        if (hasRelic(p, 'r_potlid') && dmg > 1) { const n = Math.min(3, dmg - 1); dmg -= n; changes.push(`🥘 鍋蓋盾：傷害 −${n}`); }
        if (coverTarget && coverTarget.pid === p.pid && dmg > 1) {
          const moved = Math.floor(dmg / 2);
          dmg -= moved;
          pending.push({ to: coverer.pid, from: p.name, coins: 0, dmg: moved, dmgType, cover: true });
          changes.push(`🛡️ ${coverer.name} 幫你擋了 ${moved} 點`);
        }
        if (mine === 'bigFail' && m.race === 'goblin') coins -= 1; // 哥布林會多摸走 1 枚
      }
      // 比賽、挑戰失敗也扣體力（PP 2026-12-23），跟危機一樣多，直接扣體力不先扣魔力；沒搶到的不扣
      if (def.type === 'challenge' && !def.boss && isFailTier(tier)) { dmg = failDamage(tier, L); dmgType = 'end'; }
      if (def.boss) {
        // 魔王戰：只算分數，不給金幣；合力失敗大家一起受傷（用配對的防禦能力那一種）
        coins = 0;
        if (isFailTier(tier)) { dmg = failDamage(tier, L); dmgType = PAIR_OF[def.stat]; }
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
    // 危機事件（古代機關）：文字寫撿到寶物的人才拿；被捲進別人壞事件的人 outcome 是 null，不會多拿
    if (crisisRole && outcome?.relic) giveRelic(s, p, changes);
    if (!crisisRole) {
      if (outcome?.potion) givePotion(s, p, outcome.potion, changes);
      if (outcome?.relic) giveRelic(s, p, changes);
      if (def.type !== 'free' && tier === 'bigSuccess' && !outcome?.relic && !outcome?.potion) {
        // 大成功：挑戰抽 1 瓶藥水；戰鬥掉戰利品（三分之一是遺物）
        if (Math.random() < (hasRelic(p, 'r_compass') ? 1 / 2 : def.type === 'fight' ? 1 / 3 : 0)) giveRelic(s, p, changes);
        else givePotion(s, p, 1, changes);
      }
      if (outcome?.stuffed) p.stuffed = 1;
    }
    // 魔力回流：花魔力重丟後大成功，退回那次的魔力
    if (mine === 'bigSuccess' && pt.lastMp && pt.lastMp.payer === p.pid && hasSkill(p, 'c_reflux')) {
      const back = Math.min(pt.lastMp.cost, mpMax(p) - p.mp);
      if (back > 0) { p.mp += back; changes.push(`🌀 魔力回流：魔力 +${back}`); }
    }
    const own2 = def.type !== 'free' && !def.boss && tier !== 'miss' && OWN_BONUS[mine]?.(L);
    if (own2 && hasRelic(p, 'r_belt')) own2.coins *= 2;
    if (own2 && hasRelic(p, 'r_diary')) own2.exp += mine === 'bigSuccess' ? 3 : 1;
    if (hasRelic(p, 'r_failnote') && def.type !== 'free' && !def.boss && isFailTier(mine)) { const n = pt.dice && rawTier[pt.pid] === 'bigFail' ? 5 : 3; changes.push(`📝 失敗筆記：經驗 +${n}`); addExp(s, p, n, []); }
    if (own2) {
      p.coins += own2.coins; p.c.earned += own2.coins;
      changes.push(`🏅 ${mine === 'bigSuccess' ? '大成功' : '成功'}獎勵：+${own2.coins} 金幣、經驗 +${own2.exp}`);
      addExp(s, p, own2.exp, []);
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
    if (mine === 'bigSuccess') p.bsStop++;
    if (def.type !== 'free' && TALLY[mine]) mark(p, TALLY[mine]); // 只算自己擲骰判定的，不用判定的事件不算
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
  // 慶祝煙火：大成功的人請同場每個人 2 金幣
  for (const pt of act) if (own[pt.pid] === 'bigSuccess' && def.type !== 'free' && !def.boss && hasRelic(P(s, pt.pid), 'r_firework')) {
    for (const r of results.filter(x => x.tier !== 'escaped')) { const q = P(s, r.pid); q.coins += 2; q.c.earned += 2; r.changes.push(r.pid === pt.pid ? '🎆 慶祝煙火：每個人 +2 金幣' : `🎆 ${P(s, pt.pid).name} 的慶祝煙火：+2 金幣`); }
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
  // 畫面要用：每個人這次實際少了多少（體力、魔力、金幣、有沒有昏倒）
  for (const r of results) { const w = was[r.pid], p = P(s, r.pid); if (w) r.delta = { hp: p.hp - w.hp, mp: p.mp - w.mp, coins: p.coins - w.coins, faint: p.fainted && !w.fainted, faintCoins: 0 }; }
  // 勢力
  const fx = def.faction?.[groupTier];
  if (fx) for (const k in fx) s.factions[k] = clamp(s.factions[k] + fx[k] * (k === 'demon' ? 1 : FACTION.EVENT), 0, 100);
  ev.results = results;
  const owner = P(s, ev.owner);
  // 乘勝追擊：自己的事件大成功，每站一次，馬上再往前走 1 格觸發那格
  if (!ev.boss && own[ev.owner] === 'bigSuccess' && hasSkill(owner, 'c_chase') && !owner.chaseUsed && !owner.arrived && s.stop) {
    owner.chaseUsed = true;
    owner.pos = Math.min(owner.pos + 1, RULES.PATH_LEN);
    const r = results.find(x => x.pid === owner.pid);
    if (r) r.changes.push(`🤸 乘勝追擊：再往前走到第 ${owner.pos} 格`);
    if (owner.pos >= RULES.PATH_LEN) arrive(s, owner);
    else createEvent(s, owner, s.stop.path[owner.pos], ev.value, now, { alone: true, why: '乘勝追擊，' });
  }
  const summary = def.mode === 'pool' || def.type === 'free' ? TIER_NAME[groupTier]
    : results.map(r => `${P(s, r.pid).name}${TIER_NAME[r.tier]}`).join('、');
  log(s, `${def.emoji} ${def.name}（${owner.name}）：${summary}`, isFailTier(groupTier) ? 'bad' : 'good');
}

export const itemDef = it => (it.kind === 'potion' ? POTIONS[it.id] : it.kind === 'skill' ? CSKILLS[it.id] : RELICS[it.id]);
function finishShop(s, ev) {
  const bought = ev.parts.filter(pt => pt.bought.length).map(pt => `${P(s, pt.pid).name} 買了 ${pt.bought.map(b => itemDef(b).name).join('、')}`);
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
    p.potions.splice(i, 1);
    pt.potion = potion;
    if (potion === 'p_hourglass') p.fate++;
  }
  pt.decided = true;
  return true;
}
// 選藥水那一步：宣告孤注一擲、蠻幹、捨身、腳底抹油（再按一次取消）
export function doDeclare(s, pid, eid, what) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'potion') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.decided || !declarables(s, ev, pt).includes(what)) return false;
  if (what === 'slip' && pt.potion === 'p_smoke') return false;
  pt[what] = !pt[what];
  return true;
}

function adjustPart(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'adjust') return {};
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.adjusted || !pt.dice) return {};
  return { ev, pt, p: P(s, pid) };
}

export function doReroll(s, pid, eid, k) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt || (k !== 0 && k !== 1) || !canReroll(s, ev, pt)) return false;
  if (freeReroll(p)) p.freeRe--;
  else {
    const payer = rerollPayer(s, ev, pt);
    const cost = rerollCostFor(s, ev, pt);
    payer.mp -= cost; pt.mpRerolls++; payer.c.mpUse++;
    pt.lastMp = { payer: payer.pid, cost };
    if (payer !== p) log(s, `🫂 ${payer.name} 用心靈連結幫 ${p.name} 付了 ${cost} 魔力`);
  }
  pt.dice[k] = d6();
  pt.rerolls++;
  syncJudgeDice(ev, pt);
  return true;
}

// k：祈願只翻一顆（0 / 1），沒給就兩顆都翻
export function doFate(s, pid, eid, k) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt || !canFate(s, ev, pt)) return false;
  if (k !== undefined && k !== null && !(hasSkill(p, 'c_wish') && (k === 0 || k === 1))) return false;
  p.fate--; p.c.fate++;
  pt.dice = pt.dice.map((v, i) => (k === undefined || k === null || k === i ? 7 - v : v));
  pt.fated = true;
  syncJudgeDice(ev, pt);
  return true;
}
// 靈光一閃：直接改成成功，改完就不能再改骰子
export function doSpark(s, pid, eid) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt || !canSpark(s, ev, pt)) return false;
  p.mp -= p.lv; p.sparkUsed = true; pt.spark = true; pt.adjusted = true;
  log(s, `💡 ${p.name} 靈光一閃！判定改成成功（魔力 −${p.lv}）`, 'good');
  return true;
}
export function doDream(s, pid, eid) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt || !canDream(s, ev, pt)) return false;
  pt.dice = p.dream.slice();
  p.dream = null;
  syncJudgeDice(ev, pt);
  log(s, `🔮 ${p.name} 用了預知夢：判定骰換成 ${pt.dice.join('、')}`);
  return true;
}
export function doSwap(s, pid, eid, to) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt) return false;
  const o = swapTargets(s, ev, pt).find(x => x.pid === to);
  if (!o) return false;
  p.swapLeft--;
  [pt.dice, o.dice] = [o.dice, pt.dice];
  syncJudgeDice(ev, pt); syncJudgeDice(ev, o);
  log(s, `🃏 ${p.name} 偷天換日：跟 ${P(s, to).name} 交換了判定骰`, 'big');
  return true;
}
export function doFateGive(s, pid, eid, to) {
  const { ev, pt, p } = adjustPart(s, pid, eid);
  if (!pt) return false;
  const o = inheritTargets(s, ev, pt).find(x => x.pid === to);
  if (!o) return false;
  p.fate--; p.c.fate++;
  o.dice = o.dice.map(v => 7 - v);
  o.fated = true;
  syncJudgeDice(ev, o);
  log(s, `🤝 ${p.name} 把命運變轉傳給 ${P(s, to).name}：判定骰翻成 ${o.dice.join('、')}`, 'good');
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

// 這樣東西這個人現在能不能買（給 UI 和 AI 用）：回傳空字串 = 可以，不然是原因
export function buyBlock(s, ev, p, item) {
  const pt = ev.parts.find(x => x.pid === p.pid);
  if (ev.passBy && pt?.bought.length >= 1) return '只能買 1 樣';
  if (item.kind === 'potion' && p.potions.length >= maxPotions(p)) return '滿了';
  if (item.kind === 'relic' && p.relics.includes(item.id)) return '已有';
  if (item.kind === 'skill') {
    if (p.cskills.includes(item.id)) return '已學會';
    const gap = cskillGap(p, item.id);
    if (gap) return CSKILLS[item.id].req.lv ? `差 ${gap} 級` : `差 ${gap} 點`;
  }
  if (p.coins < priceFor(p, item)) return '錢不夠';
  return '';
}
// forget：共通技能 3 張滿了，要忘掉哪張（不退錢）
export function doBuy(s, pid, eid, idx, forget) {
  const ev = s.events.find(e => e.id === eid);
  if (!ev || ev.stage !== 'shop') return false;
  const pt = ev.parts.find(x => x.pid === pid);
  if (!pt || pt.done) return false;
  const item = ev.offers[idx];
  const p = P(s, pid);
  if (!item || buyBlock(s, ev, p, item)) return false;
  if (item.kind === 'skill' && p.cskills.length >= MAX_CSKILLS) {
    if (!p.cskills.includes(forget)) return false;
    p.cskills.splice(p.cskills.indexOf(forget), 1);
    log(s, `📘 ${p.name} 忘掉了 ${CSKILLS[forget].emoji}${CSKILLS[forget].name}`);
    if (forget === 'c_pack') while (p.potions.length > maxPotions(p)) p.potions.pop();
  }
  p.coins -= priceFor(p, item);
  if (item.kind === 'potion') p.potions.push(item.id);
  else if (item.kind === 'skill') {
    p.cskills.push(item.id);
    if (item.id === 'c_dream') p.dream = [d6(), d6()];
    log(s, `✨ ${p.name} 學會了共通技能 ${CSKILLS[item.id].emoji}${CSKILLS[item.id].name}`, 'good');
  } else p.relics.push(item.id);
  pt.bought.push({ kind: item.kind, id: item.id });
  if (pt.bought.length === 1) p.c.shops++;
  if (ev.passBy) pt.done = true;
  return true;
}
// 殺價：每次逛商店可以叫店家換一批（同一間店的人都換）
export function canRestock(s, ev, pid) {
  return ev?.stage === 'shop' && !ev.passBy && hasSkill(P(s, pid), 'c_haggle') && !ev.restocked?.[pid] && !ev.parts.find(x => x.pid === pid)?.done;
}
export function doRestock(s, pid, eid) {
  const ev = s.events.find(e => e.id === eid);
  if (!canRestock(s, ev, pid)) return false;
  ev.restocked[pid] = true;
  ev.offers = makeShopOffers(s, ev.parts.map(x => x.pid));
  ev.offerId = s.seq++;
  log(s, `🏷️ ${P(s, pid).name} 殺價：店家換了一批商品`);
  return true;
}
// 調藥：用掉最便宜的 2 瓶藥水，換 1 瓶任選的
export function brewCost(p) {
  return p.potions.map((id, i) => ({ id, i })).sort((a, b) => POTIONS[a.id].price - POTIONS[b.id].price || a.i - b.i).slice(0, 2);
}
export function canBrew(s, ev, pid) {
  const p = P(s, pid);
  return ev?.stage === 'shop' && hasSkill(p, 'c_brew') && p.potions.length >= 2 && !ev.parts.find(x => x.pid === pid)?.done;
}
export function doBrew(s, pid, eid, potion) {
  const ev = s.events.find(e => e.id === eid);
  if (!canBrew(s, ev, pid) || !POTIONS[potion]) return false;
  const p = P(s, pid);
  const used = brewCost(p);
  for (const u of used.sort((a, b) => b.i - a.i)) p.potions.splice(u.i, 1);
  p.potions.push(potion);
  log(s, `🧴 ${p.name} 調藥：${used.map(u => POTIONS[u.id].name).join('＋')} → ${POTIONS[potion].name}`);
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
    case 'seen': return doSeen(s, pid, a);
    case 'pick': return doPick(s, pid, a.value, now, !!a.short);
    case 'stand': return doStand(s, pid);
    case 'potion': return doPotion(s, pid, a.eid, a.potion || null);
    case 'reroll': return doReroll(s, pid, a.eid, a.k);
    case 'fate': return doFate(s, pid, a.eid, a.k);
    case 'declare': return doDeclare(s, pid, a.eid, a.what);
    case 'spark': return doSpark(s, pid, a.eid);
    case 'dream': return doDream(s, pid, a.eid);
    case 'swap': return doSwap(s, pid, a.eid, a.to);
    case 'fateGive': return doFateGive(s, pid, a.eid, a.to);
    case 'flip': return doFlip(s, pid);
    case 'nudge': return doNudge(s, pid, a.k, a.d);
    case 'cut': return doCut(s, pid, a.where);
    case 'restock': return doRestock(s, pid, a.eid);
    case 'brew': return doBrew(s, pid, a.eid, a.potion);
    case 'adjustDone': return doAdjustDone(s, pid, a.eid);
    case 'buy': return doBuy(s, pid, a.eid, a.idx, a.forget);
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

// 電腦隊友選點數前：骰子都沒對到共用骰就掀桌；轉一下能對到共用骰就手巧
function aiPickSkills(s, pid) {
  const own = s.dice.own[pid] || [];
  const shared = s.dice.shared;
  if (canFlip(s, pid) && !own.some(v => shared.includes(v)) && Math.random() < 0.5) doFlip(s, pid);
  if (canNudge(s, pid) && !own.some(v => shared.includes(v))) {
    for (let k = 0; k < own.length; k++) for (const d of [1, -1]) {
      if (canNudge(s, pid) && shared.includes(own[k] + d) && !own.some(v => shared.includes(v))) doNudge(s, pid, k, d);
    }
  }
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

// 電腦隊友宣告技能：被拉進壞事件就溜、蠻幹比較好就蠻幹、體力多就捨身
function aiDeclare(s, ev, pt) {
  const p = P(s, pt.pid);
  const can = declarables(s, ev, pt);
  if (!can.length) return;
  if (can.includes('slip') && p.slipLeft > 0) { pt.slip = true; return; }
  if (can.includes('brute')) {
    const a = judgeInfo(s, ev, pt);
    pt.brute = true;
    const b = judgeInfo(s, ev, pt);
    if (chanceAtLeast(b.tn - b.base) <= chanceAtLeast(a.tn - a.base)) pt.brute = false;
  }
  if (can.includes('sacrifice') && p.hp >= hpMax(p) * 0.7 && Math.random() < 0.5) pt.sacrifice = true;
}
// 失敗時：靈光一閃 → 預知夢 → 重丟比較小的那顆（3 以下）→ 命運變轉；自己沒事就看能不能幫隊友
function aiAdjustStep(s, ev, pt) {
  const t = partTier(s, ev, pt);
  if (isFailTier(t)) {
    if (canSpark(s, ev, pt)) return doSpark(s, pt.pid, ev.id);
    const p = P(s, pt.pid);
    if (canDream(s, ev, pt) && ORDER[tierWith(s, ev, pt, p.dream)] > ORDER[t]) return doDream(s, pt.pid, ev.id);
    const lo = pt.dice[0] <= pt.dice[1] ? 0 : 1;
    if (canReroll(s, ev, pt) && pt.dice[lo] <= 3) return doReroll(s, pt.pid, ev.id, lo);
    if (canFate(s, ev, pt)) {
      const opts = [undefined].concat(hasSkill(p, 'c_wish') ? [0, 1] : []);
      const best = opts.reduce((b, k) => (ORDER[fateTier(s, ev, pt, k)] > ORDER[fateTier(s, ev, pt, b)] ? k : b), undefined);
      if (ORDER[fateTier(s, ev, pt, best)] > ORDER[t]) return doFate(s, pt.pid, ev.id, best);
    }
  }
  const help = aiHelp(s, ev, pt);
  if (help) return help();
  return doAdjustDone(s, pt.pid, ev.id);
}
// 偷天換日、傳承：能讓隊友變好又不讓自己變差就用
function aiHelp(s, ev, pt) {
  const t = partTier(s, ev, pt);
  for (const o of swapTargets(s, ev, pt)) {
    const mineAfter = tierWith(s, ev, pt, o.dice), theirAfter = tierWith(s, ev, o, pt.dice);
    const gain = ORDER[mineAfter] + ORDER[theirAfter] - ORDER[t] - ORDER[partTier(s, ev, o)];
    if (gain > 0 && ORDER[mineAfter] >= ORDER.success - (isFailTier(t) ? 1 : 0)) return () => doSwap(s, pt.pid, ev.id, o.pid);
  }
  if (!isFailTier(t)) {
    for (const o of inheritTargets(s, ev, pt)) {
      if (isFailTier(partTier(s, ev, o)) && ORDER[fateTier(s, ev, o)] > ORDER[partTier(s, ev, o)]) return () => doFateGive(s, pt.pid, ev.id, o.pid);
    }
  }
  return null;
}
// 還有沒有東西可以改：沒有就不用讓真人等
function hasAdjustOptions(s, ev, pt) {
  const t = partTier(s, ev, pt);
  // 可以幫隊友（傳承、偷天換日）：有隊友失敗才停下來
  const teamFail = activeParts(ev).some(o => o !== pt && o.dice && isFailTier(partTier(s, ev, o)));
  if (teamFail && (swapTargets(s, ev, pt).length || inheritTargets(s, ev, pt).length)) return true;
  if (t === 'bigSuccess') return false;
  // 失敗了：真人一定停下來看，就算魔力不夠、嚇到了，也看得到為什麼不能重丟
  if (isFailTier(t) && !P(s, pt.pid).isAI) return true;
  return canReroll(s, ev, pt) || canFate(s, ev, pt) || canSpark(s, ev, pt) || canDream(s, ev, pt) || swapTargets(s, ev, pt).length > 0;
}

function aiGrowPick(p, g) {
  const ka = FACE_STAT[g.a], kb = FACE_STAT[g.b];
  const atk = JOBS[p.job]?.atk;
  const gain = k => (bonusOf(p.stats[k] + 1) - bonusOf(p.stats[k])) * 10 + (k === atk ? 3 : 0) - p.stats[k] * 0.1;
  return gain(ka) >= gain(kb) ? ka : kb;
}

// 電腦隊友比較想要哪個遺物：合自己打法、現在用得上的優先
function aiWants(s, p, id) {
  const L = eventLevel(s), base = { r_book: -9, r_watch: 3, r_helmet: 2, r_photo: L >= 4 ? 4 : -2, r_belt: L <= 3 ? 2 : 0, r_diary: L <= 3 ? 2 : 0, r_lottery: L <= 3 ? 2 : -1, r_herb: L <= 3 ? 2 : -1, r_bank: L <= 3 ? 2 : -2, r_card: L <= 2 ? 2 : -1, r_tumbler: p.c.ko ? 3 : 0, r_potlid: p.stats.end < 12 ? 2 : 1 }[id] ?? 1;
  const st = STAT_RELICS.find(([r]) => r === id);
  return base + (st && st[1].includes(JOBS[p.job].main) ? 1 : 0) + Math.random() * 2;
}
function aiShop(s, ev, pt) {
  const p = P(s, pt.pid);
  const opts = ev.offers.map((o, i) => ({ ...o, i, price: priceFor(p, o) }))
    .filter(o => o.price <= p.coins - 1 && o.id !== 'r_book')
    .filter(o => !buyBlock(s, ev, p, o))
    .filter(o => o.kind !== 'skill' || p.cskills.length < MAX_CSKILLS);
  const sks = opts.filter(o => o.kind === 'skill'), skill = sks.length ? pickOne(sks) : null;
  if (skill && Math.random() < 0.8) return skill.i;
  const relic = opts.filter(o => o.kind === 'relic').sort((a, b) => aiWants(s, p, b.id) - aiWants(s, p, a.id))[0];
  if (relic && Math.random() < 0.7) return relic.i;
  if (opts.length && p.potions.length < 2) return pickOne(opts.filter(o => o.kind === 'potion').concat(opts)).i;
  return -1;
}

// ---------------- 主迴圈 ----------------
function stepEvents(s, now) {
  let changed = false;
  for (const ev of s.events.slice()) {
    const def = ev.defId ? EVENTS[ev.defId] : null;
    if (ev.stage === 'reveal' && now >= ev.stageEnd && (humanChooses(s, ev, def) || evSeen(s, ev, 'reveal', now))) {
      changed = true;
      if (ev.kind === 'shop') ev.stage = 'shop';
      else if (def.type === 'free') { resolveEvent(s, ev, now); ev.stage = 'result'; ev.stageEnd = now + TIMING.RESULT; }
      else {
        ev.stage = 'potion';
        // 沒有藥水的人不用按「不用」
        for (const pt of ev.parts) if (!P(s, pt.pid).potions.length && !declarables(s, ev, pt).length) pt.decided = true;
      }
    }
    if (ev.stage === 'potion') {
      for (const pt of ev.parts) {
        const p = P(s, pt.pid);
        if (!pt.decided && p.isAI && aiReady(s, `pot${ev.id}${pt.pid}`, now, 500, 1600)) {
          aiDeclare(s, ev, pt);
          doPotion(s, pt.pid, ev.id, pt.slip ? null : aiPotion(s, ev, pt)); changed = true;
        }
      }
      if (ev.parts.every(pt => pt.decided)) { startJudgeRoll(s, ev, now); changed = true; }
    }
    if (ev.stage === 'jroll' && now >= ev.stageEnd && evSeen(s, ev, 'jroll', now)) {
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
        resolveEvent(s, ev, now);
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
    if (ev.stage === 'result' && (humans.length ? humans.every(pt => pt.ack) : now >= ev.stageEnd && (ev.kind === 'shop' || evSeen(s, ev, 'result', now)))) {
      s.events.splice(s.events.indexOf(ev), 1);
      for (const k in s.seen) delete s.seen[k].ev[ev.id];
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
    if (hasRelic(p, 'r_bandage') && !p.fainted) p.hp = Math.max(p.hp, Math.min(hpMax(p), p.hp + 2));
    if (hasRelic(p, 'r_candle')) p.mp = Math.max(p.mp, Math.min(mpMax(p), p.mp + 3));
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
      // 到站結算：經驗照到終點的名次給，再丟成長骰
      const n = finishExp(p.arrived ? p.arrivedOrder : 0, L);
      exp[p.pid] = n;
      addExp(s, p, n, []);
      addGrowth(s, p, '這站結束');
      if (p.bsStop >= 2) addGrowth(s, p, '這站大成功 2 次以上，多丟一次');
    }
    s.stopSummary = {
      name: s.stop.name, emoji: s.stop.emoji,
      players: s.players.map(p => { const { exp0, ...n } = p.st; return { pid: p.pid, arrived: p.arrived, order: p.arrivedOrder, pos: p.pos, exp: exp[p.pid], got: p.exp - exp0, ...n }; }),
    };
    // 這站表現最好的一個人戴王冠，戴到下一站結束（只是好看，不加任何東西）
    s.stopSummary.players.sort(byShow); s.crown = s.stopSummary.crown = s.stopSummary.players[0].pid; P(s, s.crown).c.crown++;
    log(s, `👑 ${P(s, s.crown).name} 是這站表現最好的人，戴上王冠！`, 'good');
  } else { s.phase = 'ready'; openGate(s, 'roll'); }
}

// 表現排名：成功多的在前（大成功算 2 次），一樣多比這站拿到的經驗，再一樣看誰先到終點
const byShow = (a, b) => showScore(b) - showScore(a) || b.got - a.got || (a.order || 9) - (b.order || 9) || b.pos - a.pos;
function worldTick(s) {
  const f = s.factions;
  const before = { ...f };
  f.demon = clamp(f.demon + FACTION.DEMON_TICK, 0, 100); // 其他四個不會自己變：看投票沒去哪裡、事件打得怎樣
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
  const picks = shuffle(pool).slice(0, n);
  if (pool.includes('nest') && !picks.includes('nest') && !s.visited.includes('nest')) picks[rnd(picks.length)] = 'nest'; // 龍之巢開了就一定選得到
  const options = picks.map(locId => {
    const loc = LOCATIONS[locId];
    const v = loc.variant(f) || {};
    return { locId, name: v.name || loc.name, emoji: loc.emoji, rumor: v.rumor || loc.rumor(f) };
  });
  s.vote = { options, votes: {}, lore: {} };
  // 博學：只有自己看得到的一則傳聞＋一個勢力大概多少
  for (const p of s.players) {
    if (!hasSkill(p, 'c_lore')) continue;
    const fk = pickOne(Object.keys(FACTIONS));
    const lvl = f[fk] >= FACTION.HI ? '高' : f[fk] <= 35 ? '低' : '中';
    const o = pickOne(options);
    const v = LOCATIONS[o.locId].variant(f) || {};
    const bits = [];
    if (v.diff > 0) bits.push(`比較危險（目標值 +${v.diff}）`);
    if (v.diff < 0) bits.push(`比較好走（目標值 −${-v.diff}）`);
    if (v.coins) bits.push(`金幣比較多（+${v.coins}）`);
    if (v.priceMod < 0) bits.push('東西比較便宜');
    if (v.priceMod > 0) bits.push('東西比較貴');
    s.vote.lore[p.pid] = {
      faction: `${FACTIONS[fk].emoji} ${FACTIONS[fk].name}：${lvl}`,
      rumor: `${o.emoji} ${o.name}${bits.length ? bits.join('、') : '沒什麼特別的變化'}。`,
    };
  }
  s.phase = 'vote';
}

function finishVote(s, now) {
  const tally = {};
  for (const o of s.vote.options) tally[o.locId] = 0;
  for (const v of Object.values(s.vote.votes)) tally[v]++;
  const max = Math.max(...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  const chosen = pickOne(top);
  // 沒選的地方，那裡的勢力變強（跟選的地方同一個勢力就不算；同一個勢力只加一次）
  const mainOf = id => LOCATIONS[id].main;
  const grew = [...new Set(s.vote.options.map(o => mainOf(o.locId)))].filter(k => k !== mainOf(chosen));
  for (const k of grew) s.factions[k] = clamp(s.factions[k] + (k === 'demon' ? FACTION.SKIP_DEMON : FACTION.SKIP), 0, 100);
  log(s, `🗳️ 投票結果：前往 ${LOCATIONS[chosen].emoji} ${s.vote.options.find(o => o.locId === chosen).name}`, 'big');
  // 下一站開頭的卡片會寫出投票結果
  if (grew.length) log(s, `沒去的地方，${grew.map(k => `${FACTIONS[k].emoji} ${FACTIONS[k].name}`).join('、')}變強了。`);
  s.lastVote = { chosen, grew, tie: top.length > 1, tally: s.vote.options.map(o => ({ locId: o.locId, emoji: o.emoji, name: o.name, n: tally[o.locId] })) };
  s.vote = null;
  startStop(s, chosen, now);
}

export function bossTn(s) { return RULES.BOSS_TN + Math.max(0, Math.floor((s.factions.demon - 60) / 10)) - knightHelp(s); }
// 人類王國坐大：騎士團來幫忙，魔王戰目標值 −1
export const knightHelp = s => (s.factions.kingdom >= FACTION.HI ? 1 : 0);

function startFinal(s, now) {
  s.phase = 'final';
  s.final = { round: 0, score: 0, sub: 'intro', subEnd: 0, rounds: [] };
  for (const p of s.players) { p.hp = hpMax(p); p.mp = mpMax(p); p.fate = fatePerStop(p); p.fainted = false; p.freeRe = 1; p.blessUsed = false; p.endureUsed = false; resetPerStop(p); }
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
    // 上一回合昏倒的人這回合躺著，打完才站起來；全倒了就大家爬起來一起打
    if (s.players.every(p => p.fainted)) for (const p of s.players) standUp(s, p);
    const up = s.players.filter(p => !p.fainted), down = s.players.filter(p => p.fainted);
    const ev = {
      id: s.seq++, kind: 'event', defId, owner: up[0].pid, value: 0, square: 0, boss: true,
      stage: 'queued', stageEnd: 0, results: null, level: eventLevel(s), tn: bossTn(s),
      downs: down.map(p => p.pid),
      parts: makeParts(s, up.map(p => p.pid), 0, def, up[0].pid).map(pt => {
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
    // 大成功 2 分、成功 1 分、大失敗 −1 分，三回合合計 3 分就打倒
    fi.score += { bigSuccess: 2, success: 1, fail: 0, bigFail: -1 }[ev.groupTier] ?? 0;
    // 躺著看完這回合的人站起來，下一回合再上
    for (const id of ev.downs || []) if (P(s, id).fainted) standUp(s, P(s, id));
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
  if (score >= RULES.BOSS_SCORE) {
    world = { key: 'victory', title: '打倒魔王！', text: '勇者團把魔王打得落荒而逃，世界和平了（暫時）。' };
    if (f[top] >= FACTION.HI) world.text += ` 不過 ${FACTIONS[top].name} 趁亂變得很強，下一個麻煩大概就是他們。`;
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
      if (p.isAI && canPickNow(s) && moveSeen(s, now) && aiReady(s, `pick${s.dice.id}${pid}`, now, 600, 1300)) {
        if (mustStand(p)) { doStand(s, pid); return true; }
        aiPickSkills(s, pid);
        const v = aiChoosePick(s, pid);
        doPick(s, pid, v, now, canScout(s, pid, v)); changed = true;
      }
    }
  }
  if (s.phase === 'pick' || s.phase === 'final') changed = stepEvents(s, now) || changed;
  if (s.phase === 'pick' && s.pick.idx >= s.pick.order.length && !s.events.length && !s.queue.length && moveSeen(s, now)) { endRound(s, now); changed = true; }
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
  if (canPickNow(s) && s.pick.order[s.pick.idx] === pid) out.push({ type: mustStand(P(s, pid)) ? 'stand' : 'pick' });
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
