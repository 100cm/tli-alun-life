/**
 * 跨局轮回档案（独立于单局存档，clearSave 不清除）
 * 用于统计「重生几次才娶到小美」
 */

import { SAVE_KEY } from './constants'

const META_KEY = `${SAVE_KEY}:meta-v1`

export interface GameMeta {
  /** 累计开启过的世数（每次点「新的人生」+1） */
  totalLivesStarted: number
  /** 通关结婚次数 */
  totalMarriages: number
  /** 最快通关是第几世（越小越好） */
  bestLifeIndex: number | null
  /** 最近一次通关是第几世 */
  lastWinLifeIndex: number | null
  /** 最近一次通关前重生了几次（= lastWinLifeIndex - 1） */
  lastWinRebirths: number | null
  /** 因健康归零结束的次数 */
  totalHealthEnds: number
  /** 其它失败结局次数（太老/情深金尽/财大气冷等） */
  totalOtherEnds: number
}

const DEFAULT_META: GameMeta = {
  totalLivesStarted: 0,
  totalMarriages: 0,
  bestLifeIndex: null,
  lastWinLifeIndex: null,
  lastWinRebirths: null,
  totalHealthEnds: 0,
  totalOtherEnds: 0,
}

export function loadMeta(): GameMeta {
  try {
    const raw = localStorage.getItem(META_KEY)
    if (!raw) return { ...DEFAULT_META }
    const data = JSON.parse(raw) as Partial<GameMeta>
    return {
      totalLivesStarted: data.totalLivesStarted ?? 0,
      totalMarriages: data.totalMarriages ?? 0,
      bestLifeIndex: data.bestLifeIndex ?? null,
      lastWinLifeIndex: data.lastWinLifeIndex ?? null,
      lastWinRebirths: data.lastWinRebirths ?? null,
      totalHealthEnds: data.totalHealthEnds ?? 0,
      totalOtherEnds: data.totalOtherEnds ?? 0,
    }
  } catch {
    return { ...DEFAULT_META }
  }
}

export function saveMeta(meta: GameMeta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    // ignore quota
  }
}

/** 开启新一世，返回本世编号（从 1 起） */
export function beginNewLife(): number {
  const meta = loadMeta()
  meta.totalLivesStarted += 1
  saveMeta(meta)
  return meta.totalLivesStarted
}

/** 记录结局到轮回档案 */
export function recordEnding(
  lifeIndex: number,
  endingId: string,
): GameMeta {
  const meta = loadMeta()
  const life = Math.max(1, lifeIndex || 1)

  if (endingId === 'ending_marriage_success') {
    meta.totalMarriages += 1
    meta.lastWinLifeIndex = life
    meta.lastWinRebirths = Math.max(0, life - 1)
    if (meta.bestLifeIndex == null || life < meta.bestLifeIndex) {
      meta.bestLifeIndex = life
    }
  } else if (endingId === 'ending_health_collapse') {
    meta.totalHealthEnds += 1
  } else {
    meta.totalOtherEnds += 1
  }

  saveMeta(meta)
  return meta
}

/** 文案：重生几次 */
export function formatRebirthSummary(lifeIndex: number): string {
  const life = Math.max(1, lifeIndex || 1)
  const rebirths = life - 1
  if (rebirths <= 0) return '首世直通 · 一次轮回未走就娶到了小美'
  return `第 ${life} 世通关 · 重生了 ${rebirths} 次才娶到小美`
}
