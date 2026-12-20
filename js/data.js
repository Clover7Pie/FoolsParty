// 遊戲資料：能力、職業、藥水、遺物、事件、勢力、地點
// 數值照「笨蛋冒險團 數值系統設計（參考劍世界）」：2D6 + 等級 + 能力÷3 對目標值。

export const GAME_NAME = '笨蛋冒險團';

export const STATS = ['str', 'end', 'int', 'spi', 'agi', 'dex'];
export const STAT_NAME = { str: '力量', end: '耐力', int: '智慧', spi: '精神', agi: '敏捷', dex: '靈巧' };
export const STAT_DESC = {
  str: '攻擊：戰士、騎士用它打怪；搬巨石',
  end: '防禦：減物理傷害、擋落石；體力上限',
  int: '攻擊：法師、僧侶用它打怪；解謎',
  spi: '防禦：減魔法傷害、抵抗詛咒；魔力上限',
  agi: '攻擊：遊俠、盜賊用它打怪；搶東西',
  dex: '防禦：減刺擊傷害、閃陷阱；商店折扣',
};
// 攻擊能力 -> 配對的防禦能力
export const PAIRS = { str: 'end', int: 'spi', agi: 'dex' };
export const PAIR_OF = { str: 'end', end: 'str', int: 'spi', spi: 'int', agi: 'dex', dex: 'agi' };
export const STAT_TITLE = { str: '怪力', end: '鐵皮', int: '賢者', spi: '不動心', agi: '飛毛腿', dex: '巧手' };
// 成長擲骰：骰面對應能力（照劍世界：1 器用、2 敏捷、3 筋力、4 生命、5 知力、6 精神）
export const FACE_STAT = { 1: 'dex', 2: 'agi', 3: 'str', 4: 'end', 5: 'int', 6: 'spi' };
export const DMG_NAME = { end: '物理', spi: '魔法', dex: '刺擊' };

// 職業：主能力 14、配對能力 10、其他各 6，再加 12 點自由分配（創角時每項最多 17）
// 升到單數級主能力 +1、雙數級配對能力 +1；戰鬥用 atk 攻擊
export const JOBS = {
  warrior: { name: '戰士', emoji: '⚔️', main: 'str', atk: 'str' },
  knight: { name: '騎士', emoji: '🛡️', main: 'end', atk: 'str' },
  mage: { name: '法師', emoji: '🔮', main: 'int', atk: 'int' },
  monk: { name: '僧侶', emoji: '📿', main: 'spi', atk: 'int' },
  ranger: { name: '遊俠', emoji: '🏹', main: 'agi', atk: 'agi' },
  rogue: { name: '盜賊', emoji: '🗡️', main: 'dex', atk: 'agi' },
};
export const JOB_MAIN = 14, JOB_PAIR = 10, JOB_OTHER = 6;
// 轉生留下的加減，每項最多 ±3
export const MOD_CAP = 3;
export function jobStats(job) {
  const main = (JOBS[job] || JOBS.warrior).main;
  return Object.fromEntries(STATS.map(k => [k, k === main ? JOB_MAIN : k === PAIR_OF[main] ? JOB_PAIR : JOB_OTHER]));
}
// 基礎數值 = 職業數值 + 轉生加減
export function baseOf(job, mods) {
  const js = jobStats(job);
  for (const k in js) js[k] = Math.max(1, js[k] + Math.max(-MOD_CAP, Math.min(MOD_CAP, mods?.[k] || 0)));
  return js;
}

export const RULES = {
  BASE_STAT: 8,
  FREE_POINTS: 12,
  CREATE_CAP: 17,     // 創角時每項最多
  PATH_LEN: 18,
  ROUNDS: 5,
  MAX_PLAYERS: 4,
  MAX_POTIONS: 3,
  TN_BASE: 12,        // 目標值 = 12 + 事件等級（第幾站）+ TN_LEVEL_UP[第幾站]
  MARGIN: 4,          // 差 4 分大成功／大失敗
  DIE_BONUS: 2,       // （骰數 − 1）× 2
  POTION_BONUS: 2,    // 能力藥水 +2
  PULLED_TN: -2,      // 被捲進壞事件的人危機判定目標值 −2
  FIGHT_TN: 2,        // 戰鬥的目標值比一般事件高 2（PP 2026-12-19 決定）
  BOSS_TN: 31,        // 魔王戰目標值（PP 2026-12-19 從 22 改成 26；v0.6.0 升級變快改 30；v0.7.0 升級多丟成長骰改 31）
  MAX_LV: 10,         // v0.6.0：升級變快，最高 10 級（原本 8）
  HP_PER_LV: 2,       // 體力 = 等級×2 + 耐力（原本 ×3，等級變多所以每級少一點）
  MP_PER_LV: 2,       // 魔力 = 等級×2 + 精神
};
// 累計經驗：LEVEL_EXP[等級] = 升到這一級要的累計經驗（v0.6.0 加快：第一站結束大約 3 級，最後一戰前大約 9 級）
export const LEVEL_EXP = [0, 0, 3, 9, 16, 26, 38, 52, 70, 92, 120];
// 等級變高，目標值也跟著多加一點，成功率才不會一路變簡單（第 1～6 站）
export const TN_LEVEL_UP = [0, 1, 2, 3, 4, 5, 5];

// ---------------- 職業被動技能（v0.6.0）----------------
// 升到指定等級自動學會，不用選。效果寫在 engine.js（找 hasSkill）。
export const SKILL_LEVELS = [3, 5, 7];
export const SKILLS = {
  w_power: { job: 'warrior', lv: 3, emoji: '💥', name: '全力一擊', desc: '戰鬥判定 +2；但沒拿到大成功時，多受 2 點傷害。' },
  w_tough: { job: 'warrior', lv: 5, emoji: '🫀', name: '強韌', desc: '體力上限 +6。' },
  w_sweep: { job: 'warrior', lv: 7, emoji: '🌪️', name: '橫掃', desc: '戰鬥中你拿到成功以上時，這場每個人受到的傷害 −3。' },
  k_cover: { job: 'knight', lv: 3, emoji: '🛡️', name: '掩護', desc: '戰鬥中受傷的隊友裡體力最低的那個，傷害有一半改由你承受。' },
  k_wall: { job: 'knight', lv: 5, emoji: '🧱', name: '鐵壁', desc: '受到的物理傷害 −2。' },
  k_endure: { job: 'knight', lv: 7, emoji: '🔥', name: '不屈', desc: '每站第一次體力歸零時，留 1 點不昏倒。' },
  m_weak: { job: 'mage', lv: 3, emoji: '🔍', name: '弱點看破', desc: '戰鬥時怪物怕智慧，加成加倍；怪物抗智慧，扣的減半。' },
  m_save: { job: 'mage', lv: 5, emoji: '🔋', name: '省魔', desc: '花魔力重丟便宜 2 點。' },
  m_burst: { job: 'mage', lv: 7, emoji: '🌟', name: '魔力擊', desc: '這次判定花過魔力重丟的話，判定 +2。' },
  o_heal: { job: 'monk', lv: 3, emoji: '💚', name: '治療', desc: '你參加的戰鬥結束後，同場沒昏倒的人回 3 體力。' },
  o_ward: { job: 'monk', lv: 5, emoji: '🔮', name: '魔法抗性', desc: '受到的魔法傷害 −3。' },
  o_bless: { job: 'monk', lv: 7, emoji: '🙏', name: '祝福', desc: '每站一次：你在的事件有人大失敗時，自動改成失敗。' },
  r_quick: { job: 'ranger', lv: 3, emoji: '🏹', name: '先制', desc: '戰鬥判定超過目標值 3 就算大成功（原本要 4）。' },
  r_survive: { job: 'ranger', lv: 5, emoji: '🌿', name: '求生', desc: '危機判定 +2（包括被拉進別人的壞事件）。' },
  r_brew: { job: 'ranger', lv: 7, emoji: '⚗️', name: '藥水大師', desc: '你喝的能力藥水是 +3（原本 +2）。' },
  g_loot: { job: 'rogue', lv: 3, emoji: '💰', name: '尋寶', desc: '戰鬥拿到成功以上時，多拿 2 金幣。' },
  g_shadow: { job: 'rogue', lv: 5, emoji: '👤', name: '影走', desc: '被拉進別人的壞事件時，目標值再 −2。' },
  g_master: { job: 'rogue', lv: 7, emoji: '🗝️', name: '匠之技', desc: '每站一次：重丟判定骰不花魔力。' },
};
export const skillsForJob = job => Object.entries(SKILLS).filter(([, k]) => k.job === job).map(([id, k]) => ({ id, ...k })).sort((a, b) => a.lv - b.lv);

export const POTIONS = {
  p_str: { name: '大力藥水', emoji: '💪', price: 3, stat: 'str', desc: '這次力量判定 +2。' },
  p_int: { name: '聰明糖', emoji: '🍬', price: 3, stat: 'int', desc: '這次智慧判定 +2。' },
  p_agi: { name: '飛毛腿果汁', emoji: '🧃', price: 3, stat: 'agi', desc: '這次敏捷判定 +2。' },
  p_end: { name: '鐵皮藥膏', emoji: '🩹', price: 3, stat: 'end', desc: '這次耐力判定 +2。' },
  p_spi: { name: '定心茶', emoji: '🍵', price: 3, stat: 'spi', desc: '這次精神判定 +2。' },
  p_dex: { name: '巧手油', emoji: '🫙', price: 3, stat: 'dex', desc: '這次靈巧判定 +2。' },
  p_dice: { name: '灌鉛骰', emoji: '🎲', price: 5, desc: '這次事件你的骰數多算 1 顆（判定 +2）。' },
  p_smoke: { name: '煙霧彈', emoji: '💨', price: 5, desc: '被拉進事件時直接溜走，不參加。' },
  p_blame: { name: '甩鍋符', emoji: '🍳', price: 6, desc: '失敗時把你的損失（金幣、體力）丟給同一個事件裡的另一個人。' },
  p_cure: { name: '萬能藥', emoji: '💊', price: 6, desc: '這次事件的損失減半；沒有損失就把體力回滿。' },
  p_hourglass: { name: '命運沙漏', emoji: '⏳', price: 5, desc: '這一站多一次命運變轉。' },
};

export const RELICS = {
  r_flag: { name: '號召旗', emoji: '🚩', price: 10, desc: '你的事件每多拉到一個人，你的判定 +1。' },
  r_rod: { name: '避雷針', emoji: '⚡', price: 10, desc: '被拉進別人的壞事件時，損失減半（體力也是）。' },
  r_ride: { name: '搭便車', emoji: '🛒', price: 10, desc: '被拉進別人的好事件時，金幣多拿一半。' },
  r_three: { name: '三的護符', emoji: '🔺', price: 8, desc: '選 3 點時，判定 +1。' },
  r_pair: { name: '對子骰', emoji: '🎎', price: 12, desc: '自己兩顆骰子點數一樣時，那個點數多算 1 顆。' },
  r_nose: { name: '豬鼻子', emoji: '🐽', price: 8, desc: '跟動物有關的事件，判定 +2。' },
  r_bank: { name: '存錢筒', emoji: '🐷', price: 12, desc: '每回合結束拿 1 金幣。' },
  r_slipper: { name: '落後拖鞋', emoji: '🩴', price: 10, desc: '你是最後一名時，選的點數多走 1 格。' },
  r_ear: { name: '八卦耳朵', emoji: '👂', price: 8, desc: '選點數前，可以看到前方格子是什麼事件。' },
  r_carrot: { name: '兔子的紅蘿蔔', emoji: '🥕', price: 15, desc: '兔子跑出來搗亂時會放過你：兔子事件失敗不扣東西。' },
};

export const FACTIONS = {
  dragon: { name: '龍族', emoji: '🐉', start: 40 },
  goblin: { name: '哥布林', emoji: '👺', start: 50 },
  elf: { name: '精靈', emoji: '🧝', start: 50 },
  kingdom: { name: '人類王國', emoji: '👑', start: 60 },
  demon: { name: '魔王軍', emoji: '😈', start: 30 },
};

// ---------------- 事件 ----------------
// type: challenge 挑戰（用 stat 判定）/ fight 戰鬥（每人照職業攻擊）/ crisis 危機（用防禦能力 stat）/ free 不判定
// mode（挑戰才有）: each 各自 / pool 合力 / race 搶
// nature: good 好事 / bad 壞事 / mixed
// outcomes[tier]: { text, potion, relic, coinsAdd, noCoins, coins(只給 free), heal:'hp'|'mp', stuffed, marks }
//   挑戰、戰鬥的金幣照公式算（大成功 2+L、成功 1+L÷2、失敗 0、大失敗 −L÷2），coinsAdd 另外加減
// monster（戰鬥）: { resist:{str,int,agi}, dmg:'end'|'spi'|'dex', race }
// lossCoins（危機）: 失敗扣金幣而不是體力
// faction[tier]: 勢力變化（整個事件算一次）
// 事件文字大多是草稿。

const T = (text, extra = {}) => ({ text, ...extra });

export const EVENTS = {
  // ---- 新手村 ----
  boar: {
    name: '暴走野豬', emoji: '🐗', type: 'fight', nature: 'bad', animal: true,
    monster: { resist: { str: 0, int: 3, agi: -3 }, dmg: 'end' },
    intro: '一頭野豬衝進村子！同點數的人被拉來一起打。',
    outcomes: {
      bigSuccess: T('野豬被扛起來遊街，晚上變成全村烤肉。'),
      success: T('大家把野豬趕回森林，村長發了謝禮。'),
      fail: T('全部人被頂飛，掛在屋頂上。'),
      bigFail: T('野豬順便把大家的錢包也頂走了。'),
    },
  },
  riddle: {
    name: '村長的謎語', emoji: '🧓', type: 'challenge', stat: 'int', mode: 'each', nature: 'mixed',
    intro: '村長捻著鬍子出謎語，被拉進來的人各自作答。',
    outcomes: {
      bigSuccess: T('答案正確，村長感動到把私房錢拿出來。'),
      success: T('答對了！村長點點頭。'),
      fail: T('答錯，被罰在廣場唱歌。'),
      bigFail: T('答得太離譜，村長笑到閃到腰，你得賠醫藥費。'),
    },
  },
  rabbit: {
    name: '偷吃供品的兔子', emoji: '🐇', type: 'challenge', stat: 'agi', mode: 'race', nature: 'mixed', animal: true, rabbit: true,
    intro: '一隻兔子叼走了供品！骰數最多的人先出手，失手就換下一個。',
    outcomes: {
      bigSuccess: T('一把抓住兔子，牠吐出一個閃亮的東西。', { relic: true }),
      success: T('抓到兔子了，牠不甘願地交出一個東西。', { relic: true, noCoins: true }),
      fail: T('兔子回頭吐舌頭，你跌了個狗吃屎。'),
      bigFail: T('你追兔子追到掉進水溝。'),
      miss: T('慢了一步，兔子被別人抓走了。'),
    },
  },
  wedding: {
    name: '喜宴', emoji: '💒', type: 'free', nature: 'good',
    intro: '村裡有人結婚，同點數的人都被請來吃喜酒。每人包 1 金幣禮金。',
    outcomes: {
      success: T('吃得心滿意足，體力回滿。', { coins: -1, heal: 'hp' }),
      bigSuccess: T('骰數太多吃太撐，撐到吐，下回合少一顆骰子。', { coins: -1, heal: 'hp', stuffed: true }),
    },
  },
  merchant: {
    name: '可疑的藥水商人', emoji: '🧙', type: 'challenge', stat: 'int', mode: 'each', nature: 'mixed',
    intro: '商人賣藥水（2 金幣）。被拉進來的人都買了一瓶，用智慧看穿是真是假。',
    outcomes: {
      bigSuccess: T('你殺價成功，還多拿一瓶。', { noCoins: true, coinsAdd: -2, potion: 2 }),
      success: T('買到真的藥水。', { noCoins: true, coinsAdd: -2, potion: 1 }),
      fail: T('買到彩色糖水，錢白花了。', { noCoins: true, coinsAdd: -2 }),
      bigFail: T('糖水喝下去還拉肚子。', { noCoins: true, coinsAdd: -2 }),
    },
    faction: { fail: { goblin: 1 }, bigFail: { goblin: 2 }, success: { goblin: -1 } },
  },
  haunted: {
    name: '鬧鬼的穀倉', emoji: '👻', type: 'crisis', stat: 'spi', nature: 'bad',
    intro: '穀倉裡傳出怪聲，門砰一聲自己關上了。用精神撐住！',
    outcomes: {
      bigSuccess: T('你對鬼大吼一聲，鬼反而被嚇跑了。'),
      success: T('原來是貓在打翻水桶。'),
      fail: T('嚇到腿軟，抱著稻草發抖。'),
      bigFail: T('嚇到魂飛出去，過了好久才飄回來。'),
    },
  },
  tug: {
    name: '拔河大賽', emoji: '🪢', type: 'challenge', stat: 'end', mode: 'pool', nature: 'good',
    intro: '對面是隔壁村的壯漢隊，同點數的人一起拉！拼的是耐力。',
    outcomes: {
      bigSuccess: T('對面整隊被拖進泥巴池，全村歡呼。'),
      success: T('贏了！獎品是一籃雞蛋和一點錢。'),
      fail: T('拉到一半手滑，一起跌坐在地上。'),
      bigFail: T('繩子斷了，大家飛進對面的泥巴池。'),
    },
  },
  scout: {
    name: '魔王軍斥候', emoji: '👹', type: 'fight', nature: 'bad',
    monster: { resist: { str: 0, int: -3, agi: 3 }, dmg: 'dex', race: 'demon' },
    intro: '魔王軍的斥候在附近探路，大家一起打！',
    outcomes: {
      bigSuccess: T('斥候被打跑，留下一封魔王的信。'),
      success: T('斥候被趕走了。'),
      fail: T('斥候搶了東西跑掉。'),
      bigFail: T('斥候回去報告：勇者們好弱。'),
    },
    faction: { bigSuccess: { demon: -6 }, success: { demon: -3 }, fail: { demon: 2 }, bigFail: { demon: 4 } },
  },
  // ---- 迷霧森林 ----
  elfgate: {
    name: '精靈的猜謎門', emoji: '🚪', type: 'challenge', stat: 'int', mode: 'each', nature: 'mixed', elfish: true,
    intro: '一扇長了嘴的門說：答對才讓你們過。',
    outcomes: {
      bigSuccess: T('門感動到哭，精靈送你們森林的祝福。'),
      success: T('門不甘願地打開了。'),
      fail: T('門噴了你一臉花粉。'),
      bigFail: T('門把你吞進去又吐出來，口袋裡的錢不見了。'),
    },
    faction: { bigSuccess: { elf: 2 }, success: { elf: 1 }, bigFail: { elf: -1 } },
  },
  mushroom: {
    name: '會說話的蘑菇', emoji: '🍄', type: 'free', nature: 'good',
    intro: '路邊的蘑菇開始講八卦，被拉進來的人一起聽。',
    outcomes: {
      success: T('聽到很多有用的情報。'),
      bigSuccess: T('蘑菇講到興起，把藏在樹洞的金幣送你。', { coins: 2 }),
    },
  },
  lost: {
    name: '在霧裡迷路', emoji: '🌫️', type: 'challenge', stat: 'agi', mode: 'pool', nature: 'bad',
    intro: '濃霧一下子圍上來，大家得一起找路出去。',
    outcomes: {
      bigSuccess: T('找到捷徑，還順手摘了一堆野莓。'),
      success: T('跟著螢火蟲走出去了。'),
      fail: T('繞了三圈回到原地，大家互相怪來怪去。'),
      bigFail: T('走進精靈的花園踩爛一片花，被罰錢。'),
    },
    faction: { bigFail: { elf: -2 } },
  },
  spring: {
    name: '精靈之泉的試煉', emoji: '⛲', type: 'challenge', stat: 'spi', mode: 'each', nature: 'mixed', elfish: true,
    intro: '泉水裡的精靈說：心靜下來，才看得到泉底的寶物。',
    outcomes: {
      bigSuccess: T('你看到泉底閃閃發光，撈起一瓶精靈的藥。'),
      success: T('泉水映出你的樣子，你覺得自己很帥。'),
      fail: T('一直想著晚餐吃什麼，什麼都沒看到。'),
      bigFail: T('你跌進泉水，錢包順著水流走了。'),
    },
    faction: { bigSuccess: { elf: 2 }, success: { elf: 1 } },
  },
  curse: {
    name: '奇怪的石碑', emoji: '🪦', type: 'crisis', stat: 'spi', nature: 'bad',
    intro: '石碑上的字會動，好像在念咒。用精神抵抗詛咒！',
    outcomes: {
      bigSuccess: T('你瞪回去，石碑的字嚇得排好隊。'),
      success: T('你把耳朵摀起來，平安走過。'),
      fail: T('被詛咒，頭上長了一朵花。'),
      bigFail: T('被詛咒到隔天才醒。'),
    },
    faction: { bigFail: { demon: 2 } },
  },
  wisp: {
    name: '精靈的幻影狼', emoji: '🐺', type: 'fight', nature: 'bad', animal: true,
    monster: { resist: { str: 3, int: -3, agi: 0 }, dmg: 'spi', race: 'elf' },
    intro: '霧裡衝出一群半透明的狼，是精靈放出來趕人的幻術！',
    outcomes: {
      bigSuccess: T('幻影被打散，霧裡掉下一個精靈的小東西。'),
      success: T('狼群散成霧氣不見了。'),
      fail: T('被幻影咬得頭昏眼花。'),
      bigFail: T('大家追著幻影跑到天黑，還互相打成一團。'),
    },
    faction: { bigSuccess: { elf: -2 }, success: { elf: -1 } },
  },
  slime: {
    name: '大史萊姆', emoji: '🟢', type: 'fight', nature: 'bad',
    monster: { resist: { str: -3, int: 3, agi: 0 }, dmg: 'end' },
    intro: '一團軟趴趴的史萊姆擋住路。用力敲下去好像沒用……',
    outcomes: {
      bigSuccess: T('史萊姆被炸成一地果凍，裡面有閃亮的東西。'),
      success: T('史萊姆縮成一小團溜走了。'),
      fail: T('被史萊姆黏住，全身黏答答。'),
      bigFail: T('被史萊姆整個吞進去又吐出來。'),
    },
  },
  // ---- 哥布林市集 ----
  pickpocket: {
    name: '哥布林扒手', emoji: '👛', type: 'crisis', stat: 'dex', nature: 'bad', lossCoins: true,
    intro: '一群哥布林小孩擠過來，手伸向大家的錢包。靠靈巧護住錢包！',
    outcomes: {
      bigSuccess: T('你反手抓住扒手，他的老大出面道歉。'),
      success: T('你護住了錢包。'),
      fail: T('錢包輕了一點。'),
      bigFail: T('連鞋子都被偷走了。'),
    },
    faction: { bigSuccess: { goblin: -2 }, success: { goblin: -1 }, fail: { goblin: 1 }, bigFail: { goblin: 2 } },
  },
  bargain: {
    name: '殺價大賽', emoji: '💸', type: 'challenge', stat: 'int', mode: 'race', nature: 'good',
    intro: '市集舉辦殺價大賽，殺最兇的人拿獎品。',
    outcomes: {
      bigSuccess: T('你把老闆殺到哭，贏得冠軍獎盃（和一筆錢）。'),
      success: T('你拿到冠軍。'),
      fail: T('殺價殺到被老闆趕出來。'),
      bigFail: T('殺完價才發現自己多付了。'),
      miss: T('別人殺得更兇。'),
    },
    faction: { bigSuccess: { goblin: -1 } },
  },
  goblins: {
    name: '哥布林搶匪', emoji: '👺', type: 'fight', nature: 'bad',
    monster: { resist: { str: 0, int: 0, agi: 0 }, dmg: 'end', race: 'goblin' },
    intro: '一大群哥布林拿著木棍圍上來！人多勢眾，但誰都打得到。',
    outcomes: {
      bigSuccess: T('哥布林們丟下棍子和贓物，一哄而散。'),
      success: T('把哥布林打跑了。'),
      fail: T('被圍毆了一頓。'),
      bigFail: T('被打得滿頭包，錢還被摸走一枚。'),
    },
    faction: { bigSuccess: { goblin: -3 }, success: { goblin: -1 }, bigFail: { goblin: 2 } },
  },
  cook: {
    name: '料理大賽', emoji: '🍳', type: 'challenge', stat: 'dex', mode: 'race', nature: 'good',
    intro: '市集辦料理大賽，手最巧的人先端出好菜。',
    outcomes: {
      bigSuccess: T('評審吃一口就哭了，說想起了媽媽。'),
      success: T('你的炒飯拿到冠軍。'),
      fail: T('鍋子燒焦了。'),
      bigFail: T('你把評審的鬍子燒掉了，要賠錢。'),
      miss: T('別人先端出來了。'),
    },
  },
  drink: {
    name: '喝酒比賽', emoji: '🍺', type: 'challenge', stat: 'end', mode: 'race', nature: 'good',
    intro: '酒館辦喝酒比賽，撐最久的人贏。',
    outcomes: {
      bigSuccess: T('你喝倒全場，還幫老闆搬了酒桶。'),
      success: T('你是最後一個站著的人。'),
      fail: T('第三杯就趴在桌上了。'),
      bigFail: T('醒來時躺在豬圈裡，還欠了酒錢。'),
      miss: T('別人更能喝。'),
    },
  },
  // ---- 火山礦坑 ----
  rockfall: {
    name: '落石', emoji: '🪨', type: 'crisis', stat: 'end', nature: 'bad',
    intro: '礦坑頂上的石頭掉下來了！用耐力撐住！',
    outcomes: {
      bigSuccess: T('石頭打在頭上彈開，你一點事都沒有。'),
      success: T('平安撐過去。'),
      fail: T('被壓成扁扁的，休息了一下才爬起來。'),
      bigFail: T('整條坑道塌了，被埋了半天。'),
    },
  },
  carry: {
    name: '搬礦比賽', emoji: '⛏️', type: 'challenge', stat: 'str', mode: 'race', nature: 'good',
    intro: '礦工們辦搬礦比賽，搬最多的人有獎金。',
    outcomes: {
      bigSuccess: T('你一個人搬了整台礦車，礦工們抬你遊行。'),
      success: T('你搬最多，拿到獎金。'),
      fail: T('搬到一半閃到腰。'),
      bigFail: T('礦車壓到你的腳。'),
      miss: T('別人搬得比你多。'),
    },
  },
  babydragon: {
    name: '下山打工的小龍', emoji: '🐲', type: 'challenge', stat: 'str', mode: 'each', nature: 'mixed', animal: true,
    intro: '一隻小龍在礦坑打工，想跟你比力氣。',
    outcomes: {
      bigSuccess: T('你贏了，小龍把打工的錢分你，還說要回去跟爸媽說人類很強。'),
      success: T('你贏了，小龍請你喝飲料。'),
      fail: T('小龍贏了，把你甩出去。'),
      bigFail: T('小龍贏了，回去跟爸媽說人類好弱。'),
    },
    faction: { bigSuccess: { dragon: -3 }, success: { dragon: -1 }, bigFail: { dragon: 2 } },
  },
  salamander: {
    name: '火蜥蜴', emoji: '🦎', type: 'fight', nature: 'bad', animal: true,
    monster: { resist: { str: -3, int: 0, agi: -3 }, dmg: 'spi', race: 'dragon' },
    intro: '岩漿裡爬出一隻火蜥蜴，龍族的遠房親戚，鱗片硬得要命！',
    outcomes: {
      bigSuccess: T('火蜥蜴被打回岩漿，留下一片發燙的鱗片。'),
      success: T('火蜥蜴不甘心地游走了。'),
      fail: T('被噴了一口火，頭髮捲起來了。'),
      bigFail: T('龍息正面噴中，大家變成烤番薯的顏色。'),
    },
    faction: { bigSuccess: { dragon: -2 }, bigFail: { dragon: 1 } },
  },
  forge: {
    name: '修理礦車', emoji: '🛠️', type: 'challenge', stat: 'dex', mode: 'pool', nature: 'good',
    intro: '礦車的輪子掉了，礦工請大家一起修。',
    outcomes: {
      bigSuccess: T('修好之後礦車跑得比以前還快，礦工送你們一袋礦石。'),
      success: T('礦車又能動了，礦工付了工錢。'),
      fail: T('修完多出三顆螺絲。'),
      bigFail: T('礦車修到一半自己衝下坡，要賠錢。'),
    },
  },
  // ---- 王都 ----
  knight: {
    name: '騎士選拔賽', emoji: '🏇', type: 'challenge', stat: 'str', mode: 'race', nature: 'good',
    intro: '王國在招騎士，第一名有賞金。',
    outcomes: {
      bigSuccess: T('你把評審也一起撂倒，國王親自頒獎。'),
      success: T('你拿到第一名。'),
      fail: T('馬不聽話，把你甩下來。'),
      bigFail: T('你騎錯方向衝進觀眾席。'),
      miss: T('第一名被別人拿走了。'),
    },
    faction: { bigSuccess: { kingdom: 2 }, success: { kingdom: 1 } },
  },
  taxman: {
    name: '收稅官', emoji: '📜', type: 'challenge', stat: 'int', mode: 'each', nature: 'bad',
    intro: '收稅官拿著一張很長的單子攔住你們。被拉進來的人只要躲開就好。',
    outcomes: {
      bigSuccess: T('你找到單子上的錯，收稅官反而退錢給你。'),
      success: T('你說服他這筆不用繳。', { noCoins: true }),
      fail: T('乖乖繳稅。', { noCoins: true, coinsAdd: -2 }),
      bigFail: T('繳了稅還被罰遲交費。'),
    },
    faction: { fail: { kingdom: 1 }, bigFail: { kingdom: 2 }, bigSuccess: { kingdom: -1 } },
  },
  thugs: {
    name: '巷子裡的流氓', emoji: '🥷', type: 'fight', nature: 'bad',
    monster: { resist: { str: 3, int: -3, agi: 0 }, dmg: 'dex' },
    intro: '暗巷裡跳出幾個拿小刀的流氓。跟他們講道理是沒用的。',
    outcomes: {
      bigSuccess: T('流氓被打趴，衛兵還發了獎金。'),
      success: T('流氓落荒而逃。'),
      fail: T('被劃了幾刀，衣服破了。'),
      bigFail: T('被搶得精光，只剩內褲。'),
    },
  },
  prayer: {
    name: '大神殿的祈禱', emoji: '⛪', type: 'challenge', stat: 'spi', mode: 'each', nature: 'mixed',
    intro: '神殿請大家一起祈禱一整晚，心最誠的人會得到祝福。',
    outcomes: {
      bigSuccess: T('神像對你眨了眨眼，祭司送你一瓶聖水。'),
      success: T('祈禱完覺得神清氣爽。'),
      fail: T('祈禱到一半睡著了。'),
      bigFail: T('打呼太大聲，被罰捐香油錢。'),
    },
  },
  // ---- 港口小鎮 ----
  pirates: {
    name: '海盜上岸', emoji: '🏴‍☠️', type: 'fight', nature: 'bad',
    monster: { resist: { str: -3, int: 3, agi: 0 }, dmg: 'dex' },
    intro: '海盜衝上碼頭搶東西，大家一起打！他們很壯，但不太聰明。',
    outcomes: {
      bigSuccess: T('你們把海盜趕回船上，還搶回他們的寶箱。', { relic: true }),
      success: T('海盜被趕跑了。'),
      fail: T('被海盜的彎刀砍了幾下。'),
      bigFail: T('被綁在桅杆上曬了一下午。'),
    },
    faction: { bigSuccess: { goblin: -2 }, fail: { goblin: 1 } },
  },
  fishing: {
    name: '釣魚大賽', emoji: '🎣', type: 'challenge', stat: 'agi', mode: 'race', nature: 'good', animal: true,
    intro: '港口釣魚大賽，先釣到大魚的人贏。',
    outcomes: {
      bigSuccess: T('你釣到一條比你還大的魚。'),
      success: T('你先釣到魚。'),
      fail: T('釣到一隻舊靴子。'),
      bigFail: T('你被魚拖下海。'),
      miss: T('別人先釣到了。'),
    },
  },
  storm: {
    name: '暴風雨', emoji: '🌊', type: 'crisis', stat: 'end', nature: 'bad',
    intro: '大浪打上碼頭！抓緊柱子，用耐力撐過去。',
    outcomes: {
      bigSuccess: T('你站得像燈塔一樣穩，還順手撈到一條魚。'),
      success: T('全身濕透，但沒被沖走。'),
      fail: T('被浪捲進海裡又吐回來。'),
      bigFail: T('被沖到隔壁的小島，游了很久才回來。'),
    },
  },
  repair: {
    name: '幫忙修船', emoji: '⛵', type: 'challenge', stat: 'dex', mode: 'pool', nature: 'good',
    intro: '漁夫的船破了個洞，大家一起補。',
    outcomes: {
      bigSuccess: T('補得比新的還好，漁夫送你們一大筆錢。'),
      success: T('船不漏水了，漁夫付了工錢。'),
      fail: T('補好一個洞，又敲出一個新洞。'),
      bigFail: T('船沉了，要賠漁夫錢。'),
    },
  },
  // ---- 古代遺跡 ----
  trap: {
    name: '古代機關', emoji: '🗿', type: 'crisis', stat: 'dex', nature: 'bad',
    intro: '地板開始一格一格往下掉！用靈巧閃開！',
    outcomes: {
      bigSuccess: T('你跳過所有陷阱，在盡頭撿到寶物。', { relic: true }),
      success: T('平安跳過去。'),
      fail: T('掉下去又爬上來。'),
      bigFail: T('掉進下面的史萊姆池。'),
    },
  },
  lockbox: {
    name: '古代寶箱', emoji: '🧰', type: 'challenge', stat: 'dex', mode: 'each', nature: 'mixed',
    intro: '遺跡深處有一排上鎖的寶箱，每人挑一個開。',
    outcomes: {
      bigSuccess: T('鎖一碰就開，裡面閃閃發光。', { relic: true }),
      success: T('打開了，裡面有一些古錢。'),
      fail: T('鎖打不開，手指還被夾到。'),
      bigFail: T('寶箱是假的，咬住你的屁股不放。'),
    },
  },
  // ---- 龍之巢 ----
  hoard: {
    name: '龍的寶庫', emoji: '💰', type: 'challenge', stat: 'dex', mode: 'pool', nature: 'mixed', hoard: true,
    intro: '龍在睡覺，寶庫就在眼前。大家一起躡手躡腳地搬。',
    outcomes: {
      bigSuccess: T('搬了一大袋寶物，龍完全沒醒。', { relic: true }),
      success: T('拿了一些金幣就跑。'),
      fail: T('龍打了個噴嚏，大家被吹出洞口。'),
      bigFail: T('龍醒了。'),
    },
    faction: { bigSuccess: { dragon: -4 }, success: { dragon: -2 }, bigFail: { dragon: 3 } },
  },
  whelp: {
    name: '守寶的幼龍', emoji: '🐉', type: 'fight', nature: 'bad', animal: true,
    monster: { resist: { str: -3, int: 0, agi: -3 }, dmg: 'end', race: 'dragon' },
    intro: '一隻幼龍守在洞口，鱗片硬得刀槍不入，要用魔法對付牠。',
    outcomes: {
      bigSuccess: T('幼龍哭著飛回媽媽身邊，留下牠的玩具。'),
      success: T('幼龍躲進洞裡不出來了。'),
      fail: T('被尾巴甩飛。'),
      bigFail: T('龍息正面噴中，大家冒著煙。'),
    },
    faction: { bigSuccess: { dragon: -3 }, success: { dragon: -1 }, bigFail: { dragon: 2 } },
  },
  // ---- 好運格（不判定）----
  wallet: {
    name: '撿到錢包', emoji: '👝', type: 'free', nature: 'good', lucky: true,
    intro: '路邊有個錢包，同點數的人都看到了。',
    outcomes: {
      success: T('大家平分裡面的錢。', { coins: 2 }),
      bigSuccess: T('骰數夠多，眼睛也夠尖，在旁邊又找到一個。', { coins: 4 }),
    },
  },
  well: {
    name: '許願池', emoji: '🪙', type: 'free', nature: 'good', lucky: true,
    intro: '一座許願池，丟一枚硬幣許願。',
    outcomes: {
      success: T('願望好像實現了一點點，魔力回滿。', { coins: -1, heal: 'mp' }),
      bigSuccess: T('池子裡的精靈很高興，送你一瓶藥水，魔力也回滿。', { coins: -1, potion: 1, heal: 'mp' }),
    },
  },
  granny: {
    name: '好心的老奶奶', emoji: '👵', type: 'free', nature: 'good', lucky: true,
    intro: '老奶奶請大家吃她烤的餅乾。',
    outcomes: {
      success: T('好好吃，體力回滿。', { heal: 'hp' }),
      bigSuccess: T('老奶奶說你很像她孫子，塞了零用錢給你，體力也回滿。', { coins: 3, heal: 'hp' }),
    },
  },
  // ---- 魔王戰（全隊合力）----
  boss_str: {
    name: '魔王的鐵拳', emoji: '👊', type: 'challenge', stat: 'str', mode: 'pool', nature: 'bad', boss: true,
    intro: '魔王一拳打下來！全隊用力量一起接住。',
    outcomes: {
      bigSuccess: T('大家把魔王的拳頭推回去，魔王自己撞到牆。'),
      success: T('接住了！'),
      fail: T('大家被打飛，又爬回來。'),
      bigFail: T('全隊被打進地板裡。'),
    },
  },
  boss_int: {
    name: '魔王的謎之咒語', emoji: '🌀', type: 'challenge', stat: 'int', mode: 'pool', nature: 'bad', boss: true,
    intro: '魔王唸起又長又難的咒語，要用智慧一起找出破綻。',
    outcomes: {
      bigSuccess: T('你們發現魔王唸錯字，咒語反彈回去。'),
      success: T('咒語被打斷了。'),
      fail: T('頭好暈。'),
      bigFail: T('全隊變成青蛙一陣子。'),
    },
  },
  boss_agi: {
    name: '魔王的寶座', emoji: '🪑', type: 'challenge', stat: 'agi', mode: 'pool', nature: 'bad', boss: true,
    intro: '最後一擊！大家要用敏捷搶在魔王坐回寶座前出手。',
    outcomes: {
      bigSuccess: T('有人把寶座偷走了，魔王一屁股坐在地上。'),
      success: T('趕上了！'),
      fail: T('慢了一步。'),
      bigFail: T('大家撞成一團。'),
    },
  },
};

export const BOSS_EVENTS = ['boss_str', 'boss_int', 'boss_agi'];

// 種族（勢力）特性：只給怪物和事件用，玩家都是人類（每站一次命運變轉）
export const RACE_TRAITS = {
  goblin: '人多勢眾：攻擊力 +2，抗性全是 +0；大失敗多被偷 1 金幣',
  dragon: '龍鱗：力量、敏捷 −3；龍息：大失敗的人多扣一半',
  elf: '幻術：魔法傷害，先扣魔力',
  demon: '恐懼：開戰前先做精神判定，失敗的人這場不能用魔力重丟',
};

// ---------------- 地點 ----------------
// main: 主勢力；variant(f) 依勢力回傳版本（diff 加在目標值上）
export const LOCATIONS = {
  village: {
    name: '新手村', emoji: '🏡', main: 'kingdom', shops: 2,
    events: ['boar', 'riddle', 'rabbit', 'wedding', 'merchant', 'haunted', 'tug', 'scout'],
    variant: f => (f.demon >= 60 ? { name: '新手村（廢墟）', diff: 1, rumor: '聽說新手村被魔王軍燒掉了。' } : null),
    rumor: () => '大家出發的地方。',
  },
  forest: {
    name: '迷霧森林', emoji: '🌲', main: 'elf', shops: 1, elfish: true,
    events: ['elfgate', 'mushroom', 'lost', 'rabbit', 'curse', 'wisp', 'slime', 'spring'],
    variant: f => (f.elf < 30 ? { name: '伐木場', diff: -1, coins: 1, rumor: '聽說森林那邊一直傳來砍樹的聲音。' }
      : f.elf >= 70 ? { name: '迷霧森林（封閉）', diff: 1, rumor: '聽說精靈把森林入口封起來了，要猜謎才能進去。' } : null),
    rumor: () => '聽說森林裡起了濃霧，有人看到會發光的蘑菇。',
  },
  market: {
    name: '哥布林市集', emoji: '🏪', main: 'goblin', shops: 4,
    events: ['pickpocket', 'bargain', 'merchant', 'goblins', 'cook', 'drink', 'wedding'],
    variant: f => (f.goblin >= 70 ? { name: '哥布林黑市', diff: 1, priceMod: -1, rumor: '聽說哥布林市集變成黑市，東西便宜到很可疑。' } : null),
    rumor: f => (f.goblin < 30 ? '聽說哥布林商人很缺錢，東西都在打折。' : '聽說市集上什麼都買得到，包括你不需要的東西。'),
  },
  volcano: {
    name: '火山礦坑', emoji: '🌋', main: 'dragon', shops: 1,
    events: ['rockfall', 'carry', 'babydragon', 'salamander', 'forge', 'scout'],
    variant: f => (f.dragon >= 70 ? { name: '龍的寶庫礦坑', diff: 2, coins: 2, rumor: '聽說火山礦坑被龍佔領了，裡面堆滿金子。' } : null),
    rumor: f => (f.dragon < 30 ? '聽說礦坑裡有小龍在打工。' : '聽說礦坑最近挖到很多金子，但常常落石。'),
  },
  capital: {
    name: '王都', emoji: '🏰', main: 'kingdom', shops: 2,
    events: ['knight', 'taxman', 'riddle', 'thugs', 'prayer', 'tug', 'wedding'],
    variant: f => (f.kingdom < 35 ? { name: '暴動中的王都', diff: 1, rumor: '聽說王都在暴動，到處都在搶東西。' } : null),
    rumor: f => (f.kingdom >= 75 ? '聽說王都的稅越收越重。' : '聽說王都在辦騎士選拔賽。'),
  },
  port: {
    name: '港口小鎮', emoji: '⚓', main: 'goblin', shops: 2,
    events: ['pirates', 'fishing', 'pickpocket', 'storm', 'repair', 'drink', 'merchant', 'taxman'],
    variant: () => null,
    rumor: f => (f.goblin > f.kingdom ? '聽說港口被哥布林商會管了，海盜也變多了。' : '聽說港口有釣魚大賽，獎金不少。'),
  },
  ruins: {
    name: '古代遺跡', emoji: '🏛️', main: 'demon', shops: 1,
    events: ['trap', 'curse', 'scout', 'slime', 'lockbox', 'rabbit', 'rockfall'],
    variant: f => (f.demon >= 55 ? { name: '古代遺跡（魔王軍據點）', diff: 2, rumor: '聽說遺跡裡住進了很多魔王軍。' } : null),
    rumor: () => '聽說遺跡裡有很多寶物，也有很多回不來的人。',
  },
  nest: {
    name: '龍之巢', emoji: '🐉', main: 'dragon', shops: 0, needs: f => f.dragon >= 65,
    events: ['hoard', 'whelp', 'babydragon', 'trap', 'rockfall'],
    variant: () => ({ diff: 2, coins: 2 }),
    rumor: () => '聽說龍族變強了，龍之巢的寶物堆得像山一樣高。',
  },
};

export const LUCKY_EVENTS = ['wallet', 'well', 'granny'];

export const TIER_NAME = { bigSuccess: '大成功', success: '成功', fail: '失敗', bigFail: '大失敗', miss: '沒搶到', escaped: '溜走了' };

// 顏色（玩家人數上限 4，至少要 6 種；這裡 12 種）
export const COLORS = [
  { id: 'red', name: '紅', css: '#e53935' },
  { id: 'blue', name: '藍', css: '#1e88e5' },
  { id: 'green', name: '綠', css: '#43a047' },
  { id: 'yellow', name: '黃', css: '#fbc02d' },
  { id: 'purple', name: '紫', css: '#8e24aa' },
  { id: 'brown', name: '棕', css: '#8d6e63' },
  { id: 'g-red', name: '灰紅', css: 'linear-gradient(180deg,#9e9e9e,#e53935)', solid: '#c0504d' },
  { id: 'g-blue', name: '灰藍', css: 'linear-gradient(180deg,#9e9e9e,#1e88e5)', solid: '#5c8ec9' },
  { id: 'g-green', name: '灰綠', css: 'linear-gradient(180deg,#9e9e9e,#43a047)', solid: '#6a9e6c' },
  { id: 'g-yellow', name: '灰黃', css: 'linear-gradient(180deg,#9e9e9e,#fbc02d)', solid: '#c9b155' },
  { id: 'g-purple', name: '灰紫', css: 'linear-gradient(180deg,#9e9e9e,#8e24aa)', solid: '#94629f' },
  { id: 'g-brown', name: '灰棕', css: 'linear-gradient(180deg,#9e9e9e,#8d6e63)', solid: '#94817a' },
];
export const colorById = id => COLORS.find(c => c.id === id) || COLORS[0];
export const colorSolid = id => { const c = colorById(id); return c.solid || c.css; };

export const ANIMALS = ['小貓', '柴犬', '水豚', '企鵝', '浣熊', '刺蝟', '倉鼠', '狐狸', '松鼠', '樹懶', '無尾熊', '鸚鵡', '兔子', '貓頭鷹', '海獺', '羊駝', '熊貓', '小鹿', '鴨子', '河馬'];
