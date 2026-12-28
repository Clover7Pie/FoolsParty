// 聲音：音樂（循環、交叉淡化）、短曲（會把音樂壓低）、音效、環境音。檔案在 assets/audio/，位置資料在 audio-data.js。
//   music(名字 | null, { fade, resume, alive })   換背景音樂；同一首就不動。alive() 變成 false（畫面收掉了）就自動回到標題音樂
//   stinger(名字)                                播一段短曲，音樂先退到後面
//   play(名字, { vol, rate, pan, delay })         播音效；一個名字後面可以有好幾個版本，輪流換、音高有一點點不同
//   ambience(名字 | null)                         環境音
//   settings、setVol('musicVol' | 'sfxVol', 0～100)、unlock()   選單在用
// 格式是 MP3（Chrome、Firefox、Safari 都能解）。解碼器會在開頭多塞幾十毫秒，每家不同，所以：
//   音樂的循環點前後都多錄了一段一樣的內容，整段往後移也接得起來；音效檔開頭有一根定位用的尖刺，解開後量它在哪裡。
// 沒有檔案、不支援聲音、還沒碰過畫面：都安靜地略過，不會丟出錯誤。
import { store } from './util.js';
import { VERSION } from './version.js';
import { MUSIC, STING, AMB, SFX } from './audio-data.js';

// 音量存的是 0～100 的整數（選單上看到的數字），0 就是關掉。實際音量照人耳的感覺彎一下；預設值聽起來跟以前一樣大
const DEF = { v: 3, musicVol: 60, sfxVol: 70 }, TOP = { musicVol: 1.334, sfxVol: 1.45 }, AMB_VOL = .7;
const lim = n => Math.max(0, Math.min(100, Math.round(Number.isFinite(+n) ? +n : 0)));
// 舊版只有開和關：關的變成 0，開的用預設值
export function migrate(o) {
  if (o?.v === 3) return { v: 3, musicVol: lim(o.musicVol ?? DEF.musicVol), sfxVol: lim(o.sfxVol ?? DEF.sfxVol) };
  return { ...DEF, ...(o?.music === false ? { musicVol: 0 } : {}), ...(o?.sfx === false ? { sfxVol: 0 } : {}) };
}
export const settings = migrate(store.get('audio', null));
const gainOf = k => TOP[k] * (settings[k] / 100) ** 1.5;
// 改音量：k 是 'musicVol' 或 'sfxVol'，馬上聽得到。save 給 false 就先不存（還在拖的時候）
export function setVol(k, n, save = true) { const was = settings[k]; settings[k] = lim(n); applySettings(save); if (k === 'sfxVol' && !was && settings[k] && A.want && !A.cur) ambience(A.want, true); return settings[k]; }

let ctx = null, bus = null, unlocked = false, dead = false;
const log = []; // 除錯用：最近放了什麼
const note = (k, n) => { log.push([Math.round(performance.now()), k, n]); if (log.length > 400) log.shift(); };

function ensure() {
  if (ctx || dead || !unlocked) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { dead = true; return null; }
    ctx = new AC({ latencyHint: 'interactive' }); const G = to => { const g = ctx.createGain(); g.connect(to); return g; };
    // 最後過一個壓縮器，很多聲音疊在一起也不會破音
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -9; out.knee.value = 6; out.ratio.value = 8; out.attack.value = .003; out.release.value = .16; out.connect(ctx.destination);
    bus = { out: G(out) }; bus.music = G(bus.out); bus.duck = G(bus.music); bus.sting = G(bus.music); bus.sfx = G(bus.out); bus.amb = G(bus.out); applySettings();
  } catch { dead = true; ctx = null; }
  return ctx;
}
const ramp = (p, v, t = .05) => { const n = ctx.currentTime; p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); p.linearRampToValueAtTime(v, n + Math.max(.005, t)); };

// 第一次碰畫面以後才能出聲；iPhone 被來電打斷後也要再叫醒一次，所以一直聽著
export function unlock() {
  unlocked = true; const c = ensure(); if (!c) return; if (c.state !== 'running' && !document.hidden) c.resume?.().catch?.(() => {});
  loadSfx('ui').then(() => loadSfx('act')); if (M.want && !M.cur) sync(); if (A.want && !A.cur) ambience(A.want, true);
}
if (typeof document !== 'undefined') {
  const wake = () => { if (!ctx || ctx.state !== 'running') unlock(); };
  for (const e of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(e, wake, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; try { (document.hidden ? ctx.suspend() : ctx.resume())?.catch?.(() => {}); } catch { /* 略過 */ } });
}

export function applySettings(save = true) {
  if (save) store.set('audio', settings); if (!ctx || !bus) return;
  const s = gainOf('sfxVol'); ramp(bus.music.gain, gainOf('musicVol'), .1); ramp(bus.sfx.gain, s, .05); ramp(bus.amb.gain, s * AMB_VOL, .2); if (settings.musicVol) sync();
}

// ---------------- 載入 ----------------
const url = f => new URL(`../assets/audio/${f}.mp3?${VERSION}`, import.meta.url).href;
const failed = new Map();
async function load(f) {
  if (failed.has(f) && performance.now() - failed.get(f) < 20000) return null;
  try {
    const r = await fetch(url(f)); if (!r.ok) throw 0; const b = await r.arrayBuffer(), c = ensure(); if (!c) return null;
    return await new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); p?.catch?.(no); }); // 舊 Safari 只有回呼的寫法
  } catch { failed.set(f, performance.now()); return null; }
}

// ---------------- 音樂 ----------------
const M = { want: null, opt: {}, cur: null, buf: new Map(), pos: new Map(), busy: null };
export function music(name, opt = {}) {
  if (name && !MUSIC[name]) return; M.alive = opt.alive || null; if (M.want === name) return;
  M.want = name; M.opt = opt; note('music', name); if (ctx) sync();
}
export const nowPlaying = () => M.want;
async function track(name) {
  let b = M.buf.get(name); if (b) { M.buf.delete(name); M.buf.set(name, b); return b; }
  b = await load(name); if (!b) return null; M.buf.set(name, b);
  for (const k of [...M.buf.keys()]) if (M.buf.size > 2 && k !== name && k !== M.cur?.name && k !== M.want) M.buf.delete(k); // 手機記憶體：只留正在放的和上一首
  return b;
}
const where = c => { const [a, z] = MUSIC[c.name]; let t = ctx.currentTime - c.at; if (t > z) t = a + (t - a) % (z - a); return Math.max(0, t); };
function fadeOut(c, d) { M.pos.set(c.name, [where(c), performance.now()]); try { ramp(c.g.gain, 0, d); c.src.stop(ctx.currentTime + d + .05); } catch { /* 已經停了 */ } }
function sync() { if (!settings.musicVol || !ctx) return; M.busy ||= run().catch(() => {}).finally(() => { M.busy = null; }); }
async function run() {
  while ((M.cur?.name ?? null) !== M.want) {
    const name = M.want, o = M.opt, fade = o.fade ?? 1.2;
    if (!name) { if (M.cur) fadeOut(M.cur, fade); M.cur = null; return; }
    const b = await track(name); if (M.want !== name) continue; if (!b) return;
    // 剛剛才離開的地圖音樂，從原來的地方接下去
    const [a, z] = MUSIC[name], back = o.resume && M.pos.get(name), from = back && performance.now() - back[1] < 240000 ? Math.min(back[0], z - .1) : 0;
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + .03; src.buffer = b; src.loop = true; src.loopStart = a; src.loopEnd = Math.min(z, b.duration); src.connect(g); g.connect(bus.duck);
    const up = o.up ?? (from ? Math.min(1, fade) : .02), gap = M.cur && !from ? Math.min(.45, fade * .35) : 0; if (M.cur) fadeOut(M.cur, fade);
    g.gain.setValueAtTime(.0001, t); g.gain.setValueAtTime(.0001, t + gap); g.gain.linearRampToValueAtTime(1, t + gap + up); src.start(t + gap, from); M.cur = { name, src, g, at: t + gap - from };
  }
}
// 畫面收掉了就回到標題音樂
if (typeof window !== 'undefined') setInterval(() => { if (M.alive && !M.alive()) { M.alive = null; ambience(null); music('title', { fade: 1.5 }); } }, 700);

// ---------------- 短曲 ----------------
const sting = new Map(), PLAIN = { bigSuccess: 'great', success: 'good', fail: 'bad', bigFail: 'awful', levelup: 'great', arrive: 'turn', stopclear: 'great', vote: 'turn' };
let stingNow = null;
export async function stinger(name, { duck = .16, vol = 1 } = {}) {
  if (!STING[name]) return; note('sting', name); if (!ensure()) return;
  if (!settings.musicVol) { play(PLAIN[name]); return; } // 音樂關掉時用短音效代替，結果還是聽得出來
  try {
    if (!sting.has(name)) sting.set(name, load(`st-${name}`)); const t0 = performance.now(), b = await sting.get(name); if (!b) { sting.delete(name); play(PLAIN[name]); return; } if (performance.now() - t0 > 1500) return; // 太晚就不補放
    if (stingNow) { ramp(stingNow.g.gain, 0, .12); stingNow.s.stop(ctx.currentTime + .15); }
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime, d = bus.duck.gain; s.buffer = b; g.gain.value = vol * 1.1; s.connect(g); g.connect(bus.sting); s.start(t + .01); const me = stingNow = { s, g }; s.onended = () => { if (stingNow === me) stingNow = null; };
    d.cancelScheduledValues(t); d.setValueAtTime(d.value, t); d.linearRampToValueAtTime(duck, t + .1); d.setValueAtTime(duck, t + Math.max(.3, b.duration - 1.1)); d.linearRampToValueAtTime(1, t + b.duration + .5);
  } catch { /* 略過 */ }
}

// ---------------- 音效 ----------------
const bank = { ui: null, act: null }, bankP = {};
function loadSfx(k) {
  return bankP[k] ||= load(`sfx-${k}`).then(b => {
    if (!b) { bankP[k] = null; return; } const x = b.getChannelData(0), n = Math.floor(b.sampleRate * .19); let m = 0, at = 0; for (let i = 0; i < n; i++) { const v = Math.abs(x[i]); if (v > m) { m = v; at = i; } }
    bank[k] = { b, off: m > .2 ? at / b.sampleRate - SFX.mark : 0 };
  });
}
// 名字 → 版本、音量、音高晃動、最短間隔（毫秒）、同時最多幾個、先後（數字大的重要）
const v = (n, a, b) => Array.from({ length: b - a + 1 }, (_, i) => n + (a + i)), D = { vol: 1, jit: .035, gap: 40, max: 3, pr: 1 };
const S = {
  // 介面
  click: { of: ['ui_ok', 'ui_ok2'], jit: 0, gap: 45, pr: 3 }, move: { of: ['ui_move'], gap: 60 }, cancel: { of: ['ui_cancel'], jit: 0, pr: 3 }, open: { of: ['ui_open'], jit: .02, pr: 2 }, close: { of: ['ui_close'], pr: 2 }, page: { of: ['page', 'page2'], jit: .05, pr: 2 }, error: { of: ['ui_err'], pr: 3 },
  turn: { of: ['turn'], jit: 0, pr: 3 }, beep: { of: ['tick'], jit: 0, pr: 3 }, go: { of: ['go'], jit: 0, pr: 3 }, good: { of: ['good'], jit: 0, pr: 3 }, great: { of: ['great'], jit: 0, pr: 3 }, bad: { of: ['bad'], jit: 0, pr: 3 }, awful: { of: ['awful'], jit: 0, pr: 3 },
  // 骰子、走路
  clack: { of: v('dice', 1, 6), jit: .06, gap: 28, max: 6, pr: 2 }, roll: { of: ['dice_throw'], gap: 500, pr: 3 }, shake: { of: ['dice_shake'], gap: 400, pr: 2 }, settle: { of: ['dice_settle'], gap: 300, pr: 2 },
  step: { of: [...v('grass', 1, 4)], jit: .08, gap: 60, max: 4, pr: 0 }, stone: { of: v('stone', 1, 4), jit: .08, gap: 60, max: 4, pr: 0 }, plank: { of: v('plank', 1, 2), jit: .08, gap: 60, max: 4, pr: 0 }, run: { of: ['run'], jit: .06, gap: 200, max: 3, pr: 0 },
  // 東西
  coin: { of: v('coin', 1, 3), jit: .04, gap: 60, pr: 2 }, coins: { of: ['coins'], jit: .04, gap: 180, pr: 2 }, slash: { of: v('slash', 1, 3), jit: .06, max: 4, pr: 2 }, whoosh: { of: v('whoosh', 1, 3), jit: .07 }, hit: { of: v('hit', 1, 3), jit: .06, max: 4, pr: 2 }, heavy: { of: v('heavy', 1, 3), jit: .04, pr: 3, gap: 80 }, hop: { of: v('hop', 1, 2), jit: .06, pr: 0 }, thud: { of: ['thud'], jit: .06, pr: 1, gap: 55 },
};
// 其他的：名字就是檔案裡的名字
const spec = n => { const s = S[n] ||= SFX.act[n] || SFX.ui[n] ? { of: [n] } : null; return s && (s.ok ? s : Object.assign(s, { ...D, ...s, ok: true, last: -1e9, n: 0, prev: -1 })); };
let voices = 0;
export function play(name, { vol = 1, rate = 1, pan = 0, delay = 0 } = {}) {
  try {
    const s = spec(name); if (!s) return; const now = performance.now(); if (now + delay * 1000 - s.last < s.gap) return; s.last = now + delay * 1000; note('sfx', name);
    if (!settings.sfxVol || !ensure() || ctx.state !== 'running' || document.hidden || s.n >= s.max || voices >= (s.pr > 1 ? 26 : 16)) return;
    let i = Math.floor(Math.random() * s.of.length); if (i === s.prev && s.of.length > 1) i = (i + 1) % s.of.length; s.prev = i; const id = s.of[i], k = SFX.ui[id] ? 'ui' : 'act', bk = bank[k]; if (!bk) { loadSfx(k); return; }
    const [at, len] = SFX[k][id], src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = bk.b; src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * s.jit); g.gain.value = vol * s.vol * (1 - Math.random() * .12 * (s.jit > 0)); src.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(bus.sfx); } else g.connect(bus.sfx);
    s.n++; voices++; src.onended = () => { s.n--; voices--; }; src.start(ctx.currentTime + delay, Math.max(0, at + bk.off), len + .02);
  } catch { /* 聲音出錯不影響遊戲 */ }
}

// ---------------- 環境音 ----------------
const A = { want: null, cur: null };
export async function ambience(name, force) {
  if (name && !AMB[name]) return; if (A.want === name && !force) return; A.want = name; note('amb', name); if (!ensure()) return;
  try {
    const b = name && await load(`amb-${name}`); if (A.want !== name) return; if (A.cur) { ramp(A.cur.g.gain, 0, 1.2); A.cur.s.stop(ctx.currentTime + 1.3); A.cur = null; } if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; [s.loopStart, s.loopEnd] = AMB[name]; g.gain.value = 0; s.connect(g); g.connect(bus.amb); s.start(0, s.loopStart); A.cur = { s, g }; ramp(g.gain, 1, 1.5);
  } catch { /* 略過 */ }
}
if (typeof window !== 'undefined') window.__audio = { log, state: () => ({ ctx: ctx?.state, music: M.cur?.name, want: M.want, bufs: [...M.buf.keys()], amb: A.want, sfx: Object.keys(bank).filter(k => bank[k]), off: Object.values(bank).map(b => b?.off), voices, failed: [...failed.keys()] }), music, stinger, play, ambience, unlock, get ctx() { return ctx; }, get bus() { return bus; } };
music('title');
