import { useGameStore } from '../store/gameStore'
import { ActionDock } from './ActionDock'
import { AssetsPanel } from './AssetsPanel'
import { BrideFundModal } from './BrideFundModal'
import { ConfirmModal } from './ConfirmModal'
import { EndingScreen } from './EndingScreen'
import { EquipmentRail } from './EquipmentRail'
import { EventModal } from './EventModal'
import { ActionResultModal } from './ActionResultModal'
import { ChatResultModal } from './ChatResultModal'
import { EventResultModal } from './EventResultModal'
import { PortraitPanel } from './PortraitPanel'
import { InvestResultModal } from './InvestResultModal'
import { RechargeResultModal } from './RechargeResultModal'
import { ShopModal } from './ShopModal'
import { ToastStack } from './ToastStack'
import { TopBar } from './TopBar'
import { TorchModal } from './TorchModal'
import { TorchRepairModal } from './TorchRepairModal'
import { WorldCupModal } from './WorldCupModal'

export function GameLayout() {
  const state = useGameStore((s) => s.state)!
  const mobileTab = useGameStore((s) => s.mobileTab)
  const setMobileTab = useGameStore((s) => s.setMobileTab)

  if (state.phase === 'ending' || state.endingId) {
    return <EndingScreen />
  }

  return (
    <div className="game-shell">
      <TopBar />
      <div className="mobile-tabs">
        {(
          [
            ['hero', '人物'],
            ['actions', '行动'],
            ['equip', '装备'],
            ['assets', '资产'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={mobileTab === id ? 'active' : ''}
            onClick={() => setMobileTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="tab-content">
        {mobileTab === 'hero' && (
          <div className="tab-pane">
            <PortraitPanel />
          </div>
        )}
        {mobileTab === 'equip' && (
          <div className="tab-pane tab-pane-scroll">
            <EquipmentRail className="show-mobile" />
          </div>
        )}
        {mobileTab === 'assets' && (
          <div className="tab-pane tab-pane-scroll">
            <AssetsPanel className="show-mobile" />
          </div>
        )}
        {mobileTab === 'actions' && <ActionDock className="tab-pane-action" />}
      </div>
      <ToastStack />
      {/* 底层面板 */}
      <ShopModal />
      <TorchModal />
      <TorchRepairModal />
      <BrideFundModal />
      <WorldCupModal />
      {/* 顶层：确认 / 事件 / 结果（须盖住火炬等面板；结果在最上层） */}
      <ConfirmModal />
      <EventModal />
      <EventResultModal />
      <ChatResultModal />
      <InvestResultModal />
      <RechargeResultModal />
      <ActionResultModal />
    </div>
  )
}
