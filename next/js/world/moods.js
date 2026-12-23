// 光線設定：TIMES 是一整天的時間，MOODS 是某個舞台特別要的光（只寫跟時間不一樣的項目）。
// 顏色 '#rrggbb'；sunDir 指向太陽；haze 是霧的濃度、hazeNear 從多遠開始、hazeY／hazeFall 是霧的高度和往上變淡的速度；
// lamp 是燈和窗戶的亮度；lift 是暗部加的顏色、gain 是亮部的顏色；dap 是樹影的強度（0 沒有）、dapLo 是影子裡剩多少陽光。alone：不受時間和地點影響（室內）。
export const TIMES = {
  // 遊戲中的預設：下午四、五點，暖的低太陽、藍紫色的影子
  day: {
    sun: '#ffd09a', sunI: 5.2, sunDir: [-.68, .6, .66], sky: '#8fa4ea', ground: '#5d4a62', skyI: 1.02,
    hazeC: '#a9b2cf', hazeSun: '#ffd9a6', hazePow: 5, haze: .021, hazeNear: 20, hazeY: 0, hazeFall: .1, hazeMax: .93, glowDir: [-.62, .14, -.78],
    skyTop: '#5f86c6', skyMid: '#b9c4dc', skyLow: '#ffe2b8', skySun: '#ffd08a',
    exp: 1.08, sat: 1.14, vig: 1, bloom: .6, lift: [.004, .005, .020], gain: [1.05, 1, .94], lamp: .8, dap: 1, dapLo: .12,
  },
  dusk: {
    sun: '#ffab5e', sunI: 3.7, sunDir: [-.86, .4, .3], sky: '#8f8fdc', ground: '#6a4660', skyI: 1.12,
    hazeC: '#9488c4', hazeSun: '#ffb487', hazePow: 3.4, haze: .019, hazeNear: 18, hazeY: 0, hazeFall: .09, hazeMax: .95, glowDir: [-.5, .1, -.86],
    skyTop: '#4a5cae', skyMid: '#c994b4', skyLow: '#ffc48e', skySun: '#ffb870',
    dap: .6, dapLo: .35,
    exp: 1.08, sat: 1.18, vig: .8, bloom: .62, lift: [.018, .010, .042], gain: [1.05, .985, .955], lamp: 1.15,
  },
  night: {
    sun: '#8fb0ff', sunI: 1.25, sunDir: [-.5, .8, .35], sky: '#5a6cc0', ground: '#2c2a52', skyI: .95,
    hazeC: '#2b3a6c', hazeSun: '#50639c', hazePow: 3, haze: .026, hazeNear: 14, hazeY: 0, hazeFall: .12, hazeMax: .95, glowDir: [.4, .5, -.77],
    skyTop: '#0c1538', skyMid: '#22336a', skyLow: '#4a5f96', skySun: '#8fa8e0',
    dap: .5, dapLo: .35,
    exp: 1.15, sat: 1.05, vig: .8, bloom: .8, lift: [.008, .014, .05], gain: [.95, 1, 1.08], lamp: 2.6,
  },
};
export const MOODS = {
  plaza: { sunI: 4.4, bloom: .6 },
  // 穀倉：太陽下山後的陰森角落，只剩月光和一盞燈籠
  barn: { alone: true, sun: '#8aa8f0', sunI: 2.1, sunDir: [-.5, .7, .55], sky: '#5a6cc4', ground: '#3a3060', skyI: 1.35, hazeC: '#2b386c', hazeSun: '#4a5e98', haze: .034, hazeNear: 14.5, hazeFall: .16, skyTop: '#0b1233', skyMid: '#1d2b5c', skyLow: '#40548a', skySun: '#7f98d8', glowDir: [.45, .4, -.8], exp: 1.12, sat: 1.02, vig: .85, bloom: .85, lift: [.006, .012, .045], gain: [.96, 1, 1.05], lamp: 2.6, dap: .7, dapLo: .3 },
  // 戰鬥：逆光的草地，影子長、對比強
  battle: { sun: '#ffb45e', sunI: 5, sunDir: [-.8, .5, .46], sky: '#7f8ee0', ground: '#5c4260', skyI: .95, hazeC: '#4c4f6c', hazeSun: '#d99c5c', hazePow: 4, haze: .024, hazeNear: 18, vig: 1, dap: 1, dapLo: .1, bloom: .62, sat: 1.18, lamp: 1.2 },
  well: { sunI: 4, sky: '#9ab4f0', skyI: 1.15, bloom: .6 },
  // ---------- 迷霧森林 ----------
  // 大門前：傍晚的金光從門後透出來
  forest_plaza: { sun: '#ffe6a6', sunI: 4.4, sky: '#9ccfd6', hazeC: '#a8d2c4', hazeSun: '#fff2c4', haze: .062, hazeNear: 18.2, lamp: 1.6 },
  // 石碑：太陽照不到的角落，紫色的霧
  forest_barn: { sun: '#b8a8ff', sunI: 2.5, sunDir: [-.5, .75, .5], sky: '#6a78c8', ground: '#3a2e5c', skyI: 1.35, hazeC: '#4a4a86', hazeSun: '#8a74c4', haze: .062, hazeNear: 17.4, skyTop: '#22285a', skyMid: '#4a4a86', skyLow: '#8a7ac0', skySun: '#a890ff', lamp: 2.2, bloom: .8, sat: 1.06, dap: .7, dapLo: .35, vig: .9, lift: [.012, .010, .042], gain: [.99, .98, 1.05] },
  // 湧泉：最亮、最清澈的地方
  forest_well: { sun: '#f6ffd8', sunI: 4.8, sky: '#96dce0', skyI: 1.5, hazeC: '#a6dcd6', hazeSun: '#eafbe0', haze: .05, hazeNear: 18.4, bloom: .72, lamp: 1.3 },
  // 岔路口：霧最濃，只看得到近的路牌
  forest_field: { sun: '#e4efd8', sunI: 3, sky: '#a4ccd0', skyI: 1.55, hazeC: '#a9ccc6', hazeSun: '#d8e8d4', haze: .17, hazeNear: 17.6, hazeFall: .03, sat: .98, bloom: .6, lamp: 1.9, dap: .6, dapLo: .5 },
  // 攤子和樹洞：樹蔭下，蕈的藍綠光比較明顯
  forest_stall: { sun: '#ffe2a0', sunI: 3.7, sky: '#7ab8c8', skyI: 1.25, hazeC: '#7fb8b2', hazeSun: '#d8ecc0', haze: .06, hazeNear: 17.6, lamp: 1.8, bloom: .72 },
  // 空地：像月光的冷光從樹冠的洞照下來
  forest_battle: { sun: '#c4dcff', sunI: 4, sunDir: [-.42, .84, .36], sky: '#6a92cc', ground: '#2e4a58', skyI: 1.2, hazeC: '#56829c', hazeSun: '#a8ccd8', haze: .064, hazeNear: 17.6, skyTop: '#1e4060', skyMid: '#56829c', skyLow: '#a0c8d4', skySun: '#cfe4ff', lamp: 1.9, bloom: .75, sat: 1.08, dap: .9, dapLo: .22, lift: [.002, .012, .038], gain: [.97, 1.01, 1.05] },
  // 商店：室內，靠吊燈的暖光
  shop: { alone: true, sun: '#ffc890', sunI: 2.5, sunDir: [-.4, .62, .78], sky: '#b8a4bc', ground: '#5a3e4c', skyI: 1.0, haze: .0, hazeC: '#2a1a1a', hazeSun: '#2a1a1a', skyTop: '#140c10', skyMid: '#140c10', skyLow: '#140c10', skySun: '#000000', exp: 1, sat: 1.12, vig: 1, bloom: .5, lift: [.006, .004, .018], gain: [1.03, 1, .97], lamp: 1.7 },
};
