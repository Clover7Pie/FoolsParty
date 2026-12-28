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
  // ---------- 火山礦坑 ----------
  // 營地：黃昏的營火，天還是藍紫色的
  volcano_plaza: { sun: '#ffc08a', sunI: 3.2, sky: '#7c8ce8', skyI: 1.3, hazeC: '#566099', hazeSun: '#b48090', haze: .034, hazeNear: 17.4, lamp: 2, bloom: .7 },
  // 落石的窄路：照不到太陽，冷冷的藍，只有礦燈
  volcano_barn: { sun: '#b4c4ff', sunI: 2.9, sunDir: [-.4, .8, .5], sky: '#6478d0', ground: '#4a3a5c', skyI: 1.2, hazeC: '#363e74', hazeSun: '#6a6aa0', haze: .045, hazeNear: 19, skyTop: '#161c44', skyMid: '#3a4078', skyLow: '#8a78a0', skySun: '#c08a90', lamp: 2.7, bloom: .8, sat: 1.04, lift: [.008, .010, .04], gain: [.99, 1, 1.04] },
  // 裝卸場：最亮的午後，塵土金金的
  volcano_field: { sun: '#ffdca4', sunI: 5, sky: '#9cb0f4', skyI: 1.25, hazeC: '#8a90bc', hazeSun: '#ffc890', haze: .032, hazeNear: 17.6, skyTop: '#5268b4', skyMid: '#a898bc', skyLow: '#ffcf98', lamp: .9 },
  // 打鐵棚：天色暗一點，爐火是主角
  volcano_stall: { sun: '#ffc4a0', sunI: 2.5, sky: '#7086e4', ground: '#7a3e40', skyI: 1.25, hazeC: '#3e4480', hazeSun: '#8c6088', skyTop: '#2a3270', skyMid: '#5a5a9c', skyLow: '#d89a98', haze: .036, hazeNear: 17.4, lamp: 2.4, bloom: .78 },
  // 溫泉：蒸氣、青綠色的光，全站最涼快的地方
  volcano_well: { sun: '#fff0d4', sunI: 3.8, sky: '#78c4f0', ground: '#4a7880', skyI: 1.4, hazeC: '#5c90bc', hazeSun: '#a8c4d8', haze: .036, hazeNear: 19, skyTop: '#2c64a4', skyMid: '#6ca4cc', skyLow: '#c4dce0', skySun: '#ffd8b0', lamp: 1.2, bloom: .66, sat: 1.16, lift: [.000, .012, .032], gain: [.97, 1.01, 1.05] },
  // 戰場：熔岩池從後面照上來，天是暗的
  volcano_battle: { sun: '#ffcaa0', sunI: 3.5, sunDir: [-.7, .56, .5], sky: '#6c80e0', ground: '#8a3c38', skyI: 1.25, hazeC: '#2c3264', hazeSun: '#8a4c6c', hazePow: 2.6, haze: .036, hazeNear: 17.6, skyTop: '#161a44', skyMid: '#443c74', skyLow: '#d87a6a', skySun: '#ff6a30', lamp: 1.9, bloom: .78, sat: 1.14 },
  // ---------- 哥布林市集 ----------
  // 喜宴的高台：粉紅色的晚霞、到處是燈
  market_plaza: { sun: '#ffdcd4', sunI: 2.7, sky: '#9a94f0', skyI: 1.5, hazeC: '#3a3696', hazeSun: '#d8709a', lamp: 1.45, bloom: .62, gain: [1.03, 1, 1] },
  // 陰森角落：綠的燭光、紫的水晶球
  market_barn: { sun: '#9aacff', sunI: 2.4, sky: '#7076d8', ground: '#44346a', skyI: 1.55, hazeC: '#241f58', hazeSun: '#4a4a98', haze: .034, hazeNear: 19, skyLow: '#5a5aa8', skySun: '#8a9ae0', lamp: 1.8, bloom: .8, sat: 1.05, lift: [.006, .014, .040], gain: [.96, 1.02, 1.04] },
  // 洗衣場：冷冷的月光和藍綠色的燈
  market_well: { sun: '#b0ccff', sunI: 2.7, sky: '#7c9cf0', skyI: 1.55, hazeC: '#30408e', hazeSun: '#8a86d0', skyLow: '#a88ac8', lamp: 1.9, gain: [.98, 1.01, 1.04] },
  // 大街：最熱鬧、燈最多
  market_field: { sun: '#e4d4ff', sunI: 2.4, skyI: 1.5, hazeSun: '#d06a94', lamp: 1.65, bloom: .64 },
  // 小吃攤：爐火的橘光
  market_stall: { sun: '#ffe0c8', sunI: 2.5, sky: '#8e8af0', ground: '#7a4a50', skyI: 1.45, hazeC: '#33308c', hazeSun: '#c8688c', lamp: 1.9, bloom: .68, gain: [1.05, .99, .97] },
  // 死巷：只有一盞籠子燈，四周是冷的月光
  market_battle: { sun: '#a0b4ff', sunI: 2.6, sunDir: [-.42, .8, .42], sky: '#6a74d0', ground: '#4a3458', skyI: 1.3, hazeC: '#2a2766', hazeSun: '#6a5aa8', haze: .034, hazeNear: 18, skyLow: '#7a68b0', skySun: '#a8b0f0', lamp: 2.3, bloom: .74, lift: [.008, .010, .042], gain: [1.0, .99, 1.03] },
  // ---------- 王都 ----------
  // 噴水池廣場：最晴朗的上午，水花閃閃的
  capital_plaza: { sun: '#fff8ea', sunI: 3.9, bloom: .46 },
  // 稅務所的走廊：影子裡，只有金幣在發光
  capital_stall: { sun: '#fff0d4', sunI: 3.3, sky: '#8cb0f4', skyI: 1.2, hazeC: '#8cb0dc', lamp: 1.7, gain: [1.02, 1, .98] },
  // 大神殿：金色的光從上面照下來
  capital_barn: { sun: '#ffeec4', sunI: 3.9, sunDir: [-.36, .86, .46], sky: '#a4b4fa', skyI: 1.25, hazeC: '#84b2f2', hazeSun: '#cfe0f8', skyTop: '#3a7cdc', skyMid: '#78b0f4', skyLow: '#b8dcff', lamp: 1.5, bloom: .6, gain: [1.03, 1, .97] },
  // 運河碼頭：水的反光，偏藍綠、涼涼的
  capital_well: { sun: '#fff8e4', sunI: 3.5, sky: '#86d0f4', skyI: 1.35, ground: '#5a98b0', hazeC: '#98d0ea', haze: .005, gain: [.98, 1.01, 1.03] },
  // 比武場：旗子和草地，太陽最大
  capital_field: { sun: '#fff0c4', sunI: 4.1, sky: '#94c4ff', ground: '#7c9a6c', hazeC: '#a4ccf0', sat: 1.2 },
  // 後巷：高牆擋住太陽，藍紫的影子、一點點斜進來的光
  capital_battle: { sun: '#ffe0b0', sunI: 2.5, sunDir: [-.5, .8, .3], sky: '#7488dc', ground: '#584a78', skyI: 1.35, hazeC: '#6076b4', hazeSun: '#c0b0d0', haze: .03, hazeNear: 18, skyTop: '#3a68b8', skyMid: '#7c9cd8', skyLow: '#e0d8ec', lamp: 1.9, bloom: .55, dap: .9, dapLo: .2, lift: [.006, .008, .034] },
  // ---------- 王都完 ----------
  // ---------- 港口小鎮 ----------
  // 魚市場：下午的太陽、暖暖的石板
  port_plaza: { sun: '#ffe4ac', sunI: 4.6, bloom: .46 },
  // 酒館門口：太陽低一點，船燈和窗戶是橘色的
  port_stall: { sun: '#ffd49a', sunI: 4.0, sky: '#94a8ec', skyI: 1.25, hazeC: '#a4c4dc', hazeSun: '#ffd8a4', lamp: 1.5, bloom: .56, gain: [1.05, 1, .95] },
  // 釣魚棧橋：海面閃閃的，最亮
  port_well: { sun: '#fff0c8', sunI: 4.5, sky: '#84d4f4', skyI: 1.3, hazeC: '#a4e0e8', hazeSun: '#fff0d0' },
  // 修船廠
  port_field: { sun: '#ffe2aa', sunI: 4.6, ground: '#b8946c' },
  // 燈塔岬角：暴風雨——深藍灰的天、冷光，只有燈塔是暖的
  port_barn: { sun: '#b4c8ec', sunI: 1.9, sunDir: [-.42, .8, .42], sky: '#6c84c4', ground: '#3c4866', skyI: 1.15, hazeC: '#4a6488', hazeSun: '#7c94b0', haze: .03, hazeNear: 17, hazeMax: .86, skyTop: '#1c2c50', skyMid: '#3c5480', skyLow: '#7c94ac', skySun: '#a8bccc', lamp: 2.0, bloom: .7, sat: 1.02, vig: .8, dap: 0, lift: [.004, .008, .030], gain: [.97, 1, 1.05] },
  // 海盜船：太陽快下山，黑帆前面一片橘紅
  port_battle: { sun: '#ffb47c', sunI: 3.4, sunDir: [-.66, .52, .54], sky: '#8c88dc', ground: '#6c4464', skyI: 1.25, hazeC: '#a07ca8', hazeSun: '#ffb484', haze: .018, hazeNear: 20, skyTop: '#3c4c9c', skyMid: '#c07ca0', skyLow: '#ffb87c', skySun: '#ffd08c', lamp: 2.0, bloom: .64, lift: [.012, .008, .034], gain: [1.05, .99, .96] },
  // ---------- 古代遺跡 ----------
  // 上層石台和石頭臉的水池：月亮剛升起來，天邊還有一點粉紅
  ruins_plaza: { sunI: 3.8, bloom: .66 },
  ruins_well: { sun: '#f0ecff', sunI: 3.7, sky: '#7cb0f0', ground: '#4a7088', skyI: 1.3, hazeC: '#6c86c4', hazeSun: '#c8a4d0', gain: [.99, 1.01, 1.04] },
  // 寶物間：壁龕裡的金光
  ruins_stall: { sun: '#ffd8b0', sunI: 3.1, sky: '#8480dc', ground: '#8a5c50', skyI: 1.2, hazeC: '#5c5498', hazeSun: '#c08aa0', lamp: 2.4, bloom: .76, gain: [1.04, 1, .97] },
  // 石碑圓環：紫色的光，陰陰的
  ruins_field: { sun: '#c0b4ff', sunI: 3.0, sky: '#7a70e0', ground: '#4c3c74', skyI: 1.25, hazeC: '#4c4494', hazeSun: '#8c64b4', haze: .034, hazeNear: 18, skyTop: '#1a1a50', skyMid: '#54448c', skyLow: '#b07cb0', lamp: 2.4, bloom: .8 },
  // 機關大廳：屋裡，冷光和地板下面的綠光
  ruins_barn: { sun: '#bcd4ff', sunI: 3.1, sunDir: [.3, .8, .56], sky: '#6c88d8', ground: '#3c7050', skyI: 1.2, hazeC: '#343a74', hazeSun: '#54649c', haze: .034, hazeNear: 19, skyTop: '#12143c', skyMid: '#2c3068', skyLow: '#5c5c94', lamp: 2.4, bloom: .8, gain: [.98, 1.01, 1.03] },
  // 競技場：大月亮，紫色的火盆
  ruins_battle: { sun: '#d4dcff', sunI: 3.7, sunDir: [.5, .7, .5], sky: '#7a80e4', ground: '#54447c', skyI: 1.2, hazeC: '#4a4890', hazeSun: '#a87cc0', haze: .026, hazeNear: 20, skyTop: '#161a4c', skyMid: '#4c4490', skyLow: '#c48cb8', lamp: 2.2, bloom: .76, sat: 1.12, lift: [.008, .008, .040] },
  // ---------- 龍之巢 ----------
  nest_plaza: { sunI: 4.6 },
  nest_well: { sun: '#ffe0b0', sunI: 4.3, sky: '#8cc4f4', skyI: 1.25 },
  nest_stall: { sun: '#ffd090', sunI: 4.4, ground: '#a87c58', lamp: 1.9, bloom: .64 },
  // 寶庫洞穴：外面的光照不太進來，金山自己發亮
  nest_field: { sun: '#ffc888', sunI: 2.6, sunDir: [-.3, .7, .65], sky: '#7478cc', ground: '#b07c48', skyI: 1.15, hazeC: '#584a78', hazeSun: '#c08a78', haze: .02, hazeNear: 20, skyTop: '#2c4a9c', skyMid: '#8c74bc', skyLow: '#f49a90', lamp: 2, bloom: .6, gain: [1.03, 1, .97] },
  // 機關大廳
  nest_barn: { sun: '#ffd2a4', sunI: 3.0, sunDir: [-.35, .8, .52], sky: '#7c80d4', ground: '#6a7850', skyI: 1.2, hazeC: '#5c5490', hazeSun: '#c89090', haze: .024, hazeNear: 20, skyTop: '#2c4088', skyMid: '#94709c', skyLow: '#f0a884', lamp: 2.3, bloom: .74 },
  // ---------- 魔王城：大殿 ----------
  castle_battle: { alone: true, sun: '#ffc4b4', sunI: 3.0, sunDir: [-.45, .72, .62], sky: '#8a78dc', ground: '#6a3a66', skyI: 1.35, hazeC: '#3a2660', hazeSun: '#b05a80', haze: .018, hazeNear: 21, hazeFall: .12, skyTop: '#140c28', skyMid: '#4a2458', skyLow: '#c04a60', skySun: '#ff8a7a', exp: 1.12, sat: 1.12, vig: .9, bloom: .74, lift: [.012, .006, .040], gain: [1.04, .99, 1.02], lamp: 2.4, dap: 0, dapLo: 1 },
  // 幼龍的洞口：太陽正要下去，影子很長
  nest_battle: { sun: '#ffb878', sunI: 4.4, sunDir: [-.76, .42, .5], sky: '#8890ec', ground: '#90607a', hazeC: '#a088b8', hazeSun: '#ffa880', skyTop: '#34509c', skyMid: '#c484a8', skyLow: '#ffb07c', lamp: 2.0, bloom: .66 },
  // ---------- 港口小鎮完 ----------
  // 商店：室內，靠吊燈的暖光
  shop: { alone: true, sun: '#ffc890', sunI: 2.5, sunDir: [-.4, .62, .78], sky: '#b8a4bc', ground: '#5a3e4c', skyI: 1.0, haze: .0, hazeC: '#2a1a1a', hazeSun: '#2a1a1a', skyTop: '#140c10', skyMid: '#140c10', skyLow: '#140c10', skySun: '#000000', exp: 1, sat: 1.12, vig: 1, bloom: .5, lift: [.006, .004, .018], gain: [1.03, 1, .97], lamp: 1.7 },
};
