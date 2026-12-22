// 地點：buildPlace(world, { locId, path, seed }) 做出一整站的場景。
// 回傳 {
//   group,                      // 已經加進 world.scene
//   squares: [{x,y,z}],         // 每一格的位置（跟 path 一樣長）
//   bounds: {x0,x1,z0,z1},      // 可以拖曳鏡頭的範圍
//   boardCam: {dist,pitch,yaw,fov},
//   paintSquares(ear, evOf),    // 有八卦耳朵時把事件圖示畫到格子上
//   marks: { id: { pos:[x,y,z], cam:{dist,pitch,yaw,fov,y}, w } }, // 事件舞台：plaza barn well stall field battle shop…
//   goods: [[x,y,z]…],          // 商店貨架上每樣商品的位置（在 marks.shop 裡）
//   dispose() }
import * as THREE from 'three';
import * as PX from '../ui/pixelart.js';

const ROUTE = [[-12.5, 3.7], [-6, 4.1], [0, 3.8], [6, 3.9], [11.2, 3.2], [12.9, 1.2], [11.2, -1.4], [6, -2.2], [0, -2.1], [-6, -2.5], [-12, -2.9]];
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function buildPlace(world, { locId, path, seed }) {
  void locId; void seed;
  const group = new THREE.Group(); world.scene.add(group); world.scene.background = new THREE.Color('#1d1626');
  const ground = new THREE.Mesh(new THREE.BoxGeometry(60, 1, 40), new THREE.MeshLambertMaterial({ map: tex(PX.groundTex(['#5b8a3a', '#4f7d33', '#679a42', '#45702e', '#86b84f', '#3c6329'], ['#fff3b0', '#ffffff']), 15, 10) }));
  ground.position.y = -.5; ground.receiveShadow = true; group.add(ground);
  const curve = new THREE.CatmullRomCurve3(ROUTE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  const squares = curve.getSpacedPoints(path.length - 1).map(p => ({ x: p.x, y: .16, z: p.z }));
  const tops = squares.map((s, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.05, .2, 1.05), new THREE.MeshLambertMaterial({ map: tex(PX.squareTop(path[i].type === 'event' && path[i].lucky ? 'lucky' : path[i].type, null)) })); m.position.set(s.x, s.y - .1, s.z); m.castShadow = m.receiveShadow = true; group.add(m); return m; });
  void tops;
  const mark = (x, z) => ({ pos: [x, 0, z], cam: { dist: 11, pitch: .32, yaw: 0, fov: 26, y: .9 }, w: 7 });
  const marks = { plaza: mark(0, 1), barn: mark(-9, 0), well: mark(8, 1), stall: mark(-4, 1), field: mark(4, 1), battle: mark(0, -10), shop: mark(-14, -10) };
  const goods = Array.from({ length: 6 }, (_, i) => [-16 + i * .8, 1.2, -11]);
  return { group, squares, bounds: { x0: -14, x1: 14, z0: -4, z1: 6 }, boardCam: { dist: 15, pitch: .6, yaw: 0, fov: 26 }, paintSquares() {}, marks, goods,
    dispose() { group.removeFromParent(); group.traverse(o => { o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.dispose(); }); }); } };
}
