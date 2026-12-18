// 骰桌物理：從正上方看的桌面，骰子會滑、轉、互撞、撞牆。
// 房主算一次，把軌跡（每格的位置、角度、點數）和最後結果放進遊戲狀態，大家照軌跡播動畫。
// 共用骰一直留在桌上，只有被撞到才會翻成新的點數。

export const TABLE = { W: 640, H: 300, R: 15 }; // R：骰子半邊長（碰撞當成圓形）

const STEP = 1 / 120, REC = 4, MAX_T = 4.2;
const WALL_E = 0.55, DIE_E = 0.75, DAMP = 1.5, DECEL = 140, STOP_V = 14;
const ROLL_DIST = 26; // 滾多遠翻一面
const HIT_FLIP = 35;  // 被撞的相對速度超過這個就一定翻面

const rnd = (a, b) => a + Math.random() * (b - a);
const r1 = v => Math.round(v);
const r2 = v => Math.round(v * 100) / 100;

// 骰子翻滾只會翻到相鄰的面（不會翻到自己或對面）
function adjacent(f) {
  const opts = [1, 2, 3, 4, 5, 6].filter(x => x !== f && x !== 7 - f);
  return opts[Math.floor(Math.random() * opts.length)];
}

// 開局把共用骰放在桌子中間附近
export function initialShared(n = 2) {
  const { W, H, R } = TABLE;
  const out = [];
  for (let i = 0; i < n; i++) {
    let x, y, tries = 0;
    do { x = rnd(W * 0.35, W * 0.65); y = rnd(H * 0.3, H * 0.7); tries++; }
    while (tries < 50 && out.some(o => Math.hypot(o.x - x, o.y - y) < R * 5));
    out.push({ x, y, a: 0, v: 1 + Math.floor(Math.random() * 6) });
  }
  return out;
}

// 每個座位從哪一邊丟：0 下、1 上、2 左、3 右
function launchFrom(edge, k, base) {
  const { W, H, R } = TABLE;
  const off = (k - 0.5) * R * 3;
  switch (edge % 4) {
    case 0: return { x: base * W + off, y: H - R - 2 };
    case 1: return { x: base * W + off, y: R + 2 };
    case 2: return { x: R + 2, y: base * H + off };
    default: return { x: W - R - 2, y: base * H + off };
  }
}

// shared: [{x,y,a,v}]；throwers: [{pid, edge, n}]
// 回傳 { shared:[{x,y,a,v}], own:{pid:[{x,y,a,v}]}, track:{dt, ids, frames}, hits:[t], dur }
export function rollTable(shared, throwers) {
  const { W, H, R } = TABLE;
  const dice = [];
  shared.forEach((s, i) => dice.push({ id: `s${i}`, kind: 'shared', x: s.x, y: s.y, a: s.a || 0, vx: 0, vy: 0, va: 0, f: s.v, roll: 0, live: true, start: 0 }));
  for (const t of throwers) {
    const along = t.edge % 4 < 2 ? rnd(0.25, 0.75) : rnd(0.3, 0.7);
    // 大家習慣往桌子中間丟，有時候會往共用骰那邊丟
    let tx = rnd(W * 0.3, W * 0.7), ty = rnd(H * 0.3, H * 0.7);
    if (shared.length && Math.random() < 0.5) {
      const sd = shared[Math.floor(Math.random() * shared.length)];
      tx = sd.x + rnd(-50, 50); ty = sd.y + rnd(-40, 40);
    }
    for (let k = 0; k < t.n; k++) {
      const p = launchFrom(t.edge, t.n === 1 ? 0.5 : k, along);
      const ang = Math.atan2(ty - p.y, tx - p.x) + rnd(-0.25, 0.25);
      const sp = rnd(620, 900) * (t.edge % 4 < 2 ? 0.85 : 1.15);
      dice.push({
        id: `${t.pid}:${k}`, kind: 'own', pid: t.pid, x: p.x, y: p.y, a: rnd(0, 6.28),
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, va: rnd(-14, 14), f: 1 + Math.floor(Math.random() * 6),
        roll: 0, live: false, start: rnd(0, 0.18),
      });
    }
  }
  const frames = [];
  const hits = [];
  let t = 0, n = 0;
  const record = () => frames.push(dice.map(d => (d.live ? [r1(d.x), r1(d.y), r2(d.a), d.f] : 0)));
  record();
  while (t < MAX_T) {
    t += STEP; n++;
    for (const d of dice) {
      if (!d.live && t >= d.start) d.live = true;
      if (!d.live) continue;
      const sp = Math.hypot(d.vx, d.vy);
      if (sp > 0) {
        const nsp = Math.max(0, sp - (sp * DAMP + DECEL) * STEP);
        if (nsp < STOP_V) { d.vx = 0; d.vy = 0; } else { d.vx *= nsp / sp; d.vy *= nsp / sp; }
        d.x += d.vx * STEP; d.y += d.vy * STEP;
        d.roll += nsp * STEP;
        while (d.roll >= ROLL_DIST) { d.roll -= ROLL_DIST; d.f = adjacent(d.f); }
      }
      d.a += d.va * STEP;
      d.va *= Math.max(0, 1 - 2.2 * STEP);
      if (Math.abs(d.va) < 0.3) d.va = 0;
      // 牆
      if (d.x < R) { d.x = R; if (d.vx < 0) { d.vx = -d.vx * WALL_E; if (-d.vx > 120) hits.push(t); } }
      if (d.x > W - R) { d.x = W - R; if (d.vx > 0) { d.vx = -d.vx * WALL_E; if (d.vx < -120) hits.push(t); } }
      if (d.y < R) { d.y = R; if (d.vy < 0) { d.vy = -d.vy * WALL_E; if (-d.vy > 120) hits.push(t); } }
      if (d.y > H - R) { d.y = H - R; if (d.vy > 0) { d.vy = -d.vy * WALL_E; if (d.vy < -120) hits.push(t); } }
    }
    // 互撞
    for (let i = 0; i < dice.length; i++) for (let j = i + 1; j < dice.length; j++) {
      const a = dice[i], b = dice[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.01, min = R * 2;
      if (dist >= min) continue;
      const nx = dx / dist, ny = dy / dist, push = (min - dist) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel < 0) {
        const j2 = -(1 + DIE_E) * rel / 2;
        a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny;
        const kick = Math.min(18, -rel / 40);
        a.va += rnd(-kick, kick); b.va += rnd(-kick, kick);
        if (-rel > HIT_FLIP) {
          // 被撞到的一定翻面（停在桌上的共用骰就是這樣才會變點數）
          for (const d of [a, b]) if (d.kind === 'shared' || Math.hypot(d.vx, d.vy) < 200) { d.f = adjacent(d.f); d.roll = 0; }
        }
        if (-rel > 90) hits.push(t);
      }
    }
    if (n % REC === 0) record();
    if (t > 0.3 && dice.every(d => d.live && d.vx === 0 && d.vy === 0 && d.va === 0)) break;
  }
  record();
  const out = { shared: [], own: {} };
  for (const d of dice) {
    const rest = { x: r1(d.x), y: r1(d.y), a: r2(d.a), v: d.f };
    if (d.kind === 'shared') out.shared.push(rest);
    else (out.own[d.pid] ||= []).push(rest);
  }
  // 撞擊聲去掉太密的
  const hs = [];
  for (const h of hits) if (!hs.length || h - hs[hs.length - 1] > 0.05) hs.push(Math.round(h * 1000) / 1000);
  out.track = { dt: STEP * REC, ids: dice.map(d => d.id), frames };
  out.hits = hs;
  out.dur = t;
  return out;
}
