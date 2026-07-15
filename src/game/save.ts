import type { SaveGame } from '../types'
import { SAVE_KEY } from './constants'

export function saveGame(state: SaveGame) {
  try {
    const payload = JSON.stringify({ ...state, savedAt: new Date().toISOString() })
    localStorage.setItem(SAVE_KEY, payload)
    localStorage.setItem(SAVE_KEY + ':bak', payload)
  } catch {
    // ignore quota
  }
}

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
  }
  return data
}

export function loadGame(): SaveGame | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as SaveGame
    if (data.schemaVersion !== 1) return null
    return migrate(data)
  } catch {
    try {
      const bak = localStorage.getItem(SAVE_KEY + ':bak')
      if (!bak) return null
      return migrate(JSON.parse(bak) as SaveGame)
    } catch {
      return null
    }
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY)
  localStorage.removeItem(SAVE_KEY + ':bak')
}

export function hasSave(): boolean {
  return !!localStorage.getItem(SAVE_KEY)
}
