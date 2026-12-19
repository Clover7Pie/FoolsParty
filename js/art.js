// 圖片清單：遊戲用到的每一張圖都寫在這裡。
// 換圖的方法：把新圖放進 assets/art/，再把這裡對應的檔名改掉就好，版面和遊戲流程都不用動。
// 某一項沒有圖（刪掉或寫 null）時，遊戲會改用預設圖或表情符號。
// 圖的來源和授權寫在 CREDITS.md。

export const ART_DIR = 'assets/art/';

// 遊戲裡一定要顯示的出處（ジュエルセイバーFREE 的規約要求寫出標題和網址）
export const ART_CREDIT = '角色與怪物圖：ジュエルセイバーFREE（http://www.jewel-s.jp/）';

// 職業：face 是四角頭像（建議 300×340），body 是事件畫面裡的半身／全身圖（建議 450×600，透明背景）
export const JOB_ART = {
  warrior: { face: 'job_warrior_face.webp', body: 'job_warrior.webp' },
  knight: { face: 'job_knight_face.webp', body: 'job_knight.webp' },
  mage: { face: 'job_mage_face.webp', body: 'job_mage.webp' },
  monk: { face: 'job_monk_face.webp', body: 'job_monk.webp' },
  ranger: { face: 'job_ranger_face.webp', body: 'job_ranger.webp' },
  rogue: { face: 'job_rogue_face.webp', body: 'job_rogue.webp' },
};

// 戰鬥事件的怪物（鍵是 data.js 裡事件的 id；透明背景，建議 450×600）
export const MONSTER_ART = {
  boar: 'mon_boar.webp', // 暴走野豬
  scout: 'mon_scout.webp', // 魔王軍斥候
  wisp: 'mon_wisp.webp', // 精靈的幻影狼
  slime: 'mon_slime.webp', // 大史萊姆
  goblins: 'mon_goblins.webp', // 哥布林搶匪
  salamander: 'mon_salamander.webp', // 火蜥蜴
  thugs: 'mon_thugs.webp', // 巷子裡的流氓
  pirates: 'mon_pirates.webp', // 海盜上岸
  whelp: 'mon_whelp.webp', // 守寶的幼龍
};
export const MONSTER_DEFAULT = 'mon_default.webp'; // 新的戰鬥事件還沒配圖時用這張
export const BOSS_ART = 'mon_boss.webp'; // 最後一戰的魔王

// 商店
export const SHOP_ART = { keeper: 'shop_keeper.webp' };

// 事件畫面的背景（鍵是 data.js 裡地點的 id；final 是魔王城）
export const LOCATION_BG = {
  village: 'bg_village.jpg', // 新手村
  forest: 'bg_forest.jpg', // 迷霧森林
  market: 'bg_park.jpg', // 哥布林市集
  volcano: 'bg_cave.jpg', // 火山礦坑
  capital: 'bg_shrine.jpg', // 王都
  port: 'bg_plains.jpg', // 港口小鎮
  ruins: 'bg_shrine.jpg', // 古代遺跡
  nest: 'bg_mountain.jpg', // 龍之巢
  final: 'bg_cave.jpg', // 魔王城
};
export const BG_DEFAULT = 'bg_park.jpg';

export const artUrl = f => (f ? ART_DIR + f : null);
export const jobFace = job => artUrl(JOB_ART[job]?.face);
export const jobBody = job => artUrl(JOB_ART[job]?.body);
export const monsterArt = (defId, boss) => artUrl(boss ? BOSS_ART : MONSTER_ART[defId] || MONSTER_DEFAULT);
export const bgArt = locId => artUrl(LOCATION_BG[locId] || BG_DEFAULT);
