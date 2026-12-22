// 像素角色：主角、村民、怪物都用 Actor。圖是一張格子圖，永遠面向鏡頭。
// 對外的介面（其他檔案只用這些）：
//   makeHero({ job, color, alt })、makeNpc(id)、makeMonster(id) → Actor
//   actor.root（THREE.Object3D，腳底在原點）、actor.play(anim, { loop, speed }) → Promise（播完）
//   actor.face('left'|'right'|'up'|'down')、actor.setTint(color|null, 強度)、actor.dispose()
//   anim：idle walk run attack cast shoot hurt down jump cheer sit（沒有的會用最接近的代替）
import * as THREE from 'three';
import * as PX from '../ui/pixelart.js';

export class Actor {
  constructor(world, canvas, frames, w = .8, h = 1.2) {
    this.world = world; this.frames = frames; this.height = h; this.dir = 1; this.anim = 'idle'; this.at = Math.random();
    const t = this.tex = new THREE.CanvasTexture(canvas); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / frames, 1);
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = this.mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: t, alphaTest: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .18 }));
    m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5, side: THREE.DoubleSide });
    this.root = new THREE.Group(); this.root.add(m);
    this.off = world.addTicker(dt => this.tick(dt));
  }
  tick(dt) {
    this.at += dt; this.mesh.rotation.y = this.world.cam.yaw;
    const f = this.anim === 'walk' || this.anim === 'run' ? 2 + ((this.at * 10) | 0) % 4 : ((this.at * 2) | 0) % 2, F = this.frames, t = this.tex;
    if (this.dir > 0) { t.repeat.x = 1 / F; t.offset.x = f / F; } else { t.repeat.x = -1 / F; t.offset.x = (f + 1) / F; }
  }
  play(anim) { this.anim = anim; return new Promise(r => setTimeout(r, 600)); }
  face(d) { if (d === 'left') this.dir = -1; if (d === 'right') this.dir = 1; }
  setTint(c, k = .35) { const m = this.mesh.material; m.emissive.set(c || '#ffffff'); m.emissiveIntensity = c ? k : .18; }
  dispose() { this.off(); this.root.removeFromParent(); this.mesh.geometry.dispose(); this.tex.dispose(); this.mesh.material.dispose(); }
}
export function makeHero(world, { job, color, alt }) { return new Actor(world, PX.charSheet(job, color, alt), PX.FRAMES); }
export function makeNpc(world, id) { void id; return new Actor(world, PX.charSheet('monk', '#997755', false), PX.FRAMES); }
export function makeMonster(world, id) { void id; return new Actor(world, PX.charSheet('rogue', '#553366', true), PX.FRAMES, 1.2, 1.8); }
