// 每站表現最好的人戴的王冠：畫面上的頭像（crownImg）和 3D 小人（crownCanvas）用同一張圖。本遊戲自己畫的。
const INK = '#5a3320';
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="480" height="360"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M34 128 Q120 104 206 128 L206 116 Q120 92 34 116Z" fill="#a8651c"/>
<path d="M32 150 L20 62 L68 98 L120 30 L172 98 L220 62 L208 150 Q120 176 32 150Z" fill="#f6bd36"/>
<path d="M120 42 L172 108 L213 74 L203 146 Q162 160 120 162Z" fill="#dd9422" stroke="none" opacity=".62"/>
<path d="M30 74 L42 142 Q50 146 58 147 L50 92Z M104 66 L118 48 L112 150 L92 149Z" fill="#fff0a6" stroke="none" opacity=".85"/>
<path d="M29 128 Q120 152 211 128 L208 152 Q120 178 32 152Z" fill="#ffd65c"/>
<path d="M124 162 Q168 160 205 149 L208 134 Q168 146 124 148Z" fill="#dd9422" stroke="none" opacity=".6"/>
<circle cx="20" cy="56" r="13" fill="#ffe48a"/><circle cx="120" cy="24" r="16" fill="#ffe48a"/><circle cx="220" cy="56" r="13" fill="#ffe48a"/>
<path d="M120 88 L138 112 L120 136 L102 112Z" fill="#e0463c"/><ellipse cx="66" cy="121" rx="10" ry="11" fill="#4c9be0"/><ellipse cx="174" cy="121" rx="10" ry="11" fill="#4c9be0"/></g>
<path d="M118 96 L108 111 L118 113Z" fill="#ffb0a0"/><circle cx="63" cy="117" r="3.4" fill="#d8f0ff"/><circle cx="171" cy="117" r="3.4" fill="#d8f0ff"/><circle cx="115" cy="19" r="4.6" fill="#fffbe0"/><circle cx="16" cy="52" r="3.6" fill="#fffbe0"/><circle cx="216" cy="52" r="3.6" fill="#fffbe0"/></svg>`;
export const CROWN_URL = `data:image/svg+xml,${encodeURIComponent(SVG)}`;
export const crownImg = (cls = '') => `<img class="crn ${cls}" src="${CROWN_URL}" alt="王冠" draggable="false">`;
let cv = null;
export const crownCanvas = () => (cv ||= new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 480; c.height = 360; c.getContext('2d').drawImage(im, 0, 0, 480, 360); ok(c); }; im.onerror = no; im.src = CROWN_URL; }));
