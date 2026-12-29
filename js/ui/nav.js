// 鍵盤操作：方向鍵在看得到的按鈕之間移動，Enter 按下去，Esc 關掉小窗。整個網頁共用，不用每個畫面各寫一次。
const vis = e => !e.disabled && !e.closest('[inert]') && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0;
// 最上面那一層：小窗 → 大面板 → 整個畫面
const layer = () => { const app = document.getElementById('app'), m = [...app.querySelectorAll('.modal.show')].filter(x => getComputedStyle(x).display !== 'none' && !x.classList.contains('vote')); return m.pop() || app; };
const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

export function bindNav() {
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input')) return;
    if (e.key === 'Escape') { const m = layer(), x = m.matches('.modal') && (m.querySelector('[data-x], [data-n]')); if (x) { e.preventDefault(); e.stopImmediatePropagation(); x.click(); } else { const b = document.querySelector('.title [data-a="back"], .cc [data-back]'); if (b && vis(b)) { e.preventDefault(); b.click(); } } return; }
    const d = DIR[e.key]; if (!d || document.querySelector('.flow.talk:not(.off)')) return; const list = [...layer().querySelectorAll('button')].filter(vis); if (!list.length) return; e.preventDefault();
    const cur = list.includes(document.activeElement) ? document.activeElement : null; if (!cur) { (list.find(x => x.matches('.t-menu .mi, .btn.go, .b3-tgt')) || list[0]).focus(); return; }
    const mid = x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [cx, cy] = mid(cur); let best = null, bd = 1e9;
    for (const x of list) { if (x === cur) continue; const [a, b] = mid(x), dx = a - cx, dy = b - cy, f = dx * d[0] + dy * d[1], s = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (f < 4 || s > f * 3 + 40) continue; const q = f + s * 2.2; if (q < bd) { bd = q; best = x; } }
    best?.focus();
  });
}
