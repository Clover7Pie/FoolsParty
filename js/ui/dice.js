// 骰桌：從正上方看的桌面，照房主算好的軌跡播骰子滾動和互撞。
// 共用骰一直留在桌上；每個人的骰子從自己那一邊丟進來，留在桌上到下一次擲骰。
import { play } from '../audio.js';
import { TABLE } from '../physics.js';

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

function roundRect(ctx, x, y, w, hh, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r);
  ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawDie(ctx, x, y, size, value, fill, pip, angle, { glow = false, dim = false, ring = null, moving = false } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.globalAlpha = dim ? 0.35 : 1;
  const s = size / 2;
  // 影子：滾動中影子離遠一點，看起來像彈起來
  ctx.save(); ctx.translate(moving ? 5 : 2.5, moving ? 6 : 3); roundRect(ctx, -s, -s, size, size, size * 0.18); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore();
  if (glow) { ctx.shadowColor = '#ffeb3b'; ctx.shadowBlur = 18; }
  roundRect(ctx, -s, -s, size, size, size * 0.18); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = glow ? 3 : ring ? 2.5 : 1.5;
  ctx.strokeStyle = glow ? '#ffeb3b' : ring || 'rgba(0,0,0,.45)'; ctx.stroke();
  ctx.fillStyle = pip;
  for (const [px, py] of PIPS[value] || []) { ctx.beginPath(); ctx.arc(px * size * 0.25, py * size * 0.25, size * 0.09, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

const EDGE = ['bottom', 'top', 'left', 'right'];

export class DiceTray {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dice = [];     // {id, x, y, a, v}
    this.rest = [];
    this.players = [];  // {seat, label, color}
    this.look = {};     // 'shared' 或 pid -> {fill, pip, ring}
    this.anim = null;
    this.hl = null;
    this.rollId = null;
    this.resize();
  }
  resize() {
    const dpr = (window.devicePixelRatio || 1) * (window.__stageScale || 1); // 整個畫面會縮放，畫布解析度跟著調
    const w = this.canvas.clientWidth || 600, hgt = this.canvas.clientHeight || 240;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(hgt * dpr)) {
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(hgt * dpr);
    }
    this.W = w; this.H = hgt; this.dpr = dpr;
    // 桌子外面留一圈寫名字
    const pad = 20;
    this.k = Math.max(0.1, Math.min((w - pad * 2) / TABLE.W, (hgt - pad * 2) / TABLE.H));
    this.ox = (w - TABLE.W * this.k) / 2; this.oy = (hgt - TABLE.H * this.k) / 2;
  }
  // dice：遊戲狀態裡的 dice（pos、track、hits）
  set({ dice, look, players, rollId, animate }) {
    this.resize();
    this.players = players;
    this.look = look;
    const rest = [];
    (dice.pos?.shared || []).forEach((d, i) => rest.push({ id: `s${i}`, ...d }));
    for (const pid in dice.pos?.own || {}) dice.pos.own[pid].forEach((d, k) => rest.push({ id: `${pid}:${k}`, ...d }));
    this.rest = rest;
    if (animate && rollId !== this.rollId && dice.track) {
      this.rollId = rollId;
      this.anim = { start: performance.now(), track: dice.track, hits: (dice.hits || []).slice() };
      play('roll');
      this.loop();
      return;
    }
    this.rollId = rollId;
    if (!this.anim) { this.dice = rest.map(d => ({ ...d })); this.draw(); }
  }
  get animating() { return !!this.anim; }
  highlight(v) { if (this.hl === v) return; this.hl = v; if (!this.anim) this.draw(); }
  loop() {
    const frame = now => {
      const an = this.anim;
      if (!an) return;
      const t = Math.max(0, (now - an.start) / 1000); // rAF 的時間戳可能比 start 早一點
      const { dt, ids, frames } = an.track;
      while (an.hits.length && an.hits[0] <= t) { an.hits.shift(); play('clack'); }
      const fi = t / dt;
      const i0 = Math.max(0, Math.min(frames.length - 1, Math.floor(fi)));
      const i1 = Math.min(frames.length - 1, i0 + 1);
      const u = Math.min(1, fi - i0);
      const f0 = frames[i0], f1 = frames[i1];
      const prev = i0 > 0 ? frames[i0 - 1] : f0;
      this.dice = [];
      ids.forEach((id, j) => {
        const a = f0[j];
        if (!a) return; // 還在手上，還沒丟出來
        const b = f1[j] || a, p = prev[j] || a;
        this.dice.push({
          id, x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, a: a[2] + (b[2] - a[2]) * u, v: a[3],
          moving: Math.abs(a[0] - p[0]) + Math.abs(a[1] - p[1]) > 1.5,
        });
      });
      if (i0 >= frames.length - 1) {
        this.anim = null;
        this.dice = this.rest.map(d => ({ ...d }));
        this.draw();
        this.onSettle?.();
        return;
      }
      this.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  draw() {
    const { ctx, k, ox, oy } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const tw = TABLE.W * k, th = TABLE.H * k;
    // 桌面：深色木框＋木頭桌面（v0.11.0 配合 HD-2D 棋盤，原本是綠色絨布）
    ctx.fillStyle = '#4e342e';
    roundRect(ctx, ox - 8, oy - 8, tw + 16, th + 16, 14); ctx.fill();
    const grd = ctx.createRadialGradient(ox + tw / 2, oy + th / 2, 10, ox + tw / 2, oy + th / 2, tw * 0.7);
    grd.addColorStop(0, '#b07c4a'); grd.addColorStop(1, '#8a5a34');
    ctx.fillStyle = grd;
    roundRect(ctx, ox, oy, tw, th, 8); ctx.fill();
    ctx.save(); roundRect(ctx, ox, oy, tw, th, 8); ctx.clip();
    ctx.fillStyle = 'rgba(60, 34, 18, .35)';
    for (let i = 1; i < 6; i++) ctx.fillRect(ox, oy + (th * i) / 6, tw, Math.max(1, k * 1.5));
    ctx.restore();
    // 每個人丟骰的那一邊寫名字
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    for (const pl of this.players) {
      const edge = EDGE[pl.seat % 4];
      ctx.save();
      // 色條用玩家的顏色，名字用深色字，淺色（例如黃色）玩家也看得清楚
      const bar = (x, y, w, hh) => { ctx.fillStyle = pl.color; ctx.fillRect(x, y, w, hh); ctx.fillStyle = '#3e2723'; };
      if (edge === 'bottom') { bar(ox + tw * 0.3, oy + th + 2, tw * 0.4, 4); ctx.fillText(pl.label, ox + tw / 2, oy + th + 15); }
      else if (edge === 'top') { bar(ox + tw * 0.3, oy - 6, tw * 0.4, 4); ctx.fillText(pl.label, ox + tw / 2, oy - 15); }
      else if (edge === 'left') { bar(ox - 6, oy + th * 0.25, 4, th * 0.5); ctx.translate(ox - 15, oy + th / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(pl.label, 0, 0); }
      else { bar(ox + tw + 2, oy + th * 0.25, 4, th * 0.5); ctx.translate(ox + tw + 15, oy + th / 2); ctx.rotate(Math.PI / 2); ctx.fillText(pl.label, 0, 0); }
      ctx.restore();
    }
    const size = TABLE.R * 2 * k * 0.92;
    const settled = !this.anim;
    // 停著的先畫，滾動中的畫在上面
    const list = this.dice.slice().sort((a, b) => (a.moving ? 1 : 0) - (b.moving ? 1 : 0));
    for (const d of list) {
      const lk = this.look[d.id[0] === 's' && !d.id.includes(':') ? 'shared' : d.id.split(':')[0]] || {};
      const glow = settled && this.hl != null && d.v === this.hl;
      const dim = settled && this.hl != null && d.v !== this.hl;
      drawDie(ctx, ox + d.x * k, oy + d.y * k, size, d.v, lk.fill || '#fff', lk.pip || '#333', d.a || 0, { glow, dim, ring: lk.ring, moving: d.moving });
    }
  }
}
