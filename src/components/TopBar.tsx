import { RECHARGE_MAX } from '../content/recharge'
import { BRIDE_TARGET, TORCH_CHAR_LEVEL_CAP } from '../game/constants'
import { formatMoney } from '../game/formulas'
import { saveGame } from '../game/save'
import { useGameStore } from '../store/gameStore'

export function TopBar() {
  const state = useGameStore((s) => s.state)!
  const backToTitle = useGameStore((s) => s.backToTitle)
  const pushLogs = useGameStore((s) => s.pushLogs)
  const doRecharge = useGameStore((s) => s.doRecharge)

  const onSave = () => {
    saveGame(state)
    pushLogs(['已手动存档'])
  }

  const p = state.player
  const torch = state.torch
  const used = state.stats.rechargeCount ?? 0
  const left = Math.max(0, RECHARGE_MAX - used)
  const rechargeDisabled =
    left <= 0 || state.phase === 'event' || state.phase === 'ending'
  const bridePct = Math.min(100, Math.floor((p.bridePriceFund / BRIDE_TARGET) * 100))
  const eMax = p.energyMax ?? 100

  return (
    <header className="topbar">
      <div className="topbar-row1">
        <div className="brand">
          <span className="brand-name">伦哥哥</span>
          <span className="brand-age">
            {p.ageYears}岁 · 第{state.globalWeek}周
          </span>
          {state.flags.isSick && <span className="brand-sick">生病</span>}
        </div>
        <div className="topbar-actions">
          <button
            className="recharge-btn"
            type="button"
            disabled={rechargeDisabled}
            title={
              left <= 0
                ? '本局充值次数已用完'
                : `10%成功+¥1000 · 90%失败被羞辱 · 剩${left}次`
            }
            onClick={doRecharge}
          >
            充值{left > 0 ? left : '满'}
          </button>
          <button className="ghost" type="button" onClick={onSave}>
            存档
          </button>
          <button className="ghost" type="button" onClick={backToTitle}>
            菜单
          </button>
        </div>
      </div>

      <div className="topbar-money">
        <div className={`money-block${p.money < 0 ? ' debt' : ''}`}>
          <span className="money-label">{p.money < 0 ? '现金（负债）' : '现金'}</span>
          <strong className={`money-value${p.money < 0 ? ' debt' : ''}`}>
            {formatMoney(p.money)}
          </strong>
        </div>
        <div className="money-block bride">
          <span className="money-label">
            彩礼 {bridePct}%
          </span>
          <strong className="money-value">
            {formatMoney(p.bridePriceFund)}
            <span className="money-sub"> / {formatMoney(BRIDE_TARGET)}</span>
          </strong>
          <div className="bride-track" aria-hidden>
            <div className="bride-fill" style={{ width: `${bridePct}%` }} />
          </div>
        </div>
      </div>

      <div className="topbar-stats">
        <div className="stat-chip aff">
          <span className="stat-k">好感</span>
          <span className="stat-v">{p.affection}</span>
        </div>
        <div className="stat-chip">
          <span className="stat-k">健康</span>
          <span className="stat-v">{Math.round(p.health)}</span>
        </div>
        <div className="stat-chip">
          <span className="stat-k">精力</span>
          <span className="stat-v">
            {Math.round(p.energy)}/{eMax}
          </span>
        </div>
        <div className="stat-chip">
          <span className="stat-k">心情</span>
          <span className="stat-v">{Math.round(p.mood)}</span>
        </div>
        <div className="stat-chip">
          <span className="stat-k">技能</span>
          <span className="stat-v">
            工{p.skillWork} 砖{p.skillLabor} 投{p.skillInvest} 社{p.skillSocial}
          </span>
        </div>
        <div className="stat-chip">
          <span className="stat-k">火炬</span>
          <span className="stat-v">
            Lv{torch?.charLevel ?? 1}
            {torch && torch.charLevel >= TORCH_CHAR_LEVEL_CAP ? '满' : ''} · 战
            {torch?.gearPower ?? 0}
          </span>
        </div>
      </div>
    </header>
  )
}
