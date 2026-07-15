export const SCHEMA_VERSION = 1 as const
export const BRIDE_TARGET = 300_000
export const AGE_START = 22
export const AGE_CAP = 30
export const WEEKS_CAP = 8 * 52 // 416（22→30 共 8 年）
export const WEEKLY_LIVING_BASE = 400
export const SAVE_KEY = 'tli-alun-life-save-v1'
export const MAX_LOG = 40

/** 健身：提升精力上限 */
export const GYM_COST = 500
export const GYM_ENERGY_MAX_GAIN = 3
export const GYM_ENERGY_MAX_CAP = 150
export const GYM_COOLDOWN_WEEKS = 4

/** 生病：未就医每周健康惩罚 */
export const SICK_HEALTH_PER_WEEK = 10

/** 火炬搬砖最低心情 */
export const TORCH_MIN_MOOD = 20
/** 火炬游戏角色等级上限（提升角色 / 经验均不可超过） */
export const TORCH_CHAR_LEVEL_CAP = 20

/**
 * 夜班礼仪顾问（卖屁股）：健康损耗随累计次数递增
 * 第 n 次（n 从 1 起）：base + (n-1)*step，封顶 cap
 */
export const SIDE_HUSTLE_HEALTH_BASE = 6
export const SIDE_HUSTLE_HEALTH_STEP = 2
export const SIDE_HUSTLE_HEALTH_CAP = 28

/** 零时间玩法：每周次数上限（按 globalWeek 计数） */
export const CHAT_PER_WEEK = 3
/** 世界杯体彩：每周 1 次 */
export const QUIZ_PER_WEEK = 1
export const REPAIR_PER_WEEK = 4
/** 赌卡：每周最多几次（再叠加冷却，打断打工↔赌卡刷钱） */
export const GAMBLE_PER_WEEK = 1
/** 赌卡：每次结束后冷却周数（从结算后的 globalWeek 起算） */
export const GAMBLE_COOLDOWN_WEEKS = 4

/** 打工基础薪（已上调） */
export const WORK_NORMAL_BASE = 8000
export const WORK_OVERTIME_BASE = 11000

/** 生病：每周扣血 & 单次推进时间最多扣这么多（防 4 周一次扣爆） */
export const SICK_HEALTH_CAP_PER_ACTION = 25

/** 求婚失败：彩礼退回比例 */
export const PROPOSE_FAIL_REFUND = 0.75

/** 打飞机：大回心情，大扣健康（0 周；健康≤0 直接结局） */
export const SOLO_FLIGHT_MOOD_MIN = 16
export const SOLO_FLIGHT_MOOD_MAX = 24
export const SOLO_FLIGHT_HEALTH_LOSS_MIN = 18
export const SOLO_FLIGHT_HEALTH_LOSS_MAX = 28

/** 开房：大回心情，因太短掉好感 */
export const HOTEL_ROOM_COST = 1500
export const HOTEL_ROOM_AFF_MIN = 51 // 好感 > 50
export const HOTEL_ROOM_MOOD_MIN = 28
export const HOTEL_ROOM_MOOD_MAX = 40
export const HOTEL_ROOM_AFF_LOSS_MIN = 4
export const HOTEL_ROOM_AFF_LOSS_MAX = 8
export const HOTEL_ROOM_COOLDOWN_WEEKS = 2

/** 好感下降软化系数（事件/惩罚等负向好感 × 此值） */
export const AFF_LOSS_SOFTEN = 0.65

export const STAGE_THRESHOLDS: { id: import('../types').RelationshipStage; min: number }[] = [
  { id: 'stranger', min: 0 },
  { id: 'acquaintance', min: 15 },
  { id: 'friend', min: 35 },
  { id: 'ambiguous', min: 60 },
  { id: 'lover', min: 85 },
  { id: 'ready', min: 100 },
]

export const STAGE_LABEL: Record<import('../types').RelationshipStage, string> = {
  stranger: '已读不回',
  acquaintance: '偶尔回嗯',
  friend: '开始逗你',
  ambiguous: '空气粘稠',
  lover: '差点亲上',
  ready: '彩礼 debuff 中',
}

export const SKILL_THRESHOLDS = {
  work: [5, 15, 30, 50, 80, 110, 150, 200, 260, 330],
  labor: [3, 8, 15, 25, 40, 60, 85, 115, 150, 200],
  invest: [2, 5, 10, 18, 28, 40, 55, 75, 100, 130],
  social: [4, 10, 20, 35, 55, 80, 110, 150, 200, 260],
} as const

export const ENDING_COPY: Record<
  import('../types').EndingId,
  { title: string; body: string }
> = {
  ending_marriage_success: {
    title: '喜结连理（居然成真了）',
    body: '礼花、红包、以及小美眼里的光。伦哥哥用打工、搬砖、修车与离谱副业堆出来的三十万，终于兑换成一句「我愿意」。导演喊卡：这集预算超了，但观众爱看。',
  },
  ending_health_collapse: {
    title: '肾与梦想同时 404',
    body: '身体先于彩礼倒下。医院走廊很白，账户数字突然像别人的事。系统提示：检测到过劳、过嗨与过度自信，已强制下线。请重开人生，并少打飞机。',
  },
  ending_beloved_poor: {
    title: '情深，金尽，婚房呢？',
    body: '小美握着你的手，轻轻摇头：「我们有感情，但没有彩礼进度条。」三十而立的钟声响起——你满级恋爱，零级存款。下次记得：心动之前先搬砖。',
  },
  ending_rich_alone: {
    title: '财大气冷（土豪单机版）',
    body: '账户里堆着零，身边空得能回声。你买得起整条街的奶茶，买不到一句已读秒回。小美成了别人的置顶，你成了富有的加载失败。',
  },
  ending_too_old: {
    title: '三十岁 Buff：未完成',
    body: '日历翻到最后一页。没有婚礼，只有未勾选的清单：彩礼、好感、以及你以为还早的那些周。出租屋的风说：下次别把时间全点在赌卡上。',
  },
}
