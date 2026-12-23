// 風景柔化（試做，?scene=soft）：把像素貼圖在載入時變成手繪的樣子——
// 放大 3～4 倍 → 保留邊界的油畫濾鏡（一塊一塊的顏色）→ 筆觸、紙紋、水彩深淺 → 平滑取樣。
import * as THREE from 'three';
import { glCtx, glProg, glTex, NOISE } from './story-paint.js';

const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D A; uniform vec2 sz; uniform float S,wrap; // sz：原圖大小
float h2(vec2 p){ p=mod(p,vec2(4096.)); vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// 可以接起來的雜訊：cell 要整除圖的大小
float tn(vec2 p,float cell,float s){ vec2 n=max(vec2(1.),floor(sz/cell+.5)),g=p/sz*n,i=floor(g),f=fract(g); f=f*f*(3.-2.*f); 
  float a=h2(mod(i,n)+s*17.),b=h2(mod(i+vec2(1,0),n)+s*17.),c=h2(mod(i+vec2(0,1),n)+s*17.),d=h2(mod(i+vec2(1,1),n)+s*17.); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
vec4 T(vec2 p){ return texture(A,p/sz); }
void main(){
  vec2 p=v*sz; p+=(vec2(tn(p,5.,1.),tn(p,5.,2.))-.5)*1.5+(vec2(tn(p,1.6,3.),tn(p,1.6,4.))-.5)*.7; // 邊界不要是直角
  // 八個扇形各自平均，挑最均勻的：小點點融掉、大的輪廓留著
  vec3 acc=vec3(0.); float wa=0.; vec4 al=vec4(0.); 
  for(int k=0;k<8;k++){ float a0=float(k)*.7854; vec3 m=vec3(0.),s2=vec3(0.); float w=0.;
    for(int r=0;r<3;r++) for(int j=-1;j<=1;j++){ if(r==0&&j!=0) continue; float a=a0+float(j)*.27, d=float(r)*1.5; vec4 c=T(p+vec2(cos(a),sin(a))*d); float g=(c.a+.03)*exp(-d*d*.07); m+=c.rgb*g; s2+=c.rgb*c.rgb*g; w+=g; }
    m/=w; s2=abs(s2/w-m*m); float q=1./(1.+pow(dot(s2,vec3(1.))*900.,2.)); acc+=m*q; wa+=q; }
  vec3 c=acc/wa; float a=0.; for(int i=0;i<9;i++){ vec2 d=vec2(float(i%3)-1.,float(i/3)-1.)*.62; a+=T(p+d).a; } a/=9.;
  // 水彩：邊緣積色、大塊深淺、乾筆
  vec3 bl=vec3(0.); float bw=0.; for(int i=0;i<8;i++){ float t=float(i)*.7854; vec4 q=T(p+vec2(cos(t),sin(t))*3.4); bl+=q.rgb*(q.a+.03); bw+=q.a+.03; } bl/=bw; c+=clamp(c-bl,-.12,.12)*.35;
  float l=dot(c,vec3(.3,.59,.11)), m=tn(v*sz,26.,5.)*.6+tn(v*sz,9.,6.)*.4; c*=1.+(m-.5)*.26; c=mix(c,c*vec3(1.08,.97,.93),smoothstep(.45,.8,tn(v*sz,34.,7.))*.6);
  vec2 f=v*sz*S; float br=h2(floor(f*.8))-.5, st=tn(v*sz*vec2(1.,1.)+vec2(m*3.),1.1,8.)-.5; c*=1.+br*.05+st*.12; c+=smoothstep(.72,.9,tn(v*sz,2.3,9.))*.035;
  c=mix(vec3(l),c,.93)*vec3(1.03,1.,.955)+vec3(.012,.008,.0); float l2=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l2)+(c-l2),1.); c=mix(c,c/max(l2,.02)*mix(l2,.42,.16),.9); o=vec4(clamp(c,0.,1.),smoothstep(.18,.62,a));
}`;
export function softTex(px, { repeat, aniso, mip }) {
  const lim = Math.min(screen.width, screen.height) < 500 ? 512 : 1024, k = Math.max(1, Math.min(4, Math.floor(lim / Math.max(px.w, px.h)))), /* 手機的圖小一半：載入快四倍，螢幕小看不出差別 */ w = px.w * k, h = px.h * k, gl = glCtx(w, h); if (!gl) return null;
  const src = new ImageData(new Uint8ClampedArray(px.d), px.w, px.h), p = glProg(FS), t = glTex(src, { mip: false, wrap: repeat, premul: false });
  gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u('A'), 0); gl.uniform2f(p.u('sz'), px.w, px.h); gl.uniform1f(p.u('S'), k); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const d = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.deleteTexture(t);
  const o = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); o.colorSpace = THREE.SRGBColorSpace; o.magFilter = THREE.LinearFilter; o.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; o.generateMipmaps = mip; o.anisotropy = Math.max(4, aniso); if (repeat) o.wrapS = o.wrapT = THREE.RepeatWrapping; o.needsUpdate = true; return o;
}
