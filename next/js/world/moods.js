// 光線設定：TIMES 是一整天的時間，MOODS 是某個舞台特別要的光（只寫跟時間不一樣的項目）。
// 顏色 '#rrggbb'；sunDir 指向太陽；haze 是霧的濃度、hazeNear 從多遠開始、hazeY／hazeFall 是霧的高度和往上變淡的速度；
// lamp 是燈和窗戶的亮度；lift 是暗部加的顏色、gain 是亮部的顏色。alone：不受時間和地點影響（室內）。
export const TIMES = {
  // 遊戲中的預設：下午四、五點，暖的低太陽、藍紫色的影子
  day: {
    sun: '#ffcf95', sunI: 4.3, sunDir: [-.68, .6, .66], sky: '#93a8ee', ground: '#6d5468', skyI: 1.3,
    hazeC: '#a9b2cf', hazeSun: '#ffd9a6', hazePow: 5, haze: .021, hazeNear: 20, hazeY: 0, hazeFall: .1, hazeMax: .93, glowDir: [-.62, .14, -.78],
    skyTop: '#5f86c6', skyMid: '#b9c4dc', skyLow: '#ffe2b8', skySun: '#ffd08a',
    exp: 1.08, sat: 1.14, vig: .6, bloom: .5, lift: [.012, .010, .034], gain: [1.045, 1, .945], lamp: .55,
  },
  dusk: {
    sun: '#ffab5e', sunI: 3.7, sunDir: [-.86, .4, .3], sky: '#8f8fdc', ground: '#6a4660', skyI: 1.12,
    hazeC: '#9488c4', hazeSun: '#ffb487', hazePow: 3.4, haze: .019, hazeNear: 18, hazeY: 0, hazeFall: .09, hazeMax: .95, glowDir: [-.5, .1, -.86],
    skyTop: '#4a5cae', skyMid: '#c994b4', skyLow: '#ffc48e', skySun: '#ffb870',
    exp: 1.08, sat: 1.18, vig: .66, bloom: .62, lift: [.018, .010, .042], gain: [1.05, .985, .955], lamp: 1.15,
  },
  night: {
    sun: '#8fb0ff', sunI: 1.25, sunDir: [-.5, .8, .35], sky: '#5a6cc0', ground: '#2c2a52', skyI: .95,
    hazeC: '#2b3a6c', hazeSun: '#50639c', hazePow: 3, haze: .026, hazeNear: 14, hazeY: 0, hazeFall: .12, hazeMax: .95, glowDir: [.4, .5, -.77],
    skyTop: '#0c1538', skyMid: '#22336a', skyLow: '#4a5f96', skySun: '#8fa8e0',
    exp: 1.15, sat: 1.05, vig: .72, bloom: .8, lift: [.008, .014, .05], gain: [.95, 1, 1.08], lamp: 2.6,
  },
};
export const MOODS = {
  plaza: { sunI: 3.6, bloom: .55 },
  // 穀倉：太陽下山後的陰森角落，只剩月光和一盞燈籠
  barn: { alone: true, sun: '#8aa8f0', sunI: 2.1, sunDir: [-.5, .7, .55], sky: '#5a6cc4', ground: '#3a3060', skyI: 1.35, hazeC: '#2b386c', hazeSun: '#4a5e98', haze: .034, hazeNear: 14.5, hazeFall: .16, skyTop: '#0b1233', skyMid: '#1d2b5c', skyLow: '#40548a', skySun: '#7f98d8', glowDir: [.45, .4, -.8], exp: 1.12, sat: 1.02, vig: .85, bloom: .85, lift: [.006, .012, .045], gain: [.96, 1, 1.05], lamp: 2.3 },
  // 戰鬥：逆光的草地，影子長、對比強
  battle: { sun: '#ffb45e', sunI: 4.3, sunDir: [-.8, .46, .42], sky: '#7f8ee0', ground: '#5c4260', skyI: 1.05, hazeC: '#9aa0c4', hazeSun: '#ffd08c', hazePow: 3, haze: .03, hazeNear: 15, vig: .75, bloom: .62, sat: 1.18, lamp: 1.2 },
  well: { sunI: 3.3, sky: '#9ab4f0', skyI: 1.35, bloom: .6 },
  // 商店：室內，靠吊燈的暖光
  shop: { alone: true, sun: '#ffd2a0', sunI: 2.7, sunDir: [-.4, .62, .78], sky: '#dcc4c0', ground: '#6a4c50', skyI: 1.3, haze: .0, hazeC: '#2a1a1a', hazeSun: '#2a1a1a', skyTop: '#140c10', skyMid: '#140c10', skyLow: '#140c10', skySun: '#000000', exp: 1.02, sat: 1.1, vig: .8, bloom: .5, lift: [.012, .008, .028], gain: [1.03, 1, .97], lamp: 1.7 },
};
