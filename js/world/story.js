// 繪本風角色：手寫路徑畫成零件圖集（story-paint.js），再用骨架像紙偶一樣動起來。
// 每一隻先畫到自己的小畫布（一次繪製），場景裡只多一片面向鏡頭的板子，所以整隻的外框、邊緣光、影子、淡出都是一體的。
// 用法：makeHero／makeMonster 預設用這裡（?fig=pixel 才用像素小人）；介面和 Actor 一樣。
import * as THREE from 'three';
import { paintAtlas } from './story-paint.js';
import { SHEETS } from './sprites/data.js';
import { crownCanvas } from '../crown.js';

const folk = id => () => import('./story-folk.js').then(m => m.make(id));
const DEFS = { mage: () => import('./story-mage.js'), boar: () => import('./story-boar.js'), scout: () => import('./story-scout.js'), rabbit: () => import('./story-rabbit.js'), cat: () => import('./story-cat.js'), ghost: () => import('./story-ghost.js'), soul: () => import('./story-soul.js'), wisp: () => import('./story-wisp.js'), slime: () => import('./story-slime.js'), shroom: () => import('./story-shroom.js'), door: () => import('./story-door.js') }; for (const id of ['goblin1', 'goblin2', 'goblin3']) DEFS[id] = () => import('./story-goblin.js').then(m => m.make(id));
for (const id of ['thug1', 'thug2']) DEFS[id] = () => import('./story-thug.js').then(m => m.make(id)); for (const id of ['pirate1', 'pirate2']) DEFS[id] = () => import(`./story-${id}.js`);
Object.assign(DEFS, { salamander: () => import('./story-salamander.js'), whelp: () => import('./story-whelp.js'), babydragon: () => import('./story-babydragon.js'), dragon: () => import('./story-dragon.js') });
// 做好的角色才列進來；沒列的還是用像素角色
export const FIGS = { h_mage: 'mage', h_warrior: 'warrior', h_warrior2: 'warrior2', h_knight: 'knight', h_knight2: 'knight2', h_mage2: 'mage2', h_monk: 'monk', h_monk2: 'monk2', h_ranger: 'ranger', h_ranger2: 'ranger2', h_rogue: 'rogue', h_rogue2: 'rogue2', boar: 'boar', scout: 'scout', rabbit: 'rabbit', elder: 'elder', granny: 'granny', villager1: 'villager1', kid1: 'kid1', shopkeeper: 'shopkeeper', bride: 'bride', groom: 'groom', guest1: 'guest1', guest2: 'guest2', guest3: 'guest3', elf: 'elf', merchant: 'merchant', strong1: 'strong1', strong2: 'strong2', strong3: 'strong3', ghost: 'ghost', soul: 'soul', cat: 'cat', villager2: 'villager2', villager3: 'villager3', kid2: 'kid2', goblin1: 'goblin1', goblin2: 'goblin2', goblin3: 'goblin3', wisp: 'wisp', slime: 'slime', shroom: 'shroom', door: 'door', thug1: 'thug1', thug2: 'thug2', pirate1: 'pirate1', pirate2: 'pirate2', salamander: 'salamander', whelp: 'whelp', babydragon: 'babydragon', dragon: 'dragon', boss: 'boss', cook: 'cook', miner: 'miner', officer: 'officer', priest: 'priest' };
const FOLK = ['elder', 'granny', 'villager1', 'villager2', 'villager3', 'kid1', 'kid2', 'bride', 'groom', 'guest1', 'guest2', 'guest3', 'elf', 'merchant', 'shopkeeper', 'strong1', 'strong2', 'strong3'];
for (const id of FOLK) DEFS[id] = folk(id);
// 沒有像素圖、或像素圖的動作比較少的角色：補上動作表（只用到大小和每個動作幾格、每秒幾格；圖不會畫出來；第三個數字：1 會一直重複、2 播完停在最後）。只有繪本風才會載入這個檔，像素版不受影響
const ACTS = {
  wisp: { cast: [6, 10], cheer: [6, 10] }, slime: { cast: [6, 8], chew: [8, 8, 1], full: [8, 8, 1], spit: [10, 7], flat: [2, 2, 2], run: [10, 4], down: [2, 1] },
  shroom: { size: [44, 46], idle: [2, 2], talk: [8, 8, 1], sing: [8, 8], whisper: [4, 8, 1], point: [4, 8], laugh: [8, 8, 1], cheer: [8, 8], happy: [8, 8], gasp: [6, 6], shock: [6, 6], hurt: [6, 4], sad: [2, 2], give: [7, 5], walk: [8, 8], run: [12, 8], jump: [9, 3], down: [2, 1], sit: [2, 1] },
  salamander: { cast: [8, 8, 1], cheer: [8, 8], guard: [2, 2], walk: [8, 8], happy: [8, 8], down: [2, 1], sit: [2, 1], shock: [6, 2] },
  whelp: { cast: [8, 8, 1], cheer: [8, 8], guard: [2, 2], walk: [8, 8], happy: [8, 8], down: [2, 1], sit: [2, 1], shock: [6, 2] }, babydragon: { cast: [8, 8, 1], cheer: [8, 8], guard: [2, 2], walk: [9, 8], happy: [8, 8], give: [6, 4], down: [2, 1], sit: [2, 1], sad: [2, 2], shock: [6, 2], jump: [9, 3], panic: [12, 8] },
  dragon: { cheer: [8, 8], happy: [8, 8], cast: [6, 8, 1], guard: [2, 4], down: [2, 1] },
  boss: { idle: [2, 4], pose: [4, 8, 2], talk: [8, 8, 1], laugh: [8, 8, 1], taunt: [8, 8, 1], angry: [8, 8, 1], punch: [12, 11], throw: [12, 9], dodge: [12, 9], stagger: [8, 8, 1], beaten: [4, 8, 1], bow: [4, 8, 2], fly: [8, 8, 1], hover: [8, 8, 1], flyoff: [8, 8, 1], throne: [4, 4, 1], ride: [12, 8, 1], think: [4, 4, 1], sad: [2, 2, 1], sing: [8, 8, 1], kneel: [2, 2, 2], rest: [2, 2, 1] },
  cook: { talk: [8, 8, 1], laugh: [8, 8, 1], angry: [8, 8, 1], think: [4, 4, 1], nod: [8, 8, 1], no: [8, 8, 1], sad: [2, 2, 1], work: [8, 8, 1], sing: [4, 4, 1], kneel: [2, 2, 2], rest: [2, 2, 1], stir: [8, 8, 1], taste: [8, 14], chef: [8, 8, 1], wipe: [8, 8, 1] }, miner: { talk: [8, 8, 1], laugh: [8, 8, 1], angry: [8, 8, 1], think: [4, 4, 1], nod: [8, 8, 1], no: [8, 8, 1], sad: [2, 2, 1], work: [8, 8, 1], sing: [4, 4, 1], kneel: [2, 2, 2], rest: [2, 2, 1], hammer: [8, 6, 1], carry: [8, 8, 1], heavy: [8, 8, 1], lamp: [4, 4, 1] },
  officer: { talk: [8, 8, 1], laugh: [8, 8, 1], angry: [8, 8, 1], think: [4, 4, 1], nod: [8, 8, 1], no: [8, 8, 1], sad: [2, 2, 1], work: [8, 8, 1], sing: [4, 4, 1], kneel: [2, 2, 2], rest: [2, 2, 1], write: [8, 8, 1], salute: [4, 4, 2], read: [8, 8, 1], inspect: [4, 4, 1], stamp: [8, 7, 1] }, priest: { talk: [8, 8, 1], laugh: [8, 8, 1], angry: [8, 8, 1], think: [4, 4, 1], nod: [8, 8, 1], no: [8, 8, 1], sad: [2, 2, 1], work: [8, 8, 1], sing: [4, 4, 1], kneel: [2, 2, 2], rest: [2, 2, 1], bell: [8, 8, 1], doze: [4, 8, 1], sleep: [4, 8, 1], wake: [10, 9], bless: [4, 8, 1], pray: [4, 4, 1] },
  door: { size: [58, 83], idle: [2, 2], talk: [8, 8, 1], sing: [8, 8], think: [4, 4, 1], guard: [4, 4], point: [4, 4], happy: [8, 8], cheer: [8, 8], laugh: [8, 8, 1], sad: [4, 4], angry: [8, 8, 1], cast: [8, 8], attack: [10, 9], spit: [10, 9], spitout: [10, 9], hurt: [6, 4], shock: [6, 4], knock: [8, 5], eat: [10, 6, 2], chew: [8, 8, 1], open: [10, 12, 2], shut: [10, 8] },
};
for (const id in ACTS) { const { size, ...A } = ACTS[id], s = SHEETS[id] || { file: 'c_village', w: 1, h: 1, a: {} }, r = size ? [0, 0, size[0], size[1], -size[0] / 2, 0] : (s.a.idle_r || s.a.idle_d)[1]; SHEETS[id] = { ...s, a: { ...s.a } }; for (const n in A) SHEETS[id].a[`${n}_r`] ??= [A[n][0], ...Array(A[n][1]).fill(r)]; }
// 魔王、鎮上的人（廚師、礦工、官員、祭司）
// 主角：每一位照自己的立繪畫，各有一個檔（女法師 A 是最早畫的那張）
for (const id of ['warrior', 'warrior2', 'knight', 'knight2', 'mage2', 'monk', 'monk2', 'ranger', 'ranger2', 'rogue', 'rogue2']) DEFS[id] = () => import(`./story-${id}.js`);
DEFS.scout = () => import('./story-scout2.js'); for (const id of ['goblin1', 'goblin2', 'goblin3']) DEFS[id] = () => import('./story-gob.js').then(m => m.make(id));
for (const id of ['thug1', 'thug2', 'villager1', 'villager2', 'shopkeeper', 'villager3', 'elder', 'granny', 'kid1', 'kid2', 'elf', 'merchant', 'guest3', 'guest1', 'bride', 'groom', 'strong1', 'strong2', 'strong3']) DEFS[id] = () => import(`./story-${id}.js`);
DEFS.boss = () => import('./story-boss.js'); DEFS.guest2 = () => import('./story-guest2.js'); DEFS.miner = () => import('./story-miner.js'); for (const id of ['cook', 'priest']) DEFS[id] = () => import(`./story-${id}.js`); DEFS.officer = () => import('./story-officer.js');
const cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- 圖集（同一種角色共用） ----------
const cache = new Map(); let chain = Promise.resolve();
export const figInfo = {};
export function loadFigure(id) {
  let p = cache.get(id); if (p) return p;
  p = chain = chain.then(async () => {
    const def = await DEFS[id](), small = Math.min(screen.width, screen.height) < 500, at = await paintAtlas(def.PARTS, { scale: (small ? .5 : .7) * (def.SCALE || 1), width: def.AW || 2048 });
    const tex = new THREE.CanvasTexture(at.canvas); tex.flipY = false; tex.premultiplyAlpha = true; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4;
    figInfo[id] = { ms: at.ms, wall: at.wall, w: at.width, h: at.height }; return { def, tex, rig: buildRig(def), size: [at.width, at.height] };
  });
  cache.set(id, p); return p;
}
// 不在名單上、現在也沒有人在用的：把畫好的圖放掉
export const trimStory = keep => { const k = new Set(keep.map(x => FIGS[x])); for (const [id, p] of [...cache]) if (!k.has(id)) p.then(f => { if (f.used > 0 || cache.get(id) !== p) return; cache.delete(id); f.tex.dispose(); }); };
export const preloadStory = list => Promise.all([...new Set(list.map(x => FIGS[x]).filter(Boolean))].map(loadFigure));

// ---------- 骨架：把每個零件切成小格，算好每個頂點跟哪幾根骨頭 ----------
function buildRig(def) {
  const names = Object.keys(def.BONES), bi = Object.fromEntries(names.map((n, i) => [n, i])), bones = names.map(n => { const [parent, x, y] = def.BONES[n]; return { n, p: parent ? bi[parent] : -1, x, y }; });
  const pos = [], uv = [], tint = [], idx = [], W = [], parts = {}, warps = []; const by = Object.fromEntries(def.PARTS.map(p => [p.name, p]));
  for (const p of def.PARTS) {
    const src = p.use ? by[p.use] : p, u = src.uv, [bx0, by0, bx1, by1] = src.box, m = u.m, dx = p.dx || 0, dy = p.dy || 0, x0 = bx0 - m, y0 = by0 - m, x1 = bx1 + m, y1 = by1 + m, sk = def.SKIN[p.name], rigid = typeof sk === 'string' && !def.WARP?.[p.name];
    const nx = rigid ? 1 : Math.max(2, Math.round((x1 - x0) / 42)), ny = rigid ? 1 : Math.max(2, Math.round((y1 - y0) / 42)), v0 = pos.length / 2;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, y = y0 + (y1 - y0) * j / ny; pos.push(x + dx, y + dy); uv.push(u.u + (x - u.x0) * u.ku, u.v + (y - u.y0) * u.kv); tint.push(p.tint || 0); W.push(weights(sk, x + dx, y + dy)); }
    const i0 = idx.length; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = v0 + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, c, b, d); }
    parts[p.name] = { v0, v1: pos.length / 2, i0, i1: idx.length }; if (def.WARP?.[p.name]) warps.push([p.name, def.WARP[p.name]]);
  }
  // 骨頭鏈：頂點投影到折線上，接頭附近兩根骨頭平均分（彎起來是圓的，不會折出尖角）
  function weights(sk, x, y) {
    if (typeof sk === 'string') return [[bi[sk], 1]]; if (typeof sk === 'function') return sk(x, y).map(([n, w]) => [bi[n], w]);
    const B = sk.b.map(n => bones[bi[n]]), P = [...B.map(b => [b.x, b.y]), sk.end]; let best = 1e9, s = 0, S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    for (let i = 0; i < P.length - 1; i++) { const [ax, ay] = P[i], ex = P[i + 1][0] - ax, ey = P[i + 1][1] - ay, L2 = ex * ex + ey * ey, t = cl(((x - ax) * ex + (y - ay) * ey) / L2, 0, 1), d = Math.hypot(x - ax - ex * t, y - ay - ey * t); if (d < best) { best = d; s = S[i] + Math.sqrt(L2) * t; } }
    const w = new Array(B.length).fill(0); let rest = 1; for (let i = B.length - 1; i > 0; i--) { const r = Math.min(S[i] - S[i - 1], S[i + 1] - S[i]) * (sk.k ?? .7), k = sm((s - S[i] + r) / (2 * r)); w[i] = rest * k; rest *= 1 - k; } w[0] = rest;
    return w.map((v, i) => [bi[sk.b[i]], v]).filter(a => a[1] > .004);
  }
  const n = pos.length / 2, wi = new Uint8Array(n * 3), ww = new Float32Array(n * 3); W.forEach((a, i) => { a.sort((p, q) => q[1] - p[1]); const t = a.slice(0, 3).reduce((s, q) => s + q[1], 0); a.slice(0, 3).forEach(([b, w], k) => { wi[i * 3 + k] = b; ww[i * 3 + k] = w / t; }); });
  return { bones, bi, pos: new Float32Array(pos), uv: new Float32Array(uv), tint: new Float32Array(tint), idx: new Uint16Array(idx), wi, ww, n, parts, warps };
}

// ---------- 小畫布 ----------
const cam2 = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), scene2 = new THREE.Scene(); scene2.matrixAutoUpdate = false; let host = null;
const partMat = () => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  uniforms: { map: { value: null }, uD: { value: new THREE.Vector3() }, uM: { value: new THREE.Vector3() }, uL: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector4() }, uSharp: { value: 0 }, uGlow: { value: 0 } },
  vertexShader: 'attribute float tint; attribute vec2 tuv; uniform vec4 uBox; varying vec2 v; varying float vT; void main(){ v=tuv; vT=tint; gl_Position=vec4((position.x-uBox.x)/uBox.z*2.-1.,(position.y-uBox.y)/uBox.w*2.-1.,0.,1.); }',
  // 遠看時（圖縮得很小）把對比拉高一點，線和五官才不會糊掉；灰階的部分換成玩家顏色
  fragmentShader: `uniform sampler2D map; uniform vec3 uD,uM,uL; uniform float uSharp,uGlow; varying vec2 v; varying float vT;
    void main(){ vec4 c=texture2D(map,v,-.35); if(uSharp>0.){ vec4 b=texture2D(map,v,1.9); if(b.a>.3&&c.a>.3){ vec3 k=c.rgb/c.a-b.rgb/b.a; c.rgb=clamp(c.rgb+k*uSharp*c.a,vec3(0.),vec3(c.a)); } }
    if(vT>1.5) c*=uGlow; else if(vT>.5&&c.a>.01){ vec3 q=c.rgb/c.a; float mx=max(q.r,max(q.g,q.b)),mn=min(q.r,min(q.g,q.b)),s=mx>0.?(mx-mn)/mx:0.,k=1.-smoothstep(.16,.32,s); float l=mx/.66; vec3 t=l<1.?mix(uD,uM,smoothstep(.25,1.,l)):mix(uM,uL,min(1.,(l-1.)*2.2)); c.rgb=mix(q,t,k)*c.a; }
    gl_FragColor=c; }` });
const sr = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
const mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// 場景裡那片板子：整隻的外框（遠看時至少一個像素粗）、邊緣光、變色
function boardMat(u) {
  const m = new THREE.MeshLambertMaterial({ map: new THREE.Texture(), alphaTest: .3, transparent: true, depthWrite: true, emissive: '#ffffff', emissiveIntensity: .3, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 uMix; uniform vec2 uPx; uniform float uRim, uFlip, uFlat, uOut; uniform vec3 uInk;
      vec3 s2l(vec3 c){ return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5); } float vn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`)
      .replace('#include <map_fragment>', `vec4 st=texture2D(map,vMapUv); vec2 fw=vec2(length(dFdx(vMapUv)),length(dFdy(vMapUv)));
        vec2 R=max(uPx*uOut*(.72+.56*vn2(vMapUv/uPx*.11)),fw*.95); float dl=0.; for(int i=0;i<12;i++){ float an=float(i)*.5236; vec2 dr=vec2(cos(an),sin(an)); dl=max(dl,smoothstep(.45,.95,texture2D(map,vMapUv+dr*R).a)); if(i%2==0) dl=max(dl,smoothstep(.45,.95,texture2D(map,vMapUv+dr*R*.5).a)); }
        float ea=max(st.a,dl); vec3 inkc=uInk*(.86+.3*vn2(vMapUv/uPx*.3))*mix(1.,.6,smoothstep(2.5,9.,fw.y/uPx.y)); vec3 cc=(st.rgb+inkc*max(0.,ea-st.a))/max(ea,.001); { float sm=smoothstep(3.,11.,fw.y/uPx.y); vec3 k3=cc*cc*(3.-2.*cc); cc=mix(cc,k3,.34*sm)*(1.+.07*sm); } diffuseColor=vec4(s2l(clamp(cc,0.,1.)),diffuseColor.a*ea);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb;')
      .replace('#include <opaque_fragment>', `vec2 rp=max(uPx*9.,fw*1.2); float ra=texture2D(map,vMapUv+vec2(-rp.x*uFlip,0.)).a, rb=texture2D(map,vMapUv+vec2(0.,rp.y)).a; float rim=clamp((1.-ra)+(1.-rb)*.6,0.,1.)*uRim*st.a;
        // 光只取一半的顏色、太亮就壓住：顏料本來的顏色要看得出來，藍的不會被夕陽染成紫的
        { vec3 al=max(diffuseColor.rgb,vec3(.004)), li=outgoingLight/al; float lu=dot(li,vec3(.3,.55,.15)); li=mix(vec3(lu),li,.3)*(mix(.86,1.08*(1.-exp(-lu*1.05)),.55)*1.1*smoothstep(0.,.12,lu)/max(lu,.001))*vec3(.95,1.,1.05); outgoingLight=al*li; float gy=dot(outgoingLight,vec3(.3,.55,.15)); outgoingLight=mix(vec3(gy),outgoingLight,.87); }
        outgoingLight+=(diffuseColor.rgb*.75+.02)*vec3(1.,.80,.56)*rim*(1.-smoothstep(.0,.9,dl-st.a)); outgoingLight=mix(outgoingLight,uMix.rgb*mix(dot(outgoingLight,vec3(.38))*1.9+.03,1.,uFlat),uMix.a);
        #include <opaque_fragment>`);
  };
  m.forceSinglePass = true; m.customProgramCacheKey = () => 'story-v1'; return m;
}

// ---------- 王冠 ----------
// 上一站表現最好的人戴著（actor.setCrown）。跟零件一起畫進小畫布、黏在頭的骨頭上，所以會跟著頭動，也有一樣的外框
// 每個主角戴在哪裡：[中心 x, 底邊 y, 寬, 傾斜]（骨架的座標）
const CROWN = { mage: [420, 190, 330, -.16], mage2: [334, 187, 320, -.2], warrior: [462, 145, 350, .04], warrior2: [447, 128, 350, .04], knight: [447, 138, 350, .04], knight2: [462, 130, 350, .04], monk: [480, 130, 350, .04], monk2: [484, 122, 350, .04], ranger: [452, 143, 330, .02], ranger2: [432, 122, 350, .04], rogue: [462, 147, 350, .04], rogue2: [470, 130, 350, .04] };
let crownTex = null; const crownMap = () => (crownTex ||= crownCanvas().then(c => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; }));

// ---------- 角色 ----------
export const storyActor = Actor => class StoryActor extends Actor {
  constructor(world, id, opt = {}) {
    super(world, id, opt); this.story = FIGS[id]; this.soft = true; this.clock = 0; this.at = 0; this.seed = Math.random() * 100; this.auto = true;
    this.mat.dispose(); this.tx = { ok: false }; const u = this.u = { uMix: { value: new THREE.Vector4(1, 1, 1, 0) }, uFlat: { value: 0 }, uPx: { value: new THREE.Vector2(.001, .001) }, uRim: { value: .5 }, uFlip: { value: 1 }, uOut: { value: 2.6 }, uInk: { value: new THREE.Vector3(...sr('#5d3527')) } };
    this.mat = this.mesh.material = boardMat(u); this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.mat.map, alphaTest: .5, side: THREE.DoubleSide });
    this.mesh.onBeforeRender = () => {}; this.color = opt.color; this.ready = loadFigure(this.story).then(f => { if (!this.dead) this.setup(f); });
  }
  setup(f) {
    const { def, tex, rig } = f; f.used = (f.used || 0) + 1; this.fig = f; this.def = def; this.rig = rig; const K = this.K = def.K, [fx, fy] = def.FOOT; this.height = def.H * K; this.width = def.W * K; this.shadow.scale.set(cl(this.width * .8, .5, 2.4), 1, cl(this.width * .24, .26, .56)); this.shadow.position.z = -.05;
    const [x0, y0, x1, y1] = def.VIEW, w = x1 - x0, h = y1 - y0, p = this.geo.attributes.position; this.vw = [x0, y0, w, h];
    p.setXYZ(0, (x0 - fx) * K, (fy - y1) * K, 0); p.setXYZ(1, (x1 - fx) * K, (fy - y1) * K, 0); p.setXYZ(2, (x0 - fx) * K, (fy - y0) * K, 0); p.setXYZ(3, (x1 - fx) * K, (fy - y0) * K, 0); this.quad = p.array.slice(); p.needsUpdate = true; this.geo.boundingSphere.set(new THREE.Vector3(0, .9, 0), 4);
    this.u.uPx.value.set(1 / w, 1 / h);
    const g = this.pg = new THREE.BufferGeometry(); this.pp = new THREE.BufferAttribute(new Float32Array(rig.n * 3), 3); this.pp.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pp); g.setAttribute('tuv', new THREE.BufferAttribute(rig.uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(rig.tint, 1)); g.setIndex(new THREE.BufferAttribute(rig.idx, 1));
    const m = this.pm = partMat(); m.uniforms.map.value = tex; m.uniforms.uBox.value.set(x0, y1, w, -h); this.recolor(this.color);
    this.part = new THREE.Mesh(g, m); this.part.frustumCulled = false; this.part.matrixAutoUpdate = false;
    this.M = rig.bones.map(() => [1, 0, 0, 1, 0, 0]); this.ch = {}; this.from = null; this.spr = {}; for (const k in def.SPRING || {}) this.spr[k] = { x: 0, v: 0, px: NaN, py: NaN, ax: 0, ay: 0 };
    this.setCrown(this.crowned); this.anim2 = null; this.face_ = {}; this.lod(512); this.pose(0); this.draw(); this.tx.ok = true; this.key = ''; this.apply();
  }
  // 戴上／拿下王冠
  setCrown(on) {
    this.crowned = !!on; this.hat = on ? .27 : 0; if (!this.part || !CROWN[this.story] || !!this.crown === this.crowned) return;
    if (!on) { this.part.remove(this.crown); this.crown.geometry.dispose(); this.crown.material.dispose(); this.crown = null; return; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('tuv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(4), 1)); g.setIndex([0, 1, 2, 2, 1, 3]);
    const m = partMat(), c = this.crown = new THREE.Mesh(g, m); m.uniforms.uBox.value.copy(this.pm.uniforms.uBox.value); c.frustumCulled = false; c.matrixAutoUpdate = false; c.renderOrder = 1; c.visible = false; this.part.add(c); crownMap().then(t => { m.uniforms.map.value = t; c.visible = true; }).catch(() => {});
  }
  crownAt() { const [cx, by, w, r] = CROWN[this.story], h = w * .75, m = this.M[this.rig.bi.head], p = this.crown.geometry.attributes.position, cs = Math.cos(r), sn = Math.sin(r); [[-w / 2, -h], [w / 2, -h], [-w / 2, 0], [w / 2, 0]].forEach(([x, y], i) => { const X = cx + x * cs - y * sn, Y = by + x * sn + y * cs; p.setXYZ(i, m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5], 0); }); p.needsUpdate = true; }
  recolor(c) { if (!this.pm) return; const u = this.pm.uniforms, b = sr(c || '#a58d38'), warm = [.62, .5, .28], m = mixv(b, warm, .16); u.uM.value.fromArray(m); u.uD.value.fromArray(mixv(m.map(v => v * .36), [.16, .08, .14], .4)); u.uL.value.fromArray(mixv(m, [1, .93, .74], .46)); }
  lod(n) { if (this.res === n) return; this.res = n; const o = this.rt; this.rt = new THREE.WebGLRenderTarget(Math.round(n * this.vw[2] / this.vw[3]), n, { depthBuffer: false, stencilBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.rt.texture.anisotropy = 4; this.mat.map = this.mesh.customDepthMaterial.map = this.rt.texture; o?.dispose(); }
  play(a, o) { const was = this.anim, k = ACTS[this.id]?.[a]?.[2], r = super.play(a, k ? { loop: k === 1, hold: k === 2, ...o } : o); if (this.anim !== was || !this.loop) this.at = 0; return r; }
  apply() {
    if (!this.quad) return; const f = this.flip ? -1 : 1; if (this.key === f) return; this.key = f; this.u.uFlip.value = f; const p = this.geo.attributes.position, uv = this.geo.attributes.uv, q = this.quad; for (let i = 0; i < 4; i++) p.setX(i, q[i * 3] * f); p.needsUpdate = true; for (let i = 0; i < 4; i++) uv.setXY(i, i & 1, i >> 1); uv.needsUpdate = true; for (const k in this.spr) this.spr[k].px = NaN;
  }
  tick(dt0) {
    super.tick(dt0); if (!this.rig || !this.root.visible || !this.mesh.visible) return;
    const dt = Math.min(.05, this.stage ? dt0 * this.constructor.time.k : dt0); this.frameN = (this.frameN || 0) + 1; this.clock += dt; this.at += dt * this.speed;
    // 畫面上多大就用多大的小畫布
    const c = this.world.cam, px = this.height / (2 * c.dist * Math.tan(c.fov * Math.PI / 360)) * this.world.renderer.domElement.height; this.px = px * this.world.h / this.world.renderer.domElement.height; if (!this.fixRes) { const want = px * this.vw[3] / this.def.H * 1.25, n = want < 230 ? 256 : want < 470 ? 512 : 1024; if (n > this.res || (n < this.res && want < this.res * .4)) this.lod(n); }
    if (this.px < 150 && this.anim === 'idle' && this.frameN % 2) { this.skip = (this.skip || 0) + dt; return; } this.pose(dt + (this.skip || 0)); this.skip = 0; this.draw();
  }
  // 動作 → 骨頭角度 → 彈簧（帽尖、辮子、袖子、裙子慢半拍）→ 頂點
  pose(dt) {
    const { def, rig, ch } = this, F = this.frames(), n = F.length - 1, u = Math.min(1, (this.fr + Math.min(1, this.ft * F[0])) / n), small = this.small = this.px ? cl((230 - this.px) / 130, 0, 1) : 0;
    if (this.anim !== this.anim2) { this.from = { ...ch }; this.bl = 0; this.anim2 = this.anim; }
    const P = {}; this.fc = { eyes: 'open', mouth: 'smile', brow: 0, browA: 0 }; def.pose(P, this.fc, { anim: this.anim, u, t: this.at, clock: this.clock + this.seed, n, small, blink: this.blinkNow(dt), actor: this });
    this.bl = Math.min(1, (this.bl ?? 1) + dt / (def.BLEND?.[this.anim] ?? .12)); const k = sm(this.bl); for (const q in ch) if (!(q in P)) P[q] = q.endsWith('.sx') || q.endsWith('.sy') ? 1 : 0; for (const q in P) { const a = this.from?.[q] ?? (q.endsWith('.sx') || q.endsWith('.sy') ? 1 : 0); ch[q] = a + (P[q] - a) * k; }
    const v = this.root.position, wx = this.lastW ? (v.x - this.lastW.x) : 0, wy = this.lastW ? v.y + this.hop - this.lastW.y : 0; this.lastW = { x: v.x, y: v.y + this.hop }; const far = Math.abs(wx) > 1.5; const mvx = dt && !far ? wx / dt / this.K * (this.flip ? -1 : 1) : 0, mvy = dt && !far ? -wy / dt / this.K : 0;
    const { bones } = rig, M = this.M;
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i], p = b.p >= 0 ? M[b.p] : null, name = b.n; let r = ch[name + '.r'] || 0; const tx = ch[name + '.x'] || 0, ty = ch[name + '.y'] || 0, sx = ch[name + '.sx'] ?? 1, sy = ch[name + '.sy'] ?? 1, s = this.spr[name], jx = b.x + tx, jy = b.y + ty;
      const wxp = p ? p[0] * jx + p[2] * jy + p[4] : jx, wyp = p ? p[1] * jx + p[3] * jy + p[5] : jy;
      if (s) {
        const D = def.SPRING[name], pr = p ? Math.atan2(p[1], p[0]) : 0; let vx = 0, vy = 0; if (dt && !Number.isNaN(s.px)) { vx = cl((wxp - s.px) / dt + mvx, -2600, 2600); vy = cl((wyp - s.py) / dt + mvy, -2600, 2600); } s.px = wxp; s.py = wyp;
        // 往下垂的東西（g）不跟著身體轉；移動時往後飄，落下時往上翻
        let g = -(pr + r) * D.g; g = Math.atan2(Math.sin(g), Math.cos(g)); const goal = cl(g + vx * D.v + vy * (D.vy || 0) + (D.wind || 0) * Math.sin(this.clock * 1.7 + this.seed + b.x * .01), -D.max, D.max); const st = Math.max(1, Math.ceil(dt / .012)), h = dt / st; for (let q = 0; q < st; q++) { s.v += ((goal - s.x) * D.w * D.w - 2 * D.z * D.w * s.v) * h; s.x += s.v * h; } s.x = cl(s.x, -D.max * 1.25, D.max * 1.25); if (!D.shear) r += s.x;
      }
      const cr = Math.cos(r), sn = Math.sin(r), A = cr * sx, B = sn * sx, C = -sn * sy, E = cr * sy, X = jx - (A * b.x + C * b.y), Y = jy - (B * b.x + E * b.y), m = M[i];
      if (p) { m[0] = p[0] * A + p[2] * B; m[1] = p[1] * A + p[3] * B; m[2] = p[0] * C + p[2] * E; m[3] = p[1] * C + p[3] * E; m[4] = p[0] * X + p[2] * Y + p[4]; m[5] = p[1] * X + p[3] * Y + p[5]; } else { m[0] = A; m[1] = B; m[2] = C; m[3] = E; m[4] = X; m[5] = Y; }
    }
    const { pos, wi, ww, parts } = rig, o = this.pp.array, src = this.tmpv || (this.tmpv = new Float32Array(pos.length)); src.set(pos);
    for (const [name, f] of rig.warps) { const p = parts[name]; for (let i = p.v0; i < p.v1; i++) { const q = f(pos[i * 2], pos[i * 2 + 1], ch, this); src[i * 2] = q[0]; src[i * 2 + 1] = q[1]; } }
    for (let i = 0; i < rig.n; i++) { const x = src[i * 2], y = src[i * 2 + 1]; let X = 0, Y = 0; for (let k2 = 0; k2 < 3; k2++) { const w = ww[i * 3 + k2]; if (!w) break; const m = M[wi[i * 3 + k2]]; X += w * (m[0] * x + m[2] * y + m[4]); Y += w * (m[1] * x + m[3] * y + m[5]); } o[i * 3] = X; o[i * 3 + 1] = Y; }
    const hide = def.show(this.fc, this); for (const nme in parts) if (hide[nme]) { const p = parts[nme]; for (let i = p.v0; i < p.v1; i++) o[i * 3] = o[i * 3 + 1] = -9999; }
    if (this.crown) this.crownAt(); this.pp.needsUpdate = true; this.pm.uniforms.uGlow.value = ch.glow || 0; this.pm.uniforms.uSharp.value = .15 + small * .75; 
  }
  blinkNow(dt) { if (this.bk == null) this.bk = 1.5 + Math.random() * 3; this.bk -= dt; if (this.bk < -.16) this.bk = 1.8 + Math.random() * 3.6; return this.bk < 0; }
  draw() {
    const r = this.world.renderer, rt0 = r.getRenderTarget(), a0 = r.getClearAlpha(), ac = r.autoClear; if (host !== this.part) { if (host) scene2.remove(host); scene2.add(this.part); host = this.part; }
    r.setClearAlpha(0); r.autoClear = true; r.setRenderTarget(this.rt); r.render(scene2, cam2); r.setRenderTarget(rt0); r.setClearAlpha(a0); r.autoClear = ac;
  }
  dispose() { if (this.fig) { this.fig.used--; this.fig = null; } super.dispose(); this.rt?.dispose(); this.setCrown(false); this.pg?.dispose(); this.pm?.dispose(); this.mesh.customDepthMaterial?.dispose(); if (host === this.part) { scene2.remove(host); host = null; } }
};

// 道具（story-props.js）、對話框大頭（story-props-face.js）共用
export { boardMat };
