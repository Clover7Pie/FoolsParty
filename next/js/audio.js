// 用 WebAudio 即時合成音效與背景音樂（占位用，不需要音檔）
import { store } from './util.js';

let ctx = null, master = null, sfxGain = null, musicGain = null;
export const settings = Object.assign({ music: true, sfx: true, musicVol: 0.35, sfxVol: 0.7 }, store.get('audio', {}));

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  sfxGain = ctx.createGain(); sfxGain.connect(master);
  musicGain = ctx.createGain(); musicGain.connect(master);
  applySettings();
  return ctx;
}
export function unlock() { const c = ensure(); if (c && c.state === 'suspended') c.resume(); if (settings.music) startMusic(); }

export function applySettings() {
  store.set('audio', settings);
  if (!ctx) return;
  sfxGain.gain.value = settings.sfx ? settings.sfxVol : 0;
  musicGain.gain.value = settings.music ? settings.musicVol * 0.5 : 0;
  if (settings.music) startMusic();
}

function tone(freq, dur, { type = 'square', vol = 0.25, when = 0, slide = 0, dest } = {}) {
  const c = ensure(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, when = 0) {
  const c = ensure(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const g = c.createGain(); g.gain.value = vol;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800;
  src.connect(f); f.connect(g); g.connect(sfxGain); src.start(c.currentTime + when);
}

let lastClack = 0;
export const sfx = {
  beep: () => tone(880, 0.15, { vol: 0.25 }),
  go: () => { tone(1320, 0.3, { vol: 0.25 }); },
  click: () => tone(600, 0.05, { type: 'triangle', vol: 0.2 }),
  clack: () => { const n = performance.now(); if (n - lastClack < 45) return; lastClack = n; noise(0.05, 0.25); },
  roll: () => { for (let i = 0; i < 6; i++) noise(0.04, 0.15, i * 0.05); },
  good: () => { tone(523, 0.12, { when: 0 }); tone(659, 0.12, { when: 0.1 }); tone(784, 0.25, { when: 0.2 }); },
  great: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { when: i * 0.09 })); tone(1319, 0.4, { when: 0.36, type: 'triangle' }); },
  bad: () => { tone(330, 0.2, { type: 'sawtooth', vol: 0.15 }); tone(247, 0.35, { type: 'sawtooth', vol: 0.15, when: 0.18 }); },
  awful: () => tone(400, 0.7, { type: 'sawtooth', vol: 0.18, slide: -330 }),
  coin: () => { tone(988, 0.07, { vol: 0.2 }); tone(1319, 0.2, { vol: 0.2, when: 0.07 }); },
  pop: () => tone(300, 0.12, { type: 'sine', vol: 0.3, slide: 500 }),
  step: () => tone(700, 0.04, { type: 'triangle', vol: 0.12 }),
  turn: () => { tone(784, 0.08, { vol: 0.2 }); tone(1047, 0.12, { vol: 0.2, when: 0.08 }); },
};
export function play(name) { if (!settings.sfx) return; try { ensure(); sfx[name]?.(); } catch { /* ignore */ } }

// ---- 背景音樂：簡單的晃來晃去的小調 ----
let musicTimer = null, nextNote = 0, noteIdx = 0;
const MELODY = [67, 0, 72, 71, 69, 67, 64, 0, 65, 67, 69, 0, 67, 64, 62, 0, 67, 0, 72, 71, 69, 72, 76, 0, 74, 72, 71, 69, 67, 0, 0, 0];
const BASS = [48, 48, 55, 55, 53, 53, 55, 55];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function startMusic() {
  const c = ensure(); if (!c || musicTimer) return;
  nextNote = c.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!settings.music) return;
    while (nextNote < c.currentTime + 0.3) {
      const step = 0.2;
      const m = MELODY[noteIdx % MELODY.length];
      if (m) tone(mtof(m), step * 0.9, { type: 'triangle', vol: 0.12, when: nextNote - c.currentTime, dest: musicGain });
      if (noteIdx % 4 === 0) tone(mtof(BASS[(noteIdx / 4) % BASS.length]), step * 3.5, { type: 'square', vol: 0.05, when: nextNote - c.currentTime, dest: musicGain });
      nextNote += step; noteIdx++;
    }
  }, 100);
}
