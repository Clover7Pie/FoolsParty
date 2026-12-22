// 右上角小地圖：從正上方畫出路線、每格的種類、大家的位置、鏡頭看到的範圍。點或拖就把鏡頭移過去。
import { colorSolid } from '../data.js';
import { GLYPHS } from './icon-data.js';
import { squareInfo } from './kit.js';

const COL = { goal: '#fff3c8', shop: '#ffcf5a', lucky: '#8be88f', event: '#a9bbf5', start: '#ffffff' };
const paths = new Map(); const glyph = id => { let p = paths.get(id); if (!p) paths.set(id, p = new Path2D(GLYPHS[id])); return p; };

export class MiniMap {
  constructor(el, board, world) {
    Object.assign(this, { el, board, world }); this.cv = el.querySelector('canvas'); this.last = 0;
    const go = e => { const p = board.place; if (!p || !this.k) return; const r = this.cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * this.W, y = (e.clientY - r.top) / r.height * this.H;
      board.setFree(true); board.freeT.set((x - this.ox) / this.k, 0, (y - this.oy) / this.kz); board.clampT(); };
    this.cv.addEventListener('pointerdown', e => { this.drag = true; try { this.cv.setPointerCapture(e.pointerId); } catch { /* */ } go(e); });
    this.cv.addEventListener('pointermove', e => { if (this.drag) go(e); }); const up = () => { this.drag = false; }; this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up);
  }
  draw(g, me, targets, now) {
    if (now - this.last < 90 || !this.board.place || !this.cv.offsetParent) return; this.last = now;
    const W = this.W = 166, H = this.H = 62, s = Math.min(3, (window.__stageScale || 1) * (devicePixelRatio || 1)), c = this.cv, x = c.getContext('2d');
    if (c.width !== Math.round(W * s)) { c.width = Math.round(W * s); c.height = Math.round(H * s); }
    x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, W, H);
    const sq = this.board.place.squares, xs = sq.map(q => q.x), zs = sq.map(q => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    // 路線又長又扁：上下放大一點（最多 3 倍）才看得清楚
    const k = this.k = Math.min((W - 24) / (x1 - x0 || 1), (H - 26) / (z1 - z0 || 1)), kz = this.kz = Math.min(k * 3, (H - 26) / (z1 - z0 || 1)); this.ox = W / 2 - (x0 + x1) / 2 * k; this.oy = H / 2 + 3 - (z0 + z1) / 2 * kz;
    const X = v => v * k + this.ox, Y = v => v * kz + this.oy;
    x.strokeStyle = 'rgba(236,202,132,.55)'; x.lineWidth = 2; x.beginPath(); sq.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](X(q.x), Y(q.z))); x.stroke();
    // 鏡頭看到的範圍
    const w = this.world, cs = [[0, .12], [1, .12], [1, 1], [0, 1]].map(([a, b]) => w.groundAt(a * w.w, b * w.h)); if (cs.every(Boolean)) { x.beginPath(); cs.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p.x), Y(p.z))); x.closePath(); x.fillStyle = 'rgba(255,255,255,.1)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.stroke(); }
    sq.forEach((q, i) => { const n = g.stop.path[i]; if (!n) return; const t = n.lucky ? 'lucky' : n.type, hot = targets[i], big = hot || t === 'shop' || t === 'goal', r = hot ? 6 : big ? 5.5 : 2.6, a = X(q.x), b = Y(q.z);
      if (hot) { x.fillStyle = '#ffdf80'; x.beginPath(); x.arc(a, b, 7 + Math.sin(now / 160) * 1.2, 0, 7); x.fill(); }
      if (big) { const id = squareInfo(g, me, i).icon, z = 11; x.save(); x.translate(a - z / 2, b - z / 2); x.scale(z / 512, z / 512); x.strokeStyle = '#0a1028'; x.lineWidth = 110; x.lineJoin = 'round'; if (!hot) x.stroke(glyph(id)); x.fillStyle = hot ? '#4a2408' : COL[t]; x.fill(glyph(id)); x.restore(); } else { x.fillStyle = COL[t]; x.save(); x.translate(a, b); x.rotate(Math.PI / 4); x.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4); x.restore(); } });
    const at = {}; for (const p of g.players.slice().sort((a, b) => (a.pid === me?.pid) - (b.pid === me?.pid))) { const q = sq[Math.min(sq.length - 1, p.pos)], n = (at[p.pos] = (at[p.pos] || 0) + 1) - 1, a = X(q.x) + (n - .5) * 5, b = Y(q.z) - 7;
      x.beginPath(); x.arc(a, b, p.pid === me?.pid ? 4.6 : 3.6, 0, 7); x.fillStyle = colorSolid(p.color); x.fill(); x.lineWidth = p.pid === me?.pid ? 2 : 1.2; x.strokeStyle = p.pid === me?.pid ? '#fff' : 'rgba(255,255,255,.8)'; x.stroke(); }
  }
}
