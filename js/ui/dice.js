// 擲骰動畫：所有骰子同時丟出、互相碰撞，最後排回各自的位置
import { play } from '../audio.js';

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };

function drawDie(ctx, x, y, size, value, fill, pip, angle = 0, glow = false, dim = false) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  if (glow) { ctx.shadowColor = '#ffeb3b'; ctx.shadowBlur = 18; }
  ctx.globalAlpha = dim ? 0.35 : 1;
  const r = size * 0.18, s = size / 2;
  ctx.beginPath();
  ctx.moveTo(-s + r, -s); ctx.arcTo(s, -s, s, s, r); ctx.arcTo(s, s, -s, s, r); ctx.arcTo(-s, s, -s, -s, r); ctx.arcTo(-s, -s, s, -s, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = glow ? 3 : 1.5; ctx.strokeStyle = glow ? '#ffeb3b' : 'rgba(0,0,0,.45)'; ctx.stroke();
  ctx.fillStyle = pip;
  for (const [px, py] of PIPS[value] || []) { ctx.beginPath(); ctx.arc(px * size * 0.25, py * size * 0.25, size * 0.09, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

export class DiceTray {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.groups = [];
    this.dice = [];
    this.anim = null;
    this.hl = null;
    this.rollId = null;
    this.resize();
  }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth || 600, hgt = this.canvas.clientHeight || 160;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(hgt * dpr)) {
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(hgt * dpr);
    }
    this.W = w; this.H = hgt; this.dpr = dpr;
  }
  slots(groups) {
    const size = Math.min(34, this.H * 0.28);
    const n = groups.length;
    const colW = this.W / n;
    const out = [];
    groups.forEach((g, gi) => {
      const cx = colW * (gi + 0.5);
      g.values.forEach((v, i) => {
        const off = (i - (g.values.length - 1) / 2) * (size + 8);
        out.push({ g: gi, value: v, tx: cx + off, ty: this.H * 0.42, size, fill: g.fill, pip: g.pip });
      });
    });
    return out;
  }
  set(groups, rollId, animate) {
    this.resize();
    this.groups = groups;
    const targets = this.slots(groups);
    if (animate && rollId !== this.rollId) {
      this.rollId = rollId;
      this.dice = targets.map(t => ({ ...t, x: 20 + Math.random() * (this.W - 40), y: this.H - 10, vx: (Math.random() - 0.5) * 900, vy: -400 - Math.random() * 500, a: Math.random() * 6, va: (Math.random() - 0.5) * 20, face: 1 + Math.floor(Math.random() * 6) }));
      this.anim = { start: performance.now() };
      play('roll');
      this.loop();
    } else {
      this.rollId = rollId;
      if (!this.anim) { this.dice = targets.map(t => ({ ...t, x: t.tx, y: t.ty, a: 0, face: t.value })); this.draw(); }
      else for (let i = 0; i < this.dice.length && i < targets.length; i++) Object.assign(this.dice[i], { tx: targets[i].tx, ty: targets[i].ty });
    }
  }
  highlight(v) { if (this.hl === v) return; this.hl = v; if (!this.anim) this.draw(); }
  loop() {
    const PHYS = 1300, SETTLE = 500;
    let last = performance.now();
    const frame = now => {
      if (!this.anim) return;
      const t = now - this.anim.start;
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      if (t < PHYS) {
        for (const d of this.dice) {
          d.vy += 1400 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.va * dt;
          const s = d.size / 2;
          if (d.x < s) { d.x = s; d.vx = Math.abs(d.vx) * 0.7; play('clack'); }
          if (d.x > this.W - s) { d.x = this.W - s; d.vx = -Math.abs(d.vx) * 0.7; play('clack'); }
          if (d.y > this.H - s) { d.y = this.H - s; d.vy = -Math.abs(d.vy) * 0.55; d.vx *= 0.85; d.va *= 0.8; if (Math.abs(d.vy) > 60) play('clack'); }
          if (d.y < s) { d.y = s; d.vy = Math.abs(d.vy) * 0.6; }
          if (Math.random() < 0.25) d.face = 1 + Math.floor(Math.random() * 6);
        }
        // 骰子互撞
        for (let i = 0; i < this.dice.length; i++) for (let j = i + 1; j < this.dice.length; j++) {
          const a = this.dice[i], b = this.dice[j];
          const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, min = (a.size + b.size) / 2;
          if (dist < min) {
            const nx = dx / dist, ny = dy / dist, push = (min - dist) / 2;
            a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rel < 0) { a.vx += rel * nx; a.vy += rel * ny; b.vx -= rel * nx; b.vy -= rel * ny; if (rel < -80) play('clack'); }
          }
        }
        for (const d of this.dice) { d.sx = d.x; d.sy = d.y; d.sa = d.a; }
      } else {
        const k = Math.min(1, (t - PHYS) / SETTLE), e = 1 - Math.pow(1 - k, 3);
        for (const d of this.dice) {
          d.x = d.sx + (d.tx - d.sx) * e; d.y = d.sy + (d.ty - d.sy) * e;
          const ta = Math.round(d.sa / (Math.PI / 2)) * (Math.PI / 2);
          d.a = d.sa + (ta - d.sa) * e; d.face = d.value;
        }
        if (k >= 1) { for (const d of this.dice) d.a = 0; this.anim = null; this.draw(); return; }
      }
      this.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  draw() {
    const { ctx } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    const n = this.groups.length;
    const colW = this.W / Math.max(1, n);
    ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center';
    this.groups.forEach((g, gi) => {
      ctx.fillStyle = g.labelColor || '#5d4037';
      ctx.fillText(g.label, colW * (gi + 0.5), this.H * 0.85);
      if (gi > 0) { ctx.strokeStyle = 'rgba(93,64,55,.15)'; ctx.beginPath(); ctx.moveTo(colW * gi, 8); ctx.lineTo(colW * gi, this.H - 8); ctx.stroke(); }
    });
    for (const d of this.dice) {
      const settled = !this.anim;
      const glow = settled && this.hl != null && d.value === this.hl;
      const dim = settled && this.hl != null && d.value !== this.hl;
      drawDie(ctx, d.x, d.y, d.size, d.face, d.fill, d.pip, d.a, glow, dim);
    }
  }
}
