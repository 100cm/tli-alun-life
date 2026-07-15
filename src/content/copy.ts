import type { ActionId } from '../types'

export const GAME_TITLE = '伦哥哥的追美之路'
export const GAME_SUBTITLE =
  '从搬砖到求婚，中间只隔了八百个离谱事件'
export const SIDE_HUSTLE_NAME = '夜班礼仪顾问'

export const ACTION_NAMES: Record<ActionId, string> = {
  work_normal: '普通打工',
  work_overtime: '加班打工',
  labor_torch: '火炬搬砖',
  labor_farm_gear: '挖装备',
  labor_hire_boost: '召唤黑奴代练',
  labor_train_char: '提升游戏角色',
  labor_gamble_card: '赌卡片',
  labor_grind_week: '怒肝1周',
  labor_repair_car: '修车',
  side_hustle: SIDE_HUSTLE_NAME,
  world_cup_lottery: '世界杯体彩',
  invest: '理财投资',
  rest_home: '在家休息',
  solo_flight: '打飞机',
  hospital: '医院就医',
  clinic: '便宜诊所',
  gym: '健身',
  study_charm: '形象管理',
  volunteer: '社区志愿',
  part_time_skill: '考证提升',
  date_park: '公园约会',
  date_dinner: '正餐约会',
  date_premium: '高档约会',
  chat_wechat: '微信聊天',
  hotel_room: '开房',
  gift_small: '小礼物',
  gift_medium: '心意礼物',
  gift_luxury: '奢侈礼物',
  shop: '购物',
  deposit_bride: '存入彩礼',
  withdraw_bride: '取出彩礼',
  propose: '求婚',
}

export const CONFIRM_HINTS: Partial<Record<ActionId, string>> = {
  labor_torch: '进入火炬搬砖：挖装备 / 代练 / 养成 / 赌卡。',
  labor_farm_gear:
    '先砸钱进本，再熬夜肝装备。收益看角色与装备战力，可能空军或炸号伤身折寿。',
  labor_hire_boost: '花钱买号代练，短期内搬砖收益提高，但伤体面。',
  labor_train_char:
    '肝角色等级。角色越强，挖装与赌卡期望越高。有等级上限，满级后无法再练。',
  labor_gamble_card:
    '十赌九输。赢时收回含本金最多 ¥10 万；每周限 1 次，结束后冷却 4 周，无法打工赌卡连刷。',
  labor_grind_week:
    '怒肝一周：基础 ¥3,000 × 收益乘区。约 10% 概率肝出极品道具（≈一千块）。稳，费精力。',
  labor_repair_car:
    '帮别人修车：答对《火炬之光：无限》题即修好，固定赚 ¥300；答错不扣钱。每周有次数上限。',
  side_hustle:
    '酬劳尚可，但掉体面、掉健康；接得越多伤身越重，还可能传入她耳中。',
  world_cup_lottery:
    '世界杯知识竞猜：答对 +¥1000，答错 -¥500。每周有次数上限，需至少持有 ¥500。',
  chat_wechat: '免费回心情；吹牛可能掉好感。每周有次数上限。',
  hotel_room:
    '需要好感>50。能回大量心情，但时间太短、不够走心，好感会掉。花钱且有冷却。',
  rest_home: '回健康与精力，心情微量 +2。',
  solo_flight:
    '瞬间回一大口心情，但健康暴跌。健康归零会直接油尽灯枯、本局重开。',
  invest:
    '占时 4 周。期望略正；投资技能与「投资好运」装备会提高小赚、降低半亏。',
  gym: '花钱健身：提升精力上限，有冷却。上限越高越耐造。',
  hospital: '医院就医：恢复健康；若生病，只有这里能根治。',
  propose: '彩礼与心意都够了——开口仍需要勇气。失败会退回大部分彩礼。',
}
