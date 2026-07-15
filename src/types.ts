export type GamePhase =
  | 'title'
  | 'playing'
  | 'confirm_action'
  | 'event'
  | 'shop'
  | 'torch'
  | 'torch_repair'
  | 'world_cup'
  | 'ending'

export type TorchMode = 'farm_gear' | 'hire_boost' | 'train_char' | 'gamble_card'
export type HireTier = 'cheap' | 'mid' | 'pro'
export type GambleStake = 3000 | 8000 | 15000 | 25000

export type EndingId =
  | 'ending_marriage_success'
  | 'ending_health_collapse'
  | 'ending_beloved_poor'
  | 'ending_rich_alone'
  | 'ending_too_old'

export type RelationshipStage =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'ambiguous'
  | 'lover'
  | 'ready'

export type EquipSlot = 'watch' | 'clothes' | 'shoes' | 'accessory' | 'phone'
export type HouseId = 'house_rent' | 'house_small'
export type CarId = 'car_none' | 'car_used'
export type InvestTier = 'safe' | 'mid' | 'hot'

export type ActionId =
  | 'work_normal'
  | 'work_overtime'
  | 'labor_torch'
  | 'labor_farm_gear'
  | 'labor_hire_boost'
  | 'labor_train_char'
  | 'labor_gamble_card'
  | 'labor_grind_week'
  | 'labor_repair_car'
  | 'side_hustle'
  | 'world_cup_lottery'
  | 'invest'
  | 'rest_home'
  | 'solo_flight'
  | 'hospital'
  | 'clinic'
  | 'gym'
  | 'study_charm'
  | 'volunteer'
  | 'part_time_skill'
  | 'date_park'
  | 'date_dinner'
  | 'date_premium'
  | 'chat_wechat'
  | 'hotel_room'
  | 'gift_small'
  | 'gift_medium'
  | 'gift_luxury'
  | 'shop'
  | 'deposit_bride'
  | 'withdraw_bride'
  | 'propose'

export interface PlayerState {
  name: string
  health: number
  energy: number
  /** 精力上限，健身可提升（默认 100） */
  energyMax: number
  mood: number
  money: number
  bridePriceFund: number
  affection: number
  charm: number
  dignity: number
  ageYears: number
  ageWeeksInYear: number
  skillWork: number
  skillLabor: number
  skillInvest: number
  skillSocial: number
  skillCounters: {
    work: number
    labor: number
    invest: number
    social: number
  }
}

export interface XiaomeiState {
  stage: RelationshipStage
  lastSocialGlobalWeek: number
  knownPlayerSideHustle: boolean
  exposeCount: number
  datesSucceeded: number
}

export interface InventoryState {
  equipment: Record<EquipSlot, string | null>
  ownedItemIds: string[]
  assets: { house: HouseId; car: CarId }
}

export interface QuestFlags {
  introDone: boolean
  metXiaomei: boolean
  story_meet_done: boolean
  story_chat_done: boolean
  story_rain_done: boolean
  story_family_done: boolean
  story_crisis_done: boolean
  wasExposed: boolean
  wasExposedTwice: boolean
  xiaomeiTrust: boolean
  proposeFailedCount: number
  unlockedClinic: boolean
  debtStress: boolean
  giftWindowStartWeek: number
  giftAffGainedInWindow: number
  socialDignityLocked: boolean
  /** 生病：必须医院就医，否则每周健康下降 */
  isSick: boolean
  /** 零时间玩法周次数（与 globalWeek 对齐重置） */
  weeklyChatWeek: number
  weeklyChatCount: number
  weeklyQuizWeek: number
  weeklyQuizCount: number
  weeklyRepairWeek: number
  weeklyRepairCount: number
  weeklyGambleWeek: number
  weeklyGambleCount: number
}

export interface RunStats {
  actionCount: number
  totalEarned: number
  laborCount: number
  sideHustleCount: number
  dateCount: number
  giftCount: number
  proposeAttempts: number
  gambleWins: number
  gambleLosses: number
  /** 本局已尝试充值次数（上限见 RECHARGE_MAX） */
  rechargeCount: number
  /**
   * 本世编号（轮回体系，从 1 起）
   * 跨局档案在 meta 中，单局存档记录「这是第几世」
   */
  lifeIndex: number
  /** 是否已把本局结局写入轮回档案（防重复计数） */
  endingRecorded: boolean
}

/** 充值弹窗结果 */
export interface RechargeResult {
  success: boolean
  message: string
  moneyDelta: number
  remaining: number
}

/** 火炬搬砖养成：角色等级提升全玩法收益，装备战力来自挖装备 */
export interface TorchState {
  charLevel: number
  charXp: number
  gearPower: number
  /** 代练剩余生效次数（挖装备/赌卡结算时消耗） */
  boostCharges: number
  /** 代练收益乘区，如 1.35 */
  boostMul: number
}

export interface SaveGame {
  schemaVersion: 1
  savedAt: string
  seed: number
  rngState: number
  phase: GamePhase
  player: PlayerState
  xiaomei: XiaomeiState
  inventory: InventoryState
  torch: TorchState
  flags: QuestFlags
  stats: RunStats
  cooldowns: Record<string, number>
  eventCooldowns: Record<string, number>
  sideHustleHistoryWeeks: number[]
  globalWeek: number
  pendingEventId: string | null
  endingId: EndingId | null
}

export interface EquipMods {
  charm: number
  dignity: number
  workMul: number
  laborProtectMul: number
  laborPayMul: number
  dateAffFlat: number
  investSuccessBias: number
  energyCostMul: number
  giftCritBonus: number
}

export interface ItemDef {
  id: string
  name: string
  slot?: EquipSlot
  price: number
  kind: 'equip' | 'asset' | 'consumable'
  assetKey?: 'house' | 'car'
  modifiers?: Partial<{
    charm: number
    dignity: number
    workMul: number
    laborPayMul: number
    laborProtectMul: number
    dateAffFlat: number
    investSuccessBias: number
    energyCostMul: number
    giftCritBonus: number
  }>
  /** 消耗品：购买后立即使用 */
  consumable?: {
    mood: number
    energy?: number
    dignity?: number
    health?: number
  }
  description?: string
}

export interface ActionParams {
  amount?: number
  investTier?: InvestTier
  hireTier?: HireTier
  gambleStake?: number
}

export interface ActionPreview {
  actionId: ActionId
  name: string
  moneyDelta?: string
  healthDelta?: string
  energyDelta?: string
  dignityDelta?: string
  weeksNormal: number
  weeksBurn: number
  exposeChance?: string
  proposeRate?: string
  notes: string[]
}

export type GateResult = { ok: true } | { ok: false; reason: string }

/** 理财结算结果（用于弹窗） */
export interface InvestResult {
  principal: number
  back: number
  net: number
  roi: number
  label: string
  /** win | partial | lose */
  kind: 'profit' | 'bust'
}

/** 事件结算结果（弹窗） */
export interface EventResult {
  eventId: string
  title: string
  choiceLabel: string
  /** 人类可读的后果列表 */
  consequences: string[]
  endingId?: EndingId | null
}

/** 微信聊天结算（弹窗） */
export interface ChatResult {
  title: string
  /** 对话/剧情描述 */
  story: string
  kind: 'great' | 'good' | 'flat' | 'awkward' | 'brag_fail'
  affDelta: number
  moodDelta: number
  leftThisWeek: number
  maxPerWeek: number
}

/** 通用行动结算（打工/加班/搬砖等弹窗） */
export interface ActionResultRow {
  label: string
  value: string
  tone?: 'good' | 'bad' | 'muted' | 'gold'
}

export interface ActionResult {
  title: string
  /** 一句剧情/摘要 */
  summary: string
  kind: 'gain' | 'loss' | 'mixed' | 'neutral'
  rows: ActionResultRow[]
  /** 额外说明（金句、生病等） */
  tips?: string[]
}

export interface PerformOk {
  ok: true
  state: SaveGame
  toasts: string[]
  pendingEventId: string | null
  endingId: EndingId | null
  investResult?: InvestResult
  eventResult?: EventResult
  chatResult?: ChatResult
  actionResult?: ActionResult
}

export interface PerformFail {
  ok: false
  reason: string
}

export type PerformResult = PerformOk | PerformFail

export interface GameEventOption {
  id: string
  label: string
  effects: EffectOp[]
}

export interface GameEventDef {
  id: string
  title: string
  body: string
  options: GameEventOption[]
  priority: 'forced' | 'story' | 'conditional' | 'random'
  once?: boolean
  cooldownWeeks?: number
}

export type EffectOp =
  | { type: 'money'; delta: number }
  | { type: 'health'; delta: number }
  | { type: 'energy'; delta: number }
  | { type: 'mood'; delta: number }
  | { type: 'charm'; delta: number }
  | { type: 'dignity'; delta: number }
  | { type: 'affection'; delta: number }
  | { type: 'flag'; key: keyof QuestFlags; value: boolean | number }
  | { type: 'unlockClinic' }
  | { type: 'metXiaomei' }
  | { type: 'setLastSocial' }
