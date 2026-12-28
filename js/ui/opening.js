// 開場的小短劇：在新手村廣場，隊伍來報名當勇者。台詞在 script()，每一句可以帶一段演出。
// 台詞會照職業換；人數、名字、顏色都用這一局真正的隊伍。
import { Stage, pick, rand } from '../world/acts/stage.js';
import { at, faceplant, coinsTo, vanish } from '../world/acts/common.js';
import { heroSheet } from '../world/actors.js';
import { Kit } from '../world/place-kit.js';
import * as B from '../world/place-build.js';
import * as THREE from 'three';
import { jobBody, jobVariant } from '../art.js';
import { colorSolid } from '../data.js';

const CN = ['零', '一', '兩', '三', '四', '五', '六'];
// 第一個人自我介紹
const HELLO = {
  warrior: '我們來報名！我力氣很大，路上的門我都用推的。上面寫「拉」的也是。',
  knight: '我們來報名！我是騎士。馬的部分，還在存錢。',
  mage: '我們來報名！我是法師，專長是火。上次廚房那件事，已經和解了。',
  monk: '我們來報名。我會治療，也會安慰。治不好的時候就安慰。',
  ranger: '我們來報名！我是遊俠，視力二點零。剛剛絆倒，是因為在看遠方。',
  rogue: '我們來報名！我是盜賊，已經從良了。喏，這是您的錢包，還您。',
};
// 隊友補一句
const ALSO = {
  warrior: '我負責搬行李。大家的都可以，我不挑。', knight: '我負責站最前面。通常是別人往後退，我就在最前面了。', mage: '我負責發光。晚上很方便，躲起來的時候比較不方便。',
  monk: '我負責說「沒關係」。這幾天已經說了很多次。', ranger: '我負責帶路。最後通常都會到。', rogue: '我負責開門。門是誰家的，先不要問。',
};
// 自我介紹時的小動作
const SHOW = {
  async warrior(S, h) { h.a.play('attack', { speed: 1.3 }); await S.wait(.22); S.shake(.12); S.fx.burst({ x: .75, y: .5, z: .3 }, 'dust', 8); S.hop(S.desk, .16, .2, 2); S.hop(S.book, .3, .3); S.elder.play('shock'); await S.wait(.5); S.elder.play('idle'); },
  async knight(S, h) { h.a.play('guard'); S.fx.ring(at(h.a), 1.8, '#6ab8ff'); await S.wait(.5); S.bubble(h.a, 'sweat', 1); },
  async mage(S, h) { h.a.play('cast', { hold: true }); S.fx.circle(at(h.a), 2, '#a070ff', { dur: .9 }); await S.wait(.4); S.fx.hit({ x: .75, y: 1.1, z: .3 }, 1.6, '#ff8a2a', { n: 18 }); S.elder.play('shock'); S.bubble(S.elder, 'sweat', 1); await S.wait(.5); h.a.play('idle'); S.elder.play('idle'); },
  async monk(S, h) { h.a.play('cast', { hold: true }); S.fx.beam(at(S.elder), 1.5, 6, '#ffe08a', { dur: .8 }); S.fx.burst(at(S.elder, .4), 'star', 10); await S.wait(.7); S.bubble(S.elder, 'heart', 1); S.elder.play('happy', { loop: false }); h.a.play('idle'); },
  async ranger(S, h) { h.a.play('point'); await S.wait(.4); S.bubble(h.a, 'sweat', 1.1); },
  async rogue(S, h) { S.sfx('coin'); const w = S.prop('wallet', h.a.root.position.x, 1, .2); w.noShadow = true; await S.arc(w, 1.55, .2, { h: .8, d: .5, y: .8, anim: null }); S.elder.play('shock'); S.bubble(S.elder, 'ex', .9); S.drop(w); coinsTo(S, { x: 1.4, y: .9, z: .2 }, { a: S.elder }, 3); await S.wait(.5); S.elder.play('idle'); },
};

function script(S, H) {
  const n = H.length, A = H[0], B = H[1 % n], C = H[2 % n], D = H[3 % n], E = { name: '村長', npc: 'elder' }, K = { name: '村裡的小孩', npc: 'kid1' }, G = { name: '隔壁阿婆', npc: 'granny' };
  const all = f => Promise.all(H.map((h, i) => f(h, i))), face = d => H.forEach(h => h.a.face(d).play('idle')), crowd = [S.granny, S.v1, S.kid];
  return [
    { cam: { x: 1.15, zoom: .82 }, say: [null, '「誠徵勇者。包吃住，勞健保洽談中。」\n這張公告，在新手村貼了三個月。'], act: async () => { S.bubble(S.elder, 'dots', 0); } },
    { say: [E, '報名今天截止。目前收到帳單一張、傳單兩張，還有隔壁阿婆的買菜清單。'], act: async () => { S.elder.bub?.end(); S.elder.play('sad'); S.fx.burst({ x: .9, y: .9, z: .3 }, 'petal', 4, { spread: .2, col: '#fff4dc' }); await S.wait(.7); S.granny.play('cheer', { loop: false }); S.bubble(S.granny, 'note', 1); } },
    // 隊伍衝進來，最後一個跌倒
    { cam: { x: -.75, zoom: 1 }, say: [A, HELLO[A.job]], act: async () => {
      S.sfx('turn'); S.bubble(S.elder, 'ex', 1); S.elder.play('shock');
      await all(async (h, i) => { h.a.root.position.set(-6 - i * .75, 0, h.home.z); await S.wait(i * .1); if (i === n - 1 && n > 1) { await S.go(h.a, h.home.x - .7, h.home.z, { v: 5 }); await faceplant(S, h, { dx: .5 }); await S.wait(.9); h.dz?.(); h.a.play('idle'); h.a.face('right'); S.bubble(h.a, 'sweat', 1); await S.go(h.a, h.home.x, h.home.z, { v: 3 }); } else await S.go(h.a, h.home.x, h.home.z, { v: 5 }); h.a.face('right'); if (i === 0) { S.elder.play('idle'); SHOW[h.job]?.(S, h); } });
    } },
    ...(n > 1 ? [{ say: [B, ALSO[B.job]], act: async () => { face('right'); await S.go(B.a, B.home.x + .2, B.home.z + .1, { v: 3, anim: 'walk' }); B.a.play('point'); await S.wait(.5); S.bubble(S.elder, 'dots', 1.2); } }] : []),
    { cam: { x: 1.1, zoom: .84 }, say: [E, `${CN[n] || n}個都要報名？太好了。名額剛好……不限，因為沒有別人來。`], act: async () => { face('right'); S.elder.face('down').play('cheer'); S.fx.burst(at(S.elder, 1.2), 'star', 10); await S.wait(.8); S.elder.face('left').play('sad'); } },
    // 天色變了
    { cam: { x: 0, zoom: 1, y: .2 }, say: [null, '遠方轟隆一聲。天色暗下來，連風都停了一下。'], act: async () => { S.world.setMood('omen', { k: 3 }); S.shake(.35); S.sfx('awful'); S.flash('#b080ff', .35); [...H.map(h => h.a), ...crowd].forEach((a, i) => { S.wait(i * .05).then(() => { a.play('shock'); S.bubble(a, 'ex', 1); }); }); await S.wait(.9); S.shake(.18); } },
    { say: [E, '是魔王軍，每天都在變多。再這樣下去，太陽會不見，路會斷掉……菜價還會漲。'], act: async () => { H.forEach(h => h.a.face('right').play('idle')); S.elder.face('left').play('point'); await S.wait(1.5); [S.granny, S.v1].forEach((a, i) => { a.play('panic'); S.bubble(a, 'sweat', 0); S.hop(a, .16, .16, 6); a.S0 = i; }); } },
    { cam: { x: .9, zoom: .84 }, say: [G, '菜價？這個怎麼不早說！你們快點出發！'], act: async () => { S.world.setMood('plaza', { k: 1.4 }); await S.go(S.granny, 2.8, .5, { v: 4 }); S.granny.bub?.end(); S.granny.face('left').play('point'); S.bubble(S.granny, 'anger', 1.4); S.v1.bub?.end(); S.v1.play('idle'); } },
    { cam: { x: -.75, zoom: .98 }, say: [C, '那……魔王住在哪裡？'], act: async () => { S.bubble(C.a, 'q', 1.6); C.a.face('right').play('point'); await S.go(S.granny, 3.35, -.3, { v: 2, anim: 'walk' }); S.granny.face('left'); } },
    { say: [E, '不知道。你們一站一站走，沿路聽傳聞，再投票決定下一站。走得夠久，他自己會出現。'], act: async () => { S.elder.face('left').play('give'); await S.wait(.5); all(async (h, i) => { await S.wait(i * .15); S.bubble(h.a, 'dots', 1.3); }); } },
    { say: [n > 3 ? D : A, '票數一樣怎麼辦？'], act: async () => { const h = n > 3 ? D : A; S.bubble(h.a, 'q', 1.4); await S.hop(h.a, .1, .2, 2); } },
    { cam: { x: 1.1, zoom: .84 }, say: [E, '抽籤。我這個村長，當年也是抽到的。'], act: async () => { S.elder.face('down').play('kneel'); await S.wait(.3); S.elder.play('happy', { loop: false }); } },
    // 兔子
    { cam: { x: -.2, zoom: .98 }, say: [null, '一隻兔子從桌子底下冒出來，叼走村長的午餐，還回頭吐了舌頭。'], act: async () => {
      const r = S.rabbit = S.mon('rabbit', .75, .42, 'left'); r.hop = -.9; S.sfx('pop'); r.play('alert'); await S.tween(.22, k => { r.hop = -.9 + .9 * k; }); S.bubble(r, 'ex', .6); await S.wait(.25); await S.arc(r, 1.05, .3, { h: .75, d: .28, anim: 'jump' }); if (S.bun) { S.drop(S.bun); S.bun = null; } r.face('left').play('carry'); S.fx.burst({ x: 1, y: .8, z: .3 }, 'dust', 5); S.elder.play('shock'); S.bubble(S.elder, 'ex', .8);
      await S.arc(r, -.2, .62, { h: .7, d: .32, anim: 'run' }); r.face('right').play('tongue'); await S.wait(.9); r.face('left').play('carry'); await S.arc(r, -2.9, 1.25, { h: .6, d: .4, anim: 'run' }); H.forEach(h => h.a.face('left')); for (let i = 0; i < 3; i++) await S.arc(r, -4.4 - i * 1.5, 1.25, { h: .6, d: .24, anim: 'run' }); S.drop(r); } },
    { cam: { x: -.75, zoom: .98 }, say: [B, '我們是不是應該先追那隻兔子？'], act: async () => { B.a.face('right').play('point'); S.bubble(B.a, 'q', 1.2); H.forEach(h => { if (h !== B) h.a.face('left'); }); } },
    { cam: { x: 1.1, zoom: .84 }, say: [E, '不用追。那隻兔子到處都有，你們之後還會碰到。……那是我的午餐。'], act: async () => { H.forEach(h => h.a.face('right').play('idle')); S.elder.face('down').play('sad'); await S.wait(1); S.bubble(S.elder, 'sweat', 1.2); } },
    { say: [K, '阿公，這幾個人看起來有點笨。'], act: async () => { await S.go(S.kid, .1, .72, { v: 3.5 }); S.kid.face('left').play('point'); H.forEach(h => S.bubble(h.a, 'sweat', 1.3)); } },
    { say: [E, '噓。隊名那格我已經寫好了：「笨蛋冒險團」。'], act: async () => { S.elder.face('left').play('attack', { speed: .8 }); S.fx.burst({ x: .8, y: .95, z: .3 }, 'star', 6, { spread: .3 }); await S.wait(.6); S.elder.play('happy', { loop: false }); } },
    { cam: { x: -.75, zoom: .95 }, say: [A, '等一下，那個不是隊名——'], act: async () => { S.go(S.kid, 3.7, .74, { v: 4 }).then(() => S.kid.face('left')); S.bubble(A.a, 'ex', 1.2); A.a.play('shock'); await S.go(A.a, A.home.x + .35, A.home.z + .1, { v: 5, end: 'shock' }); } },
    { cam: { x: .1, zoom: 1 }, say: [E, '墨水寫的，改不了。路上小心！'], act: async () => {
      S.elder.face('left').play('cheer'); [S.granny, S.v1, S.kid].forEach((a, i) => { a.face('left').play('cheer'); S.wait(i * .1).then(() => S.hop(a, .16, .22, 5)); }); S.sfx('great'); S.fx.burst({ x: 0, y: 2.6, z: -.4 }, 'petal', 26); await all(async (h, i) => { await S.wait(.25 + i * .16); h.a.face('down').play('cheer'); await S.hop(h.a, .22, .26, 3); });
    } },
  ];
}

// 報名用的小桌子：木桌、桌布、貼到曬白的公告、墨水瓶。a 有 hop，可以被拍得跳起來
function desk(S, x, z) {
  const K = new Kit(S.world), g = new THREE.Group(), w = 1.5, top = .82; for (const s of [-1, 1]) for (const d of [-.2, .2]) K.box('timber', s * (w / 2 - .1), 0, d, .12, top - .08, .12, { along: true, ao: .3 });
  K.box('wood', 0, top - .08, 0, w, .08, .62, { ao: .1 }); K.box('navy', 0, .2, .3, w * .94, top - .26, .03, { ao: .25 }); K.box('gold', 0, .2, .32, w * .94, .05, .02); K.card('paper', 0, .3, .335, .92, .46); B.bottle(K, .12, top, -.1, 1, 1); K.box('plaster', -.52, top, .12, .34, .03, .26, { ry: .2, tint: 1.1 }); K.box('plaster', -.5, top + .03, .1, .3, .02, .24, { ry: -.15, tint: 1.2 });
  K.build(g); g.position.set(x, 0, z); S.g.add(g); const a = { root: g, hop: 0, dead: false, height: top, pivot: g }; S.loop(() => { g.position.y = a.hop; }); S.extra.push({ removeFromParent: () => g.removeFromParent(), geometry: { dispose: () => K.dispose() }, material: [] }); return { a, top };
}

export const openingSheets = H => ['prop', 'elder', 'kid1', 'granny', 'villager1', 'rabbit', ...H.map(h => heroSheet(h.job, h.alt))];

// 佈置舞台；回傳 { S, beats }
export function setOpening(world, board, g, me) {
  world.moods.omen ||= { sun: '#a08aff', sunI: 1.5, sunDir: [-.5, .7, .5], sky: '#6a5cc0', ground: '#3a2a50', skyI: 1.05, hazeC: '#4a3a78', hazeSun: '#8a5aa8', haze: .03, hazeNear: 15, skyTop: '#1c1440', skyMid: '#4a2f6c', skyLow: '#8a4a7a', skySun: '#c06aa0', exp: 1.02, sat: 1.02, vig: .95, bloom: .7, lift: [.016, .006, .045], gain: [.98, .94, 1.08], lamp: 2 };
  const S = new Stage(world, board, 'plaza'), ps = g.players.slice().sort((a, b) => (b.pid === me) - (a.pid === me)), n = ps.length;
  S.H = S.heroes = ps.map((p, i) => ({ pid: p.pid, job: p.job, name: p.name, color: colorSolid(p.color), alt: jobVariant(g.players, p.pid) % 2 === 1, img: jobBody(p.job, jobVariant(g.players, p.pid)), i, home: { x: (n < 3 ? -1 : -.55) - i * .98, z: i % 2 ? .52 : -.08 } }));
  for (const h of S.H) h.a = S.add(S.hero(h), -9, 0, h.home.z, 'right');
  const D = desk(S, .85, .22), small = (n, x, k) => { const a = S.prop(n, x, D.top, .34); a.noShadow = true; a.sx = a.sy = k; return a; }; S.desk = D.a; S.book = small('book2', .62, .62); S.bun = small('bread', 1.22, .6);
  S.elder = S.npc('elder', 1.95, .12, 'left'); S.granny = S.npc('granny', 3.55, -.35, 'left'); S.v1 = S.npc('villager1', 2.95, -1.05, 'left'); S.kid = S.npc('kid1', 3.7, .72, 'left');
  S.every(1.6, 3, () => { const q = pick([S.granny, S.v1, S.kid]); if (!q.dead && q.anim === 'idle') S.hop(q, .08, .2, 2); }); S.every(2.5, 4, () => { const h = pick(S.H); if (h.a.anim === 'idle') S.hop(h.a, .05, .2, 1); }); void rand; void vanish;
  S.baseZoom = .84; S.cam({ x: 1.15, zoom: .9 }, 2); S.applyCam(true);
  return { S, beats: script(S, S.H) };
}

// 一句一句演；talk 是對話框。被跳過或收掉就提早結束
export async function runOpening({ S, beats }, talk) {
  for (const b of beats) {
    if (talk.dead || S.dead) return; if (b.cam) S.cam(b.cam, 2.4); S.world.sfxOK = true;
    let done = false; const act = Promise.resolve(b.act?.()).catch(e => console.error('開場演出出錯', e)).then(() => { done = true; });
    if (await talk.say(b.say[0], b.say[1]) === 'skip') return;
    // 還沒演完就按下一句：剩下的動作一次做完，下一句才不會打架
    if (!done && !S.dead) { S.setSkip(true); await Promise.race([act, new Promise(r => setTimeout(r, 700))]); S.setSkip(false); }
  }
}
