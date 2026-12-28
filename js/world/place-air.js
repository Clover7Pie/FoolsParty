// 空氣裡的東西：遠山、雲、飛塵、落葉、光束、蝴蝶、鳥。
import * as THREE from 'three';
import { RAMP, ramp, rng } from './tex.js';
import { texOf } from './place-kit.js';
import * as C from './tex-cards.js';

export function backdrop(K, group, T = {}) {
  const own = K.owned, tone = { value: new THREE.Color(1, 1, 1) }, hz = { value: new THREE.Color() }, add = (tex, x, y, z, w, h, tint = '#ffffff', rep = 1, k = .5) => { const c = new THREE.Color(tint), m = new THREE.ShaderMaterial({ fog: false, toneMapped: false, uniforms: { uMap: { value: tex }, uTone: tone, uHz: hz, uTint: { value: c }, uK: { value: k } },
    vertexShader: 'varying vec2 vUv; varying float vY; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: 'uniform sampler2D uMap; uniform vec3 uTone,uHz,uTint; uniform float uK; varying vec2 vUv; varying float vY; void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<.5) discard; gl_FragColor=vec4(mix(t.rgb*uTint*uTone,uHz,clamp(uK+(1.-uK)*exp(-max(vY-1.5,0.)*.28),0.,1.)),1.); }' }); const g = new THREE.PlaneGeometry(w, h); if (rep > 1) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * rep); } const o = new THREE.Mesh(g, m); o.position.set(x, y + h / 2, z); group.add(o); own.push(m, g); return o; };
  const wrap = t => { t.wrapS = THREE.RepeatWrapping; return t; };
  const B = T.back || {}; if (!B.noMountains) { add(wrap(texOf('mount1', () => C.mountainsPx(3))), 0, -2, -118, 330, 15.5, B.mount || '#ffffff', 3, .62); add(wrap(texOf('mount2', () => C.mountainsPx(8, 768, 110, ramp('#4f5c88', '#5f6e9a', '#7482aa', '#8b98ba', '#a9b2ca', '#dcd6d6')))), 30, -2, -92, 300, 10, B.mount || '#ffffff', 3, .5); }
  if (B.castle !== false) add(texOf('castle', () => C.castlePx()), B.castleX ?? 26, 3.4, -74, 20, 16, B.castleTint || '#ffffff', 1, .42);
  if (!B.noHills) for (const [i, z, y, h] of [[1, -66, 1.5, 6.6], [2, -52, 2.4, 5.6], [3, -41, 2.8, 5]]) add(wrap(texOf(`hills${i}`, () => C.hillsPx(i))), i * 7, y, z, 230, h, B.hill || '#ffffff', 230 / h * 72 / 768, [0, .55, .42, .3][i]);
  if (!B.noClouds) { const r = rng(5); for (let i = 0; i < 9; i++) { const t = texOf(`cloud${i % 3}`, () => C.cloudPx(i % 3 + 1)), w = 26 + r() * 22; const o = add(t, -110 + i * 28 + r() * 8, 11 + r() * 13, -135, w, w * .3, B.cloud || '#ffffff', 1, .25); K.anim.push({ g: new THREE.Group(), tick: (_, dt) => { o.position.x += dt * .25; if (o.position.x > 135) o.position.x = -135; } }); } }
  return { tone: tone.value, hz: hz.value };
}
// 飄在鏡頭附近的小東西：一直在鏡頭周圍的盒子裡循環
//   { n, colors, size, v:[vx,vy,vz], sway, glow, leaf }
export function motes(K, world, o) {
  const n = o.n || 80, r = rng(o.seed || 3), P = [], Q = [], cs = (o.colors || ['#fff2c4']).map(c => new THREE.Color(c)); for (let i = 0; i < n; i++) { P.push(r(), r(), r(), r()); const c = cs[(r() * cs.length) | 0]; Q.push(c.r, c.g, c.b, .6 + r() * .8); }
  const g = K.inst(n, [['iP', P, 4], ['iC', Q, 4]], new THREE.PlaneGeometry(1, 1)), v = o.v || [.25, -.06, 0];
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uT: K.uT, uC: { value: new THREE.Vector3() }, uL: { value: 1 } },
    vertexShader: `attribute vec4 iP,iC; uniform float uT; uniform vec3 uC; varying vec2 vUv; varying vec4 vC; void main(){ vUv=uv; vec3 box=vec3(26.,9.,18.); vec3 p=iP.xyz*box+vec3(${v.map(a => a.toFixed(3)).join(',')})*uT*(.6+iP.w*.8); p.x+=sin(uT*.7+iP.w*40.)*${(o.sway ?? .5).toFixed(2)}; p.y+=sin(uT*.9+iP.x*30.)*${((o.sway ?? .5) * .5).toFixed(2)}; vec3 o=uC+vec3(0.,1.,-2.)-box*.5; p=mod(p-o,box)+o; vec3 e=abs((p-o)/box-.5)*2.; float f=(1.-smoothstep(.75,1.,e.x))*(1.-smoothstep(.75,1.,e.y))*(1.-smoothstep(.75,1.,e.z));
      float s=${(o.size || .05).toFixed(3)}*iC.w; float a=uT*(1.5+iP.w*2.)+iP.y*20.; vec2 q=position.xy; ${o.leaf ? 'q.y*=.35+.65*abs(sin(a)); q=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*q;' : ''} vC=vec4(iC.rgb,f*${o.glow ? '(.45+.55*sin(a*1.3))' : '1.'}); gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)+vec4(q*s,0.,0.)); }`,
    fragmentShader: `uniform float uL; varying vec2 vUv; varying vec4 vC; void main(){ vec2 q=vUv-.5; ${o.leaf ? 'if(abs(q.x)+abs(q.y)*1.6>.5) discard; float a=1.;' : o.soft ? 'float a=max(0.,1.-length(q)*2.); a*=a;' : 'float a=1.;'} gl_FragColor=vec4(vC.rgb*${o.glow ? `uL*${(o.glow === true ? 1 : o.glow).toFixed(2)}*max(vC.a,0.)*a` : 'uL'},${o.glow ? '1.' : 'a*vC.a'}); }` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 8; me.name = 'motes'; K.owned.push(m); K.anim.push({ g: new THREE.Group(), tick: () => { m.uniforms.uC.value.set(world.cam.x, world.cam.y, world.cam.z); m.uniforms.uL.value = o.glow ? 1 : Math.min(1, .35 + world.look.sunI * .22); } }); return me;
}
// 光束：斜斜的亮帶，慢慢呼吸
export function shafts(K, list) {
  const A = [], B = []; for (const s of list) { A.push(s[0], s[1], s[2], s[3]); B.push(s[4], s[5] ?? .62); } const g = K.inst(list.length, [['iA', A, 4], ['iB', B, 2]], new THREE.PlaneGeometry(1, 1)), c = { value: new THREE.Color('#ffdca0') }, a = { value: .1 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: K.uT, uC: c, uA: a },
    vertexShader: 'attribute vec4 iA; attribute vec2 iB; varying vec2 vUv; varying float vS; void main(){ vUv=uv; vS=iA.x; vec2 q=position.xy*vec2(iA.w*2.,iB.x); q.x*=1.+(.5-uv.y)*.8; float c=cos(-iB.y),s=sin(-iB.y); q=vec2(q.x*c+q.y*s,-q.x*s+q.y*c); gl_Position=projectionMatrix*viewMatrix*vec4(iA.xyz+vec3(q.x,q.y,q.y*-.25),1.); }',
    fragmentShader: 'uniform float uT,uA; uniform vec3 uC; varying vec2 vUv; varying float vS; void main(){ float x=vUv.x; float b=.5+.5*sin(x*9.+vS+uT*.13)*sin(x*21.-uT*.21+vS*3.); float e=smoothstep(0.,.35,x)*smoothstep(1.,.65,x)*smoothstep(0.,.45,vUv.y)*smoothstep(1.,.7,vUv.y); gl_FragColor=vec4(uC*uA*e*(.45+.55*b)*(.85+.15*sin(uT*.5+vS)),1.); }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 7; me.name = 'shafts'; me.userData = { c, a }; K.owned.push(m); return me;
}
// 蝴蝶（在花附近拍翅膀）
export function flutter(K, spots, colors = ['#f2b04a', '#e88a5a', '#f6e0a8']) {
  const P = [], Q = []; spots.forEach(([x, y, z], i) => { P.push(x, y, z, i * 1.7); const c = new THREE.Color(colors[i % colors.length]); Q.push(c.r, c.g, c.b); }); const base = new THREE.PlaneGeometry(1, 1, 2, 1), g = K.inst(spots.length, [['iP', P, 4], ['iC', Q, 3]], base);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { uT: K.uT }, vertexShader: 'attribute vec4 iP; attribute vec3 iC; uniform float uT; varying vec2 vUv; varying vec3 vC; void main(){ vUv=uv; vC=iC; float t=uT*.5+iP.w; vec3 c=iP.xyz+vec3(sin(t)*1.3+sin(t*2.3)*.4,sin(t*3.1)*.22+abs(sin(uT*9.+iP.w))*.05,cos(t*1.4)*.6); float f=sin(uT*17.+iP.w*5.)*1.1; vec3 p=vec3(position.x*cos(f)*.12,position.y*.09+abs(position.x)*sin(f)*.1,abs(position.x)*sin(f)*.1); gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.); }', fragmentShader: 'varying vec2 vUv; varying vec3 vC; void main(){ vec2 q=floor(vUv*vec2(8.,7.)); float x=abs(q.x-3.5); if(x>3.2&&(q.y<1.||q.y>5.)) discard; gl_FragColor=vec4(x<1.?vC*.35:vC*(q.y>3.?1.:.8),1.); }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.name = 'butterflies'; K.owned.push(m); return me;
}
export function birds(K) {
  const P = [], r = rng(8); for (let i = 0; i < 9; i++) P.push(i * 1.1 + r(), Math.abs(i - 4) * .5 + r() * .4, r() * 1.4, r() * 9); const g = K.inst(9, [['iP', P, 4]], new THREE.PlaneGeometry(1, 1, 2, 1));
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { uT: K.uT }, vertexShader: 'attribute vec4 iP; uniform float uT; void main(){ float t=mod(uT*2.4,120.)-60.; vec3 c=vec3(t,11.5+sin(uT*.2)*1.2,-34.)+iP.xyz; float f=sin(uT*7.+iP.w); vec3 p=vec3(position.x*.8,abs(position.x)*f*.7+position.y*.09,0.); gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(.13,.11,.2,1.); }' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.name = 'birds'; K.owned.push(m); return me;
}
void RAMP;
