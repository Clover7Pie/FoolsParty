// 遊戲資料：能力、藥水、遺物、事件、勢力、地點
// 數值大多是暫定，照「類大富翁 企劃草案」。

export const GAME_NAME = '笨蛋冒險團';

export const STATS = ['str', 'end', 'int', 'spi', 'agi', 'dex'];
export const STAT_NAME = { str: '力量', end: '耐力', int: '智慧', spi: '精神', agi: '敏捷', dex: '靈巧' };
export const STAT_DESC = {
  str: '攻擊・肉體：打怪、搬重物',
  end: '防禦・肉體：失敗時少受傷',
  int: '攻擊・頭腦：解謎、看穿騙局',
  spi: '防禦・頭腦：抵抗詛咒、不被嚇到',
  agi: '攻擊・技巧：抓東西、搶先一步',
  dex: '防禦・技巧：躲陷阱、不跌倒',
};
// 攻擊能力 -> 配對的防禦能力
export const PAIRS = { str: 'end', int: 'spi', agi: 'dex' };
export const STAT_TITLE = { str: '怪力', end: '鐵皮', int: '賢者', spi: '不動心', agi: '飛毛腿', dex: '巧手' };
// 到終點後每回合擲骰加能力：骰面對應能力
export const FACE_STAT = { 1: 'str', 2: 'end', 3: 'int', 4: 'spi', 5: 'agi', 6: 'dex' };

// 職業：主屬性 14、配對屬性 10、其他各 6（總和 48），再加 12 點自由分配
export const JOBS = {
  warrior: { name: '戰士', emoji: '⚔️', main: 'str' },
  knight: { name: '騎士', emoji: '🛡️', main: 'end' },
  mage: { name: '法師', emoji: '🔮', main: 'int' },
  monk: { name: '僧侶', emoji: '📿', main: 'spi' },
  rogue: { name: '盜賊', emoji: '🗡️', main: 'agi' },
  artisan: { name: '工匠', emoji: '🔧', main: 'dex' },
};
export const JOB_MAIN = 14, JOB_PAIR = 10, JOB_OTHER = 6;
// 轉生留下的加減，每項最多 ±3
export const MOD_CAP = 3;
const PAIR_OF = { str: 'end', end: 'str', int: 'spi', spi: 'int', agi: 'dex', dex: 'agi' };
export function jobStats(job) {
  const main = (JOBS[job] || JOBS.warrior).main;
  return Object.fromEntries(['str', 'end', 'int', 'spi', 'agi', 'dex'].map(k => [k, k === main ? JOB_MAIN : k === PAIR_OF[main] ? JOB_PAIR : JOB_OTHER]));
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
  BASE_MIN: 4,
  BASE_MAX: 15,
  DIE_BONUS: 3,
  POTION_BONUS: 5,
  PATH_LEN: 18,
  ROUNDS: 5,
  MAX_PLAYERS: 4,
  MAX_POTIONS: 3,
  BIG_SUCCESS: 1.3,
  FAIL: 0.7,
  DEFENSE_RATIO: 0.8,
};

export const POTIONS = {
  p_str: { name: '大力藥水', emoji: '💪', price: 3, stat: 'str', desc: '這次事件力量 +5。' },
  p_int: { name: '聰明糖', emoji: '🍬', price: 3, stat: 'int', desc: '這次事件智慧 +5。' },
  p_agi: { name: '飛毛腿果汁', emoji: '🧃', price: 3, stat: 'agi', desc: '這次事件敏捷 +5。' },
  p_end: { name: '鐵皮藥膏', emoji: '🩹', price: 3, stat: 'end', desc: '這次事件耐力 +5。' },
  p_spi: { name: '定心茶', emoji: '🍵', price: 3, stat: 'spi', desc: '這次事件精神 +5。' },
  p_dex: { name: '巧手油', emoji: '🫙', price: 3, stat: 'dex', desc: '這次事件靈巧 +5。' },
  p_dice: { name: '灌鉛骰', emoji: '🎲', price: 5, desc: '這次事件你的骰數多算 1 顆。' },
  p_smoke: { name: '煙霧彈', emoji: '💨', price: 5, desc: '被拉進事件時直接溜走，不參加。' },
  p_blame: { name: '甩鍋符', emoji: '🍳', price: 6, desc: '失敗時把你的損失丟給同一個事件裡的另一個人。' },
  p_cure: { name: '萬能藥', emoji: '💊', price: 6, desc: '這次事件失敗時，損失減半。' },
};

export const RELICS = {
  r_flag: { name: '號召旗', emoji: '🚩', price: 10, desc: '你的事件每多拉到一個人，你的判定 +2。' },
  r_rod: { name: '避雷針', emoji: '⚡', price: 10, desc: '被拉進別人的壞事件時，損失減半。' },
  r_ride: { name: '搭便車', emoji: '🛒', price: 10, desc: '被拉進別人的好事件時，金幣多拿一半。' },
  r_three: { name: '三的護符', emoji: '🔺', price: 8, desc: '選 3 點時，判定 +2。' },
  r_pair: { name: '對子骰', emoji: '🎎', price: 12, desc: '自己兩顆骰子點數一樣時，那個點數多算 1 顆。' },
  r_nose: { name: '豬鼻子', emoji: '🐽', price: 8, desc: '跟動物有關的事件，判定 +3。' },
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
// pair: 用哪一組能力（str / int / agi）
// mode: pool 合力 / each 各自 / race 搶 / free 不判定
// nature: good 好事 / bad 壞事 / mixed
// outcomes[tier]: { text, coins, stats:{atk|def|statKey:n}, potion, relic, marks:{statKey:n} }
// faction[tier]: 勢力變化（整個事件算一次）
// 事件內容除了文件裡的 5 個範例，其他都是暫定草稿。

const T = (text, extra = {}) => ({ text, ...extra });

export const EVENTS = {
  boar: {
    name: '暴走野豬', emoji: '🐗', pair: 'str', mode: 'pool', nature: 'bad', animal: true, locs: ['village', 'forest'],
    intro: '一頭野豬衝進村子！同點數的人被拉來一起擋。',
    outcomes: {
      bigSuccess: T('野豬被扛起來遊街，晚上變成全村烤肉。', { coins: 4, stats: { end: 1, str: 1 } }),
      success: T('大家合力把野豬推回森林，村長發了謝禮。', { coins: 3, stats: { end: 1 } }),
      fail: T('全部人被頂飛，掛在屋頂上。', { coins: -2, stats: { end: -1 } }),
      bigFail: T('野豬順便把大家的錢包也頂走了。', { coins: -3, stats: { end: -1, str: -1 } }),
    },
  },
  riddle: {
    name: '村長的謎語', emoji: '🧓', pair: 'int', mode: 'each', nature: 'mixed', locs: ['village', 'capital'],
    intro: '村長捻著鬍子出謎語，被拉進來的人各自作答。',
    outcomes: {
      bigSuccess: T('答案正確，村長感動到把私房錢拿出來。', { coins: 3, stats: { int: 2 } }),
      success: T('答對了！村長點點頭。', { coins: 2, stats: { int: 1 } }),
      fail: T('答錯，被罰在廣場唱歌。', { stats: { spi: -1 } }),
      bigFail: T('答得太離譜，村長笑到閃到腰，你得賠醫藥費。', { coins: -2, stats: { spi: -1 } }),
    },
  },
  rabbit: {
    name: '偷吃供品的兔子', emoji: '🐇', pair: 'agi', mode: 'race', nature: 'mixed', animal: true, rabbit: true, locs: ['village', 'forest', 'ruins'],
    intro: '一隻兔子叼走了供品！骰數最多的人先出手，失手就換下一個。',
    outcomes: {
      bigSuccess: T('一把抓住兔子，牠吐出一個閃亮的東西。', { relic: true, stats: { agi: 1 } }),
      success: T('抓到兔子了，牠不甘願地交出一個東西。', { relic: true }),
      fail: T('兔子回頭吐舌頭，你跌了個狗吃屎。', { coins: -1, stats: { dex: -1 } }),
      bigFail: T('你追兔子追到掉進水溝。', { coins: -2, stats: { dex: -1 }, marks: { dex: -1 } }),
      miss: T('慢了一步，兔子被別人抓走了。'),
    },
  },
  wedding: {
    name: '喜宴', emoji: '💒', pair: 'str', mode: 'free', nature: 'good', locs: ['village', 'capital', 'port'],
    intro: '村裡有人結婚，同點數的人都被請來吃喜酒。每人包 1 金幣禮金。',
    outcomes: {
      success: T('吃得心滿意足。', { coins: -1, stats: { end: 1 } }),
      bigSuccess: T('骰數太多吃太撐，撐到吐，下回合少一顆骰子。', { coins: -1, stats: { end: 2 }, stuffed: true }),
    },
  },
  merchant: {
    name: '可疑的藥水商人', emoji: '🧙', pair: 'int', mode: 'each', nature: 'mixed', locs: ['village', 'market', 'port'],
    intro: '商人半價賣藥水（2 金幣）。被拉進來的人都買了一瓶，用智慧看穿是真是假。',
    outcomes: {
      bigSuccess: T('你殺價成功，還多拿一瓶。', { coins: -2, potion: 2, stats: { int: 1 } }),
      success: T('買到真的藥水。', { coins: -2, potion: 1 }),
      fail: T('買到彩色糖水，錢白花了。', { coins: -2 }),
      bigFail: T('糖水喝下去還拉肚子。', { coins: -2, stats: { end: -1 } }),
    },
    faction: { fail: { goblin: 1 }, bigFail: { goblin: 2 }, success: { goblin: -1 } },
  },
  // 迷霧森林
  elfgate: {
    name: '精靈的猜謎門', emoji: '🚪', pair: 'int', mode: 'each', nature: 'mixed', locs: ['forest'],
    intro: '一扇長了嘴的門說：答對才讓你們過。',
    outcomes: {
      bigSuccess: T('門感動到哭，精靈送你們森林的祝福。', { coins: 2, stats: { int: 2, spi: 1 } }),
      success: T('門不甘願地打開了。', { coins: 1, stats: { int: 1 } }),
      fail: T('門噴了你一臉花粉。', { stats: { spi: -1 } }),
      bigFail: T('門把你吞進去又吐出來，口袋裡的錢不見了。', { coins: -2, stats: { spi: -1 } }),
    },
    faction: { bigSuccess: { elf: 2 }, success: { elf: 1 }, bigFail: { elf: -1 } },
  },
  mushroom: {
    name: '會說話的蘑菇', emoji: '🍄', pair: 'int', mode: 'free', nature: 'good', locs: ['forest'],
    intro: '路邊的蘑菇開始講八卦，被拉進來的人一起聽。',
    outcomes: {
      success: T('聽到很多有用的情報。', { stats: { int: 1 } }),
      bigSuccess: T('蘑菇講到興起，把藏在樹洞的金幣送你。', { coins: 2, stats: { int: 1, spi: 1 } }),
    },
  },
  lost: {
    name: '在霧裡迷路', emoji: '🌫️', pair: 'agi', mode: 'pool', nature: 'bad', locs: ['forest'],
    intro: '濃霧一下子圍上來，大家得一起找路出去。',
    outcomes: {
      bigSuccess: T('找到捷徑，還順手摘了一堆野莓。', { coins: 2, stats: { agi: 1, dex: 1 } }),
      success: T('跟著螢火蟲走出去了。', { coins: 1, stats: { agi: 1 } }),
      fail: T('繞了三圈回到原地，大家互相怪來怪去。', { coins: -1, stats: { dex: -1 } }),
      bigFail: T('走進精靈的花園踩爛一片花，被罰錢。', { coins: -3, stats: { dex: -1 } }),
    },
    faction: { bigFail: { elf: -2 } },
  },
  // 哥布林市集
  pickpocket: {
    name: '哥布林扒手', emoji: '👛', pair: 'agi', mode: 'each', nature: 'bad', locs: ['market', 'port'],
    intro: '一群哥布林小孩擠過來，手伸向大家的錢包。',
    outcomes: {
      bigSuccess: T('你反手抓住扒手，他的老大出面賠錢。', { coins: 3, stats: { agi: 1 } }),
      success: T('你護住了錢包。', { stats: { dex: 1 } }),
      fail: T('錢包輕了一點。', { coins: -2 }),
      bigFail: T('連鞋子都被偷走了。', { coins: -3, stats: { agi: -1 } }),
    },
    faction: { bigSuccess: { goblin: -2 }, success: { goblin: -1 }, fail: { goblin: 1 }, bigFail: { goblin: 2 } },
  },
  bargain: {
    name: '殺價大賽', emoji: '💸', pair: 'int', mode: 'race', nature: 'good', locs: ['market'],
    intro: '市集舉辦殺價大賽，殺最兇的人拿獎品。',
    outcomes: {
      bigSuccess: T('你把老闆殺到哭，贏得冠軍獎盃（和一筆錢）。', { coins: 5, marks: { int: 1 } }),
      success: T('你拿到冠軍。', { coins: 3 }),
      fail: T('殺價殺到被老闆趕出來。', { stats: { spi: -1 } }),
      bigFail: T('殺完價才發現自己多付了。', { coins: -2 }),
      miss: T('別人殺得更兇。'),
    },
    faction: { bigSuccess: { goblin: -1 } },
  },
  // 火山礦坑
  rockfall: {
    name: '落石', emoji: '🪨', pair: 'str', mode: 'pool', nature: 'bad', locs: ['volcano', 'ruins'],
    intro: '礦坑頂上的石頭掉下來了！大家一起撐住。',
    outcomes: {
      bigSuccess: T('撐住石頭還順便挖到礦。', { coins: 4, stats: { str: 1, end: 1 } }),
      success: T('平安撐過去。', { coins: 1, stats: { end: 1 } }),
      fail: T('大家被壓成扁扁的，休息了一下才爬起來。', { stats: { end: -2 } }),
      bigFail: T('整條坑道塌了，裝備全埋在裡面。', { coins: -3, stats: { end: -1, str: -1 } }),
    },
  },
  carry: {
    name: '搬礦比賽', emoji: '⛏️', pair: 'str', mode: 'race', nature: 'good', locs: ['volcano'],
    intro: '礦工們辦搬礦比賽，搬最多的人有獎金。',
    outcomes: {
      bigSuccess: T('你一個人搬了整台礦車，礦工們抬你遊行。', { coins: 5, stats: { str: 1 }, marks: { str: 1 } }),
      success: T('你搬最多，拿到獎金。', { coins: 4, marks: { str: 1 } }),
      fail: T('搬到一半閃到腰。', { stats: { end: -1 } }),
      bigFail: T('礦車壓到你的腳。', { coins: -1, stats: { end: -1, agi: -1 }, marks: { agi: -1 } }),
      miss: T('別人搬得比你多。'),
    },
  },
  babydragon: {
    name: '下山打工的小龍', emoji: '🐲', pair: 'str', mode: 'each', nature: 'mixed', animal: true, locs: ['volcano', 'nest'],
    intro: '一隻小龍在礦坑打工，想跟你比力氣。',
    outcomes: {
      bigSuccess: T('你贏了，小龍把打工的錢分你，還說要回去跟爸媽說人類很強。', { coins: 3, stats: { str: 2 } }),
      success: T('你贏了，小龍請你喝飲料。', { coins: 1, stats: { str: 1 } }),
      fail: T('小龍贏了，把你甩出去。', { stats: { end: -1 } }),
      bigFail: T('小龍贏了，回去跟爸媽說人類好弱。', { coins: -1, stats: { end: -1 } }),
    },
    faction: { bigSuccess: { dragon: -3 }, success: { dragon: -1 }, bigFail: { dragon: 2 } },
  },
  // 王都
  knight: {
    name: '騎士選拔賽', emoji: '🏇', pair: 'str', mode: 'race', nature: 'good', locs: ['capital'],
    intro: '王國在招騎士，第一名有賞金。',
    outcomes: {
      bigSuccess: T('你把評審也一起撂倒，國王親自頒獎。', { coins: 5, stats: { str: 1 }, marks: { str: 1 } }),
      success: T('你拿到第一名。', { coins: 4 }),
      fail: T('馬不聽話，把你甩下來。', { stats: { dex: -1 } }),
      bigFail: T('你騎錯方向衝進觀眾席。', { coins: -2, marks: { dex: -1 } }),
      miss: T('第一名被別人拿走了。'),
    },
    faction: { bigSuccess: { kingdom: 2 }, success: { kingdom: 1 } },
  },
  taxman: {
    name: '收稅官', emoji: '📜', pair: 'int', mode: 'each', nature: 'bad', locs: ['capital', 'port', 'village'],
    intro: '收稅官拿著一張很長的單子攔住你們。',
    outcomes: {
      bigSuccess: T('你找到單子上的錯，收稅官反而退錢給你。', { coins: 2, stats: { int: 1 } }),
      success: T('你說服他這筆不用繳。', {}),
      fail: T('乖乖繳稅。', { coins: -2 }),
      bigFail: T('繳了稅還被罰遲交費。', { coins: -4 }),
    },
    faction: { fail: { kingdom: 1 }, bigFail: { kingdom: 2 }, bigSuccess: { kingdom: -1 } },
  },
  // 港口小鎮
  pirates: {
    name: '海盜上岸', emoji: '🏴‍☠️', pair: 'agi', mode: 'pool', nature: 'bad', locs: ['port'],
    intro: '海盜衝上碼頭搶東西，大家一起擋。',
    outcomes: {
      bigSuccess: T('你們把海盜趕回船上，還搶回他們的寶箱。', { coins: 4, relic: true }),
      success: T('海盜被趕跑了。', { coins: 2, stats: { agi: 1 } }),
      fail: T('被搶走一些錢。', { coins: -2 }),
      bigFail: T('被綁在桅杆上曬了一下午。', { coins: -2, stats: { dex: -1, end: -1 } }),
    },
    faction: { bigSuccess: { goblin: -2 }, fail: { goblin: 1 } },
  },
  fishing: {
    name: '釣魚大賽', emoji: '🎣', pair: 'agi', mode: 'race', nature: 'good', animal: true, locs: ['port'],
    intro: '港口釣魚大賽，先釣到大魚的人贏。',
    outcomes: {
      bigSuccess: T('你釣到一條比你還大的魚。', { coins: 4, stats: { dex: 1, agi: 1 } }),
      success: T('你先釣到魚。', { coins: 3 }),
      fail: T('釣到一隻舊靴子。', {}),
      bigFail: T('你被魚拖下海。', { coins: -1, stats: { end: -1 } }),
      miss: T('別人先釣到了。'),
    },
  },
  // 古代遺跡
  trap: {
    name: '古代機關', emoji: '🗿', pair: 'agi', mode: 'each', nature: 'mixed', locs: ['ruins', 'nest'],
    intro: '地板開始一格一格往下掉。',
    outcomes: {
      bigSuccess: T('你跳過所有陷阱，在盡頭撿到寶物。', { relic: true, stats: { agi: 1 } }),
      success: T('平安跳過去，撿到一些古錢。', { coins: 3 }),
      fail: T('掉下去又爬上來。', { stats: { dex: -1 } }),
      bigFail: T('掉進下面的史萊姆池。', { coins: -2, stats: { dex: -1, end: -1 } }),
    },
  },
  scout: {
    name: '魔王軍斥候', emoji: '👹', pair: 'str', mode: 'pool', nature: 'bad', locs: ['ruins', 'village', 'any'],
    intro: '魔王軍的斥候在附近探路，大家一起打！',
    outcomes: {
      bigSuccess: T('斥候被打跑，留下一封魔王的信。', { coins: 3, stats: { str: 1 } }),
      success: T('斥候被趕走了。', { coins: 2 }),
      fail: T('斥候搶了東西跑掉。', { coins: -2, stats: { end: -1 } }),
      bigFail: T('斥候回去報告：勇者們好弱。', { coins: -2, stats: { end: -1, spi: -1 } }),
    },
    faction: { bigSuccess: { demon: -6 }, success: { demon: -3 }, fail: { demon: 2 }, bigFail: { demon: 4 } },
  },
  curse: {
    name: '奇怪的石碑', emoji: '🪦', pair: 'int', mode: 'each', nature: 'mixed', locs: ['ruins', 'forest'],
    intro: '石碑上的字會動，好像在念咒。',
    outcomes: {
      bigSuccess: T('你讀懂了古代文字，學到失傳的知識。', { stats: { int: 2, spi: 1 }, marks: { int: 1 } }),
      success: T('看懂一點點。', { stats: { int: 1 } }),
      fail: T('被詛咒，頭上長了一朵花。', { stats: { spi: -1 } }),
      bigFail: T('被詛咒到隔天才醒。', { coins: -1, stats: { spi: -2 }, marks: { spi: -1 } }),
    },
    faction: { bigFail: { demon: 2 } },
  },
  // 龍之巢
  hoard: {
    name: '龍的寶庫', emoji: '💰', pair: 'agi', mode: 'pool', nature: 'mixed', locs: ['nest'],
    intro: '龍在睡覺，寶庫就在眼前。大家一起偷偷搬。',
    outcomes: {
      bigSuccess: T('搬了一大袋寶物，龍完全沒醒。', { coins: 6, relic: true }),
      success: T('拿了一些金幣就跑。', { coins: 4 }),
      fail: T('龍打了個噴嚏，大家被吹出洞口。', { coins: -2, stats: { end: -1 } }),
      bigFail: T('龍醒了。', { coins: -4, stats: { end: -2 } }),
    },
    faction: { bigSuccess: { dragon: -4 }, success: { dragon: -2 }, bigFail: { dragon: 3 } },
  },
  // 好運格（不判定）
  wallet: {
    name: '撿到錢包', emoji: '👝', pair: 'agi', mode: 'free', nature: 'good', lucky: true, locs: ['any'],
    intro: '路邊有個錢包，同點數的人都看到了。',
    outcomes: {
      success: T('大家平分裡面的錢。', { coins: 2 }),
      bigSuccess: T('骰數夠多，眼睛也夠尖，在旁邊又找到一個。', { coins: 4 }),
    },
  },
  well: {
    name: '許願池', emoji: '⛲', pair: 'int', mode: 'free', nature: 'good', lucky: true, locs: ['any'],
    intro: '一座許願池，丟一枚硬幣許願。',
    outcomes: {
      success: T('願望好像實現了一點點。', { coins: -1, stats: { spi: 2 } }),
      bigSuccess: T('池子裡的精靈很高興，送你一瓶藥水。', { coins: -1, potion: 1, stats: { spi: 1 } }),
    },
  },
  granny: {
    name: '好心的老奶奶', emoji: '👵', pair: 'str', mode: 'free', nature: 'good', lucky: true, locs: ['any'],
    intro: '老奶奶請大家吃她烤的餅乾。',
    outcomes: {
      success: T('好好吃。', { stats: { end: 1 } }),
      bigSuccess: T('老奶奶說你很像她孫子，塞了零用錢給你。', { coins: 3, stats: { end: 1 } }),
    },
  },
  // 魔王戰
  boss_str: {
    name: '魔王的鐵拳', emoji: '👊', pair: 'str', mode: 'pool', nature: 'bad', boss: true, locs: [],
    intro: '魔王一拳打下來！全隊一起接住。',
    outcomes: {
      bigSuccess: T('大家把魔王的拳頭推回去，魔王自己撞到牆。'),
      success: T('接住了！'),
      fail: T('大家被打飛，又爬回來。', { stats: { end: -1 } }),
      bigFail: T('全隊被打進地板裡。', { stats: { end: -2 } }),
    },
  },
  boss_int: {
    name: '魔王的謎之咒語', emoji: '🌀', pair: 'int', mode: 'pool', nature: 'bad', boss: true, locs: [],
    intro: '魔王唸起又長又難的咒語，要一起找出破綻。',
    outcomes: {
      bigSuccess: T('你們發現魔王唸錯字，咒語反彈回去。'),
      success: T('咒語被打斷了。'),
      fail: T('頭好暈。', { stats: { spi: -1 } }),
      bigFail: T('全隊變成青蛙一陣子。', { stats: { spi: -2 } }),
    },
  },
  boss_agi: {
    name: '魔王的寶座', emoji: '🪑', pair: 'agi', mode: 'pool', nature: 'bad', boss: true, locs: [],
    intro: '最後一擊！大家要搶在魔王坐回寶座前出手。',
    outcomes: {
      bigSuccess: T('有人把寶座偷走了，魔王一屁股坐在地上。'),
      success: T('趕上了！'),
      fail: T('慢了一步。', { stats: { dex: -1 } }),
      bigFail: T('大家撞成一團。', { stats: { dex: -2 } }),
    },
  },
};

export const BOSS_EVENTS = ['boss_str', 'boss_int', 'boss_agi'];

// ---------------- 地點 ----------------
// main: 主勢力；variant(f) 依勢力回傳版本
export const LOCATIONS = {
  village: {
    name: '新手村', emoji: '🏡', main: 'kingdom', shops: 2,
    events: ['boar', 'riddle', 'rabbit', 'wedding', 'merchant', 'taxman', 'scout'],
    variant: f => (f.demon >= 60 ? { name: '新手村（廢墟）', diff: 2, rumor: '聽說新手村被魔王軍燒掉了。' } : null),
    rumor: () => '大家出發的地方。',
  },
  forest: {
    name: '迷霧森林', emoji: '🌲', main: 'elf', shops: 1,
    events: ['elfgate', 'mushroom', 'lost', 'boar', 'rabbit', 'curse'],
    variant: f => (f.elf < 30 ? { name: '伐木場', diff: -1, coins: 1, rumor: '聽說森林那邊一直傳來砍樹的聲音。' }
      : f.elf >= 70 ? { name: '迷霧森林（封閉）', diff: 2, rumor: '聽說精靈把森林入口封起來了，要猜謎才能進去。' } : null),
    rumor: () => '聽說森林裡起了濃霧，有人看到會發光的蘑菇。',
  },
  market: {
    name: '哥布林市集', emoji: '🏪', main: 'goblin', shops: 4,
    events: ['pickpocket', 'bargain', 'merchant', 'wedding', 'taxman'],
    variant: f => (f.goblin >= 70 ? { name: '哥布林黑市', diff: 1, priceMod: -1, rumor: '聽說哥布林市集變成黑市，東西便宜到很可疑。' } : null),
    rumor: f => (f.goblin < 30 ? '聽說哥布林商人很缺錢，東西都在打折。' : '聽說市集上什麼都買得到，包括你不需要的東西。'),
  },
  volcano: {
    name: '火山礦坑', emoji: '🌋', main: 'dragon', shops: 1,
    events: ['rockfall', 'carry', 'babydragon', 'scout'],
    variant: f => (f.dragon >= 70 ? { name: '龍的寶庫礦坑', diff: 3, coins: 2, rumor: '聽說火山礦坑被龍佔領了，裡面堆滿金子。' } : null),
    rumor: f => (f.dragon < 30 ? '聽說礦坑裡有小龍在打工。' : '聽說礦坑最近挖到很多金子，但常常落石。'),
  },
  capital: {
    name: '王都', emoji: '🏰', main: 'kingdom', shops: 2,
    events: ['knight', 'taxman', 'riddle', 'wedding', 'pickpocket'],
    variant: f => (f.kingdom < 35 ? { name: '暴動中的王都', diff: 2, rumor: '聽說王都在暴動，到處都在搶東西。' } : null),
    rumor: f => (f.kingdom >= 75 ? '聽說王都的稅越收越重。' : '聽說王都在辦騎士選拔賽。'),
  },
  port: {
    name: '港口小鎮', emoji: '⚓', main: 'goblin', shops: 2,
    events: ['pirates', 'fishing', 'pickpocket', 'merchant', 'taxman', 'wedding'],
    variant: () => null,
    rumor: f => (f.goblin > f.kingdom ? '聽說港口被哥布林商會管了，海盜也變多了。' : '聽說港口有釣魚大賽，獎金不少。'),
  },
  ruins: {
    name: '古代遺跡', emoji: '🏛️', main: 'demon', shops: 1,
    events: ['trap', 'curse', 'scout', 'rockfall', 'rabbit'],
    variant: f => (f.demon >= 55 ? { name: '古代遺跡（魔王軍據點）', diff: 3, rumor: '聽說遺跡裡住進了很多魔王軍。' } : null),
    rumor: () => '聽說遺跡裡有很多寶物，也有很多回不來的人。',
  },
  nest: {
    name: '龍之巢', emoji: '🐉', main: 'dragon', shops: 0, needs: f => f.dragon >= 65,
    events: ['hoard', 'babydragon', 'trap', 'rockfall'],
    variant: () => ({ diff: 3, coins: 2 }),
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
