// 繪本風的道具和頭上的符號：全部畫在同一張圖集裡（畫法在 story-props-art.js），場景裡一樣是面向鏡頭的板子。
// 介面、大小、腳底的位置都跟像素道具一樣（actors.js 的 makeProp），只有外觀不同；只在 ?fig=story 時載入。
import * as THREE from 'three';
import { SHEETS } from './sprites/data.js';
import { paintAtlas } from './story-paint.js';
import { boardMat, figInfo } from './story.js';
import { ART } from './story-props-art.js';

const G = 20, U = 1 / 32, M = 22; // 一格像素 = 20；M：圖外面多留的邊（線、奶油色外圈）
const F = SHEETS.prop.a, PARTS = Object.keys(ART).filter(k => F[k]).map(name => { const [s, draw] = ART[name], f = F[name][1]; return { name, s, draw, box: [-M, -M, f[2] * G + M, f[3] * G + M] }; }), BY = Object.fromEntries(PARTS.map(p => [p.name, p]));
let atlas = null;
export function loadProps() {
  return atlas ||= (async () => {
    const small = Math.min(screen.width, screen.height) < 500, at = await paintAtlas(PARTS, { scale: small ? .42 : .58, width: small ? 1024 : 2048, pad: small ? 8 : 11 });
    const t = new THREE.CanvasTexture(at.canvas); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
    figInfo.props = { ms: at.ms, wall: at.wall, w: at.width, h: at.height }; return t;
  })();
}

export const storyProp = Actor => class StoryProp extends Actor {
  constructor(world, id, opt) {
    super(world, id, opt); this.story = 'prop'; this.soft = true; this.tx = { ok: false }; this.mat.dispose();
    const u = this.u = { uMix: { value: new THREE.Vector4(1, 1, 1, 0) }, uFlat: { value: 0 }, uPx: { value: new THREE.Vector2(.001, .001) }, uRim: { value: .4 }, uFlip: { value: 1 }, uOut: { value: 2 }, uInk: { value: new THREE.Vector3(.365, .208, .153) } };
    this.mat = this.mesh.material = boardMat(u); this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.mat.map, alphaTest: .5, side: THREE.DoubleSide });
    this.ready = loadProps().then(t => { if (this.dead) return; this.mat.map = this.mesh.customDepthMaterial.map = t; this.tx.ok = true; this.key = ''; this.apply(); });
  }
  apply() {
    if (!this.tx || !this.tx.ok) return; const key = `${this.anim},${this.flip}`; if (key === this.key) return; this.key = key;
    const q = BY[this.anim]; if (!q) return; const f = F[this.anim][1], a = q.uv, m = Math.min(a.m, 1e3), [x0, y0, x1, y1] = q.box, s = this.flip ? -1 : 1, p = this.geo.attributes.position, uv = this.geo.attributes.uv;
    [[x0 - m, y1 + m], [x1 + m, y1 + m], [x0 - m, y0 - m], [x1 + m, y0 - m]].forEach(([x, y], i) => { p.setXYZ(i, (x / G + f[4]) * U * s, (f[3] - y / G + f[5]) * U, 0); uv.setXY(i, a.u + (x - a.x0) * a.ku, 1 - a.v - (y - a.y0) * a.kv); });
    p.needsUpdate = uv.needsUpdate = true; this.u.uFlip.value = s; this.u.uPx.value.set(a.ku * .8, a.kv * .8);
  }
  dispose() { super.dispose(); this.mesh.customDepthMaterial?.dispose(); }
};
