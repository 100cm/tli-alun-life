import type { SaveGame } from '../types'
import { SAVE_KEY } from './constants'
import { isSealedEnvelope, openPayload, sealPayload } from './saveCrypto'

const BAK_KEY = SAVE_KEY + ':bak'
const LEGACY_FLAG = SAVE_KEY + ':legacy-cleared'

function migrate(data: SaveGame): SaveGame {
  if (!data.torch) {
    data.torch = {
      charLevel: 1,
      charXp: 0,
      gearPower: 0,
      boostCharges: 0,
      boostMul: 1,
    }
  }
  if (data.stats) {
    data.stats.gambleWins ??= 0
    data.stats.gambleLosses ??= 0
    data.stats.rechargeCount ??= 0
    data.stats.lifeIndex ??= 1
    data.stats.endingRecorded ??= false
  }
  if (data.player && data.player.energyMax == null) {
    data.player.energyMax = 100
  }
  if (data.flags) {
    data.flags.isSick ??= false
    data.flags.weeklyChatWeek ??= -1
    data.flags.weeklyChatCount ??= 0
    data.flags.weeklyQuizWeek ??= -1
    data.flags.weeklyQuizCount ??= 0
    data.flags.weeklyRepairWeek ??= -1
    data.flags.weeklyRepairCount ??= 0
    data.flags.weeklyGambleWeek ??= -1
    data.flags.weeklyGambleCount ??= 0
  }
  return data
}

function parsePlainSave(raw: string): SaveGame | null {
  try {
    const data = JSON.parse(raw) as SaveGame
    if (data.schemaVersion !== 1) return null
    if (!data.player || typeof data.player.money !== 'number') return null
    return migrate(data)
  } catch {
    return null
  }
}

async function writeEncrypted(state: SaveGame): Promise<void> {
  const payload = JSON.stringify({
    ...state,
    savedAt: new Date().toISOString(),
  })
  const sealed = await sealPayload(payload)
  localStorage.setItem(SAVE_KEY, sealed)
  localStorage.setItem(BAK_KEY, sealed)
}

/** 同步入口：后台加密写入（失败静默） */
export function saveGame(state: SaveGame) {
  void writeEncrypted(state).catch(() => {
    // quota / crypto 不可用时再尝试明文（极端环境）
    try {
      const payload = JSON.stringify({
        ...state,
        savedAt: new Date().toISOString(),
      })
      localStorage.setItem(SAVE_KEY, payload)
      localStorage.setItem(BAK_KEY, payload)
    } catch {
      // ignore
    }
  })
}

/** 等写入完成（标题页退出前等可选） */
export async function saveGameAsync(state: SaveGame): Promise<void> {
  try {
    await writeEncrypted(state)
  } catch {
    saveGame(state)
  }
}

async function loadFromRaw(raw: string | null): Promise<SaveGame | null> {
  if (!raw) return null

  // v2 密封存档
  if (isSealedEnvelope(raw)) {
    const plain = await openPayload(raw)
    if (!plain) {
      // 篡改或密钥/损坏：拒绝加载
      return null
    }
    return parsePlainSave(plain)
  }

  // 旧版明文：读入后立刻重加密迁移
  const legacy = parsePlainSave(raw)
  if (legacy) {
    try {
      await writeEncrypted(legacy)
      localStorage.setItem(LEGACY_FLAG, '1')
    } catch {
      // 迁移失败仍返回可读档
    }
    return legacy
  }

  return null
}

export async function loadGame(): Promise<SaveGame | null> {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    const primary = await loadFromRaw(raw)
    if (primary) return primary

    const bak = localStorage.getItem(BAK_KEY)
    // 主档被篡改时：备份也必须能解密，否则不加载
    return loadFromRaw(bak)
  } catch {
    return null
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY)
  localStorage.removeItem(BAK_KEY)
}

export function hasSave(): boolean {
  return !!localStorage.getItem(SAVE_KEY) || !!localStorage.getItem(BAK_KEY)
}

/** 最近一次加载是否可能因篡改失败（供 UI 提示） */
export function peekSaveLooksTampered(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return false
    if (isSealedEnvelope(raw)) {
      // 密封格式存在但无法在同步路径验证；仅粗测 JSON 结构
      const o = JSON.parse(raw) as { v?: number; c?: string }
      return o.v === 2 && typeof o.c === 'string' && o.c.length < 16
    }
    // 非密封又不是合法存档结构
    return !parsePlainSave(raw)
  } catch {
    return true
  }
}
