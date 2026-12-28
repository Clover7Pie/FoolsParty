// 圖片清單：遊戲用到的每一張圖都寫在這裡。
// 換圖的方法：把新圖放進 assets/art/，再把這裡對應的檔名改掉就好，版面和遊戲流程都不用動。
// 某一項沒有圖（刪掉或寫 null）時，遊戲會改用預設圖。
// 圖的來源寫在 CREDITS-ui.md。

export const ART_DIR = 'assets/art/'; // 新版自己的立繪（12-23 起不再用上一層的圖）

// 標題畫面的出處
export const ART_CREDIT = '角色與怪物立繪：為本作設計，以 AI 繪圖工具（ChatGPT）繪製';

// 職業：face 是四角頭像（建議 300×340），body 是事件畫面裡的半身／全身圖（建議 450×600，透明背景）
// face2／body2 是第二位同職業玩家用的另一個角色（v0.8.0），同一局兩個人選同職業時才不會長得一樣
export const JOB_ART = {
  warrior: { face: 'job_warrior_face.webp', body: 'job_warrior.webp', face2: 'job_warrior2_face.webp', body2: 'job_warrior2.webp' },
  knight: { face: 'job_knight_face.webp', body: 'job_knight.webp', face2: 'job_knight2_face.webp', body2: 'job_knight2.webp' },
  mage: { face: 'job_mage_face.webp', body: 'job_mage.webp', face2: 'job_mage2_face.webp', body2: 'job_mage2.webp' },
  monk: { face: 'job_monk_face.webp', body: 'job_monk.webp', face2: 'job_monk2_face.webp', body2: 'job_monk2.webp' },
  ranger: { face: 'job_ranger_face.webp', body: 'job_ranger.webp', face2: 'job_ranger2_face.webp', body2: 'job_ranger2.webp' },
  rogue: { face: 'job_rogue_face.webp', body: 'job_rogue.webp', face2: 'job_rogue2_face.webp', body2: 'job_rogue2.webp' },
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
export const MONSTER_DEFAULT = 'mon_scout.webp'; // 新的戰鬥事件還沒配圖時用這張
export const BOSS_ART = 'mon_boss.webp'; // 最後一戰的魔王

// 商店
export const SHOP_ART = { keeper: 'shop_keeper.webp' };

export const artUrl = f => (f ? ART_DIR + f : null);
// v：0 第一種長相、1 第二種
export const jobFace = (job, v = 0) => artUrl((v % 2 && JOB_ART[job]?.face2) || JOB_ART[job]?.face);
export const jobBody = (job, v = 0) => artUrl((v % 2 && JOB_ART[job]?.body2) || JOB_ART[job]?.body);
// 怪物：清單裡寫 null 的用隊友的立繪，沒寫的用預設圖
export const monsterArt = (defId, boss) => (boss ? artUrl(BOSS_ART) : MONSTER_ART[defId] === null ? null : artUrl(MONSTER_ART[defId] || MONSTER_DEFAULT));
// 0 是第一種長相、1 是第二種。自己選過（look）的一定照選的；沒選的（電腦、舊存檔）照座位順序，拿同職業裡還沒人用的，都用掉了就輪流
export function jobVariant(players, pid) {
  const p = players.find(x => x.pid === pid); if (!p) return 0; const own = x => x.look === 0 || x.look === 1; if (own(p)) return p.look;
  const same = players.filter(x => x.job === p.job).sort((a, b) => a.seat - b.seat), used = new Set(same.filter(own).map(x => x.look)); let n = 0;
  for (const x of same) { if (own(x)) continue; let v = [0, 1].find(k => !used.has(k)); if (v === undefined) v = n % 2; used.add(v); n++; if (x.pid === pid) return v; }
  return 0;
}
