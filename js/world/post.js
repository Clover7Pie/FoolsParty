// 後製：場景（HDR＋深度）→ 景深（看深度，不是只看畫面上下）→ 泛光 → 調色。
// 全部自己寫，半解析度做重的部分，低畫質也保留同樣的樣子（只是取樣少一點）。
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (fs, u, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), defines, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
const DEPTH = `uniform sampler2D tDepth; uniform float uNear,uFar; uniform vec4 uFocus; // 對焦距離、清楚的前後範圍、模糊加重的距離
  float viewZ(vec2 uv){ float d=texture2D(tDepth,uv).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
  float coc(float z){ float f=(z-uFocus.x-uFocus.y)/uFocus.w, n=(uFocus.x-uFocus.z-z)/(uFocus.w*.42); return z>uFocus.x?clamp(f,0.,1.):-clamp(n,0.,1.); }`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const V2 = () => new THREE.Vector2(1, 1);
    this.down = mat(`${DEPTH} uniform sampler2D tMap; uniform vec2 uPx; varying vec2 vUv;
      void main(){ vec3 c=vec3(0.); float w=0.,z=1e5; for(int i=0;i<4;i++){ vec2 o=(vec2(float(i%2),float(i/2))-.5)*uPx; vec3 s=min(texture2D(tMap,vUv+o).rgb,vec3(14.)); float k=1./(1.+max(s.r,max(s.g,s.b))); c+=s*k; w+=k; z=min(z,viewZ(vUv+o)); }
      gl_FragColor=vec4(c/w,coc(z)*.5+.5); }`, { tMap: null, tDepth: null, uNear: .5, uFar: 300, uFocus: new THREE.Vector4(20, 6, 5, 20), uPx: V2() });
    this.dof = mat(`uniform sampler2D tMap; uniform vec2 uR; varying vec2 vUv;
      void main(){ vec4 c=texture2D(tMap,vUv); float cc=c.a*2.-1.; vec3 a=c.rgb; float w=1.,near=0.; float n=float(TAPS);
        float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
        for(int i=1;i<=TAPS;i++){ float t=(float(i)-.3)/n, r=sqrt(t), th=float(i)*2.39996+rot; vec2 o=vec2(cos(th),sin(th))*r; vec4 s=texture2D(tMap,vUv+o*uR); float sc=s.a*2.-1.;
          float reach=sc<0.?-sc:min(sc,max(cc,0.)); float k=smoothstep(r-.25,r+.12,reach); k*=1.+max(0.,dot(s.rgb,vec3(.33))-.8)*.6; a+=s.rgb*k; w+=k; near+=sc<0.?smoothstep(r-.25,r+.12,-sc):0.; }
        near=clamp(near/n*2.4,0.,1.); gl_FragColor=vec4(a/w,max(near,smoothstep(.04,.55,abs(cc)))); }`, { tMap: null, uR: V2() }, { TAPS: 18 });
    this.pre = mat(`uniform sampler2D tMap; uniform float uT; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=(vec2(float(i%2),float(i/2))-.5)*uPx; c+=min(texture2D(tMap,vUv+o).rgb,vec3(8.)); } c*=.25;
      float l=max(c.r,max(c.g,c.b)); float s=clamp(l-uT+.4,0.,.8); s=s*s/1.6; gl_FragColor=vec4(c*max(s,l-uT)/max(l,1e-4),1.); }`, { tMap: null, uT: .95, uPx: V2() });
    this.bdn = mat('uniform sampler2D tMap; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c=texture2D(tMap,vUv).rgb*4.; c+=texture2D(tMap,vUv+uPx*vec2(1.,1.)).rgb+texture2D(tMap,vUv+uPx*vec2(-1.,1.)).rgb+texture2D(tMap,vUv+uPx*vec2(1.,-1.)).rgb+texture2D(tMap,vUv-uPx).rgb; gl_FragColor=vec4(c/8.,1.); }', { tMap: null, uPx: V2() });
    this.bup = mat('uniform sampler2D tMap; uniform vec2 uPx; varying vec2 vUv; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float k=(2.-abs(float(x)))*(2.-abs(float(y))); c+=texture2D(tMap,vUv+vec2(float(x),float(y))*uPx).rgb*k; } gl_FragColor=vec4(c/16.,1.); }', { tMap: null, uPx: V2() });
    this.bup.blending = THREE.AdditiveBlending; this.bup.transparent = true;
    this.fin = mat(`${DEPTH} uniform sampler2D tMap,tDof,tBloom; uniform float uBloom,uExp,uSat,uVig,uFade,uGrain; uniform vec3 uLift,uGain; uniform vec4 uFlash; uniform vec2 uHp; varying vec2 vUv;
      vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(tMap,vUv).rgb; vec4 b=vec4(0.); for(int i=0;i<4;i++) b+=texture2D(tDof,vUv+(vec2(float(i%2),float(i/2))-.5)*uHp); b*=.25;
        float k=max(smoothstep(.04,.5,abs(coc(viewZ(vUv)))),b.a*b.a); k=clamp(k,0.,1.); c=mix(c,b.rgb,k);
        c+=texture2D(tBloom,vUv).rgb*uBloom; c=film(c*uExp*.8); c=mix(c,c*c*(3.-2.*c),.32); // 對比拉開一點，暗的地方沉下去
        float l=dot(c,vec3(.25,.6,.15)); c=mix(vec3(l),c,uSat); c=c*uGain+uLift*(1.-l)*(1.-l);
        vec2 q=(vUv-.5)*vec2(1.08,1.02); float v=smoothstep(.27,.78,length(q)); v=max(v,smoothstep(.36,.54,abs(q.y))*.42); c=mix(c,c*vec3(.20,.18,.30),v*uVig); // 四個角和上下緣暗下來，視線留在中間
        c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;
        c=mix(c,uFlash.rgb,uFlash.a); c*=1.-uFade; gl_FragColor=vec4(c,1.); }`,
    { tMap: null, tDof: null, tBloom: null, tDepth: null, uNear: .5, uFar: 300, uFocus: this.down.uniforms.uFocus.value, uBloom: .5, uExp: 1, uSat: 1.12, uVig: .6, uFade: 0, uGrain: .012, uLift: new THREE.Vector3(), uGain: new THREE.Vector3(1, 1, 1), uFlash: new THREE.Vector4(1, 1, 1, 0), uHp: V2() });
    this.dofK = 1;
  }
  configure({ samples = 0, taps = 18, levels = 5 }) { this.samples = samples; this.levels = levels; if (this.dof.defines.TAPS !== taps) { this.dof.defines.TAPS = taps; this.dof.needsUpdate = true; } this.w = 0; }
  setSize(w, h) {
    w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); if (w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.samples }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter;
    const hw = w >> 1, hh = h >> 1; this.h1 = new THREE.WebGLRenderTarget(hw, hh, { ...o, depthBuffer: false }); this.h2 = this.h1.clone();
    this.mips = []; let a = hw >> 1, b = hh >> 1; for (let i = 0; i < this.levels && a > 4 && b > 4; i++) { this.mips.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); a >>= 1; b >>= 1; }
  }
  free() { [this.rt, this.h1, this.h2, ...(this.mips || [])].forEach(t => { t?.depthTexture?.dispose(); t?.dispose(); }); }
  pass(m, target, clear = false) { this.quad.material = m; this.r.setRenderTarget(target); if (clear) this.r.clear(); this.r.render(this.scene, this.cam); }
  render(scene, camera, focus) {
    const r = this.r, u = this.fin.uniforms, was = r.autoClear;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, camera);
    this.sceneCalls = r.info.render.calls; this.sceneTris = r.info.render.triangles;
    r.autoClear = false;
    this.down.uniforms.uFocus.value.copy(focus);
    for (const m of [this.down, this.fin]) { m.uniforms.tDepth.value = this.rt.depthTexture; m.uniforms.uNear.value = camera.near; m.uniforms.uFar.value = camera.far; m.uniforms.tMap.value = this.rt.texture; }
    this.down.uniforms.uPx.value.set(1 / this.w, 1 / this.h); this.pass(this.down, this.h1);
    const R = .0165 * this.dofK; this.dof.uniforms.tMap.value = this.h1.texture; this.dof.uniforms.uR.value.set(R * this.h / this.w, R); this.pass(this.dof, this.h2);
    this.pre.uniforms.tMap.value = this.h2.texture; this.pre.uniforms.uPx.value.set(1 / this.h1.width, 1 / this.h1.height); this.pass(this.pre, this.mips[0]);
    for (let i = 1; i < this.mips.length; i++) { const s = this.mips[i - 1]; this.bdn.uniforms.tMap.value = s.texture; this.bdn.uniforms.uPx.value.set(1 / s.width, 1 / s.height); this.pass(this.bdn, this.mips[i]); }
    for (let i = this.mips.length - 1; i > 0; i--) { const s = this.mips[i]; this.bup.uniforms.tMap.value = s.texture; this.bup.uniforms.uPx.value.set(1 / s.width, 1 / s.height); this.pass(this.bup, this.mips[i - 1]); }
    u.tDof.value = this.h2.texture; u.tBloom.value = this.mips[0].texture; u.uHp.value.set(1 / this.h1.width, 1 / this.h1.height);
    this.pass(this.fin, null); r.autoClear = was;
  }
  dispose() { this.free(); }
}
