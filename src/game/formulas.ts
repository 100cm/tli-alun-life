import { ITEMS } from '../content/items'
import type {
  EquipMods,
  GateResult,
  InventoryState,
  RelationshipStage,
  SaveGame,
} from '../types'
import {
  SIDE_HUSTLE_HEALTH_BASE,
  SIDE_HUSTLE_HEALTH_CAP,
  SIDE_HUSTLE_HEALTH_STEP,
  STAGE_THRESHOLDS,
  TORCH_CHAR_LEVEL_CAP,
  WEEKLY_LIVING_BASE,
} from './constants'

export function clamp(min: number, max: number, v: number) {
  return Math.max(min, Math.min(max, v))
}

export function aggregateEquipMods(inv: InventoryState): EquipMods {
  const flats = {
    charm: 0,
    dignity: 0,
    dateAffFlat: 0,
    investSuccessBias: 0,
    giftCritBonus: 0,
  }
  let workBonus = 0
  let laborPayBonus = 0
  let energyCostMul = 1
  let laborProtectMul = 1

  for (const slot of ['watch', 'clothes', 'shoes', 'accessory', 'phone'] as const) {
    const id = inv.equipment[slot]
    if (!id) continue
    const m = ITEMS[id]?.modifiers ?? {}
    flats.charm += m.charm ?? 0
    flats.dignity += m.dignity ?? 0
    flats.dateAffFlat += m.dateAffFlat ?? 0
    flats.investSuccessBias += m.investSuccessBias ?? 0
    flats.giftCritBonus += m.giftCritBonus ?? 0
    workBonus += m.workMul ?? 0
    laborPayBonus += m.laborPayMul ?? 0
    if (m.energyCostMul != null) energyCostMul *= m.energyCostMul
    if (m.laborProtectMul != null) laborProtectMul *= m.laborProtectMul
  }

  // car dateAffFlat
  if (inv.assets.car === 'car_used') flats.dateAffFlat += 2

  return {
    ...flats,
    workMul: 1 + workBonus,
    laborPayMul: 1 + laborPayBonus,
    energyCostMul,
    laborProtectMul,
  }
}

export function assetDignity(inv: InventoryState) {
  return (
    (inv.assets.house === 'house_small' ? 10 : 0) +
    (inv.assets.car === 'car_used' ? 5 : 0)
  )
}

export function effectiveCharm(state: SaveGame) {
  const mods = aggregateEquipMods(state.inventory)
  const moodBonus =
    state.player.mood >= 80 ? 5 : state.player.mood <= 20 ? -5 : 0
  return clamp(0, 100, state.player.charm + mods.charm + moodBonus)
}

export function effectiveDignity(state: SaveGame) {
  const mods = aggregateEquipMods(state.inventory)
  return clamp(
    0,
    100,
    state.player.dignity + mods.dignity + assetDignity(state.inventory),
  )
}

export function weeklyLivingCost(state: SaveGame) {
  let cost = WEEKLY_LIVING_BASE
  if (state.inventory.assets.house === 'house_rent') cost += 200
  if (state.inventory.assets.car === 'car_used') cost += 150
  return cost
}

/** 心情对收入的乘区：心情越低赚得越少 */
export function moodIncomeMul(mood: number): number {
  if (mood >= 70) return 1.0
  if (mood >= 50) return 0.9
  if (mood >= 30) return 0.75
  if (mood >= 20) return 0.6
  return 0.45
}

/** 负债压力：现金为负时刷新标记 */
export function refreshDebtStress(state: SaveGame): void {
  state.flags.debtStress = state.player.money < 0
}

/** 负债时收入打折 */
export function debtIncomeMul(state: SaveGame): number {
  return state.flags.debtStress || state.player.money < 0 ? 0.88 : 1
}

export function effectiveWorkPay(state: SaveGame, basePay: number) {
  const mods = aggregateEquipMods(state.inventory)
  const eMax = Math.max(1, state.player.energyMax ?? 100)
  const eRatio = state.player.energy / eMax
  const energyMul = eRatio >= 0.6 ? 1.0 : eRatio >= 0.3 ? 0.85 : 0.6
  const moodMul = moodIncomeMul(state.player.mood)
  return Math.floor(
    basePay *
      (1 + state.player.skillWork * 0.04) *
      energyMul *
      moodMul *
      mods.workMul *
      debtIncomeMul(state),
  )
}

export function refreshSocialDignityLock(state: SaveGame): void {
  const dig = effectiveDignity(state)
  // 二次曝光后更难「体面回暖」：解锁门槛 30
  const lockAt = state.flags.wasExposedTwice ? 12 : 10
  const unlockAt = state.flags.wasExposedTwice ? 30 : 25
  if (dig <= lockAt) state.flags.socialDignityLocked = true
  if (dig >= unlockAt) state.flags.socialDignityLocked = false
}

export function isSocialAllowed(state: SaveGame): GateResult {
  if (!state.flags.metXiaomei) return { ok: false, reason: '尚未结识小美' }
  refreshSocialDignityLock(state)
  if (state.flags.socialDignityLocked) {
    const need = state.flags.wasExposedTwice ? 30 : 25
    return {
      ok: false,
      reason: state.flags.wasExposedTwice
        ? `二次翻车后她更挑：有效体面需≥${need}`
        : `体面太差，她不想见你（需有效体面≥${need}）`,
    }
  }
  // 负债社交：可以约，但门控提示层不拦——惩罚在约会结算
  return { ok: true }
}

export function stageFromAffection(aff: number): RelationshipStage {
  let stage: RelationshipStage = 'stranger'
  for (const s of STAGE_THRESHOLDS) {
    if (aff >= s.min) stage = s.id
  }
  return stage
}

export function stageRank(stage: RelationshipStage): number {
  return STAGE_THRESHOLDS.findIndex((s) => s.id === stage)
}

export function updateStage(state: SaveGame) {
  const next = stageFromAffection(state.player.affection)
  if (stageRank(next) > stageRank(state.xiaomei.stage)) {
    state.xiaomei.stage = next
  }
}

export function skillLevelFromCounter(
  thresholds: readonly number[],
  count: number,
): number {
  let level = 0
  for (let i = 0; i < thresholds.length; i++) {
    if (count >= thresholds[i]) level = i + 1
  }
  return Math.min(10, level)
}

export function formatMoney(n: number) {
  const v = Math.floor(n)
  if (v < 0) return `-¥${Math.abs(v).toLocaleString('zh-CN')}`
  return `¥${v.toLocaleString('zh-CN')}`
}

/**
 * 夜班礼仪顾问健康损耗。
 * @param timesAlreadyDone 本局已做过的次数（本次结算前）
 */
export function sideHustleHealthLoss(timesAlreadyDone: number): number {
  const n = Math.max(0, Math.floor(timesAlreadyDone))
  // 第 1 次 base，之后每次 +step
  return Math.min(
    SIDE_HUSTLE_HEALTH_CAP,
    SIDE_HUSTLE_HEALTH_BASE + n * SIDE_HUSTLE_HEALTH_STEP,
  )
}

/** 火炬收益总乘区：角色等级 + 装备战力 + 代练 + 技能 + 现实装备 + 心情 */
export function torchPayMul(state: SaveGame): number {
  const t = state.torch ?? {
    charLevel: 1,
    charXp: 0,
    gearPower: 0,
    boostCharges: 0,
    boostMul: 1,
  }
  const mods = aggregateEquipMods(state.inventory)
  let m =
    1 +
    (t.charLevel - 1) * 0.07 +
    t.gearPower * 0.02 +
    state.player.skillLabor * 0.03
  if (t.boostCharges > 0) m *= Math.max(1, t.boostMul)
  m *= mods.laborPayMul
  m *= moodIncomeMul(state.player.mood)
  m *= debtIncomeMul(state)
  return Math.max(0.35, m)
}

export function torchXpToNext(level: number) {
  return 10 + level * 12
}

export function ensureTorch(state: SaveGame) {
  if (!state.torch) {
    state.torch = {
      charLevel: 1,
      charXp: 0,
      gearPower: 0,
      boostCharges: 0,
      boostMul: 1,
    }
  }
  // 读档兼容：钳制在等级上限内
  if (state.torch.charLevel > TORCH_CHAR_LEVEL_CAP) {
    state.torch.charLevel = TORCH_CHAR_LEVEL_CAP
    state.torch.charXp = 0
  }
  if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
    state.torch.charXp = 0
  }
  if (state.stats.gambleWins == null) state.stats.gambleWins = 0
  if (state.stats.gambleLosses == null) state.stats.gambleLosses = 0
}

export function consumeTorchBoost(state: SaveGame, toasts: string[]) {
  ensureTorch(state)
  if (state.torch.boostCharges > 0) {
    state.torch.boostCharges -= 1
    toasts.push(`代练剩余 ${state.torch.boostCharges} 次`)
    if (state.torch.boostCharges <= 0) {
      state.torch.boostMul = 1
      toasts.push('代练次数用尽')
    }
  }
}

export function gainTorchXp(state: SaveGame, xp: number, toasts: string[]) {
  ensureTorch(state)
  if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
    state.torch.charXp = 0
    if (xp > 0) toasts.push(`角色已满级 Lv.${TORCH_CHAR_LEVEL_CAP}，经验不再增加`)
    return
  }
  state.torch.charXp += xp
  let leveled = false
  while (state.torch.charXp >= torchXpToNext(state.torch.charLevel)) {
    state.torch.charXp -= torchXpToNext(state.torch.charLevel)
    state.torch.charLevel += 1
    leveled = true
    toasts.push(`游戏角色升至 Lv.${state.torch.charLevel}！搬砖收益提升`)
    if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
      state.torch.charXp = 0
      toasts.push(`角色已达上限 Lv.${TORCH_CHAR_LEVEL_CAP}（满级）`)
      break
    }
  }
  if (!leveled && xp > 0) toasts.push(`角色经验 +${xp}`)
}

export const HIRE_TIERS = {
  cheap: { cost: 4000, charges: 3, mul: 1.2, label: '临时黑奴×3' },
  mid: { cost: 12000, charges: 5, mul: 1.4, label: '精英车队×5' },
  pro: { cost: 30000, charges: 8, mul: 1.65, label: '顶级公会×8' },
} as const

export const FARM_INVEST = 2500
/** 赌卡可选注额（最高注下调，避免单次爆出天文数字） */
export const GAMBLE_STAKES = [3000, 8000, 15000, 25000] as const
/** 赌卡获胜时收回金额上限（含本金），最多 10 万 */
export const GAMBLE_WIN_CAP = 100_000

/** 赌卡赢时收回金额（含本金），受乘区影响但封顶 */
export function gambleWinPrize(stake: number, torchMul: number): number {
  const raw = Math.floor(stake * (5 + torchMul * 2))
  // 至少拿回本金的一点甜头（若未触顶）
  const floored = Math.max(stake + Math.floor(stake * 0.5), raw)
  return Math.min(GAMBLE_WIN_CAP, floored)
}

/** 理财本金档位 */
export const INVEST_PRINCIPAL: Record<'safe' | 'mid' | 'hot', number> = {
  safe: 2000,
  mid: 10000,
  hot: 50000,
}

/**
 * 理财收益（基础略正期望，受投资技能 / 装备好运修正）：
 * 默认约 50% +5% · 30% +10% · 15% 持平 · 5% 半亏
 */
export function rollInvestRoi(
  random01: number,
  opts: { skillInvest?: number; successBias?: number } = {},
): {
  roi: number
  label: string
} {
  const skill = Math.max(0, opts.skillInvest ?? 0)
  const bias = Math.max(0, Math.min(0.25, opts.successBias ?? 0))
  // 技能每级略提高赚、压低亏；装备 bias 额外压低半亏
  let w5 = 0.5 + skill * 0.018 + bias * 0.35
  let w10 = 0.3 + skill * 0.012 + bias * 0.25
  let w0 = 0.15 - skill * 0.015 - bias * 0.3
  let wLoss = 0.05 - skill * 0.015 - bias * 0.3
  w5 = Math.max(0.2, w5)
  w10 = Math.max(0.12, w10)
  w0 = Math.max(0.04, w0)
  wLoss = Math.max(0.008, wLoss)
  const sum = w5 + w10 + w0 + wLoss
  w5 /= sum
  w10 /= sum
  w0 /= sum
  wLoss /= sum
  const t1 = w5
  const t2 = w5 + w10
  const t3 = w5 + w10 + w0
  if (random01 < t1) return { roi: 0.05, label: '稳健：收益 +5%' }
  if (random01 < t2) return { roi: 0.1, label: '小赚：收益 +10%' }
  if (random01 < t3) return { roi: 0, label: '持平：没赚没赔' }
  return { roi: -0.5, label: '半亏：亏损 50%' }
}
