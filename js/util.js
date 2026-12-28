import { ANIMALS, COLORS } from './data.js';

const PREFIX = 'foolsparty.next.'; // 新版的存檔（還在預覽版時就用這個名字，換成正式版後照用，進度和設定才接得上）
const OLD = 'foolsparty.', FROM_OLD = ['me', 'char', 'lastCode']; // v0.13.3 以前的名字、角色、邀請碼：新版還沒存過時拿來用
export const store = {
  get(k, def = null) { try { const v = localStorage.getItem(PREFIX + k); return v != null ? JSON.parse(v) : FROM_OLD.includes(k) ? JSON.parse(localStorage.getItem(OLD + k)) ?? def : def; } catch { return def; } },
  set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem(PREFIX + k); } catch { /* ignore */ } },
};

// 全形 2、半形 1
export function charWidth(ch) {
  const c = ch.codePointAt(0);
  if (c <= 0x7e) return 1;
  if (c >= 0xff61 && c <= 0xff9f) return 1; // 半形片假名
  return 2;
}
export function strWidth(s) { let w = 0; for (const ch of s) w += charWidth(ch); return w; }
export function truncWidth(s, max) {
  let w = 0, out = '';
  for (const ch of s) { const cw = charWidth(ch); if (w + cw > max) break; w += cw; out += ch; }
  return out;
}

export const randomAnimal = () => ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
export const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function genCode(n = 6) { let s = ''; for (let i = 0; i < n; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return s; }
export function genToken() { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }

export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}

let toastTimer = null;
export function toast(msg, ms = 2200) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// 同名玩家依進房順序加 2P、3P…（第一個不加）
export function nameSuffixes(list) {
  const seen = {}; const out = {};
  for (const m of list) { seen[m.name] = (seen[m.name] || 0) + 1; out[m.pid] = seen[m.name] > 1 ? `${seen[m.name]}P` : ''; }
  return out;
}

export function nameTag(name, colorId, suffix = '', extra = '') {
  const c = COLORS.find(x => x.id === colorId) || COLORS[0];
  return `<span class="nametag ${extra}" style="--pc:${c.solid || c.css};--pbg:${c.css}"><span class="nt-dot"></span>${esc(name)}${suffix ? `<small class="sfx">${suffix}</small>` : ''}</span>`;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

// 版本比較：回傳 -1 / 0 / 1
export function cmpVersion(a, b) {
  const pa = a.replace(/^v/, '').split('.').map(Number), pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0) ? -1 : 1; }
  return 0;
}
