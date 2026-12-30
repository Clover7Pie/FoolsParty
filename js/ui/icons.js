// 圖示：所有畫面都用這裡的圖，不用表情符號。
//   icon(id, cls)        單色圖示（game-icons.net），顏色跟著文字；cls 加 gold 變金色
//   item(id, cls)        彩色像素道具圖（藥水、遺物、技能書、金幣）
//   thing(kind, id, cls) 藥水／遺物 → 像素圖；技能 → 書本＋圖示
//   clean(文字)          把遊戲資料裡的表情符號拿掉
//   rich(文字)           把認得的表情符號換成圖示（會先跳脫 HTML）
//   iconTexture(id)      給 3D 用的貼圖（world.iconTexture）
import * as THREE from 'three';
import { GLYPHS } from './icon-data.js';
import { POTIONS, RELICS, SKILLS, CSKILLS, EVENTS, JOBS, FACTIONS, LOCATIONS, cskillGroup } from '../data.js';
import { esc } from '../util.js';
import { VERSION } from '../version.js';

// 事件的 id 有些和別的東西撞名，這裡對照
const EV = { knight: 'knight_ev', prayer: 'prayer_ev' };
export const evIcon = id => (EV[id] || (GLYPHS[id] ? id : 'event'));
export const has = id => !!GLYPHS[id];

// 彩色像素圖：assets/icons/items.png，一格 32×32，一排 8 個
const ITEMS = ['p_str', 'p_cure', 'p_blame', 'r_book', 'bk_str', 'bk_end', 'bk_int', 'bk_spi', 'bk_agi', 'bk_dex', 'bk_lv', 'coin', 'coins', 'lamp', 'p_int', 'p_agi', 'p_end', 'p_spi', 'p_dex', 'p_dice', 'p_smoke', 'p_hourglass', 'r_flag', 'r_rod', 'r_ride', 'r_three', 'r_pair', 'r_nose', 'r_bank', 'r_slipper', 'r_ear', 'r_carrot',
  'r_belt', 'r_diary', 'r_firework', 'r_compass', 'r_failnote', 'r_helmet', 'r_tumbler', 'r_potlid', 'r_glove', 'r_workglove', 'r_glasses', 'r_spring', 'r_photo', 'r_bandage', 'r_candle', 'r_picnic', 'r_herb', 'r_lottery', 'r_watch', 'r_card'];
const COLS = 8, ROWS = Math.ceil(ITEMS.length / COLS);
const ITEM_URL = `${new URL('../../assets/icons/items.png', import.meta.url).href}?${VERSION}`; // 帶版本號：圖改了格數，不能拿到快取裡的舊圖
const at = id => ITEMS.indexOf(id);

// 圖示的形狀放在網頁裡一份，其他地方用 <use> 取用（重畫時不會閃）
let ready = false;
export function initIcons() {
  if (ready) return; ready = true;
  const d = document.createElement('div');
  d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="ig-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c8"/><stop offset=".55" stop-color="#e8c474"/><stop offset="1" stop-color="#b9822f"/></linearGradient>
    ${Object.entries(GLYPHS).map(([k, p]) => `<symbol id="i-${k}" viewBox="0 0 512 512"><path d="${p}"/></symbol>`).join('')}</defs></svg>`;
  document.body.prepend(d.firstElementChild);
  document.documentElement.style.setProperty('--items', `url("${ITEM_URL}")`); document.documentElement.style.setProperty('--items-h', `${ROWS * 100}%`);
}
export const icon = (id, cls = '') => (GLYPHS[id] ? `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>` : '');
export const item = (id, cls = '') => { const i = at(id); return i < 0 ? '' : `<i class="px ${cls}" style="background-position:${((i % COLS) / (COLS - 1)) * 100}% ${((i / COLS | 0) / (ROWS - 1)) * 100}%"></i>`; };
export function thing(kind, id, cls = '') {
  if (kind === 'skill' && CSKILLS[id]) return `<span class="bk ${cls}">${item(`bk_${cskillGroup(id)}`)}${icon(id)}</span>`;
  if (kind === 'cskill') return `<span class="bk ${cls}">${item(`bk_${cskillGroup(id)}`)}${icon(id)}</span>`;
  if (at(id) >= 0) return item(id, cls);
  return icon(id, `${cls} gold`);
}
// 骰子的一面（介面上的平面骰子）
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const die = (v, cls = '', color = '') => `<span class="die v${v} ${cls}"${color ? ` style="--dc:${color}"` : ''} role="img" aria-label="${v} 點">${Array.from({ length: 9 }, (_, i) => `<i${PIP[v]?.includes(i) ? ' class="on"' : ''}></i>`).join('')}</span>`;

// ---------- 表情符號 ----------
const EMO = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])(?:\uFE0F|\u200D(?:\p{Extended_Pictographic}|[\u2620])\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu;
export const clean = s => String(s ?? '').replace(EMO, m => (/^[0-9©®]/.test(m) ? m : '')).replace(/\uFE0F|\u200D/g, '').replace(/ {2,}/g, ' ').trim();
const strip = e => e.replace(/\uFE0F/g, '');
const MAP = new Map();
const put = (src, fn) => { for (const [id, d] of Object.entries(src)) if (d.emoji && !MAP.has(strip(d.emoji))) MAP.set(strip(d.emoji), fn(id)); };
for (const [e, id] of Object.entries({ '🎲': 'die', '🛒': 'shop', '🏁': 'goal', '⬆': 'levelup', '✨': 'skill', '📘': 'skill', '💫': 'faint', '🌱': 'growth', '📍': 'start', '🏆': 'bigSuccess', '🗳': 'vote', '😈': 'demon', '⚡': 'c_cut', '💰': 'coin', '🔮': 'c_dream', '🧪': 'potion' })) MAP.set(e, icon(id));
put(POTIONS, id => item(id)); put(RELICS, id => item(id)); put(CSKILLS, id => icon(id)); put(SKILLS, id => icon(id));
put(EVENTS, id => icon(evIcon(id))); put(LOCATIONS, id => icon(id)); put(FACTIONS, id => icon(id)); put(JOBS, id => icon(id));
export const rich = s => esc(s).replace(EMO, m => (/^[0-9©®]/.test(m) ? m : MAP.get(strip(m)) || '')).replace(/\uFE0F|\u200D/g, '');

// ---------- 給 3D 用的貼圖 ----------
const cache = new Map(); let sheet = null;
const sheetImg = () => (sheet ||= new Promise(r => { const im = new Image(); im.onload = () => r(im); im.src = ITEM_URL; }));
function glyphOn(x, id, cx, cy, s, fill, line = '#1a1024', lw = 46) {
  const p = new Path2D(GLYPHS[id]); x.save(); x.translate(cx - s / 2, cy - s / 2); x.scale(s / 512, s / 512);
  if (line) { x.strokeStyle = line; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke(p); } x.fillStyle = fill; x.fill(p); x.restore();
}
export function iconTexture(id) {
  if (cache.has(id)) return cache.get(id);
  const c = document.createElement('canvas'); const x = c.getContext('2d'); let px = false;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const book = CSKILLS[id] ? `bk_${cskillGroup(id)}` : at(id) >= 0 ? id : null;
  if (book) {
    px = true; c.width = c.height = 32;
    sheetImg().then(im => { const i = at(book); x.drawImage(im, (i % COLS) * 32, (i / COLS | 0) * 32, 32, 32, 0, 0, 32, 32); t.needsUpdate = true; });
  } else {
    c.width = c.height = 128; const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#fff6d8'); g.addColorStop(.6, '#f0cf85'); g.addColorStop(1, '#c08a35');
    const k = EV[id] || (GLYPHS[id] ? id : 'event'); glyphOn(x, k, 64, 64, 112, g);
  }
  if (px) { t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.NearestFilter; }
  cache.set(id, t); return t;
}
