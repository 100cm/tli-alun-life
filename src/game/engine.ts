import { ACTION_NAMES, SIDE_HUSTLE_NAME } from '../content/copy'
import { maybeQuip, QUIP, type QuipKey } from '../content/jokes'
import {
  pickInsult,
  RECHARGE_MAX,
  RECHARGE_REWARD,
  RECHARGE_SUCCESS_RATE,
} from '../content/recharge'
import {
  TORCH_REPAIR_REWARD,
  TORCHLIGHT_QUESTIONS,
} from '../content/torchlightQuiz'
import {
  WORLD_CUP_PENALTY,
  WORLD_CUP_QUESTIONS,
  WORLD_CUP_REWARD,
} from '../content/worldCupQuiz'
import {
  AFFECTION_DOWN_EVENT_IDS,
  EVENTS,
  POSITIVE_EVENT_IDS,
  RANDOM_EVENT_IDS,
} from '../content/events'
import { ITEMS } from '../content/items'
import type {
  ActionId,
  ActionParams,
  ActionPreview,
  EffectOp,
  EndingId,
  ActionResult,
  ActionResultRow,
  ChatResult,
  EventResult,
  GateResult,
  PerformResult,
  RechargeResult,
  SaveGame,
} from '../types'
import {
  AGE_CAP,
  BRIDE_TARGET,
  CHAT_PER_WEEK,
  GAMBLE_COOLDOWN_WEEKS,
  GAMBLE_PER_WEEK,
  GYM_COOLDOWN_WEEKS,
  GYM_COST,
  GYM_ENERGY_MAX_CAP,
  GYM_ENERGY_MAX_GAIN,
  PROPOSE_FAIL_REFUND,
  QUIZ_PER_WEEK,
  REPAIR_PER_WEEK,
  SICK_HEALTH_CAP_PER_ACTION,
  SICK_HEALTH_PER_WEEK,
  SKILL_THRESHOLDS,
  AFF_LOSS_SOFTEN,
  HOTEL_ROOM_AFF_LOSS_MAX,
  HOTEL_ROOM_AFF_LOSS_MIN,
  HOTEL_ROOM_AFF_MIN,
  HOTEL_ROOM_COOLDOWN_WEEKS,
  HOTEL_ROOM_COST,
  HOTEL_ROOM_MOOD_MAX,
  HOTEL_ROOM_MOOD_MIN,
  SOLO_FLIGHT_HEALTH_LOSS_MAX,
  SOLO_FLIGHT_HEALTH_LOSS_MIN,
  SOLO_FLIGHT_MOOD_MAX,
  SOLO_FLIGHT_MOOD_MIN,
  TORCH_CHAR_LEVEL_CAP,
  TORCH_MIN_MOOD,
  WORK_NORMAL_BASE,
  WORK_OVERTIME_BASE,
  WEEKS_CAP,
} from './constants'
import {
  FARM_INVEST,
  GAMBLE_STAKES,
  GAMBLE_WIN_CAP,
  HIRE_TIERS,
  INVEST_PRINCIPAL,
  aggregateEquipMods,
  clamp,
  consumeTorchBoost,
  effectiveCharm,
  effectiveDignity,
  effectiveWorkPay,
  ensureTorch,
  gambleWinPrize,
  gainTorchXp,
  isSocialAllowed,
  refreshDebtStress,
  refreshSocialDignityLock,
  rollInvestRoi,
  sideHustleHealthLoss,
  skillLevelFromCounter,
  stageRank,
  torchPayMul,
  torchXpToNext,
  updateStage,
  weeklyLivingCost,
} from './formulas'
import { createRng, type Rng } from './rng'

function deepClone<T>(v: T): T {
  return structuredClone(v)
}

function syncSkills(state: SaveGame) {
  state.player.skillWork = skillLevelFromCounter(
    SKILL_THRESHOLDS.work,
    state.player.skillCounters.work,
  )
  state.player.skillLabor = skillLevelFromCounter(
    SKILL_THRESHOLDS.labor,
    state.player.skillCounters.labor,
  )
  state.player.skillInvest = skillLevelFromCounter(
    SKILL_THRESHOLDS.invest,
    state.player.skillCounters.invest,
  )
  state.player.skillSocial = skillLevelFromCounter(
    SKILL_THRESHOLDS.social,
    state.player.skillCounters.social,
  )
}

function energyMaxOf(state: SaveGame) {
  return Math.max(1, state.player.energyMax ?? 100)
}

function clampPlayer(state: SaveGame) {
  const p = state.player
  if (p.energyMax == null) p.energyMax = 100
  p.energyMax = clamp(100, GYM_ENERGY_MAX_CAP, p.energyMax)
  p.health = clamp(0, 100, p.health)
  p.energy = clamp(0, energyMaxOf(state), p.energy)
  p.mood = clamp(0, 100, p.mood)
  p.charm = clamp(0, 100, p.charm)
  p.dignity = clamp(0, 100, p.dignity)
  p.affection = clamp(0, 100, p.affection)
  // 现金允许负数（负债）；彩礼池仍不可为负
  p.money = clamp(-9_999_999, 9_999_999, p.money)
  p.bridePriceFund = clamp(0, 9_999_999, p.bridePriceFund)
  refreshDebtStress(state)
  // 二次曝光标记与 exposeCount 对齐
  if (state.xiaomei.exposeCount >= 2) state.flags.wasExposedTwice = true
  if (state.xiaomei.exposeCount >= 1) state.flags.wasExposed = true
}

export function crossedAgeCap(state: SaveGame): boolean {
  return state.player.ageYears >= AGE_CAP || state.globalWeek >= WEEKS_CAP
}

export function resolveEnding(
  state: SaveGame,
  ctx: { justWonPropose?: boolean } = {},
): EndingId | null {
  if (ctx.justWonPropose) return 'ending_marriage_success'
  if (state.player.health <= 0) return 'ending_health_collapse'
  if (!crossedAgeCap(state)) return null
  const { affection, money, bridePriceFund } = state.player
  if (affection >= 100 && bridePriceFund < BRIDE_TARGET) return 'ending_beloved_poor'
  if (money + bridePriceFund >= 800_000 && affection < 60) return 'ending_rich_alone'
  return 'ending_too_old'
}

type WeeklyKind = 'chat' | 'quiz' | 'repair' | 'gamble'

function weeklyLimitOf(kind: WeeklyKind) {
  if (kind === 'chat') return CHAT_PER_WEEK
  if (kind === 'quiz') return QUIZ_PER_WEEK
  if (kind === 'gamble') return GAMBLE_PER_WEEK
  return REPAIR_PER_WEEK
}

function getWeeklyCount(state: SaveGame, kind: WeeklyKind): number {
  const week =
    kind === 'chat'
      ? state.flags.weeklyChatWeek
      : kind === 'quiz'
        ? state.flags.weeklyQuizWeek
        : kind === 'gamble'
          ? state.flags.weeklyGambleWeek
          : state.flags.weeklyRepairWeek
  const count =
    kind === 'chat'
      ? state.flags.weeklyChatCount
      : kind === 'quiz'
        ? state.flags.weeklyQuizCount
        : kind === 'gamble'
          ? state.flags.weeklyGambleCount
          : state.flags.weeklyRepairCount
  if (week !== state.globalWeek) return 0
  return count ?? 0
}

function canUseWeekly(
  state: SaveGame,
  kind: WeeklyKind,
): GateResult {
  const max = weeklyLimitOf(kind)
  const used = getWeeklyCount(state, kind)
  if (used >= max) {
    const label =
      kind === 'chat'
        ? '微信聊天'
        : kind === 'quiz'
          ? '世界杯体彩'
          : kind === 'gamble'
            ? '赌卡'
            : '火炬修车'
    return { ok: false, reason: `本周${label}已达上限（${max}次）` }
  }
  return { ok: true }
}

/** UI：本周剩余次数 */
export function weeklyRemaining(
  state: SaveGame,
  kind: WeeklyKind,
): { left: number; max: number } {
  const max = weeklyLimitOf(kind)
  return { left: Math.max(0, max - getWeeklyCount(state, kind)), max }
}

function consumeWeekly(state: SaveGame, kind: WeeklyKind) {
  if (kind === 'chat') {
    if (state.flags.weeklyChatWeek !== state.globalWeek) {
      state.flags.weeklyChatWeek = state.globalWeek
      state.flags.weeklyChatCount = 0
    }
    state.flags.weeklyChatCount += 1
  } else if (kind === 'quiz') {
    if (state.flags.weeklyQuizWeek !== state.globalWeek) {
      state.flags.weeklyQuizWeek = state.globalWeek
      state.flags.weeklyQuizCount = 0
    }
    state.flags.weeklyQuizCount += 1
  } else if (kind === 'gamble') {
    if (state.flags.weeklyGambleWeek !== state.globalWeek) {
      state.flags.weeklyGambleWeek = state.globalWeek
      state.flags.weeklyGambleCount = 0
    }
    state.flags.weeklyGambleCount += 1
  } else {
    if (state.flags.weeklyRepairWeek !== state.globalWeek) {
      state.flags.weeklyRepairWeek = state.globalWeek
      state.flags.weeklyRepairCount = 0
    }
    state.flags.weeklyRepairCount += 1
  }
}

function tryCatchSick(
  state: SaveGame,
  rng: Rng,
  toasts: string[],
  baseChance: number,
) {
  if (state.flags.isSick) return
  let chance = baseChance
  if (state.player.health < 40) chance += 0.06
  if (state.player.health < 25) chance += 0.08
  if (state.player.energy < 20) chance += 0.04
  chance = Math.min(0.45, chance)
  if (rng.next() < chance) {
    state.flags.isSick = true
    state.player.mood -= 5
    toasts.push(
      `你生病了！必须去【医院就医】，否则每周健康 -${SICK_HEALTH_PER_WEEK}`,
    )
  }
}

function advanceTime(
  state: SaveGame,
  weeks: number,
  toasts: string[],
  meta?: { burnWeeks?: number; normalWeeks?: number },
) {
  if (weeks <= 0) return
  const cost = weeklyLivingCost(state) * weeks
  // 生活费可把现金打成负数（负债）
  state.player.money -= cost
  refreshDebtStress(state)
  if (state.flags.debtStress) {
    state.player.mood -= 5 * weeks
    state.player.dignity -= 2 * weeks
    state.player.health -= 1 * weeks
    // 负债压力：额外掉体面/心情（标记真正生效）
    state.player.mood -= 1 * weeks
    state.player.dignity -= 1 * weeks
    toasts.push(
      `生活费 ¥${cost.toLocaleString()} 已扣，现金 ${state.player.money.toLocaleString()}（负债压力：收入打折）`,
    )
    const seed = ((state.globalWeek * 9301 + 49297) % 233280) / 233280
    const q = maybeQuip(QUIP.debt, seed, 0.55)
    if (q) toasts.push(q)
  }

  // 生病未就医：每周扣血，但单次行动有上限，避免 4 周一次扣爆
  if (state.flags.isSick) {
    const raw = SICK_HEALTH_PER_WEEK * weeks
    const loss = Math.min(SICK_HEALTH_CAP_PER_ACTION, raw)
    state.player.health -= loss
    state.player.mood -= Math.min(6, 2 * weeks)
    toasts.push(
      `抱病硬撑 ${weeks} 周：健康 -${loss}（每周-${SICK_HEALTH_PER_WEEK}，单次上限${SICK_HEALTH_CAP_PER_ACTION}；快去医院！）`,
    )
  }

  state.player.ageWeeksInYear += weeks
  state.globalWeek += weeks
  while (state.player.ageWeeksInYear >= 52) {
    state.player.ageWeeksInYear -= 52
    state.player.ageYears += 1
    toasts.push(`你满 ${state.player.ageYears} 岁了。`)
  }

  if (meta?.burnWeeks) {
    toasts.push(
      `时间推进：工作 ${meta.normalWeeks ?? weeks - meta.burnWeeks} 周 + 折寿 ${meta.burnWeeks} 周`,
    )
  } else {
    toasts.push(`时间推进 ${weeks} 周`)
  }

  // long silence affection decay
  if (
    state.flags.metXiaomei &&
    state.globalWeek - state.xiaomei.lastSocialGlobalWeek > 24
  ) {
    const gap = state.globalWeek - state.xiaomei.lastSocialGlobalWeek - 24
    if (gap > 0 && gap % 4 === 0) {
      state.player.affection = Math.max(
        0,
        state.player.affection + softenAffLoss(-2),
      )
      toasts.push('太久没联系，好感略降')
    }
  }
}

function fmtDelta(n: number) {
  return n > 0 ? `+${n}` : `${n}`
}

/** 行动反馈后塞一句金句（高概率） */
function pushQuip(toasts: string[], rng: Rng, key: QuipKey, chance = 0.9) {
  const q = maybeQuip(QUIP[key], rng.next(), chance)
  if (q) toasts.push(q)
}

function moneyTone(n: number): ActionResultRow['tone'] {
  if (n > 0) return 'good'
  if (n < 0) return 'bad'
  return 'muted'
}

function fmtSignedMoney(n: number) {
  const s = `¥${Math.abs(Math.floor(n)).toLocaleString('zh-CN')}`
  if (n > 0) return `+${s}`
  if (n < 0) return `-${s}`
  return s
}

function fmtSigned(n: number) {
  if (n > 0) return `+${n}`
  return `${n}`
}

function row(
  label: string,
  value: string,
  tone?: ActionResultRow['tone'],
): ActionResultRow {
  return { label, value, tone }
}

/** 下调好感损失幅度（正数不变；负数按系数软化，至少 -1） */
function softenAffLoss(delta: number): number {
  if (delta >= 0) return delta
  const soft = Math.round(delta * AFF_LOSS_SOFTEN)
  return soft === 0 ? -1 : soft
}

/** 把 EffectOp 列表转成明确可读的后果文案 */
export function describeEffects(effects: EffectOp[]): string[] {
  const lines: string[] = []
  for (const e of effects) {
    switch (e.type) {
      case 'money':
        if (e.delta !== 0) lines.push(`金钱 ${fmtDelta(e.delta)}`)
        break
      case 'health':
        if (e.delta !== 0) lines.push(`健康 ${fmtDelta(e.delta)}`)
        break
      case 'energy':
        if (e.delta !== 0) lines.push(`精力 ${fmtDelta(e.delta)}`)
        break
      case 'mood':
        if (e.delta !== 0) lines.push(`心情 ${fmtDelta(e.delta)}`)
        break
      case 'charm':
        if (e.delta !== 0) lines.push(`魅力 ${fmtDelta(e.delta)}`)
        break
      case 'dignity':
        if (e.delta !== 0) lines.push(`体面 ${fmtDelta(e.delta)}`)
        break
      case 'affection': {
        const d = softenAffLoss(e.delta)
        if (d !== 0) lines.push(`小美好感 ${fmtDelta(d)}`)
        break
      }
      case 'flag':
        if (e.key === 'isSick' && e.value === true) {
          lines.push(`进入生病状态（每周健康 -${SICK_HEALTH_PER_WEEK}，须医院就医）`)
        } else if (e.key === 'isSick' && e.value === false) {
          lines.push('疾病已治愈')
        } else if (e.key === 'xiaomeiTrust' && e.value === true) {
          lines.push('小美对你更信任了')
        } else if (e.key === 'xiaomeiTrust' && e.value === false) {
          lines.push('小美对你的信任下降')
        } else if (typeof e.value === 'boolean' && e.value) {
          lines.push(`解锁/触发：${e.key}`)
        }
        break
      case 'unlockClinic':
        lines.push('解锁：便宜诊所')
        break
      case 'metXiaomei':
        lines.push('认识了小美（可开始社交）')
        break
      case 'setLastSocial':
        lines.push('刷新了与小美的联系')
        break
    }
  }
  if (!lines.length) lines.push('无直接数值变化')
  return lines
}

function applyEffects(state: SaveGame, effects: EffectOp[], toasts: string[]) {
  for (const e of effects) {
    switch (e.type) {
      case 'money':
        state.player.money += e.delta
        break
      case 'health':
        state.player.health += e.delta
        break
      case 'energy':
        state.player.energy += e.delta
        break
      case 'mood':
        state.player.mood += e.delta
        break
      case 'charm':
        state.player.charm += e.delta
        break
      case 'dignity':
        state.player.dignity += e.delta
        break
      case 'affection': {
        const d = softenAffLoss(e.delta)
        state.player.affection += d
        if (d !== 0) toasts.push(`好感 ${d > 0 ? '+' : ''}${d}`)
        break
      }
      case 'flag':
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(state.flags as any)[e.key] = e.value
        if (e.key === 'isSick' && e.value === true) {
          toasts.push(
            `你生病了！必须去【医院就医】，否则每周健康 -${SICK_HEALTH_PER_WEEK}`,
          )
        }
        if (e.key === 'isSick' && e.value === false) {
          toasts.push('病好了！')
        }
        break
      case 'unlockClinic':
        state.flags.unlockedClinic = true
        toasts.push('解锁：便宜诊所')
        break
      case 'metXiaomei':
        state.flags.metXiaomei = true
        state.flags.story_meet_done = true
        toasts.push('你认识了小美！')
        break
      case 'setLastSocial':
        state.xiaomei.lastSocialGlobalWeek = state.globalWeek
        break
    }
  }
  clampPlayer(state)
  refreshSocialDignityLock(state)
  updateStage(state)
}

function canAffordEnergy(state: SaveGame, base: number) {
  const mods = aggregateEquipMods(state.inventory)
  const cost = Math.floor(base * mods.energyCostMul)
  return state.player.energy >= cost || base < 0
}

function spendEnergy(state: SaveGame, base: number) {
  const eMax = energyMaxOf(state)
  if (base <= 0) {
    state.player.energy = clamp(0, eMax, state.player.energy - base)
    return
  }
  const mods = aggregateEquipMods(state.inventory)
  state.player.energy -= Math.floor(base * mods.energyCostMul)
  state.player.energy = clamp(0, eMax, state.player.energy)
}

function cooldownReady(state: SaveGame, actionId: string): GateResult {
  const readyAt = state.cooldowns[actionId]
  if (readyAt != null && state.globalWeek < readyAt) {
    return {
      ok: false,
      reason: `冷却中，还需 ${readyAt - state.globalWeek} 周`,
    }
  }
  return { ok: true }
}

function canGift(
  state: SaveGame,
  actionId: 'gift_small' | 'gift_medium' | 'gift_luxury',
): GateResult {
  const social = isSocialAllowed(state)
  if (!social.ok) return social
  const fresh = state.globalWeek - state.xiaomei.lastSocialGlobalWeek <= 8
  if (!fresh) return { ok: false, reason: '最近没联系，先约出来再说' }
  if (actionId !== 'gift_small' && state.xiaomei.datesSucceeded < 1) {
    return { ok: false, reason: '先正式约一次再送重礼' }
  }
  if (actionId === 'gift_medium' && stageRank(state.xiaomei.stage) < stageRank('friend')) {
    return { ok: false, reason: '关系还不够，先做朋友' }
  }
  if (
    actionId === 'gift_luxury' &&
    stageRank(state.xiaomei.stage) < stageRank('ambiguous')
  ) {
    return { ok: false, reason: '暧昧之后再考虑奢侈礼物' }
  }
  return { ok: true }
}

export function canPropose(state: SaveGame): GateResult {
  if (!state.flags.metXiaomei) return { ok: false, reason: '尚未结识小美' }
  if (state.player.affection < 100) return { ok: false, reason: '好感不足 100' }
  if (state.player.bridePriceFund < BRIDE_TARGET)
    return { ok: false, reason: `彩礼池不足 ${BRIDE_TARGET.toLocaleString()}` }
  if (state.player.ageYears >= AGE_CAP) return { ok: false, reason: '已到年龄上限' }
  if (state.player.health <= 0) return { ok: false, reason: '健康不足' }
  return { ok: true }
}

export function estimateProposeRate(state: SaveGame): number {
  // 曝光惩罚：二次曝光 flag 明确加码
  let exposePenalty = 0
  if (state.flags.wasExposedTwice || state.xiaomei.exposeCount >= 2) {
    exposePenalty = 0.32
  } else if (state.xiaomei.exposeCount === 1 || state.flags.wasExposed) {
    exposePenalty = 0.2
  }
  let rate = 0.55
  rate += (effectiveDignity(state) - 50) * 0.005
  rate += (effectiveCharm(state) - 40) * 0.003
  rate += state.flags.xiaomeiTrust ? 0.1 : 0
  rate += state.inventory.assets.house === 'house_small' ? 0.05 : 0
  rate -= exposePenalty
  // 她知道你干过夜班礼仪顾问：求婚更难
  if (state.xiaomei.knownPlayerSideHustle) rate -= 0.08
  // 负债压力：显得不稳
  if (state.flags.debtStress || state.player.money < 0) rate -= 0.06
  rate += state.flags.proposeFailedCount * 0.15
  const attemptIndex = state.flags.proposeFailedCount + 1
  if (attemptIndex >= 3) return 1
  return clamp(0.15, 0.95, rate)
}

export function canPerform(
  state: SaveGame,
  actionId: ActionId,
  params: ActionParams = {},
): GateResult {
  if (state.phase === 'ending' || state.endingId) {
    return { ok: false, reason: '本局已结束' }
  }
  if (state.phase === 'event') return { ok: false, reason: '请先处理事件' }
  if (state.player.ageYears >= AGE_CAP) return { ok: false, reason: `已到 ${AGE_CAP} 岁` }
  if (state.player.health <= 0) return { ok: false, reason: '健康归零' }

  const cd = cooldownReady(state, actionId)
  if (
    !cd.ok &&
    !['shop', 'deposit_bride', 'withdraw_bride', 'labor_torch'].includes(actionId)
  ) {
    return cd
  }

  switch (actionId) {
    case 'work_normal':
      if (!canAffordEnergy(state, 25)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    case 'work_overtime':
      if (!canAffordEnergy(state, 40)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    case 'labor_torch':
      // 仅打开面板；心情过低进不去
      if (state.player.mood < TORCH_MIN_MOOD)
        return {
          ok: false,
          reason: `心情不足（需≥${TORCH_MIN_MOOD}）`,
        }
      return { ok: true }
    case 'world_cup_lottery': {
      if (state.player.money < 500)
        return { ok: false, reason: '现金不足 ¥500（答错要赔）' }
      return canUseWeekly(state, 'quiz')
    }
    case 'labor_grind_week':
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能搬砖` }
      if (state.player.health < 20) return { ok: false, reason: '健康过低' }
      if (!canAffordEnergy(state, 20)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    case 'labor_repair_car': {
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能修车` }
      return canUseWeekly(state, 'repair')
    }
    case 'labor_farm_gear':
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能挖装` }
      if (state.player.health < 35) return { ok: false, reason: '健康≥35 才能挖装' }
      if (state.player.money < FARM_INVEST)
        return { ok: false, reason: `需投资本金 ¥${FARM_INVEST}` }
      if (!canAffordEnergy(state, 28)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    case 'labor_hire_boost': {
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能搬砖` }
      const tier = params.hireTier ?? 'cheap'
      const def = HIRE_TIERS[tier]
      if (state.player.money < def.cost)
        return { ok: false, reason: `现金不足 ¥${def.cost}` }
      return { ok: true }
    }
    case 'labor_train_char': {
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能练号` }
      ensureTorch(state)
      if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
        return {
          ok: false,
          reason: `角色已满级 Lv.${TORCH_CHAR_LEVEL_CAP}`,
        }
      }
      const cost = 800 + state.torch.charLevel * 400
      if (state.player.money < cost) return { ok: false, reason: `现金不足 ¥${cost}` }
      if (!canAffordEnergy(state, 15)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    }
    case 'labor_gamble_card': {
      if (state.player.mood < TORCH_MIN_MOOD)
        return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能赌卡` }
      const stake = params.gambleStake ?? 3000
      if (!(GAMBLE_STAKES as readonly number[]).includes(stake))
        return { ok: false, reason: '无效注额' }
      if (state.player.money < stake) return { ok: false, reason: '现金不足' }
      if (state.player.health < 30) return { ok: false, reason: '健康≥30 才能赌卡' }
      if (!canAffordEnergy(state, 20)) return { ok: false, reason: '精力不足' }
      // 冷却 + 每周上限：打断打工↔赌卡无限刷
      const cd = cooldownReady(state, actionId)
      if (!cd.ok) return cd
      return canUseWeekly(state, 'gamble')
    }
    case 'side_hustle':
      if (effectiveDignity(state) < 25)
        return { ok: false, reason: '有效体面需≥25' }
      if (state.player.health < 10) return { ok: false, reason: '健康过低' }
      if (!canAffordEnergy(state, 20)) return { ok: false, reason: '精力不足' }
      return cooldownReady(state, actionId)
    case 'invest': {
      const tier = params.investTier ?? 'safe'
      const principal = INVEST_PRINCIPAL[tier]
      if (state.player.money < principal) return { ok: false, reason: '现金不足' }
      return { ok: true }
    }
    case 'rest_home':
      return { ok: true }
    case 'solo_flight':
      // 随时可点；健康归零后由结局处理
      return { ok: true }
    case 'hospital':
      if (state.player.money < 2000) return { ok: false, reason: '现金不足 ¥2000' }
      return { ok: true }
    case 'clinic':
      if (!state.flags.unlockedClinic) return { ok: false, reason: '尚未解锁诊所' }
      if (state.player.money < 800) return { ok: false, reason: '现金不足' }
      return { ok: true }
    case 'gym': {
      if (state.player.money < GYM_COST)
        return { ok: false, reason: `现金不足 ¥${GYM_COST}` }
      if (!canAffordEnergy(state, 15)) return { ok: false, reason: '精力不足' }
      if ((state.player.energyMax ?? 100) >= GYM_ENERGY_MAX_CAP)
        return { ok: false, reason: `精力上限已满（${GYM_ENERGY_MAX_CAP}）` }
      return cooldownReady(state, actionId)
    }
    case 'study_charm':
      if (state.player.money < 500) return { ok: false, reason: '现金不足' }
      if (!canAffordEnergy(state, 10)) return { ok: false, reason: '精力不足' }
      return { ok: true }
    case 'volunteer':
      if (!canAffordEnergy(state, 15)) return { ok: false, reason: '精力不足' }
      return cooldownReady(state, actionId)
    case 'part_time_skill':
      if (state.player.money < 800) return { ok: false, reason: '现金不足' }
      if (!canAffordEnergy(state, 20)) return { ok: false, reason: '精力不足' }
      return cooldownReady(state, actionId)
    case 'chat_wechat': {
      const social = isSocialAllowed(state)
      if (!social.ok) return social
      if (state.player.energy < 5) return { ok: false, reason: '精力不足' }
      return canUseWeekly(state, 'chat')
    }
    case 'hotel_room': {
      const social = isSocialAllowed(state)
      if (!social.ok) return social
      if (state.player.affection < HOTEL_ROOM_AFF_MIN) {
        return { ok: false, reason: `好感需 >50（当前 ${Math.floor(state.player.affection)}）` }
      }
      if (state.player.money < HOTEL_ROOM_COST) {
        return { ok: false, reason: `现金不足 ¥${HOTEL_ROOM_COST}` }
      }
      if (state.player.energy < 10) return { ok: false, reason: '精力不足' }
      return cooldownReady(state, actionId)
    }
    case 'date_park':
    case 'date_dinner':
    case 'date_premium': {
      const social = isSocialAllowed(state)
      if (!social.ok) return social
      if (state.player.energy < 15) return { ok: false, reason: '精力不足' }
      if (actionId === 'date_dinner' && stageRank(state.xiaomei.stage) < stageRank('acquaintance')) {
        return { ok: false, reason: '需相识阶段' }
      }
      if (actionId === 'date_premium') {
        if (stageRank(state.xiaomei.stage) < stageRank('ambiguous')) {
          return { ok: false, reason: '需暧昧阶段' }
        }
        const c = cooldownReady(state, actionId)
        if (!c.ok) return c
      }
      const cost = actionId === 'date_park' ? 400 : actionId === 'date_dinner' ? 1200 : 4000
      if (state.player.money < cost) return { ok: false, reason: '现金不足' }
      return { ok: true }
    }
    case 'gift_small':
    case 'gift_medium':
    case 'gift_luxury': {
      const g = canGift(state, actionId)
      if (!g.ok) return g
      const cost =
        actionId === 'gift_small' ? 800 : actionId === 'gift_medium' ? 3000 : 15000
      if (state.player.money < cost) return { ok: false, reason: '现金不足' }
      if (actionId === 'gift_medium' || actionId === 'gift_luxury') {
        const c = cooldownReady(state, actionId)
        if (!c.ok) return c
      }
      return { ok: true }
    }
    case 'shop':
      return { ok: true }
    case 'deposit_bride': {
      const amount = params.amount ?? 0
      if (amount <= 0) return { ok: false, reason: '请输入金额' }
      if (state.player.money < amount) return { ok: false, reason: '现金不足' }
      return { ok: true }
    }
    case 'withdraw_bride': {
      const amount = params.amount ?? 0
      if (amount <= 0) return { ok: false, reason: '请输入金额' }
      if (state.player.bridePriceFund < amount) return { ok: false, reason: '彩礼池不足' }
      return { ok: true }
    }
    case 'propose':
      return canPropose(state)
    default:
      return { ok: false, reason: '未知行动' }
  }
}

export function previewAction(
  state: SaveGame,
  actionId: ActionId,
  params: ActionParams = {},
): ActionPreview {
  const name = ACTION_NAMES[actionId]
  const notes: string[] = []
  let weeksNormal = 0
  let weeksBurn = 0
  let moneyDelta: string | undefined
  let healthDelta: string | undefined
  let energyDelta: string | undefined
  let dignityDelta: string | undefined
  let exposeChance: string | undefined
  let proposeRate: string | undefined
  const mods = aggregateEquipMods(state.inventory)

  switch (actionId) {
    case 'work_normal':
      weeksNormal = 4
      moneyDelta = `+约${effectiveWorkPay(state, WORK_NORMAL_BASE)}`
      energyDelta = `-${Math.floor(25 * mods.energyCostMul)}`
      dignityDelta = '+1'
      notes.push('收入受信心/心情影响')
      break
    case 'work_overtime':
      weeksNormal = 4
      moneyDelta = `+约${effectiveWorkPay(state, WORK_OVERTIME_BASE)}`
      healthDelta = '-3'
      energyDelta = `-${Math.floor(40 * mods.energyCostMul)}`
      notes.push('收入受信心/心情影响')
      break
    case 'labor_grind_week': {
      weeksNormal = 1
      const gMul = torchPayMul(state)
      const gPay = Math.floor(3000 * gMul)
      moneyDelta = `+${gPay}（基础3000×${gMul.toFixed(2)}）`
      healthDelta = '-3'
      energyDelta = `-${Math.floor(20 * mods.energyCostMul)}`
      notes.push('收益随角色等级 / 装备战力 / 代练 / 搬砖技能提升')
      notes.push('约 10% 概率肝出极品道具（≈¥800–1500）')
      break
    }
    case 'labor_farm_gear': {
      weeksNormal = 2
      weeksBurn = 1
      const mul = torchPayMul(state)
      moneyDelta = `投资 -${FARM_INVEST}，期望毛利约 +${Math.floor(3200 * mul)}`
      healthDelta = '-6~-14'
      energyDelta = `-${Math.floor(28 * mods.energyCostMul)}`
      notes.push(`收益乘区 ×${mul.toFixed(2)}（角色/装备/代练）`)
      notes.push('可能空军或炸号；折寿 1 周')
      break
    }
    case 'labor_hire_boost': {
      const tier = params.hireTier ?? 'cheap'
      const def = HIRE_TIERS[tier]
      weeksNormal = 1
      moneyDelta = `-${def.cost}`
      dignityDelta = '-3'
      notes.push(`${def.label}：×${def.mul} 收益，${def.charges} 次`)
      break
    }
    case 'labor_train_char': {
      ensureTorch(state)
      const cost = 800 + state.torch.charLevel * 400
      weeksNormal = 1
      moneyDelta = `-${cost}`
      energyDelta = `-${Math.floor(15 * mods.energyCostMul)}`
      if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
        notes.push(`已满级 Lv.${TORCH_CHAR_LEVEL_CAP}，无法再提升`)
      } else {
        notes.push(
          `Lv.${state.torch.charLevel}/${TORCH_CHAR_LEVEL_CAP} 经验 ${state.torch.charXp}/${torchXpToNext(state.torch.charLevel)}`,
        )
        notes.push(`等级上限 ${TORCH_CHAR_LEVEL_CAP}`)
      }
      break
    }
    case 'labor_gamble_card': {
      const stake = params.gambleStake ?? 3000
      const mul = torchPayMul(state)
      const winPay = gambleWinPrize(stake, mul)
      const gLeft = weeklyRemaining(state, 'gamble')
      weeksNormal = 1
      weeksBurn = 1
      moneyDelta = `注 ${stake} → 10% 收回约 ¥${winPay.toLocaleString()} / 90% 输光`
      healthDelta = '输：-8 / 赢：-2'
      energyDelta = `-${Math.floor(20 * mods.energyCostMul)}`
      notes.push(`十赌九输；赢时收回上限 ¥${GAMBLE_WIN_CAP.toLocaleString()}（含本金）`)
      notes.push(
        `本周剩余 ${gLeft.left}/${gLeft.max} 次 · 结束后冷却 ${GAMBLE_COOLDOWN_WEEKS} 周`,
      )
      notes.push('不可打工赌卡无限刷：冷却期间只能老实搬砖/打工')
      break
    }
    case 'side_hustle': {
      weeksNormal = 2
      const pay = Math.floor(12000 * (1 + effectiveCharm(state) * 0.003))
      const times = state.stats.sideHustleCount ?? 0
      const hLoss = sideHustleHealthLoss(times)
      moneyDelta = `+${pay}`
      healthDelta = `-${hLoss}`
      dignityDelta = '-8'
      energyDelta = `-${Math.floor(20 * mods.energyCostMul)}`
      let chance = 0.18
      if (effectiveDignity(state) < 30) chance += 0.12
      const recent = state.sideHustleHistoryWeeks.filter(
        (w) => state.globalWeek - w <= 4,
      ).length
      chance += recent * 0.06
      chance = Math.min(0.55, chance)
      exposeChance = `${Math.round(chance * 100)}%`
      notes.push(`${SIDE_HUSTLE_NAME}：第 ${times + 1} 次，健康 -${hLoss}（越卖伤越多）`)
      notes.push('可能被小美知道')
      break
    }
    case 'invest': {
      weeksNormal = 4
      const tier = params.investTier ?? 'safe'
      const principal = INVEST_PRINCIPAL[tier]
      const modsInv = aggregateEquipMods(state.inventory)
      moneyDelta = `投入本金 ¥${principal.toLocaleString()}`
      notes.push(
        `投资技能 Lv.${state.player.skillInvest} · 装备好运 +${Math.round(modsInv.investSuccessBias * 100)}%`,
      )
      notes.push('技能/装备提高小赚概率、降低半亏')
      notes.push('占时 4 周（扣生活费）')
      if (state.flags.debtStress) notes.push('⚠ 负债中：收入类玩法打折')
      break
    }
    case 'rest_home':
      weeksNormal = 1
      healthDelta = '+4'
      energyDelta = '+35'
      notes.push('心情微量 +2；主要回健康/精力')
      break
    case 'solo_flight':
      weeksNormal = 0
      healthDelta = `-${SOLO_FLIGHT_HEALTH_LOSS_MIN}~-${SOLO_FLIGHT_HEALTH_LOSS_MAX}`
      notes.push(
        `心情 +${SOLO_FLIGHT_MOOD_MIN}~+${SOLO_FLIGHT_MOOD_MAX} · 不耗时`,
      )
      notes.push('健康归零会直接「油尽灯枯」结局，本局重开')
      if (state.player.health <= SOLO_FLIGHT_HEALTH_LOSS_MAX) {
        notes.push(`⚠ 当前健康 ${Math.round(state.player.health)}，很危险`)
      }
      break
    case 'hospital':
      weeksNormal = 1
      moneyDelta = '-2000'
      healthDelta = '+25'
      if (state.flags.isSick) notes.push('治愈生病状态')
      else notes.push('常规体检/治疗')
      break
    case 'clinic':
      weeksNormal = 1
      moneyDelta = '-800'
      healthDelta = '+12'
      if (state.flags.isSick) notes.push('诊所治不好病，仍须医院')
      break
    case 'gym':
      weeksNormal = 1
      moneyDelta = `-${GYM_COST}`
      healthDelta = '+2'
      energyDelta = `上限+${GYM_ENERGY_MAX_GAIN}`
      notes.push(`冷却 ${GYM_COOLDOWN_WEEKS} 周`)
      notes.push(`精力上限 ${state.player.energyMax ?? 100}→最多 ${GYM_ENERGY_MAX_CAP}`)
      break
    case 'study_charm':
      weeksNormal = 1
      moneyDelta = '-500'
      dignityDelta = '+3'
      notes.push('魅力 +2')
      break
    case 'volunteer':
      weeksNormal = 1
      dignityDelta = '+8'
      break
    case 'part_time_skill':
      weeksNormal = 2
      moneyDelta = '-800'
      notes.push('职业技能计数 +2')
      break
    case 'chat_wechat':
      weeksNormal = 0
      energyDelta = '-5'
      notes.push(`主要回心情；每周最多 ${CHAT_PER_WEEK} 次`)
      notes.push('吹牛可能掉好感；免费不耗时')
      break
    case 'hotel_room':
      weeksNormal = 0
      moneyDelta = `-${HOTEL_ROOM_COST}`
      energyDelta = '-10'
      notes.push(
        `心情 +${HOTEL_ROOM_MOOD_MIN}~+${HOTEL_ROOM_MOOD_MAX}（大量）`,
      )
      notes.push(
        `好感 -${HOTEL_ROOM_AFF_LOSS_MIN}~-${HOTEL_ROOM_AFF_LOSS_MAX}（太短不够走心）`,
      )
      notes.push(`需好感>50 · 冷却 ${HOTEL_ROOM_COOLDOWN_WEEKS} 周 · 不耗时`)
      break
    case 'date_park':
      weeksNormal = 1
      moneyDelta = '-400'
      notes.push('好感 +2~4')
      break
    case 'date_dinner':
      weeksNormal = 1
      moneyDelta = '-1200'
      notes.push('好感 +4~7')
      break
    case 'date_premium':
      weeksNormal = 1
      moneyDelta = '-4000'
      notes.push('好感 +8~12')
      break
    case 'gift_small':
      weeksNormal = 1
      moneyDelta = '-800'
      notes.push('好感 +2~4（受软顶）')
      break
    case 'gift_medium':
      weeksNormal = 1
      moneyDelta = '-3000'
      notes.push('好感 +5~8（受软顶）')
      break
    case 'gift_luxury':
      weeksNormal = 1
      moneyDelta = '-15000'
      notes.push('好感 +12~18（受软顶）')
      break
    case 'propose':
      weeksNormal = 1
      moneyDelta = `-${BRIDE_TARGET.toLocaleString()}（失败退 ${Math.round(PROPOSE_FAIL_REFUND * 100)}%）`
      proposeRate = `${Math.round(estimateProposeRate(state) * 100)}%`
      energyDelta = `-${Math.floor(30 * mods.energyCostMul)}`
      notes.push('第 3 次必成')
      break
    default:
      break
  }

  return {
    actionId,
    name,
    moneyDelta,
    healthDelta,
    energyDelta,
    dignityDelta,
    weeksNormal,
    weeksBurn,
    exposeChance,
    proposeRate,
    notes,
  }
}

function tryTriggerEvent(state: SaveGame, rng: Rng, forceId?: string | null): string | null {
  if (forceId && EVENTS[forceId]) return forceId

  // story forced by flags
  if (!state.flags.story_meet_done && state.globalWeek >= 1) {
    return 'story_meet'
  }
  if (
    state.flags.metXiaomei &&
    !state.flags.story_chat_done &&
    state.player.affection >= 8 &&
    state.globalWeek >= 4
  ) {
    return 'story_chat'
  }
  if (
    state.flags.story_chat_done &&
    !state.flags.story_rain_done &&
    state.player.affection >= 20
  ) {
    return 'story_rain'
  }
  if (
    state.flags.story_rain_done &&
    !state.flags.story_family_done &&
    state.player.affection >= 50
  ) {
    return 'story_family'
  }
  if (
    state.xiaomei.exposeCount >= 1 &&
    !state.flags.story_crisis_done &&
    state.flags.metXiaomei
  ) {
    return 'story_crisis'
  }

  // conditional
  if (!state.flags.unlockedClinic && state.player.health < 50 && state.globalWeek >= 8) {
    return 'evt_clinic_tip'
  }
  if (
    state.flags.metXiaomei &&
    state.player.affection >= 25 &&
    state.globalWeek - (state.eventCooldowns['evt_xiaomei_msg'] ?? -999) >= 12 &&
    rng.next() < 0.25
  ) {
    return 'evt_xiaomei_msg'
  }
  if (
    state.player.skillWork >= 2 &&
    state.globalWeek - (state.eventCooldowns['evt_raise'] ?? -999) >= 30 &&
    rng.next() < 0.15
  ) {
    return 'evt_raise'
  }
  if (
    state.flags.metXiaomei &&
    state.player.affection >= 40 &&
    state.globalWeek - (state.eventCooldowns['evt_xiaomei_gift'] ?? -999) >= 16 &&
    rng.next() < 0.2
  ) {
    return 'evt_xiaomei_gift'
  }
  if (
    state.player.energy < 25 &&
    state.globalWeek - (state.eventCooldowns['evt_overwork'] ?? -999) >= 15 &&
    rng.next() < 0.2
  ) {
    return 'evt_overwork'
  }

  // 开局保护：introDone 前不抽纯随机池（仍可主线/条件事件）
  if (!state.flags.introDone) {
    return null
  }

  // 随机事件：结识后更容易撞到（难度↑）；二次曝光后更易撞下行事件
  let rollChance = state.flags.metXiaomei ? 0.48 : 0.32
  if (state.flags.wasExposedTwice) rollChance = Math.min(0.62, rollChance + 0.08)
  if (state.flags.debtStress) rollChance = Math.min(0.6, rollChance + 0.05)
  if (rng.next() < rollChance) {
    const ready = (ids: readonly string[], defaultCd: number) =>
      ids.filter((id) => {
        const def = EVENTS[id]
        if (!def) return false
        if (
          !state.flags.metXiaomei &&
          (AFFECTION_DOWN_EVENT_IDS as readonly string[]).includes(id)
        ) {
          return false
        }
        // 小美相关正面也要结识后
        if (
          !state.flags.metXiaomei &&
          (id === 'evt_xiaomei_meme' || id.includes('xiaomei'))
        ) {
          return false
        }
        const last = state.eventCooldowns[id] ?? -999
        const cd = def.cooldownWeeks ?? defaultCd
        return state.globalWeek - last >= cd
      }) as unknown as string[]

    // 约 50% 正面 / 50% 负面（结识后负面含好感下行池）
    let pool: string[] = []
    if (rng.next() < 0.5) {
      pool = ready(POSITIVE_EVENT_IDS, 16)
    } else {
      const down = state.flags.metXiaomei
        ? ready(AFFECTION_DOWN_EVENT_IDS, 16)
        : []
      const generalNeg = ready(
        [
          'evt_flu',
          'evt_scam',
          'evt_phone_crack',
          'evt_traffic_ticket',
          'evt_rain_soak',
          'evt_work_rework',
          'evt_bad_takeout',
          'evt_insomnia',
          'evt_classmate_flex',
          'evt_group_debt_joke',
          'evt_missed_call',
          'evt_torch_stolen',
          'evt_torch_ban',
          'evt_torch_scam_trade',
          'evt_torch_allnighter',
          'evt_torch_rsi',
        ],
        16,
      )
      pool = [...down, ...generalNeg]
    }
    if (!pool.length) {
      pool = ready(RANDOM_EVENT_IDS, 20)
    }
    if (pool.length) {
      return pool[Math.floor(rng.next() * pool.length)]
    }
  }
  return null
}

function rngFromState(state: SaveGame): Rng {
  return createRng(state.seed, state.rngState)
}

export function performAction(
  input: SaveGame,
  actionId: ActionId,
  params: ActionParams = {},
): PerformResult {
  const gate = canPerform(input, actionId, params)
  if (!gate.ok) return { ok: false, reason: gate.reason }

  if (actionId === 'shop') {
    const state = deepClone(input)
    state.phase = 'shop'
    return { ok: true, state, toasts: ['打开商店'], pendingEventId: null, endingId: null }
  }

  if (actionId === 'labor_torch') {
    const state = deepClone(input)
    ensureTorch(state)
    state.phase = 'torch'
    return {
      ok: true,
      state,
      toasts: ['进入火炬搬砖工位…'],
      pendingEventId: null,
      endingId: null,
    }
  }

  if (actionId === 'world_cup_lottery') {
    const state = deepClone(input)
    state.phase = 'world_cup'
    return {
      ok: true,
      state,
      toasts: ['世界杯体彩开盘：答对+1000，答错-500'],
      pendingEventId: null,
      endingId: null,
    }
  }

  if (actionId === 'labor_repair_car') {
    const state = deepClone(input)
    ensureTorch(state)
    state.phase = 'torch_repair'
    return {
      ok: true,
      state,
      toasts: ['有人找你修车：答对火炬题就能赚 ¥300'],
      pendingEventId: null,
      endingId: null,
    }
  }

  const state = deepClone(input)
  ensureTorch(state)
  const rng = rngFromState(state)
  const toasts: string[] = []
  let forceEvent: string | null = null
  let justWonPropose = false
  let actionResult: ActionResult | undefined

  const stayInTorch = [
    'labor_grind_week',
    'labor_farm_gear',
    'labor_hire_boost',
    'labor_train_char',
    'labor_gamble_card',
  ].includes(actionId)

  const finish = (ending?: EndingId | null) => {
    clampPlayer(state)
    refreshSocialDignityLock(state)
    updateStage(state)
    syncSkills(state)
    state.rngState = rng.getState()
    state.stats.actionCount += 1
    // 前 2 次行动为新手缓冲，之后 introDone=true 开放随机事故
    if (!state.flags.introDone && state.stats.actionCount >= 2) {
      state.flags.introDone = true
      toasts.push('新手保护结束——随机事故与群友开始上线。')
    }
    state.savedAt = new Date().toISOString()

    const end =
      ending ??
      resolveEnding(state, { justWonPropose })
    if (end) {
      state.endingId = end
      state.phase = 'ending'
      state.pendingEventId = null
      return {
        ok: true as const,
        state,
        toasts,
        pendingEventId: null,
        endingId: end,
        actionResult,
      }
    }

    // only trigger event if time advanced or social/money actions
    const pending = tryTriggerEvent(state, rng, forceEvent)
    if (pending) {
      state.pendingEventId = pending
      state.phase = 'event'
      state.eventCooldowns[pending] = state.globalWeek
    } else {
      state.phase = stayInTorch ? 'torch' : 'playing'
      state.pendingEventId = null
    }

    // propose unlock toast
    if (
      state.player.affection >= 100 &&
      state.player.bridePriceFund >= BRIDE_TARGET &&
      state.flags.metXiaomei
    ) {
      toasts.push('可以求婚了（仍需她点头）')
    }

    return {
      ok: true as const,
      state,
      toasts,
      pendingEventId: state.pendingEventId,
      endingId: null,
      actionResult,
    }
  }

  switch (actionId) {
    case 'work_normal': {
      const pay = effectiveWorkPay(state, WORK_NORMAL_BASE)
      state.player.money += pay
      state.stats.totalEarned += pay
      spendEnergy(state, 25)
      state.player.mood -= 2
      state.player.dignity += 1
      state.player.skillCounters.work += 1
      toasts.push(`打工收入 +¥${pay}`)
      const tip = maybeQuip(QUIP.work_normal, rng.next(), 0.9)
      if (tip) toasts.push(tip)
      advanceTime(state, 4, toasts)
      tryCatchSick(state, rng, toasts, 0.04)
      actionResult = {
        title: '普通打工 · 发薪',
        summary: tip || '四周波澜不惊的班上完了，工资到账。',
        kind: 'gain',
        rows: [
          row('收入', fmtSignedMoney(pay), 'good'),
          row('耗时', '4 周', 'muted'),
          row('精力', '-25', 'bad'),
          row('心情', '-2', 'bad'),
          row('体面', '+1', 'good'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: state.flags.debtStress
          ? ['负债压力中：收入已打折']
          : state.flags.isSick
            ? ['你还在生病，记得去医院']
            : undefined,
      }
      break
    }
    case 'work_overtime': {
      const pay = effectiveWorkPay(state, WORK_OVERTIME_BASE)
      state.player.money += pay
      state.stats.totalEarned += pay
      spendEnergy(state, 40)
      state.player.health -= 3
      state.player.mood -= 6
      state.player.skillCounters.work += 1
      toasts.push(`加班收入 +¥${pay}`)
      const tip = maybeQuip(QUIP.work_overtime, rng.next(), 0.9)
      if (tip) toasts.push(tip)
      advanceTime(state, 4, toasts)
      tryCatchSick(state, rng, toasts, 0.1)
      actionResult = {
        title: '加班打工 · 发薪',
        summary: tip || '加完班，人像被掏空，但银行卡稍微暖和一点。',
        kind: 'mixed',
        rows: [
          row('收入', fmtSignedMoney(pay), 'good'),
          row('耗时', '4 周', 'muted'),
          row('精力', '-40', 'bad'),
          row('健康', '-3', 'bad'),
          row('心情', '-6', 'bad'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: state.flags.isSick ? ['加班后仍在生病状态'] : undefined,
      }
      break
    }
    case 'labor_grind_week': {
      const mul = torchPayMul(state)
      const pay = Math.floor(3000 * mul)
      state.player.money += pay
      state.stats.totalEarned += pay
      spendEnergy(state, 20)
      state.player.health -= 3
      state.player.mood -= 2
      state.player.skillCounters.labor += 1
      state.stats.laborCount += 1
      consumeTorchBoost(state, toasts)
      gainTorchXp(state, 2, toasts)
      toasts.push(`怒肝 1 周 +¥${pay}（基础3000 × ${mul.toFixed(2)}）`)
      const tips: string[] = []
      let jackpot = 0
      if (rng.next() < 0.1) {
        jackpot = rng.randomInt(800, 1500)
        state.player.money += jackpot
        state.stats.totalEarned += jackpot
        state.player.mood += 6
        if (rng.next() < 0.35) {
          state.torch.gearPower += 1
          tips.push('极品还带了点战力残留…装备战力 +1')
        }
        tips.push(`欧皇！极品道具转手 +¥${jackpot}`)
        toasts.push(`✨ 欧皇！怒肝爆出极品道具，转手卖了 +¥${jackpot}`)
      }
      const tip = maybeQuip(QUIP.grind, rng.next(), 0.75)
      if (tip) {
        toasts.push(tip)
        tips.push(tip)
      }
      advanceTime(state, 1, toasts)
      tryCatchSick(state, rng, toasts, 0.09)
      const total = pay + jackpot
      actionResult = {
        title: '怒肝 1 周 · 结算',
        summary: jackpot
          ? `肝了一周还欧了：基础 + 极品合计 ${fmtSignedMoney(total)}`
          : `稳肝一周，基础收益 ×${mul.toFixed(2)}`,
        kind: jackpot ? 'gain' : 'mixed',
        rows: [
          row('搬砖收入', fmtSignedMoney(pay), 'good'),
          ...(jackpot
            ? [row('极品额外', fmtSignedMoney(jackpot), 'gold')]
            : []),
          row('乘区', `×${mul.toFixed(2)}`, 'muted'),
          row('健康', '-3', 'bad'),
          row('心情', jackpot ? '+4' : '-2', jackpot ? 'good' : 'bad'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: tips.length ? tips : undefined,
      }
      break
    }
    case 'labor_farm_gear': {
      state.player.money -= FARM_INVEST
      spendEnergy(state, 28)
      state.player.mood -= 3
      const mods = aggregateEquipMods(state.inventory)
      const mul = torchPayMul(state)
      const protect = mods.laborProtectMul
      const roll = rng.next()
      let pay = 0
      let gearGain = 0
      let healthLoss = Math.max(5, Math.floor(8 * protect))
      let burn = 1
      let farmStory = ''

      if (roll < 0.12) {
        pay = Math.floor(rng.randomInt(0, 400) * mul)
        healthLoss = Math.max(10, Math.floor(14 * protect))
        burn = 2
        state.player.mood -= 5
        farmStory = '挖装翻车：号差点炸了…'
        toasts.push(farmStory)
      } else if (roll < 0.45) {
        pay = Math.floor(rng.randomInt(1800, 3200) * mul)
        if (rng.next() < 0.25) gearGain = 1
        farmStory = '肝出一堆垃圾装，勉强回本边缘'
        toasts.push(farmStory)
      } else if (roll < 0.8) {
        pay = Math.floor(rng.randomInt(3500, 5500) * mul)
        gearGain = rng.next() < 0.55 ? 1 : 0
        farmStory = '出了点能用的词条'
        toasts.push(farmStory)
      } else if (roll < 0.95) {
        pay = Math.floor(rng.randomInt(6000, 9000) * mul)
        gearGain = 1 + (rng.next() < 0.4 ? 1 : 0)
        farmStory = '欧了一波紫装！'
        toasts.push(farmStory)
      } else {
        pay = Math.floor(rng.randomInt(10000, 14000) * mul)
        gearGain = 2
        farmStory = '红装？兄弟你今晚火了'
        toasts.push(farmStory)
      }

      state.player.money += pay
      const net = pay - FARM_INVEST
      if (pay > FARM_INVEST) state.stats.totalEarned += net
      state.player.health -= healthLoss
      if (gearGain > 0) {
        state.torch.gearPower += gearGain
        toasts.push(`装备战力 +${gearGain}（当前 ${state.torch.gearPower}）`)
      }
      state.player.skillCounters.labor += 1
      state.stats.laborCount += 1
      consumeTorchBoost(state, toasts)
      gainTorchXp(state, 4 + gearGain * 2, toasts)
      toasts.push(
        `挖装备：投入 ¥${FARM_INVEST}，卖装 +¥${pay}，净 ${net >= 0 ? '+' : ''}¥${net}`,
      )
      const tip = maybeQuip(QUIP.farm, rng.next(), 0.7)
      if (tip) toasts.push(tip)
      advanceTime(state, 2 + burn, toasts, {
        normalWeeks: 2,
        burnWeeks: burn,
      })
      tryCatchSick(state, rng, toasts, 0.12)
      actionResult = {
        title: '挖装备 · 结算',
        summary: farmStory,
        kind: net >= 0 ? 'gain' : 'loss',
        rows: [
          row('投入', fmtSignedMoney(-FARM_INVEST), 'bad'),
          row('卖装', fmtSignedMoney(pay), 'good'),
          row('净收益', fmtSignedMoney(net), moneyTone(net)),
          row('健康', fmtSigned(-healthLoss), 'bad'),
          row('装备战力', gearGain > 0 ? `+${gearGain}` : '无变化', gearGain > 0 ? 'good' : 'muted'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: tip ? [tip] : undefined,
      }
      break
    }
    case 'labor_hire_boost': {
      const tier = params.hireTier ?? 'cheap'
      const def = HIRE_TIERS[tier]
      state.player.money -= def.cost
      state.player.dignity -= 3
      state.player.mood -= 2
      state.torch.boostCharges = def.charges
      state.torch.boostMul = def.mul
      toasts.push(
        `召唤成功：${def.label}，之后挖装/赌卡 ×${def.mul}（${def.charges} 次）`,
      )
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '召唤代练 · 成交',
        summary: `${def.label}已就位，短期搬砖收益 ×${def.mul}`,
        kind: 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-def.cost), 'bad'),
          row('代练次数', `${def.charges} 次`, 'good'),
          row('收益乘区', `×${def.mul}`, 'gold'),
          row('体面', '-3', 'bad'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'labor_train_char': {
      ensureTorch(state)
      if (state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP) {
        return { ok: false, reason: `角色已满级 Lv.${TORCH_CHAR_LEVEL_CAP}` }
      }
      const cost = 800 + state.torch.charLevel * 400
      const lvBefore = state.torch.charLevel
      state.player.money -= cost
      spendEnergy(state, 15)
      state.player.mood += 1
      const xp = 12 + Math.floor(state.player.skillLabor * 0.5) + rng.randomInt(0, 4)
      gainTorchXp(state, xp, toasts)
      state.player.skillCounters.labor += 1
      toasts.push(`练号花费 ¥${cost}`)
      advanceTime(state, 1, toasts)
      const atCap = state.torch.charLevel >= TORCH_CHAR_LEVEL_CAP
      actionResult = {
        title: '提升角色 · 结算',
        summary: atCap
          ? `恭喜！角色已达上限 Lv.${TORCH_CHAR_LEVEL_CAP}（满级）`
          : state.torch.charLevel > lvBefore
            ? `角色升至 Lv.${state.torch.charLevel}/${TORCH_CHAR_LEVEL_CAP}！搬砖收益提升`
            : `角色经验 +${xp}，当前 Lv.${state.torch.charLevel}/${TORCH_CHAR_LEVEL_CAP}`,
        kind: atCap || state.torch.charLevel > lvBefore ? 'gain' : 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-cost), 'bad'),
          row('经验', `+${xp}`, 'good'),
          row(
            '角色等级',
            `Lv.${state.torch.charLevel}/${TORCH_CHAR_LEVEL_CAP}`,
            'gold',
          ),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: atCap ? ['满级后无法再「提升游戏角色」'] : undefined,
      }
      break
    }
    case 'labor_gamble_card': {
      const stake = params.gambleStake ?? 3000
      consumeWeekly(state, 'gamble')
      state.player.money -= stake
      spendEnergy(state, 20)
      const mul = torchPayMul(state)
      const win = rng.next() < 0.1 // 十赌九输
      const cdTips = [
        `赌卡冷却 ${GAMBLE_COOLDOWN_WEEKS} 周（无法打工赌卡连刷）`,
        `本周赌卡 ${getWeeklyCount(state, 'gamble')}/${GAMBLE_PER_WEEK} 次`,
      ]
      if (win) {
        const prize = gambleWinPrize(stake, mul)
        const capped = prize >= GAMBLE_WIN_CAP
        state.player.money += prize
        state.stats.totalEarned += Math.max(0, prize - stake)
        state.player.health -= 2
        state.player.mood += 10
        state.stats.gambleWins += 1
        consumeTorchBoost(state, toasts)
        gainTorchXp(state, 6, toasts)
        toasts.push(
          `赌卡暴击！押 ¥${stake.toLocaleString()} 收回 ¥${prize.toLocaleString()}（含本金${capped ? '，已达上限' : ''}）`,
        )
        const tip = maybeQuip(QUIP.gamble_win, rng.next(), 0.9)
        if (tip) toasts.push(tip)
        advanceTime(state, 1, toasts)
        // 冷却从推进后的周数起算
        state.cooldowns.labor_gamble_card =
          state.globalWeek + GAMBLE_COOLDOWN_WEEKS
        toasts.push(
          `赌卡冷却中：${GAMBLE_COOLDOWN_WEEKS} 周内不能再赌（约第 ${state.cooldowns.labor_gamble_card} 周可再赌）`,
        )
        tryCatchSick(state, rng, toasts, 0.06)
        actionResult = {
          title: '赌卡 · 暴击！',
          summary: capped
            ? `欧了，但单次赢取封顶 ¥${GAMBLE_WIN_CAP.toLocaleString()}。`
            : tip || `十赌一赢。收回 ¥${prize.toLocaleString()}`,
          kind: 'gain',
          rows: [
            row('押注', fmtSignedMoney(-stake), 'bad'),
            row('收回', fmtSignedMoney(prize), 'good'),
            row('净赚', fmtSignedMoney(prize - stake), 'gold'),
            row('单次上限', `¥${GAMBLE_WIN_CAP.toLocaleString()}`, 'muted'),
            row('冷却', `${GAMBLE_COOLDOWN_WEEKS} 周`, 'bad'),
            row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
          ],
          tips: [
            ...(capped ? ['已触发赌卡赢取上限（含本金最多 10 万）'] : []),
            ...cdTips,
          ],
        }
      } else {
        const hLoss = Math.max(
          5,
          Math.floor(8 * aggregateEquipMods(state.inventory).laborProtectMul),
        )
        state.player.health -= hLoss
        state.player.mood -= 10
        state.stats.gambleLosses += 1
        if (state.torch.boostCharges > 0 && rng.next() < 0.5) {
          consumeTorchBoost(state, toasts)
        }
        toasts.push(`赌卡寄了，¥${stake} 打水漂（十赌九输）`)
        const tip = maybeQuip(QUIP.gamble_lose, rng.next(), 0.9)
        if (tip) toasts.push(tip)
        advanceTime(state, 2, toasts, { normalWeeks: 1, burnWeeks: 1 })
        state.cooldowns.labor_gamble_card =
          state.globalWeek + GAMBLE_COOLDOWN_WEEKS
        toasts.push(
          `赌卡冷却中：${GAMBLE_COOLDOWN_WEEKS} 周内不能再赌`,
        )
        tryCatchSick(state, rng, toasts, 0.14)
        actionResult = {
          title: '赌卡 · 寄了',
          summary: tip || '十赌九输的经典教学现场。',
          kind: 'loss',
          rows: [
            row('损失', fmtSignedMoney(-stake), 'bad'),
            row('健康', fmtSigned(-hLoss), 'bad'),
            row('心情', '-10', 'bad'),
            row('冷却', `${GAMBLE_COOLDOWN_WEEKS} 周`, 'bad'),
            row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
          ],
          tips: cdTips,
        }
      }
      state.player.skillCounters.labor += 1
      state.stats.laborCount += 1
      break
    }
    case 'side_hustle': {
      const weekBefore = state.globalWeek
      const pay = Math.floor(12000 * (1 + effectiveCharm(state) * 0.003))
      const digBefore = effectiveDignity(state)
      const timesDone = state.stats.sideHustleCount ?? 0
      const healthLoss = sideHustleHealthLoss(timesDone)
      state.player.money += pay
      state.stats.totalEarned += pay
      state.player.health -= healthLoss
      spendEnergy(state, 20)
      state.player.dignity -= 8
      state.player.mood -= 5
      state.sideHustleHistoryWeeks.push(weekBefore)
      if (state.sideHustleHistoryWeeks.length > 52) {
        state.sideHustleHistoryWeeks = state.sideHustleHistoryWeeks.slice(-52)
      }
      state.stats.sideHustleCount += 1
      const timesNow = state.stats.sideHustleCount
      toasts.push(
        `${SIDE_HUSTLE_NAME} +¥${pay}（第 ${timesNow} 次，健康 -${healthLoss}）`,
      )
      if (healthLoss >= 16) {
        toasts.push('身子越来越扛不住了……再接这活很危险。')
      }
      const tip = maybeQuip(QUIP.side_hustle, rng.next(), 0.9)
      if (tip) toasts.push(tip)

      let exposeChance = 0.18
      if (digBefore < 30) exposeChance += 0.12
      if (state.xiaomei.knownPlayerSideHustle) exposeChance += 0.12
      if (state.flags.wasExposedTwice) exposeChance += 0.08
      const recent = state.sideHustleHistoryWeeks.filter(
        (w) => weekBefore - w <= 4,
      ).length
      exposeChance += recent * 0.06
      exposeChance = Math.min(0.65, exposeChance)

      // 伤身越多，越容易生病
      const sickChance = Math.min(0.28, 0.08 + healthLoss * 0.008)
      advanceTime(state, 2, toasts)
      state.cooldowns.side_hustle = state.globalWeek + 2
      tryCatchSick(state, rng, toasts, sickChance)

      let exposed = false
      let affLoss = 0
      if (rng.next() < exposeChance) {
        affLoss = softenAffLoss(-15)
        state.player.affection += affLoss
        state.player.mood -= 10
        state.xiaomei.exposeCount += 1
        state.xiaomei.knownPlayerSideHustle = true
        state.flags.wasExposed = true
        state.flags.wasExposedTwice = state.xiaomei.exposeCount >= 2
        forceEvent = 'evt_exposed_side_hustle'
        exposed = true
        toasts.push(`糟糕，被曝光了…好感 ${affLoss}`)
        if (state.flags.wasExposedTwice) {
          toasts.push('二次翻车：社交体面门槛提高，求婚更难。')
        }
        pushQuip(toasts, rng, 'side_exposed')
      }
      actionResult = {
        title: `${SIDE_HUSTLE_NAME} · 结账`,
        summary: exposed
          ? '钱到手了，但风言风语也到手了。'
          : tip ||
            `第 ${timesNow} 次夜班：钱进账，身子又掏空一截。`,
        kind: exposed || healthLoss >= 12 ? 'mixed' : 'gain',
        rows: [
          row('收入', fmtSignedMoney(pay), 'good'),
          row('本局第几次', `${timesNow}`, 'muted'),
          row('健康', fmtSigned(-healthLoss), 'bad'),
          row('体面', '-8', 'bad'),
          row('心情', exposed ? '-15' : '-5', 'bad'),
          ...(exposed
            ? [row('好感', fmtSigned(affLoss), 'bad')]
            : []),
          row(
            '当前健康',
            `${Math.max(0, Math.floor(state.player.health))}`,
            state.player.health < 30 ? 'bad' : 'muted',
          ),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
        tips: [
          ...(exposed ? ['兼职传闻已传到小美那边'] : []),
          `健康损耗随接活次数递增（下次预计 -${sideHustleHealthLoss(timesNow)}）`,
        ],
      }
      break
    }
    case 'invest': {
      const tier = params.investTier ?? 'safe'
      const principal = INVEST_PRINCIPAL[tier]
      state.player.money -= principal
      spendEnergy(state, 5)
      const modsInv = aggregateEquipMods(state.inventory)
      // 技能 + 装备好运真正进 roll
      const { roi, label } = rollInvestRoi(rng.next(), {
        skillInvest: state.player.skillInvest,
        successBias: modsInv.investSuccessBias,
      })
      const back = Math.floor(principal * (1 + roi))
      state.player.money += back
      state.player.skillCounters.invest += 1
      const net = back - principal
      const investResult = {
        principal,
        back,
        net,
        roi,
        label,
        kind: (net < 0 ? 'bust' : 'profit') as 'bust' | 'profit',
      }
      toasts.push(
        `理财：${label} · 本金 ¥${principal.toLocaleString()} → 收回 ¥${back.toLocaleString()}（净 ${net >= 0 ? '+' : ''}¥${net}）`,
      )
      if (net > 0) {
        state.stats.totalEarned += net
        state.player.mood += 2
        pushQuip(toasts, rng, 'invest_profit')
      } else if (net === 0) {
        pushQuip(toasts, rng, 'invest_flat')
      } else {
        state.player.mood -= 6
        pushQuip(toasts, rng, 'invest_loss')
      }
      advanceTime(state, 4, toasts)
      // 把结果挂到 finish 返回值上
      const done = finish()
      if (done.ok) {
        return { ...done, investResult }
      }
      return done
    }
    case 'rest_home': {
      state.player.health += 4
      state.player.energy += 35
      state.player.mood += 2 // 微量回心情，防卡死
      toasts.push('休息：健康/精力回升，心情 +2')
      const tip = maybeQuip(QUIP.rest_home, rng.next(), 0.8)
      if (tip) toasts.push(tip)
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '在家休息 · 结算',
        summary: tip || '睡了一觉，人稍微能用了。',
        kind: 'gain',
        rows: [
          row('健康', '+4', 'good'),
          row('精力', '+35', 'good'),
          row('心情', '+2', 'good'),
          row('耗时', '1 周', 'muted'),
        ],
      }
      break
    }
    case 'solo_flight': {
      const moodGain = rng.randomInt(SOLO_FLIGHT_MOOD_MIN, SOLO_FLIGHT_MOOD_MAX)
      const healthLoss = rng.randomInt(
        SOLO_FLIGHT_HEALTH_LOSS_MIN,
        SOLO_FLIGHT_HEALTH_LOSS_MAX,
      )
      state.player.mood += moodGain
      state.player.health -= healthLoss
      state.player.energy = Math.max(0, state.player.energy - 3)
      toasts.push(`打飞机：心情 +${moodGain}，健康 -${healthLoss}`)
      const tip = maybeQuip(QUIP.solo_flight, rng.next(), 0.9)
      if (tip) toasts.push(tip)
      const tips: string[] = []
      if (tip) tips.push(tip)
      if (state.player.health <= 0) {
        toasts.push('健康归零……肾与梦想同时 404。')
        tips.push('健康归零，本局即将结束')
      } else if (state.player.health < 25) {
        toasts.push('健康危急，再这样下去要重开了。')
        tips.push('健康危急，再点可能寄')
      }
      actionResult = {
        title: '打飞机 · 结算',
        summary: tip || '快乐很短，医嘱很长。',
        kind: 'mixed',
        rows: [
          row('心情', fmtSigned(moodGain), 'good'),
          row('健康', fmtSigned(-healthLoss), 'bad'),
          row('精力', '-3', 'bad'),
          row('当前健康', `${Math.max(0, Math.floor(state.player.health))}`, state.player.health < 25 ? 'bad' : 'muted'),
        ],
        tips: tips.length ? tips : undefined,
      }
      break
    }
    case 'hospital': {
      const wasSick = state.flags.isSick
      state.player.money -= 2000
      state.player.health += 25
      state.player.energy += 10
      state.player.mood -= 2
      if (wasSick) {
        state.flags.isSick = false
        state.player.mood += 4
        toasts.push('医院治好了病！（已痊愈）健康 +25')
      } else {
        toasts.push('就医：健康 +25')
      }
      const tip = maybeQuip(QUIP.hospital, rng.next(), 0.75)
      if (tip) toasts.push(tip)
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '医院就医 · 结算',
        summary: wasSick
          ? '病治好了，钱包轻了，人活了。'
          : tip || '体检/治疗结束，健康回升。',
        kind: 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-2000), 'bad'),
          row('健康', '+25', 'good'),
          row('精力', '+10', 'good'),
          row('生病', wasSick ? '已痊愈' : '无', wasSick ? 'good' : 'muted'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'clinic': {
      const stillSick = state.flags.isSick
      state.player.money -= 800
      state.player.health += 12
      state.player.energy += 5
      if (stillSick) {
        toasts.push('诊所只能缓解，治不好病——仍须去【医院】')
      } else {
        toasts.push('诊所：健康 +12')
      }
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '便宜诊所 · 结算',
        summary: stillSick
          ? '缓解了症状，但治不好病——仍须去医院。'
          : '小病小痛处理了一下。',
        kind: 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-800), 'bad'),
          row('健康', '+12', 'good'),
          row('精力', '+5', 'good'),
          row('生病', stillSick ? '未根治' : '无', stillSick ? 'bad' : 'muted'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'gym': {
      state.player.money -= GYM_COST
      spendEnergy(state, 15)
      const before = state.player.energyMax ?? 100
      const nextMax = Math.min(GYM_ENERGY_MAX_CAP, before + GYM_ENERGY_MAX_GAIN)
      const gained = nextMax - before
      state.player.energyMax = nextMax
      state.player.energy = Math.min(
        nextMax,
        state.player.energy + 10 + gained,
      )
      state.player.health += 2
      state.player.mood += 1
      state.player.charm += 1
      advanceTime(state, 1, toasts)
      state.cooldowns.gym = state.globalWeek + GYM_COOLDOWN_WEEKS
      toasts.push(
        gained > 0
          ? `健身：精力上限 ${before}→${nextMax}（+${gained}），花费 ¥${GYM_COST}`
          : `健身：精力上限已达顶 ${GYM_ENERGY_MAX_CAP}`,
      )
      actionResult = {
        title: '健身 · 结算',
        summary:
          gained > 0
            ? `精力上限 ${before}→${nextMax}，身体更耐造了。`
            : `精力上限已达顶 ${GYM_ENERGY_MAX_CAP}`,
        kind: 'gain',
        rows: [
          row('花费', fmtSignedMoney(-GYM_COST), 'bad'),
          row('精力上限', gained > 0 ? `${before}→${nextMax}` : `${nextMax}`, 'good'),
          row('健康', '+2', 'good'),
          row('魅力', '+1', 'good'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'study_charm': {
      state.player.money -= 500
      spendEnergy(state, 10)
      state.player.charm += 2
      state.player.dignity += 3
      toasts.push('形象管理：魅力+2 体面+3')
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '形象管理 · 结算',
        summary: '剪头护肤拍照，人模人样了一点。',
        kind: 'gain',
        rows: [
          row('花费', fmtSignedMoney(-500), 'bad'),
          row('魅力', '+2', 'good'),
          row('体面', '+3', 'good'),
        ],
      }
      break
    }
    case 'volunteer': {
      spendEnergy(state, 15)
      state.player.dignity += 8
      state.player.mood += 2
      state.cooldowns.volunteer = state.globalWeek + 1 + 4
      toasts.push('志愿：体面 +8')
      advanceTime(state, 1, toasts)
      actionResult = {
        title: '社区志愿 · 结算',
        summary: '做了件好事，体面条涨了一截。',
        kind: 'gain',
        rows: [
          row('体面', '+8', 'good'),
          row('心情', '+2', 'good'),
          row('精力', '-15', 'bad'),
        ],
      }
      break
    }
    case 'part_time_skill': {
      state.player.money -= 800
      spendEnergy(state, 20)
      state.player.skillCounters.work += 2
      state.cooldowns.part_time_skill = state.globalWeek + 2 + 4
      toasts.push('考证：职业计数 +2')
      advanceTime(state, 2, toasts)
      actionResult = {
        title: '考证提升 · 结算',
        summary: '证书还没到，职业熟练度先涨了。',
        kind: 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-800), 'bad'),
          row('职业技能计数', '+2', 'good'),
          row('耗时', '2 周', 'muted'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'chat_wechat': {
      // 微信：每周有限次；结果弹窗展示；吹牛可能掉好感
      const usedBefore = getWeeklyCount(state, 'chat')
      consumeWeekly(state, 'chat')
      spendEnergy(state, 5)
      state.player.skillCounters.social += 1
      const decay = usedBefore === 0 ? 1 : usedBefore === 1 ? 0.65 : 0.4
      let affDelta = 0
      let moodGain = 0
      let kind: ChatResult['kind'] = 'good'
      let story = ''
      let title = ''

      const roll = rng.next()
      // ~45% 正常好聊 / ~20% 平淡 / ~20% 轻尴尬 / ~15% 吹牛大翻车（再细分）
      if (roll < 0.38) {
        // 正向深聊
        affDelta =
          rng.randomInt(1, 3) + (state.player.skillSocial >= 3 ? 1 : 0)
        if (effectiveDignity(state) < 25) affDelta = Math.max(0, affDelta - 1)
        moodGain = Math.floor(
          (rng.randomInt(12, 18) + Math.floor(state.player.skillSocial * 0.5)) *
            decay,
        )
        kind = affDelta >= 3 ? 'great' : 'good'
        story = [
          '你们从晚饭聊到童年，她回语音时带着笑。',
          '她主动问你周末有没有空，对话框突然很甜。',
          '你发了只路边猫，她连回三张表情包。',
          '聊到搬家与未来，气氛安静但并不尴尬。',
          '她吐槽领导，你认真接梗，她说「终于有人懂」。',
          '语音通话十分钟，像把一周的疲倦清掉一半。',
        ][rng.randomInt(0, 5)]
        title = '走心局'
      } else if (roll < 0.55) {
        // 轻松愉快
        affDelta = rng.randomInt(1, 2)
        moodGain = Math.floor(rng.randomInt(10, 15) * decay)
        kind = 'good'
        story = [
          '互道早安午安，像两个稳定的自动回复，但她多加了句「加油」。',
          '她分享搞笑短视频，你笑出声，邻居敲了墙。',
          '猜拳玩了五把，你输了请奶茶——她说下次见面再兑现。',
          '讨论火锅蘸料配方，严肃程度超过工作会议。',
        ][rng.randomInt(0, 3)]
        title = '轻松闲聊'
      } else if (roll < 0.7) {
        // 平淡
        affDelta = 0
        moodGain = Math.floor(rng.randomInt(8, 12) * decay)
        kind = 'flat'
        story = [
          '「在吗」「在」「哦」。对话像加载失败的进度条。',
          '她在忙，回得很慢，但最后还是说了句「早点休息」。',
          '话题在天气与地铁之间无限循环，谁也不愿先下线。',
          '你发了长语音，她回了「嗯嗯」两个字。',
        ][rng.randomInt(0, 3)]
        title = '已读，浅回'
      } else if (roll < 0.85) {
        // 轻尴尬 / 小吹牛
        affDelta = softenAffLoss(-1)
        moodGain = Math.floor(rng.randomInt(6, 11) * decay)
        kind = 'awkward'
        story = [
          '你又开始吹，她已读很久，最后回了个微笑脸。',
          '你连发三条消息，她只回了最中间那条。',
          '你想讲冷笑话，结果冷到双方同时沉默。',
          '你发「想你了」，她回「多喝热水」。',
        ][rng.randomInt(0, 3)]
        title = '气氛微妙'
      } else {
        // 吹牛翻车
        affDelta = softenAffLoss(-rng.randomInt(2, 5))
        moodGain = Math.floor(rng.randomInt(4, 9) * decay)
        kind = 'brag_fail'
        story = [
          '你吹「火炬月入十万」，她回了个呵呵，还@了乐哥验证。',
          '你说彩礼小意思，小美沉默很久，发来计算器截图。',
          '你吹认识很多大佬，被她一句「真的假的」噎住。',
          '语音里你越吹越大，她把聊天记录截了……发了个「？」',
          '你发「这单装备轻松毕业」，她回「那你怎么还在搬砖」。',
          '你假装在高端局应酬，背景音出卖了你：是泡面倒水声。',
        ][rng.randomInt(0, 5)]
        title = '凡尔赛翻车现场'
      }

      state.player.affection += affDelta
      state.player.mood += moodGain
      state.xiaomei.lastSocialGlobalWeek = state.globalWeek
      const left = Math.max(0, CHAT_PER_WEEK - getWeeklyCount(state, 'chat'))
      toasts.push(
        `微信：好感 ${affDelta >= 0 ? '+' : ''}${affDelta}，心情 +${moodGain}（剩 ${left} 次）`,
      )
      if (kind === 'brag_fail') pushQuip(toasts, rng, 'chat_brag_fail', 0.7)
      else if (kind === 'awkward') pushQuip(toasts, rng, 'chat_brag_soft', 0.55)
      else pushQuip(toasts, rng, 'chat_ok', 0.45)

      const chatResult: ChatResult = {
        title,
        story,
        kind,
        affDelta,
        moodDelta: moodGain,
        leftThisWeek: left,
        maxPerWeek: CHAT_PER_WEEK,
      }
      const done = finish()
      if (done.ok) return { ...done, chatResult }
      return done
    }
    case 'hotel_room': {
      // 开房：大回心情，时间太短掉好感；0 周
      state.player.money -= HOTEL_ROOM_COST
      spendEnergy(state, 10)
      let moodGain = rng.randomInt(HOTEL_ROOM_MOOD_MIN, HOTEL_ROOM_MOOD_MAX)
      // 故意掉好感：不走 soften，保持设计意图
      let affLoss = rng.randomInt(
        HOTEL_ROOM_AFF_LOSS_MIN,
        HOTEL_ROOM_AFF_LOSS_MAX,
      )
      // 她知道兼职 / 二次曝光：开房更像「不走心」，掉更多
      if (state.xiaomei.knownPlayerSideHustle) affLoss += 2
      if (state.flags.wasExposedTwice) affLoss += 1
      if (state.flags.debtStress) {
        moodGain = Math.max(12, Math.floor(moodGain * 0.85))
        toasts.push('负债开房，快乐也打折。')
      }
      state.player.mood += moodGain
      state.player.affection -= affLoss
      state.player.skillCounters.social += 1
      state.xiaomei.lastSocialGlobalWeek = state.globalWeek
      state.cooldowns.hotel_room =
        state.globalWeek + HOTEL_ROOM_COOLDOWN_WEEKS
      toasts.push(
        `开房：心情 +${moodGain}，好感 -${affLoss}（花 ¥${HOTEL_ROOM_COST.toLocaleString()}）`,
      )
      const tip = maybeQuip(QUIP.hotel_room, rng.next(), 0.9)
      if (tip) toasts.push(tip)
      actionResult = {
        title: '开房 · 结算',
        summary: tip || '嗨是嗨了，走心章节被跳过。',
        kind: 'mixed',
        rows: [
          row('花费', fmtSignedMoney(-HOTEL_ROOM_COST), 'bad'),
          row('心情', fmtSigned(moodGain), 'good'),
          row('好感', fmtSigned(-affLoss), 'bad'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'date_park':
    case 'date_dinner':
    case 'date_premium': {
      const cost =
        actionId === 'date_park' ? 400 : actionId === 'date_dinner' ? 1200 : 4000
      const datingWhileDebt =
        state.flags.debtStress || state.player.money - cost < 0
      state.player.money -= cost
      spendEnergy(state, actionId === 'date_premium' ? 20 : 15)
      const mods = aggregateEquipMods(state.inventory)
      const charm = effectiveCharm(state)
      const charmBonus =
        charm >= 60 ? 2 : charm >= 40 ? 1 : charm < 20 ? -1 : 0
      let aff =
        actionId === 'date_park'
          ? rng.randomInt(2, 4) +
            Math.floor(state.player.skillSocial * 0.5) +
            charmBonus +
            mods.dateAffFlat
          : actionId === 'date_dinner'
            ? rng.randomInt(4, 7) +
              Math.floor(state.player.skillSocial * 0.5) +
              charmBonus +
              mods.dateAffFlat
            : rng.randomInt(8, 12) +
              Math.floor(state.player.skillSocial * 0.8) +
              charmBonus +
              (effectiveDignity(state) >= 50 ? 2 : 0) +
              mods.dateAffFlat

      if (state.player.mood < 25) aff = Math.floor(aff * 0.5)
      if (effectiveDignity(state) < 20) {
        aff = Math.floor(aff * 0.5)
        if (rng.next() < 0.2) {
          state.player.affection += softenAffLoss(-3)
          toasts.push('体面不佳，约会减分')
        }
      }
      // 她知道你夜班礼仪顾问：约会加成打折
      if (state.xiaomei.knownPlayerSideHustle) {
        aff = Math.max(0, Math.floor(aff * 0.82))
        toasts.push('她对你的「夜生活」仍有芥蒂，约会加分变少')
      }
      // 负债约会：显得心不在焉
      if (datingWhileDebt) {
        aff = Math.max(0, Math.floor(aff * 0.9))
        toasts.push('负债状态下约会，她察觉你有点心不在焉')
      }
      // 二次曝光后高档约会更难加分
      if (state.flags.wasExposedTwice && actionId === 'date_premium') {
        aff = Math.max(0, Math.floor(aff * 0.85))
      }

      state.player.affection += aff
      state.xiaomei.datesSucceeded += 1
      state.player.skillCounters.social += 1
      state.stats.dateCount += 1
      advanceTime(state, 1, toasts)
      state.xiaomei.lastSocialGlobalWeek = state.globalWeek
      if (actionId === 'date_premium') {
        state.cooldowns.date_premium = state.globalWeek + 2
      }
      toasts.push(`约会成功，好感 +${aff}`)
      const tip = maybeQuip(QUIP.date, rng.next(), 0.8)
      if (tip) toasts.push(tip)
      actionResult = {
        title: `${ACTION_NAMES[actionId]} · 结算`,
        summary: tip || '约会结束，好感有动静。',
        kind: aff > 0 ? 'gain' : 'neutral',
        rows: [
          row('花费', fmtSignedMoney(-cost), 'bad'),
          row('好感', fmtSigned(aff), aff > 0 ? 'good' : 'muted'),
          row('当前好感', `${Math.floor(state.player.affection)}`, 'gold'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'gift_small':
    case 'gift_medium':
    case 'gift_luxury': {
      const cost =
        actionId === 'gift_small' ? 800 : actionId === 'gift_medium' ? 3000 : 15000
      state.player.money -= cost
      spendEnergy(state, 5)
      const mods = aggregateEquipMods(state.inventory)
      let rawGain =
        actionId === 'gift_small'
          ? rng.randomInt(2, 4)
          : actionId === 'gift_medium'
            ? rng.randomInt(5, 8)
            : rng.randomInt(12, 18)
      const critChance = clamp(
        0,
        0.5,
        state.player.skillSocial * 0.02 + mods.giftCritBonus,
      )
      const didCrit = rng.next() < critChance
      if (didCrit) rawGain = Math.floor(rawGain * 1.5)
      if (actionId === 'gift_luxury' && effectiveDignity(state) < 30) {
        rawGain = Math.floor(rawGain * 0.5)
      }
      // 已知兼职 / 二次曝光：礼物心机感更强，加成打折
      if (state.xiaomei.knownPlayerSideHustle) {
        rawGain = Math.max(0, Math.floor(rawGain * 0.88))
      }
      if (state.flags.wasExposedTwice) {
        rawGain = Math.max(0, Math.floor(rawGain * 0.9))
      }
      if (state.globalWeek - state.flags.giftWindowStartWeek >= 4) {
        state.flags.giftWindowStartWeek = state.globalWeek
        state.flags.giftAffGainedInWindow = 0
      }
      const allowed = Math.max(0, 10 - state.flags.giftAffGainedInWindow)
      const applied = Math.min(rawGain, allowed)
      if (applied < rawGain) toasts.push('她说礼物太密了，心领了')
      state.flags.giftAffGainedInWindow += applied
      state.player.affection += applied
      state.player.skillCounters.social += 1
      state.stats.giftCount += 1
      if (actionId === 'gift_medium') {
        state.cooldowns.gift_medium = state.globalWeek + 1 + 1
      }
      if (actionId === 'gift_luxury') {
        state.cooldowns.gift_luxury = state.globalWeek + 1 + 2
      }
      advanceTime(state, 1, toasts)
      toasts.push(
        didCrit
          ? `礼物暴击！好感 +${applied}`
          : `送礼成功，好感 +${applied}`,
      )
      const tip = maybeQuip(QUIP.gift, rng.next(), 0.75)
      if (tip) toasts.push(tip)
      actionResult = {
        title: `${ACTION_NAMES[actionId]} · 结算`,
        summary: didCrit
          ? tip || '礼物暴击！她眼睛亮了一下。'
          : tip || '礼物送到，心意加载中。',
        kind: applied > 0 ? 'gain' : 'neutral',
        rows: [
          row('花费', fmtSignedMoney(-cost), 'bad'),
          row('好感', fmtSigned(applied), applied > 0 ? 'good' : 'muted'),
          row('暴击', didCrit ? '是' : '否', didCrit ? 'gold' : 'muted'),
          row('当前好感', `${Math.floor(state.player.affection)}`, 'gold'),
          row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
        ],
      }
      break
    }
    case 'deposit_bride': {
      const amount = Math.floor(params.amount ?? 0)
      state.player.money -= amount
      state.player.bridePriceFund += amount
      toasts.push(`存入彩礼 ${amount.toLocaleString()}`)
      state.rngState = rng.getState()
      return {
        ok: true,
        state: { ...state, phase: 'playing' },
        toasts,
        pendingEventId: null,
        endingId: null,
        actionResult: {
          title: '存入彩礼 · 成功',
          summary: `¥${amount.toLocaleString()} 已进入彩礼池，离婚礼又近一步。`,
          kind: 'gain',
          rows: [
            row('本次存入', fmtSignedMoney(amount), 'gold'),
            row('彩礼池', `¥${Math.floor(state.player.bridePriceFund).toLocaleString('zh-CN')}`, 'gold'),
            row('剩余现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'muted'),
          ],
        },
      }
    }
    case 'withdraw_bride': {
      const amount = Math.floor(params.amount ?? 0)
      state.player.bridePriceFund -= amount
      state.player.money += amount
      state.player.mood -= 3
      toasts.push(`取出彩礼 ${amount.toLocaleString()}（心情-3）`)
      state.rngState = rng.getState()
      return {
        ok: true,
        state: { ...state, phase: 'playing' },
        toasts,
        pendingEventId: null,
        endingId: null,
        actionResult: {
          title: '取出彩礼 · 完成',
          summary: '动了彩礼池，心里多少有点空。',
          kind: 'mixed',
          rows: [
            row('本次取出', fmtSignedMoney(amount), 'good'),
            row('心情', '-3', 'bad'),
            row('彩礼池', `¥${Math.floor(state.player.bridePriceFund).toLocaleString('zh-CN')}`, 'gold'),
            row('当前现金', `¥${Math.floor(state.player.money).toLocaleString('zh-CN')}`, 'gold'),
          ],
        },
      }
    }
    case 'propose': {
      const cost = BRIDE_TARGET
      state.player.bridePriceFund -= cost
      spendEnergy(state, 30)
      state.stats.proposeAttempts += 1
      let rate = estimateProposeRate(state)
      const attemptIndex = state.flags.proposeFailedCount + 1
      if (attemptIndex >= 3) rate = 1
      toasts.push(`求婚成功率约 ${Math.round(rate * 100)}%`)
      if (rng.next() < rate) {
        justWonPropose = true
        toasts.push('她点了点头！')
        pushQuip(toasts, rng, 'propose_ok', 1)
        advanceTime(state, 1, toasts)
        return finish('ending_marriage_success')
      } else {
        const refund = Math.floor(cost * PROPOSE_FAIL_REFUND)
        state.player.bridePriceFund += refund
        {
          const loss = softenAffLoss(-15)
          state.player.affection = clamp(0, 100, state.player.affection + loss)
          toasts.push(`求婚被拒，好感 ${loss}`)
        }
        state.player.mood -= 12
        state.flags.proposeFailedCount += 1
        toasts.push(
          `她说再等等。彩礼退回 ${Math.round(PROPOSE_FAIL_REFUND * 100)}%（¥${refund.toLocaleString()}），别泄气。`,
        )
        pushQuip(toasts, rng, 'propose_fail', 1)
        advanceTime(state, 1, toasts)
      }
      break
    }
    default:
      return { ok: false, reason: '未实现' }
  }

  return finish()
}

export function resolveEventOption(
  input: SaveGame,
  optionId: string,
): PerformResult {
  if (!input.pendingEventId) return { ok: false, reason: '无待处理事件' }
  const def = EVENTS[input.pendingEventId]
  if (!def) return { ok: false, reason: '未知事件' }
  const opt = def.options.find((o) => o.id === optionId)
  if (!opt) return { ok: false, reason: '未知选项' }

  const consequences = describeEffects(opt.effects)
  const state = deepClone(input)
  const toasts: string[] = [`【${def.title}】选了：${opt.label}`]
  applyEffects(state, opt.effects, toasts)
  for (const line of consequences) {
    if (line !== '无直接数值变化') toasts.push(line)
  }
  state.pendingEventId = null
  state.phase = 'playing'
  state.savedAt = new Date().toISOString()

  const end = resolveEnding(state)
  if (end) {
    state.endingId = end
    state.phase = 'ending'
  }

  const eventResult: EventResult = {
    eventId: def.id,
    title: def.title,
    choiceLabel: opt.label,
    consequences,
    endingId: end,
  }

  return {
    ok: true,
    state,
    toasts,
    pendingEventId: null,
    endingId: end,
    eventResult,
  }
}

export function buyItem(input: SaveGame, itemId: string): PerformResult {
  const item = ITEMS[itemId]
  if (!item) return { ok: false, reason: '未知商品' }
  if (item.price > 0 && input.player.money < item.price) {
    return { ok: false, reason: '现金不足' }
  }
  const state = deepClone(input)
  if (item.kind === 'equip' && item.slot) {
    if (!state.inventory.ownedItemIds.includes(itemId)) {
      state.player.money -= item.price
      state.inventory.ownedItemIds.push(itemId)
    }
    state.inventory.equipment[item.slot] = itemId
    refreshSocialDignityLock(state)
    return {
      ok: true,
      state: { ...state, phase: 'shop' },
      toasts: [`装备了 ${item.name}`],
      pendingEventId: null,
      endingId: null,
    }
  }
  if (item.kind === 'asset' && item.assetKey) {
    if (item.assetKey === 'house' && state.inventory.assets.house === 'house_small') {
      return { ok: false, reason: '已拥有房产' }
    }
    if (item.assetKey === 'car' && state.inventory.assets.car === 'car_used') {
      return { ok: false, reason: '已有车' }
    }
    state.player.money -= item.price
    if (item.assetKey === 'house') state.inventory.assets.house = 'house_small'
    if (item.assetKey === 'car') state.inventory.assets.car = 'car_used'
    refreshSocialDignityLock(state)
    return {
      ok: true,
      state: { ...state, phase: 'shop' },
      toasts: [`购入 ${item.name}`],
      pendingEventId: null,
      endingId: null,
    }
  }
  if (item.kind === 'consumable' && item.consumable) {
    state.player.money -= item.price
    const c = item.consumable
    if (c.mood) state.player.mood += c.mood
    if (c.energy) state.player.energy += c.energy
    if (c.health) state.player.health += c.health
    if (c.dignity) state.player.dignity += c.dignity
    clampPlayer(state)
    refreshSocialDignityLock(state)
    const bits: string[] = []
    if (c.mood) bits.push(`心情${c.mood > 0 ? '+' : ''}${c.mood}`)
    if (c.energy) bits.push(`精力${c.energy > 0 ? '+' : ''}${c.energy}`)
    if (c.health) bits.push(`健康${c.health > 0 ? '+' : ''}${c.health}`)
    if (c.dignity) bits.push(`体面${c.dignity > 0 ? '+' : ''}${c.dignity}`)
    return {
      ok: true,
      state: { ...state, phase: 'shop' },
      toasts: [`使用了 ${item.name}（${bits.join('，')}）`],
      pendingEventId: null,
      endingId: null,
    }
  }
  return { ok: false, reason: '无法购买' }
}

export function equipOwned(input: SaveGame, itemId: string | null, slot: keyof SaveGame['inventory']['equipment']): PerformResult {
  const state = deepClone(input)
  if (itemId && !state.inventory.ownedItemIds.includes(itemId)) {
    return { ok: false, reason: '未拥有' }
  }
  if (itemId) {
    const item = ITEMS[itemId]
    if (!item?.slot || item.slot !== slot) return { ok: false, reason: '槽位不匹配' }
  }
  state.inventory.equipment[slot] = itemId
  refreshSocialDignityLock(state)
  return {
    ok: true,
    state: { ...state, phase: state.phase === 'shop' ? 'shop' : 'playing' },
    toasts: [itemId ? `装备 ${ITEMS[itemId]?.name}` : '已卸下'],
    pendingEventId: null,
    endingId: null,
  }
}

export function closeShop(input: SaveGame): SaveGame {
  return { ...input, phase: 'playing' }
}

export function closeTorch(input: SaveGame): SaveGame {
  return { ...input, phase: 'playing' }
}

export function closeWorldCup(input: SaveGame): SaveGame {
  return { ...input, phase: 'playing' }
}

export function tryRecharge(
  input: SaveGame,
): { ok: true; state: SaveGame; result: RechargeResult } | { ok: false; reason: string } {
  if (input.phase === 'ending' || input.endingId) {
    return { ok: false, reason: '本局已结束' }
  }
  const used = input.stats.rechargeCount ?? 0
  if (used >= RECHARGE_MAX) {
    return { ok: false, reason: `本局充值次数已用完（${RECHARGE_MAX}/${RECHARGE_MAX}）` }
  }

  const state = deepClone(input)
  const rng = createRng(state.seed, state.rngState)
  state.stats.rechargeCount = used + 1
  const remaining = RECHARGE_MAX - state.stats.rechargeCount
  const roll = rng.next()
  state.rngState = rng.getState()
  state.savedAt = new Date().toISOString()

  if (roll < RECHARGE_SUCCESS_RATE) {
    state.player.money += RECHARGE_REWARD
    state.stats.totalEarned += RECHARGE_REWARD
    return {
      ok: true,
      state,
      result: {
        success: true,
        message: `充值成功！到账 ¥${RECHARGE_REWARD.toLocaleString()}（剩余 ${remaining} 次）`,
        moneyDelta: RECHARGE_REWARD,
        remaining,
      },
    }
  }

  const insult = pickInsult(rng.next())
  state.rngState = rng.getState()
  state.player.mood = Math.max(0, state.player.mood - 2)
  return {
    ok: true,
    state,
    result: {
      success: false,
      message: insult,
      moneyDelta: 0,
      remaining,
    },
  }
}

/** 回答世界杯体彩：不耗时；对+1000 错-500 */
export function closeTorchRepair(input: SaveGame): SaveGame {
  // 修车结束后回到火炬工位
  return { ...input, phase: 'torch' }
}

export function answerTorchRepairQuiz(
  input: SaveGame,
  questionId: number,
  optionIndex: number,
): PerformResult {
  if (input.phase === 'ending' || input.endingId) {
    return { ok: false, reason: '本局已结束' }
  }
  const weekGate = canUseWeekly(input, 'repair')
  if (!weekGate.ok) return weekGate
  if (input.player.mood < TORCH_MIN_MOOD) {
    return { ok: false, reason: `心情≥${TORCH_MIN_MOOD} 才能修车` }
  }
  const q = TORCHLIGHT_QUESTIONS.find((x) => x.id === questionId)
  if (!q) return { ok: false, reason: '题目不存在' }
  if (optionIndex < 0 || optionIndex > 3) return { ok: false, reason: '无效选项' }

  const state = deepClone(input)
  ensureTorch(state)
  const rng = rngFromState(state)
  consumeWeekly(state, 'repair')
  const toasts: string[] = []
  const correct = optionIndex === q.answer
  if (correct) {
    const pay = TORCH_REPAIR_REWARD
    state.player.money += pay
    state.stats.totalEarned += pay
    state.player.mood += 1
    state.stats.laborCount += 1
    state.player.skillCounters.labor += 1
    gainTorchXp(state, 2, toasts)
    toasts.push(`帮人修好了！工钱 +¥${pay}`)
    pushQuip(toasts, rng, 'repair', 0.7)
  } else {
    toasts.push(
      `没修好：正解是「${q.options[q.answer]}」。白忙活，不扣钱。`,
    )
    pushQuip(toasts, rng, 'generic_pain', 0.5)
  }
  const left = REPAIR_PER_WEEK - getWeeklyCount(state, 'repair')
  toasts.push(`本周修车剩余 ${Math.max(0, left)} 次`)
  if (left <= 0) pushQuip(toasts, rng, 'weekly_limit', 0.6)
  state.stats.actionCount += 1
  state.player.mood = Math.max(0, Math.min(100, state.player.mood))
  state.phase = 'torch_repair'
  state.rngState = rng.getState()
  state.savedAt = new Date().toISOString()

  return {
    ok: true,
    state,
    toasts,
    pendingEventId: null,
    endingId: null,
  }
}

export function answerWorldCupQuiz(
  input: SaveGame,
  questionId: number,
  optionIndex: number,
): PerformResult {
  if (input.phase === 'ending' || input.endingId) {
    return { ok: false, reason: '本局已结束' }
  }
  const weekGate = canUseWeekly(input, 'quiz')
  if (!weekGate.ok) return weekGate
  if (input.player.money < 500) {
    return { ok: false, reason: '现金不足 ¥500' }
  }
  const q = WORLD_CUP_QUESTIONS.find((x) => x.id === questionId)
  if (!q) return { ok: false, reason: '题目不存在' }
  if (optionIndex < 0 || optionIndex > 3) return { ok: false, reason: '无效选项' }

  const state = deepClone(input)
  const rng = rngFromState(state)
  consumeWeekly(state, 'quiz')
  const toasts: string[] = []
  const correct = optionIndex === q.answer
  if (correct) {
    state.player.money += WORLD_CUP_REWARD
    state.stats.totalEarned += WORLD_CUP_REWARD
    state.player.mood += 2
    toasts.push(`体彩答对！+¥${WORLD_CUP_REWARD}`)
    pushQuip(toasts, rng, 'world_cup', 0.75)
  } else {
    state.player.money -= WORLD_CUP_PENALTY
    state.player.mood -= 3
    toasts.push(
      `体彩答错：正确答案是「${q.options[q.answer]}」· -¥${WORLD_CUP_PENALTY}`,
    )
    pushQuip(toasts, rng, 'generic_pain', 0.65)
  }
  const left = QUIZ_PER_WEEK - getWeeklyCount(state, 'quiz')
  toasts.push(`本周体彩剩余 ${Math.max(0, left)} 次`)
  if (left <= 0) pushQuip(toasts, rng, 'weekly_limit', 0.6)
  state.stats.actionCount += 1
  state.player.mood = Math.max(0, Math.min(100, state.player.mood))
  state.phase = 'world_cup'
  state.rngState = rng.getState()
  state.savedAt = new Date().toISOString()

  return {
    ok: true,
    state,
    toasts,
    pendingEventId: null,
    endingId: null,
  }
}

export function isRisky(actionId: ActionId, params?: ActionParams): boolean {
  if (
    [
      'labor_farm_gear',
      'labor_gamble_card',
      'labor_hire_boost',
      'side_hustle',
      'propose',
      'solo_flight',
      'hotel_room',
    ].includes(actionId)
  )
    return true
  if (actionId === 'invest') return true
  return false
}
