// 結局和片尾：世界的結局（贏、平手、輸，各演一段）→ 每個人的結局（最誇張的事＋最高的能力）→ 片尾名單 → 這局的結果（overlays.js 的 endingSections）。
// 全部只看 g.ending 和每個人的紀錄，不改規則、不改遊戲狀態。每一句、每一頁都等人按；右上角可以整段跳過。
// flow.js 會用到的：playEnding(F, g)（F 是 Flow）、endingLoc(g)（第一幕在哪裡）、firstScene、endSheets
import { h, esc } from '../util.js';
import { play } from '../audio.js';
import { Stage, pick, rand, ease } from '../world/acts/stage.js';
import { at, faceplant, coinsPop, launch } from '../world/acts/common.js';
import { heroSheet } from '../world/actors.js';
import { jobBody, jobFace, jobVariant } from '../art.js';
import { colorSolid, FACTION, LOCATIONS, JOBS, STATS } from '../data.js';
import { icon, clean } from './icons.js';
import { Talk } from './talk.js';
import { runOpening } from './opening.js';

const TOPS = ['dragon', 'goblin', 'elf', 'kingdom'];
const topOf = e => TOPS.slice().sort((a, b) => e.factions[b] - e.factions[a])[0]; // 跟 engine.js 的 makeEnding 一樣的排法
// 每個勢力：地點、派誰來講話、贏的時候說什麼（huge：勢力太大，下一個麻煩就是他們）、輸的時候說什麼
const REP = {
  dragon: { loc: 'nest', mon: 'babydragon', name: '幼龍（附翻譯）', s: 1.15, win: '吼。（翻譯：魔王欠我們的金幣，現在換你們還。）', huge: '吼。（翻譯：從今天起，天空是我們的。飛鳥要買票。）', lose: '吼。（翻譯：魔王？我們打了個噴嚏，他就投降了。）' },
  goblin: { loc: 'market', mon: 'goblin1', name: '哥布林', s: 1, win: '恭喜恭喜！勝利紀念品，一個三金幣。本人簽名另外算。', huge: '恭喜恭喜！從今天起，全世界都是我們的分店。', lose: '魔王？他跟我們借錢不還，現在在這裡打工抵債。' },
  elf: { loc: 'forest', npc: 'elf', name: '精靈', s: 1, win: '森林會記得你們的名字。……是哪幾個笨蛋，我們也都記得。', huge: '以後全世界晚上九點睡覺。這是森林的規定。', lose: '魔王？他在森林裡迷路三天，自己哭著出來投降了。' },
  kingdom: { loc: 'capital', npc: 'officer', name: '王國收稅官', s: 1, win: '國王要發獎金給各位。這是明細，扣完稅還剩一枚。', huge: '以後全世界都要繳稅。恭喜各位，你們是第一批。', lose: '魔王？他從來沒有報稅，已經被我們抓起來了。' },
};
const sweepLine = { dragon: '金幣要照大小排……好，我排……', goblin: '歡迎光臨……魔王推薦，今日特價……', elf: '落葉掃不完……這裡為什麼全部都是樹……', kingdom: '掃這裡就好了嗎？……是，那邊也要掃……' };

// 最誇張的事（跟 engine.js 的 feats 對應，用稱號開頭認）
const FEATS = [
  ['pulled', '被全隊拖下水的', n => `被拉進別人的事件 ${n} 次。現在只要聽到「一起來」，就先抱住柱子。`, n => `被拉進別人的事件 ${n} 次。朋友很多，看醫生的次數也很多。`],
  ['bigF', '一路搞砸的', n => `大失敗 ${n} 次，每次都還活著。專家說，這也算一種本事。`, n => `大失敗 ${n} 次。後來大家出門前都先來問要走哪邊，再走另一邊。`],
  ['bigS', '傳說中的', n => `大成功 ${n} 次。之後每講一次，次數就多一次。`, n => `大成功 ${n} 次。骰子到現在還裱框掛在牆上。`],
  ['ko', '最常昏倒的', n => `昏倒 ${n} 次，對各地的地板都很熟。最推薦新手村的。`, n => `昏倒 ${n} 次。後來出門都自己帶枕頭。`],
  ['potions', '藥罐子', n => `喝了 ${n} 瓶藥水。到現在，打嗝還會發光。`, n => `喝了 ${n} 瓶藥水。空瓶子排起來，可以繞村子一圈。`],
  ['earned', '很會賺錢的', n => `一共賺了 ${n} 金幣。錢後來去哪裡了，本人也很想知道。`, n => `一共賺了 ${n} 金幣。全部借給了隊友，到現在還沒有人還。`],
  ['shops', '購物狂', n => `逛街買了 ${n} 次東西。商店老闆因此蓋了一間新房子。`, n => `逛街買了 ${n} 次東西。老闆每年都會寄生日卡片來。`],
  ['smoke', '最會落跑的', n => `丟煙霧彈溜走 ${n} 次。連領獎那天，也差一點溜走。`, n => `丟煙霧彈溜走 ${n} 次。合照裡都只有一團煙。`],
  ['mpUse', '魔力用光光的', n => `花魔力重丟 ${n} 次。骰子現在一看到人，就自己翻面。`, n => `花魔力重丟 ${n} 次。現在連吃什麼，都要重選三遍。`],
];
const PLAIN = '一路上都很平凡。平凡到大家要先數一次人數，才想起來還有這一位。';
// 最高的能力：後來去做什麼
const LATER = { // 兩句輪流用：同一隊有人最高的能力一樣時，不會講一樣的話
  str: ['後來開了搬家公司，招牌寫著「門打不開，就連門一起搬」。', '後來去市集做手工麵。麵很有嚼勁，桌子已經換了三張。'],
  end: ['後來去守城門。敵人打到累了，就自己回家了。', '後來幫人試喝新口味的藥水。到現在都還沒有事。'],
  int: ['後來回村裡教書，第一課是「怎麼聽出魔王唸錯字」。', '後來寫了一本《勇者入門》，第一章叫「先不要報名」。'],
  spi: ['後來開了一間茶館，專門聽人抱怨，從來沒有生氣過。', '後來每天在院子裡掃落葉。葉子一直掉，一點都不急。'],
  agi: ['後來去送信，又快又準。缺點是還沒敲門就走了。', '後來去追那隻兔子。到現在還在追。'],
  dex: ['後來幫全村修鎖，連本來沒壞的也修好了。', '後來做木頭玩具，小孩都很喜歡。骰子做得特別公平。'],
};
// 每件事的小動作：a 是主角，o 是其他人
const SHOW = {
  async pulled(S, h, o) { const p = o.slice(0, 2); if (!p.length) { S.bubble(h.a, 'q', 1.4); await S.go(h.a, 1.5, .4, { v: 3 }); return; } await Promise.all(p.map((q, i) => S.go(q.a, h.a.root.position.x + (i ? -.85 : .85), .3, { v: 6 }))); p.forEach((q, i) => q.a.face(i ? 'left' : 'right').play('pull', { loop: true })); h.a.play('panic', { loop: true }); S.bubble(h.a, 'sweat', 1.4); const x0 = h.a.root.position.x; await S.tween(1.5, k => { const d = Math.sin(k * 14) * .16 + k * .8; h.a.root.position.x = x0 + d; p.forEach((q, i) => { q.a.root.position.x = x0 + d + (i ? -.85 : .85); }); }); h.a.play('kneel'); S.fx.burst(at(h.a, 1), 'sweat', 3); },
  async bigF(S, h) { await S.go(h.a, .1, .45, { v: 5 }); await faceplant(S, h, { dx: .5 }); await S.wait(.9); h.dz?.(); h.a.face('down').play('idle'); S.bubble(h.a, 'sweat', 1); await S.wait(.4); h.a.play('cheer'); },
  async bigS(S, h, o) { h.a.face('down').play('cheer'); S.sfx('great'); S.fx.beam(at(h.a), 1.7, 7, '#ffe08a', { dur: 1 }); S.fx.ring(at(h.a), 3.4, '#ffd860'); S.fx.burst(at(h.a, 1), 'star', 20); await S.hop(h.a, .4, .34, 3); o.forEach((q, i) => S.wait(i * .1).then(() => S.bubble(q.a, 'dots', 1.2))); },
  async ko(S, h) { S.bubble(h.a, 'dots', .7); await S.wait(.7); h.a.play('down', { hold: true }); S.sfx('faint'); S.shake(.12); S.fx.burst(at(h.a), 'dust', 8); const off = S.dizzy(h.a, 3); await S.wait(1.6); void off; },
  async potions(S, h) { const L = ['pot_gold', 'pot_violet', 'pot_gold', 'pot_violet'].map((n, i) => { const q = S.prop(n, h.a.root.position.x - 1.1 + i * .62 + (i > 1 ? .35 : 0), 0, .85); return q; }); h.a.face('down').play('happy'); for (const q of L.slice(0, 3)) { S.sfx('potion'); await S.arc(q, h.a.root.position.x, .55, { h: .8, d: .28, y: .8, anim: null }); S.drop(q); S.fx.burst(at(h.a, .9), 'star', 5, { col: ['#a0ff9a', '#e0b0ff', '#ffe08a'] }); } S.fx.glow(at(h.a, .9), 2.2, '#a0ff9a', { dur: 1.2 }); S.bubble(h.a, 'note', 1.4); await S.hop(h.a, .16, .22, 4); },
  async earned(S, h) { h.a.face('down').play('cheer'); const p = at(h.a, 2.6); for (let i = 0; i < 3; i++) { coinsPop(S, { ...p, x: p.x + rand(-.5, .5) }, 12); await S.wait(.3); } S.prop('coins_m', h.a.root.position.x - .95, 0, .5); S.prop('coins_m', h.a.root.position.x + 1, 0, .35); S.bubble(h.a, 'heart', 1.2); await S.wait(.7); h.a.play('think'); S.bubble(h.a, 'q', 1.3); },
  async shops(S, h) { const x = h.a.root.position.x; h.a.root.position.x = x - 3.4; const L = ['box', 'barrel', 'box'].map(n => S.prop(n, 0, 0, 0)); let y = h.a.height + .02; L.forEach((q, i) => { const k = [.8, .62, .52][i]; q.sx = q.sy = k; S.carry(h.a, q, { up: y - h.a.height, dx: (i - 1) * .06 }); y += q.height * k * .92; }); S.bubble(h.a, 'sweat', 1.4); await S.go(h.a, x, .45, { v: 2.1, anim: 'walk' }); await S.shakeA(h.a, .05, .6); h.a.face('down').play('happy'); },
  async smoke(S, h) { S.sfx('smoke'); const x = h.a.root.position.x; S.fx.burst(at(h.a, .6), 'smoke', 18, { size: 1.5 }); await S.wait(.12); h.a.opacity = 0; await S.wait(.9); h.a.root.position.x = x - 2.6; S.fx.burst({ x: x - 2.6, y: .6, z: .4 }, 'smoke', 12, { size: 1.2 }); h.a.opacity = 1; h.a.face('left').play('run', { loop: true, speed: .8 }); await S.go(h.a, x - 3.6, .4, { v: 2.4 }); S.bubble(h.a, 'ex', .9); h.a.face('right').play('shock'); await S.wait(.7); await S.go(h.a, x - .4, .4, { v: 2.4, anim: 'walk' }); h.a.face('down'); },
  async mpUse(S, h) { h.a.play('cast', { hold: true }); S.sfx('charge'); const c = S.fx.circle(at(h.a), 2.4, '#8a70ff', { loop: true }); S.fx.burst(at(h.a), 'up', 16, { col: ['#a090ff', '#e0d8ff'] }); await S.wait(.9); c.stop(); S.sfx('smoke'); S.fx.burst(at(h.a, 1.3, .3), 'smoke', 5, { size: .5 }); h.a.play('sad'); S.bubble(h.a, 'dots', 1.4); await S.wait(.7); },
  async plain(S, h, o) { h.a.face('down').play('idle'); S.bubble(h.a, 'dots', 1.8); const r = S.mon('rabbit', 6, .95, 'left'); for (let i = 0; i < 8 && !r.dead; i++) await S.arc(r, 6 - (i + 1) * 1.6, .95, { h: .45, d: .24, anim: 'run' }); if (!r.dead) S.drop(r); void o; },
};

// ---------- 共用 ----------
const MOODS = {
  end_day: { sunI: 6, sun: '#ffeac0', sunDir: [-.5, .8, .6], skyI: 1.5, sky: '#b4ccff', exp: 1.18, lamp: .5, skyTop: '#5c9ae0', skyMid: '#b8d8f0', skyLow: '#fff0c4', hazeC: '#b4c8e0', bloom: .66 },
  end_dusk: { sun: '#ffab5e', sunI: 3.9, sunDir: [-.84, .42, .34], sky: '#9a92e0', ground: '#6a4660', skyI: 1.15, hazeC: '#9488c4', hazeSun: '#ffb487', skyTop: '#4a5cae', skyMid: '#c994b4', skyLow: '#ffc48e', skySun: '#ffb870', lamp: 1.5, bloom: .66 },
};
const team = (F, g) => g.players.slice().sort((a, b) => (b.pid === F.v.s.myPid) - (a.pid === F.v.s.myPid)).map((p, i) => ({ ...F.look(p), p, i, img: jobBody(p.job, jobVariant(g.players, p.pid)) }));
export const endSheets = g => [...new Set(['prop', 'boss', 'rabbit', 'elder', 'granny', 'kid1', 'villager1', REP[topOf(g.ending)].npc || REP[topOf(g.ending)].mon])];
export const endingLoc = g => ({ victory: 'village', draw: 'final', defeat: REP[topOf(g.ending)].loc })[g.ending.world.key] || 'village';
const HOME = (i, n) => ({ x: (n < 3 ? -.9 : -.5) - i * .98, z: i % 2 ? .5 : -.08 });
function stage(F, g, mark) {
  const W = F.w; Object.assign(W.moods, MOODS); const S = new Stage(W, F.v.board, mark), T = team(F, g); S.atEnd(() => {});
  S.H = S.heroes = T.map(h => ({ ...h, home: HOME(h.i, T.length) })); for (const h of S.H) h.a = S.add(S.hero(h), h.home.x, 0, h.home.z, 'right');
  S.every(2.2, 4, () => { const h = pick(S.H); if (h.a.anim === 'idle') S.hop(h.a, .05, .2, 1); }); S.baseZoom = .84; S.cam({ x: .4, zoom: .96 }, 2); return S;
}
const all = (S, f) => Promise.all(S.H.map((h, i) => f(h, i)));
function rep(S, top, x, z) { const r = REP[top], a = r.npc ? S.npc(r.npc, x, z, 'left') : S.mon(r.mon, x, z, 'left'); a.root.scale.setScalar(r.s); a.who = { name: r.name, npc: r.npc || r.mon }; return a; }
const confetti = S => { S.fx.burst({ x: 0, y: 3, z: -.3 }, 'petal', 30); S.fx.burst({ x: -2.6, y: 2.6, z: -.3 }, 'petal', 18); S.fx.burst({ x: 2.6, y: 2.6, z: -.3 }, 'petal', 18); };

// ---------- 世界的結局：回傳幾幕，每一幕 { loc, make(F,g) → { S, beats } } ----------
const E = { name: '村長', npc: 'elder' }, K = { name: '村裡的小孩', npc: 'kid1' }, G = { name: '隔壁阿婆', npc: 'granny' }, BO = { name: '魔王', npc: 'boss' };
function village(S) { S.elder = S.npc('elder', 1.5, .1, 'left'); S.granny = S.npc('granny', 3.5, -.45, 'left'); S.kid = S.npc('kid1', 2.5, .72, 'left'); S.v1 = S.npc('villager1', 2.7, -.95, 'left'); S.crowd = [S.granny, S.kid, S.v1]; S.every(1.5, 2.8, () => { const q = pick(S.crowd); if (!q.dead && q.anim === 'idle') S.hop(q, .08, .2, 2); }); }
const homeTalk = (S, g, first) => {
  const e = g.ending, top = topOf(e), r = REP[top], A = S.H[0], B = S.H[1 % S.H.length], big = e.factions[top] >= FACTION.HI;
  return [
    first,
    { cam: { x: 1.4, zoom: .9 }, say: [{ name: r.name, npc: r.npc || r.mon }, big ? r.huge : r.win], act: async () => { const q = S.rep = rep(S, top, 8, .55); [S.elder, S.kid].forEach((a, i) => S.go(a, [3.2, 4.4][i], [-.35, .7][i], { v: 4 }).then(() => a.face('left'))); await S.go(q, 1.7, .4, { v: 4.4 }); q.play(big ? 'point' : 'talk'); if (big) { S.shake(.14); S.H.forEach(h => S.bubble(h.a, 'sweat', 1.3)); } else S.bubble(q, 'note', 1.2); } },
    { cam: { x: -.4, zoom: .96 }, say: [A, '那個……打魔王有沒有獎品？'], act: async () => { A.a.face('right').play('point'); S.bubble(A.a, 'q', 1.4); } },
    { cam: { x: 1.2, zoom: .9 }, say: [E, '有！你們的隊名，已經刻在石碑上了。這次是用刻的，更改不了。'], act: async () => { S.go(S.rep, 3.9, -.9, { v: 3 }).then(() => S.rep.face('left')); await S.go(S.elder, 1.5, .1, { v: 3.5 }); S.elder.play('cheer'); const t = S.tab = S.prop('tablet', .45, 0, -.55); t.hop = 3; S.sfx('whoosh'); await S.tween(.3, k => { t.hop = 3 * (1 - k * k); }); S.sfx('thud'); S.shake(.2); S.fx.burst({ x: .45, y: .1, z: -.4 }, 'dust', 14); S.bubble(B.a, 'ex', 1); B.a.play('shock'); } },
    { cam: { x: .5, zoom: 1 }, say: [K, '阿公，笨蛋真的可以當勇者耶！'], act: async () => { await S.go(S.kid, .6, .85, { v: 4 }); S.kid.face('left').play('cheer'); confetti(S); S.sfx(['great', 'cheer']); all(S, async (h, i) => { await S.wait(i * .1); h.a.face('down').play('cheer'); await S.hop(h.a, .24, .26, 4); }); S.crowd.forEach((a, i) => S.wait(i * .1).then(() => { a.play('cheer'); S.hop(a, .16, .24, 5); })); } },
  ];
};
function scenes(g) {
  const e = g.ending, top = topOf(e), r = REP[top];
  if (e.world.key === 'victory') return [{ loc: 'village', make: (F) => {
    const S = stage(F, g, 'plaza'); S.world.setMood('end_day', { instant: true }); village(S); S.H.forEach((h, i) => h.a.root.position.set(-9 - i, 0, h.home.z));
    const B = homeTalk(S, g, { cam: { x: 0, zoom: 1 }, say: [null, '魔王一路哭著跑掉，連寶座都沒有拿。\n太陽又出來了，世界和平了（暫時）。'], act: async () => {
      const b = S.mon('boss', -7.5, -.75, 'right'); b.root.scale.setScalar(1.45); S.sfx('run'); b.play('panic', { loop: true }); S.every(.3, .5, () => { if (!b.dead) S.fx.burst(at(b, 1.9), 'sweat', 2); }); S.crowd.concat(S.elder).forEach((a, i) => S.wait(.8 + i * .08).then(() => { a.play('shock'); S.bubble(a, 'ex', .9); }));
      S.wait(.5).then(() => all(S, async (h, i) => { await S.wait(i * .12); await S.go(h.a, h.home.x, h.home.z, { v: 5 }); h.a.face('right').play('cheer'); })); await S.go(b, 9, -.75, { v: 6.4, anim: 'panic', end: null }); S.drop(b); [S.elder, ...S.crowd].forEach(a => a.play('idle')); S.sfx('cheer'); confetti(S); await S.wait(.3);
    } }); B.splice(1, 0, { cam: { x: 1.2, zoom: .9 }, say: [E, '你們真的打贏了？糟糕，慶功宴我沒有準備，因為沒想到會用到。'], act: async () => { S.elder.face('left').play('shock'); S.bubble(S.elder, 'sweat', 1.4); await S.wait(.8); S.elder.play('bow'); S.granny.play('cheer'); S.bubble(S.granny, 'heart', 1.3); } }); return { S, beats: B };
  } }];
  if (e.world.key === 'draw') return [{ loc: 'final', make: F => {
    const S = stage(F, g, 'battle'); S.world.setMood('castle_battle', { instant: true }); const A = S.H[0], B = S.H[1 % S.H.length]; S.H.forEach((h, i) => { h.a.play(i % 2 ? 'prone' : 'down', { hold: true }); }); const rock = (x, z, k) => { const q = S.prop('rock', x, 0, z); q.sx = q.sy = k; return q; }; [[2.2, -.9, 1.7], [3.4, .3, 1.2], [1.4, .8, .8], [-4.6, -.8, 1.5], [4.6, -.9, 2]].forEach(q => rock(...q));
    S.every(.5, 1.1, () => S.fx.burst({ x: rand(-5, 5), y: 5, z: rand(-1, .6) }, 'dust', 3, { size: .8 }));
    return { S, beats: [
      { cam: { x: 0, zoom: 1 }, say: [null, '過了很久，有人打了一個噴嚏。\n原來大家都只是暈過去而已。'], act: async () => { await S.wait(.7); A.a.play('sit'); S.sfx('pop'); S.bubble(A.a, 'ex', .8); S.fx.burst(at(A.a, .9, .3), 'water', 6, { size: .6 }); await S.wait(.4); await all(S, async (h, i) => { await S.wait(i * .22); h.a.face('right').play('sit'); await S.wait(.5); h.a.play('idle'); }); } },
      { cam: { x: -.4, zoom: .95 }, say: [A, '魔王呢？'], act: async () => { all(S, async (h, i) => { await S.wait(i * .1); h.a.face(i % 2 ? 'left' : 'right'); S.bubble(h.a, 'q', 1.2); await S.wait(.5); h.a.face('right'); }); } },
      { cam: { x: .9, zoom: .92 }, say: [null, '魔王早就跑了，只留下一張紙條：\n「今天算平手，下次再約。城堡也一起送你們。」'], act: async () => { const l = S.prop('letter', 1.7, 0, .2); l.hop = 3.4; await S.tween(1.2, k => { l.hop = 3.4 * (1 - k); l.root.position.x = 1.7 + Math.sin(k * 9) * .5; }); await S.go(B.a, 1, .25, { v: 3 }); B.a.play('kneel'); S.bubble(B.a, 'dots', 1.4); } },
      { cam: { x: 0, zoom: 1 }, say: [B, '……城堡好像正在塌？'], act: async () => { S.sfx('rumble'); S.loop(() => S.shake(.05)); S.shake(.45); for (let i = 0; i < 5; i++) { const q = S.prop('rock', rand(-4.5, 4.5), 0, rand(-.9, .3)); q.sx = q.sy = rand(.8, 1.7); q.hop = 5; S.tween(.45, k => { q.hop = 5 * (1 - k * k); }).then(() => { S.sfx('thud'); S.fx.burst(at(q), 'dust', 12, { size: 1.4 }); }); await S.wait(.16); } S.H.forEach(h => { h.a.play('shock'); S.bubble(h.a, 'ex', .7); }); await S.wait(.5); await all(S, (h, i) => S.wait(i * .08).then(() => S.go(h.a, -9 - i, h.home.z, { v: 7, anim: 'panic' }))); } },
    ] };
  } }, { loc: 'village', make: F => { const S = stage(F, g, 'plaza'); S.world.setMood('end_day', { instant: true }); village(S); S.H.forEach((h, i) => h.a.root.position.set(-9 - i, 0, h.home.z)); return { S, beats: homeTalk(S, g, { cam: { x: 1, zoom: .92 }, say: [E, '平手？那徵勇者的公告先不要撕，明年可能還要用。'], act: async () => { S.elder.face('left').play('think'); await all(S, async (h, i) => { await S.wait(i * .12); await S.go(h.a, h.home.x, h.home.z, { v: 4.4 }); h.a.face('right').play('kneel'); S.fx.burst(at(h.a, 1), 'sweat', 3); await S.wait(.8); h.a.play('idle'); }); } }) }; } }];
  // 輸了：被轟到最強的勢力那裡
  return [{ loc: r.loc, make: F => {
    const S = stage(F, g, 'plaza'), A = S.H[0], R = { name: r.name, npc: r.npc || r.mon }; S.H.forEach((h, i) => { h.a.root.position.set(-7 - i, 5, h.home.z); h.a.opacity = 0; }); const q = S.rep = rep(S, top, 1.7, .25); q.play('idle'); S.boss = S.mon('boss', 3.9, -.5, 'right'); S.boss.root.scale.setScalar(1.3); S.boss.play('sad'); S.crowd = [];
    if (top !== 'dragon') { const bk = S.prop('bucket', 3.05, 0, -.1); bk.sx = bk.sy = 1; } else S.prop('coins_m', 3, 0, -.1);
    return { S, beats: [
      { cam: { x: -.2, zoom: 1 }, say: [null, `全隊被魔王打飛，在天上飛了整整三天，\n最後掉在${LOCATIONS[r.loc].name}。`], act: async () => { S.wait(.5).then(() => { q.play('shock'); S.bubble(q, 'ex', .9); }); await all(S, async (h, i) => { await S.wait(.2 + i * .22); h.a.opacity = 1; S.sfx('slide_down'); await S.arc(h.a, h.home.x - .1, h.home.z, { h: .6, d: .6, spin: 2, anim: 'fly' }); h.a.play(i % 2 ? 'prone' : 'down', { hold: true }); S.sfx('thud'); S.shake(.22); S.fx.burst(at(h.a), 'dust', 12, { size: 1.3 }); h.dz = S.dizzy(h.a, 3); }); } },
      { cam: { x: 1.1, zoom: .92 }, say: [R, r.lose], act: async () => { q.face('left').play('talk'); await S.wait(.5); q.face('right').play('point'); await S.wait(.8); q.face('left'); } },
      { cam: { x: 2.3, zoom: .9 }, say: [BO, sweepLine[top]], act: async () => { const b = S.boss; for (let i = 0; i < 3; i++) { b.face(i % 2 ? 'left' : 'right').play('give'); S.fx.burst(at(b, .1, i % 2 ? -.6 : .6), 'dust', 5); S.sfx('whoosh', { vol: .4 }); await S.wait(.42); } b.play('sad'); S.fx.burst(at(b, 1.7), 'sweat', 3); } },
      { cam: { x: -.4, zoom: .96 }, say: [A, '所以……這樣算我們贏嗎？'], act: async () => { S.actors.slice().filter(a => a.anim === 'b_star').forEach(a => S.drop(a)); await all(S, async (h, i) => { await S.wait(i * .12); h.a.face('right').play('sit'); await S.wait(.4); h.a.play('idle'); }); S.bubble(A.a, 'q', 1.4); A.a.play('point'); } },
      { cam: { x: .8, zoom: .94 }, say: [R, `不算。現在這個世界，歸我們管。`], act: async () => { q.face('left').play(r.npc ? 'point' : 'cheer'); S.shake(.18); S.sfx('awful'); all(S, async (h, i) => { await S.wait(i * .1); h.a.play('sad'); S.bubble(h.a, 'sweat', 1.3); }); } },
    ] };
  } }];
}

// ---------- 每個人的結局 ----------
function peopleBeats(S, g) {
  const e = g.ending, H = S.H, used = {}, back = (h, j) => ({ x: 1.35 + j * .92, z: -.75 + (j % 2) * .35 }); let on = null;
  const row = async (except, d = 0) => Promise.all(H.filter(x => x !== except).map(async (x, j) => { await S.wait(d + j * .05); x.dz?.(); x.dz = null; x.a.bub?.end(); x.a.opacity = 1; const q = back(x, j); await S.go(x.a, q.x, q.z, { v: 5 }); x.a.face('left').play('idle'); }));
  return [{ cam: { x: .2, zoom: 1 }, say: [null, '後來，每個笨蛋都有自己的故事。'], act: async () => { S.world.setMood('end_dusk', { k: 1.2 }); [S.elder, S.rep, S.boss, ...(S.crowd || [])].filter(a => a && !a.dead).forEach((a, i) => { a.bub?.end(); S.go(a, 9 + i * .7, a.root.position.z, { v: 4, anim: 'walk' }).then(() => { a.bub?.end(); if (!a.dead) S.drop(a); }); }); H.forEach(h => h.a.bub?.end()); const t = S.tab; if (t && !t.dead) S.tween(.4, k => { t.opacity = 1 - k; }).then(() => { if (!t.dead) S.drop(t); }); await row(null, .3); } },
    ...H.map(h => { const p = h.p, x = e.personal.find(q => q.pid === h.pid), f = FEATS.find(q => x.title.startsWith(q[1])), top = STATS.slice().sort((a, b) => p.stats[b] - p.stats[a])[0], nf = f && (used[f[0]] = (used[f[0]] ?? -1) + 1) % 2, late = LATER[top][(used[top] = (used[top] ?? -1) + 1) % 2];
      return { cam: { x: -.5, zoom: .9 }, say: [{ name: `${p.name}　${x.title}`, img: h.img, color: h.color }, `${f ? f[2 + nf](p.c[f[0]] || 0) : PLAIN}\n${late}`], act: async () => { on = h; for (const q of S.trash || []) if (!q.dead) S.drop(q); const n0 = S.actors.length; row(h); h.dz?.(); h.a.opacity = 1; await S.go(h.a, -.9, .45, { v: 5 }); h.a.face('down').play('idle'); await S.wait(.15); await (SHOW[f?.[0]] || SHOW.plain)(S, h, H.filter(q => q !== h)); S.trash = S.actors.slice(n0).filter(q => !H.some(z => z.a === q)); if (h.a.anim === 'idle') h.a.face('down').play('happy'); } }; }),
    { cam: { x: 0, zoom: 1 }, say: [null, '下一次有人貼出徵勇者的公告，\n他們應該還是會第一個跑來報名。'], act: async () => { for (const q of S.trash || []) if (!q.dead) S.drop(q); void on; await all(S, async (h, i) => { h.dz?.(); h.a.opacity = 1; h.a.bub?.end(); await S.go(h.a, (i - (H.length - 1) / 2) * 1.3, i % 2 ? .05 : .5, { v: 5 }); h.a.face('down').play('cheer'); await S.hop(h.a, .22, .26, 3); }); confetti(S); S.sfx('cheer'); } }];
}

// ---------- 片尾 ----------
const line = (t, ...x) => `<div class="cr"><b>${t}</b>${x.map(y => `<p>${y}</p>`).join('')}</div>`;
function pages(S, g) {
  const sum = k => g.players.reduce((a, p) => a + (p.c?.[k] || 0), 0), H = S.H, W = S.world, LX = 0; // 名單在右半邊，人都在左半邊演
  const lineup = (d = 0) => all(S, async (h, i) => { await S.wait(d + i * .12); await S.go(h.a, LX + (i - (H.length - 1) / 2) * 1.12, i % 2 ? -.1 : .45, { v: 4 }); h.a.face('down').play('cheer'); await S.hop(h.a, .18, .24, 2); h.a.play('happy'); });
  const parade = async (list, d = .55) => Promise.all(list.map(async ([id, mon, s = 1], i) => { await S.wait(i * d); const a = mon ? S.mon(id, -8, .1 + (i % 2) * .45, 'right') : S.npc(id, -8, .1 + (i % 2) * .45, 'right'); a.root.scale.setScalar(s); await S.go(a, LX - 2.2 + i * (4.6 / Math.max(1, list.length - 1)), .1 + (i % 2) * .45, { v: 4.2, anim: 'walk' }); a.face('down').play(id === 'boss' ? 'angry' : 'cheer', { loop: true }); (S.guests ||= []).push(a); }));
  const clear = () => { const L = S.guests || []; S.guests = []; L.forEach((a, i) => S.wait(i * .06).then(() => S.go(a, 10, a.root.position.z, { v: 7, anim: 'run' })).then(() => { if (!a.dead) S.drop(a); })); };
  const aside = () => all(S, (h, i) => S.wait(i * .06).then(() => S.go(h.a, -9 - i, h.home.z, { v: 6 })));
  return [
    { html: `<h1>笨蛋冒險團</h1><p class="cr-s">一群笨蛋，一起去打魔王</p><p class="cr-by"><b>遊戲設計</b>PP</p><h3>勇者</h3><div class="cr-h">${H.map(h => `<div><img src="${jobFace(h.job, jobVariant(g.players, h.pid))}" alt=""><span><b>${esc(h.name)}</b>${esc(JOBS[h.job]?.name || '')}</span></div>`).join('')}</div>`, act: () => lineup() },
    { html: `<h2>登場人物</h2>${line('新手村', '村長、隔壁阿婆、村裡的小孩')}${line('路上遇到的', '哥布林、精靈、收稅官、幼龍')}${line('反派', '魔王（本人對名單的順序很不滿意）')}${line('從頭到尾都在', '兔子')}`, sheets: ['elder', 'granny', 'kid1', 'goblin1', 'boss'], act: async () => { aside(); await S.wait(.4); await parade([['elder'], ['granny'], ['kid1'], ['goblin1', 1], ['boss', 1, 1.25]]); } },
    { html: `<h2>美術</h2>${line('角色與怪物立繪', '為本作設計，以 AI 繪圖工具（ChatGPT）繪製')}${line('會動的人物、場景、特效', '本遊戲用程式繪製')}${line('圖示　game-icons.net（CC BY 3.0）', 'Lorc、Delapouite、Skoll、sbed、DarkZaitzev、Caro Asercion、Guard13007')}${line('道具小圖（CC0）', 'Dungeon Crawl Stone Soup 美術團隊')}`, act: async () => { clear(); await S.wait(.5); await lineup(); H.forEach((h, i) => S.wait(i * .3).then(() => { h.a.play('cast', { hold: true }); S.fx.circle(at(h.a), 1.7, h.color, { dur: 1.6 }); S.fx.burst(at(h.a, 1.4), 'petal', 12, { col: [h.color, '#fff4dc'] }); })); } },
    { html: `<h2>音樂與音效</h2>${line('作曲、編曲、混音、音效', '本遊戲原創，用程式製作')}${line('樂器錄音（CC0）', 'VSCO 2 CE：Sam Gossner、Simon Dalzell、Elan Hickler', 'VCSL：Sam Gossner 與社群')}${line('樂器音色（MIT）', 'FluidR3：Frank Wen、Michael Cowgill', 'MuseScore General：S. Christian Collins')}`, act: async () => { all(S, async (h, i) => { h.a.face('down').play('sing', { loop: true }); await S.wait(i * .15); S.every(.7, 1.1, () => { if (h.a.anim === 'sing') S.bubble(h.a, 'note', .8); }); }); } },
    { html: `<h2>字型與程式</h2>${line('字型（SIL Open Font License 1.1）', 'Noto Serif TC、Noto Sans TC　Google／Adobe')}${line('程式（MIT）', 'three.js、PeerJS')}${line('備用的像素版小人', 'LPC 角色圖層的作者們、Battle for Wesnoth 美術貢獻者')}${line('每一項的完整出處', '寫在標題畫面和選單的「素材出處」')}`, act: async () => { const h = H[H.length - 1]; H.forEach(q => { q.a.bub?.end(); q.a.face('down').play('happy'); }); const x = h.a.root.position.x, r = S.mon('rabbit', -8, .95, 'right'); h.a.play('think'); for (let i = 0; i < 4 && !r.dead; i++) await S.arc(r, -8 + (x + .9 + 8) * (i + 1) / 4, .95, { h: .6, d: .26, anim: 'run' }); r.face('left').play('tongue'); h.a.play('shock'); S.bubble(h.a, 'ex', 1); S.rab = r; } },
    { html: `<h2>這趟旅程</h2><div class="cr-n">${[['走過的站', g.stopsDone ?? g.stopNo], ['大成功', sum('bigS')], ['大失敗', sum('bigF')], ['昏倒', sum('ko')], ['喝掉的藥水', sum('potions')], ['賺到的金幣', sum('earned')]].map(([k, n]) => `<div><b>${n}</b>${k}</div>`).join('')}</div>`, act: async () => { const r = S.rab; if (r && !r.dead) { S.go(r, 9, .95, { v: 6 }).then(() => { if (!r.dead) S.drop(r); }); } W.setMood('end_dusk', { k: 1 }); await all(S, async (h, i) => { await S.wait(i * .14); h.a.face('right').play('walk', { loop: true }); }); S.loop(dt => { if (S.walkOn) H.forEach(h => { h.a.root.position.x += dt * .25 * Math.sin(S.t * .5); }); }); H.forEach((h, i) => S.every(.45, .7, () => { if (h.a.anim === 'walk') S.fx.burst(at(h.a), 'dust', 1, { size: .7 }); void i; })); } },
    { last: true, html: `<div class="cr-end"><p>謝謝你玩到最後。</p><p>也謝謝每一顆骰子，雖然有幾顆不太想謝。</p><div class="cr-fin">完</div></div>`, act: async (el) => {
      await all(S, async h => { h.a.face('down').play('bow'); }); const f = el.querySelector('.cr-fin'); await S.wait(1.1); const r = S.mon('rabbit', 5.6, .8, 'left'); S.sfx('pop'); H.forEach(h => h.a.play('happy'));
      f?.classList.add('gone'); r.play('carry', { loop: true }); S.fx.burst({ x: 3.6, y: 1.4, z: .6 }, 'star', 8); for (let i = 0; i < 6 && !r.dead; i++) await S.arc(r, 5.6 - (i + 1) * 1.7, .9, { h: .55, d: .27, anim: 'run' }); H.forEach(h => { h.a.face('left').play('point'); S.bubble(h.a, 'ex', 1); }); await S.wait(.6); all(S, (h, i) => S.wait(i * .1).then(() => S.go(h.a, -9 - i, h.home.z, { v: 5.4 }))); } },
  ];
}
class Credits {
  constructor(root) {
    this.dead = false; this.el = h(`<div class="flow cred hit"><div class="bar-t"></div><div class="bar-b"></div><div class="cred-p pan"><div class="cred-b"></div><div class="cred-f"><span></span><button type="button" class="btn go" data-next="1"></button></div></div><button type="button" class="btn dlg-skip" data-skip="1">跳過片尾${icon('next')}</button></div>`); root.append(this.el);
    this.el.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('[data-skip]')) { play('click'); this.end('skip'); } else if (e.target.closest('[data-next]')) this.next(); });
  }
  show(p, i, n) { const b = this.el.querySelector('.cred-b'); b.innerHTML = p.html; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); this.el.querySelector('.cred-f span').textContent = `${i + 1} / ${n}`; this.el.querySelector('[data-next]').textContent = p.last ? '看這局的結果' : '下一頁'; return new Promise(r => { this.res = r; }); }
  next() { if (this.dead || !this.res) return; play('click'); const r = this.res; this.res = null; r('next'); }
  end(k) { if (this.dead) return; this.dead = true; const r = this.res; this.res = null; r?.(k); }
  key_(e) { if (this.dead) return false; if (e.key === 'Escape') { this.end('skip'); return true; } if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { this.next(); return true; } return false; }
  remove() { this.end('skip'); this.el.classList.add('off'); setTimeout(() => this.el.remove(), 260); }
}

// ---------- 從頭演到尾 ----------
export const firstScene = (F, g) => { const L = F.endList = scenes(g); return L[0].make(F, g); };
export async function playEnding(F, g, first) {
  const gone = () => F.dead || F.goal !== 'fin'; const t0 = performance.now(); const dim = () => F.running || (F.w || F.v.w).post?.fin.uniforms.uFade.value > .35; while (dim() && !F.dead && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 60)); if (gone()) return; // 等黑幕掀開才開始說
  let o = first, talk = F.talk = new Talk(F.v.root, { skipLabel: '跳過結局' });
  for (let i = 0; i < F.endList.length; i++) {
    if (i) { talk.hide(); await F.swap(F.endList[i].loc, () => (o = F.endList[i].make(F, g)).S); if (gone()) return; }
    await runOpening(o, talk); if (gone()) return; if (talk.dead) break;
  }
  if (!talk.dead) { await runOpening({ S: F.S, beats: peopleBeats(F.S, g) }, talk); if (gone()) return; }
  talk.remove(); F.talk = null;
  // 片尾一律在新手村的傍晚
  let S; await F.swap('village', () => { S = stage(F, g, 'plaza'); S.world.setMood('end_dusk', { instant: true }); S.H.forEach((h, i) => h.a.root.position.set(-9 - i, 0, h.home.z)); S.cam({ x: .5, zoom: 1.04 }, 2); return S; }, { top: 36, bottom: 36, right: 600 }); if (gone()) return;
  const C = F.cred = new Credits(F.v.root), P = pages(S, g);
  for (let i = 0; i < P.length && !C.dead; i++) { const w = C.show(P[i], i, P.length); let done = false; const act = Promise.resolve(P[i].act?.(C.el)).catch(e => console.error('片尾演出出錯', e)).then(() => { done = true; }); await w; if (gone()) return; if (!done && !S.dead) { S.setSkip(true); await Promise.race([act, new Promise(r => setTimeout(r, 500))]); S.setSkip(false); } }
  C.remove(); F.cred = null; void ease; void heroSheet; void launch; void clean; void G;
}
