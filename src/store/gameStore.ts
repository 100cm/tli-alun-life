import { create } from 'zustand'
import { EVENTS } from '../content/events'
import {
  answerTorchRepairQuiz,
  answerWorldCupQuiz,
  buyItem,
  canPerform,
  closeShop,
  closeTorch,
  closeTorchRepair,
  closeWorldCup,
  equipOwned,
  isRisky,
  performAction,
  previewAction,
  resolveEventOption,
  tryRecharge,
} from '../game/engine'
import { createNewGame } from '../game/initialState'
import { beginNewLife, loadMeta, recordEnding } from '../game/meta'
import { clearSave, hasSave, loadGame, saveGame } from '../game/save'
import type {
  ActionId,
  ActionParams,
  ActionPreview,
  ActionResult,
  ChatResult,
  EquipSlot,
  EventResult,
  InvestResult,
  RechargeResult,
  SaveGame,
} from '../types'
import { MAX_LOG } from '../game/constants'

export interface ToastItem {
  id: number
  text: string
}

interface GameStore {
  state: SaveGame | null
  logs: ToastItem[]
  logSeq: number
  confirm: {
    actionId: ActionId
    params: ActionParams
    preview: ActionPreview
  } | null
  investResult: InvestResult | null
  rechargeResult: RechargeResult | null
  eventResult: EventResult | null
  chatResult: ChatResult | null
  actionResult: ActionResult | null
  brideModal: 'deposit' | 'withdraw' | null
  mobileTab: 'hero' | 'actions' | 'equip' | 'assets'
  hasSave: boolean

  boot: () => void
  newGame: () => void
  continueGame: () => void
  pushLogs: (texts: string[]) => void
  applyResult: (result: ReturnType<typeof performAction>) => void
  requestAction: (actionId: ActionId, params?: ActionParams) => void
  confirmAction: () => void
  cancelConfirm: () => void
  dismissInvestResult: () => void
  dismissRechargeResult: () => void
  dismissEventResult: () => void
  dismissChatResult: () => void
  dismissActionResult: () => void
  doRecharge: () => void
  resolveEvent: (optionId: string) => void
  openShop: () => void
  closeShopModal: () => void
  closeTorchPanel: () => void
  closeTorchRepairPanel: () => void
  closeWorldCupPanel: () => void
  answerWorldCup: (questionId: number, optionIndex: number) => boolean
  answerTorchRepair: (questionId: number, optionIndex: number) => boolean
  purchase: (itemId: string) => void
  equip: (slot: EquipSlot, itemId: string | null) => void
  openBride: (mode: 'deposit' | 'withdraw') => void
  closeBride: () => void
  doBride: (amount: number) => void
  setMobileTab: (t: 'hero' | 'actions' | 'equip' | 'assets') => void
  backToTitle: () => void
  gate: (actionId: ActionId, params?: ActionParams) => { ok: true } | { ok: false; reason: string }
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  logs: [],
  logSeq: 0,
  confirm: null,
  investResult: null,
  rechargeResult: null,
  eventResult: null,
  chatResult: null,
  actionResult: null,
  brideModal: null,
  mobileTab: 'hero',
  hasSave: false,

  boot: () => set({ hasSave: hasSave(), state: null }),

  newGame: () => {
    clearSave()
    const lifeIndex = beginNewLife()
    const state = createNewGame(undefined, { lifeIndex })
    saveGame(state)
    const rebirths = Math.max(0, lifeIndex - 1)
    set({
      state,
      logs: [],
      confirm: null,
      investResult: null,
      rechargeResult: null,
      eventResult: null,
      chatResult: null,
      actionResult: null,
      brideModal: null,
      hasSave: true,
    })
    get().pushLogs([
      rebirths <= 0
        ? '第 1 世开启。先打工攒点钱吧。'
        : `第 ${lifeIndex} 世开启（已重生 ${rebirths} 次）。轮回继续…`,
      '大约两周后，命运会安排一场相遇…',
    ])
  },

  continueGame: () => {
    void (async () => {
      const state = await loadGame()
      if (!state) {
        // 密封存档解密失败（常见于篡改）或损坏
        get().pushLogs([
          '读档失败：存档已加密，可能被篡改或已损坏。可清除后重新开始。',
        ])
        set({ hasSave: hasSave() })
        return
      }
      set({
        state,
        confirm: null,
        investResult: null,
        rechargeResult: null,
        eventResult: null,
        chatResult: null,
        actionResult: null,
        brideModal: null,
        hasSave: true,
      })
      get().pushLogs(['读档成功，继续追美之路。'])
    })()
  },

  pushLogs: (texts) => {
    set((s) => {
      let seq = s.logSeq
      const items = texts.map((text) => ({ id: ++seq, text }))
      return {
        logSeq: seq,
        logs: [...items, ...s.logs].slice(0, MAX_LOG),
      }
    })
  },

  applyResult: (result) => {
    if (!result.ok) {
      get().pushLogs([result.reason])
      return
    }
    let next = result.state
    // 结局写入轮回档案（每局只记一次）
    if (next.endingId && !next.stats.endingRecorded) {
      const lifeIndex = next.stats.lifeIndex ?? 1
      recordEnding(lifeIndex, next.endingId)
      next = {
        ...next,
        stats: { ...next.stats, endingRecorded: true },
      }
    }
    saveGame(next)
    set({
      state: next,
      confirm: null,
      investResult: result.investResult ?? null,
      eventResult: result.eventResult ?? get().eventResult,
      chatResult: result.chatResult ?? null,
      actionResult: result.actionResult ?? null,
    })
    // 事件结算时强制写入 eventResult（含清空 pending）
    if (result.eventResult) {
      set({ eventResult: result.eventResult })
    }
    if (result.toasts.length) get().pushLogs(result.toasts)
  },

  dismissInvestResult: () => set({ investResult: null }),
  dismissRechargeResult: () => set({ rechargeResult: null }),
  dismissEventResult: () => set({ eventResult: null }),
  dismissChatResult: () => set({ chatResult: null }),
  dismissActionResult: () => set({ actionResult: null }),

  doRecharge: () => {
    const { state } = get()
    if (!state) return
    if (state.phase === 'event') {
      get().pushLogs(['请先处理事件'])
      return
    }
    const result = tryRecharge(state)
    if (!result.ok) {
      get().pushLogs([result.reason])
      return
    }
    saveGame(result.state)
    set({
      state: result.state,
      rechargeResult: result.result,
    })
    get().pushLogs([
      result.result.success
        ? result.result.message
        : `充值失败：${result.result.message}`,
    ])
  },

  requestAction: (actionId, params = {}) => {
    const { state } = get()
    if (!state) return
    const gate = canPerform(state, actionId, params)
    if (!gate.ok) {
      get().pushLogs([gate.reason])
      return
    }
    if (actionId === 'shop') {
      get().applyResult(performAction(state, 'shop'))
      return
    }
    if (actionId === 'labor_torch') {
      get().applyResult(performAction(state, 'labor_torch'))
      return
    }
    if (actionId === 'world_cup_lottery') {
      get().applyResult(performAction(state, 'world_cup_lottery'))
      return
    }
    if (actionId === 'labor_repair_car') {
      get().applyResult(performAction(state, 'labor_repair_car'))
      return
    }
    if (actionId === 'deposit_bride') {
      set({ brideModal: 'deposit' })
      return
    }
    if (actionId === 'withdraw_bride') {
      set({ brideModal: 'withdraw' })
      return
    }
    if (isRisky(actionId, params)) {
      set({
        confirm: {
          actionId,
          params,
          preview: previewAction(state, actionId, params),
        },
      })
      return
    }
    get().applyResult(performAction(state, actionId, params))
  },

  confirmAction: () => {
    const { state, confirm } = get()
    if (!state || !confirm) return
    get().applyResult(performAction(state, confirm.actionId, confirm.params))
  },

  cancelConfirm: () => set({ confirm: null }),

  resolveEvent: (optionId) => {
    const { state } = get()
    if (!state) return
    const result = resolveEventOption(state, optionId)
    if (!result.ok) {
      get().pushLogs([result.reason])
      return
    }
    saveGame(result.state)
    set({
      state: result.state,
      confirm: null,
      eventResult: result.eventResult ?? null,
    })
    if (result.toasts.length) get().pushLogs(result.toasts)
  },

  openShop: () => get().requestAction('shop'),

  closeShopModal: () => {
    const { state } = get()
    if (!state) return
    const next = closeShop(state)
    saveGame(next)
    set({ state: next })
  },

  closeTorchPanel: () => {
    const { state } = get()
    if (!state) return
    const next = closeTorch(state)
    saveGame(next)
    set({ state: next })
  },

  closeTorchRepairPanel: () => {
    const { state } = get()
    if (!state) return
    const next = closeTorchRepair(state)
    saveGame(next)
    set({ state: next })
  },

  closeWorldCupPanel: () => {
    const { state } = get()
    if (!state) return
    const next = closeWorldCup(state)
    saveGame(next)
    set({ state: next })
  },

  answerWorldCup: (questionId, optionIndex) => {
    const { state } = get()
    if (!state) return false
    const result = answerWorldCupQuiz(state, questionId, optionIndex)
    if (!result.ok) {
      get().pushLogs([result.reason])
      return false
    }
    get().applyResult(result)
    return true
  },

  answerTorchRepair: (questionId, optionIndex) => {
    const { state } = get()
    if (!state) return false
    const result = answerTorchRepairQuiz(state, questionId, optionIndex)
    if (!result.ok) {
      get().pushLogs([result.reason])
      return false
    }
    get().applyResult(result)
    return true
  },

  purchase: (itemId) => {
    const { state } = get()
    if (!state) return
    get().applyResult(buyItem(state, itemId))
  },

  equip: (slot, itemId) => {
    const { state } = get()
    if (!state) return
    get().applyResult(equipOwned(state, itemId, slot))
  },

  openBride: (mode) => set({ brideModal: mode }),
  closeBride: () => set({ brideModal: null }),

  doBride: (amount) => {
    const { state, brideModal } = get()
    if (!state || !brideModal) return
    const actionId = brideModal === 'deposit' ? 'deposit_bride' : 'withdraw_bride'
    get().applyResult(performAction(state, actionId, { amount }))
    set({ brideModal: null })
  },

  setMobileTab: (t) => set({ mobileTab: t }),

  backToTitle: () => {
    set({
      state: null,
      confirm: null,
      investResult: null,
      rechargeResult: null,
      eventResult: null,
      chatResult: null,
      actionResult: null,
      brideModal: null,
      hasSave: hasSave(),
    })
  },

  gate: (actionId, params) => {
    const { state } = get()
    if (!state) return { ok: false, reason: '未开始' }
    return canPerform(state, actionId, params)
  },
}))

export function getEventDef(id: string | null) {
  if (!id) return null
  return EVENTS[id] ?? null
}
