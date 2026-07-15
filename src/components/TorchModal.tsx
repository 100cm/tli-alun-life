import { ACTION_NAMES } from '../content/copy'
import {
  GAMBLE_COOLDOWN_WEEKS,
  GAMBLE_PER_WEEK,
  REPAIR_PER_WEEK,
  TORCH_CHAR_LEVEL_CAP,
  TORCH_MIN_MOOD,
} from '../game/constants'
import { weeklyRemaining } from '../game/engine'
import {
  FARM_INVEST,
  GAMBLE_STAKES,
  GAMBLE_WIN_CAP,
  HIRE_TIERS,
  formatMoney,
  moodIncomeMul,
  torchPayMul,
  torchXpToNext,
} from '../game/formulas'
import { useGameStore } from '../store/gameStore'
import type { HireTier } from '../types'

export function TorchModal() {
  const state = useGameStore((s) => s.state)
  const closeTorchPanel = useGameStore((s) => s.closeTorchPanel)
  const requestAction = useGameStore((s) => s.requestAction)
  const gate = useGameStore((s) => s.gate)

  if (!state || state.phase !== 'torch') return null

  const t = state.torch
  const mul = torchPayMul(state)
  const moodMul = moodIncomeMul(state.player.mood)
  const trainCost = 800 + t.charLevel * 400
  const moodLow = state.player.mood < TORCH_MIN_MOOD

  const grindGate = gate('labor_grind_week')
  const repairGate = gate('labor_repair_car')
  const farmGate = gate('labor_farm_gear')
  const trainGate = gate('labor_train_char')
  const gambleGate = gate('labor_gamble_card', { gambleStake: 3000 })
  const repairWeek = weeklyRemaining(state, 'repair')
  const gambleWeek = weeklyRemaining(state, 'gamble')
  const gambleCdAt = state.cooldowns.labor_gamble_card
  const gambleOnCd =
    gambleCdAt != null && state.globalWeek < gambleCdAt
  const gambleCdLeft = gambleOnCd
    ? gambleCdAt - state.globalWeek
    : 0

  return (
    <div className="modal-backdrop" onClick={closeTorchPanel}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
        <h2>🔥 火炬搬砖</h2>
        <p style={{ color: 'var(--text)' }}>
          不是一键打印钞票。可修车答题、怒肝保底、练号挖装、赌欧气。
        </p>
        {moodLow && (
          <p style={{ color: 'var(--danger)', fontWeight: 600 }}>
            心情过低（&lt;{TORCH_MIN_MOOD}），无法搬砖。先聊天或买解压道具。
          </p>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 8,
            margin: '12px 0',
            background: 'rgba(0,0,0,0.25)',
            borderRadius: 12,
            padding: 12,
          }}
        >
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>游戏角色</div>
            <div style={{ fontWeight: 700 }}>
              Lv.{t.charLevel}/{TORCH_CHAR_LEVEL_CAP}{' '}
              <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 12 }}>
                {t.charLevel >= TORCH_CHAR_LEVEL_CAP
                  ? '已满级'
                  : `${t.charXp}/${torchXpToNext(t.charLevel)} XP`}
              </span>
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>装备战力</div>
            <div style={{ fontWeight: 700, color: 'var(--accent)' }}>{t.gearPower}</div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>心情乘区</div>
            <div
              style={{
                fontWeight: 700,
                color: moodMul < 1 ? 'var(--warn)' : 'var(--green)',
              }}
            >
              ×{moodMul.toFixed(2)}（心情{Math.round(state.player.mood)}）
            </div>
          </div>
          <div>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>当前收益乘区</div>
            <div style={{ fontWeight: 700, color: 'var(--gold)' }}>×{mul.toFixed(2)}</div>
          </div>
        </div>

        <div className="shop-grid">
          {/* 帮人修车：火炬知识题 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_repair_car}</strong>
            <span className="price">
              修好 +¥300 · 本周 {repairWeek.left}/{REPAIR_PER_WEEK}
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              答对火炬题即完工，固定赚 300；答错不扣钱。每周最多 {REPAIR_PER_WEEK} 次。
            </span>
            <button
              className="primary"
              disabled={!repairGate.ok}
              title={repairGate.ok ? '帮人修车' : repairGate.reason}
              onClick={() => requestAction('labor_repair_car')}
            >
              {repairGate.ok
                ? `帮人修车（剩${repairWeek.left}）`
                : repairGate.reason}
            </button>
          </div>

          {/* 怒肝：基础3000×乘区 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_grind_week}</strong>
            <span className="price">
              +{formatMoney(Math.floor(3000 * mul))} / 1 周
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              基础 ¥3,000 × 当前乘区 {mul.toFixed(2)}。练号、挖装、代练都会提高。
            </span>
            <button
              className="primary"
              disabled={!grindGate.ok}
              title={grindGate.ok ? '怒肝一周' : grindGate.reason}
              onClick={() => requestAction('labor_grind_week')}
            >
              {grindGate.ok ? '开始怒肝' : grindGate.reason}
            </button>
          </div>

          {/* 挖装备 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_farm_gear}</strong>
            <span className="price">投资 {formatMoney(FARM_INVEST)}</span>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              高收益高风险。2 周肝装 + 可能折寿。战力越高卖得越贵。
            </span>
            <button
              className="danger"
              disabled={!farmGate.ok}
              title={farmGate.ok ? '挖装备' : farmGate.reason}
              onClick={() => requestAction('labor_farm_gear')}
            >
              {farmGate.ok ? '开挖' : farmGate.reason}
            </button>
          </div>

          {/* 代练 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_hire_boost}</strong>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              投资召唤代练，短时抬高挖装/赌卡收益（伤体面）。
            </span>
            <div className="stake-grid">
              {(Object.keys(HIRE_TIERS) as HireTier[]).map((tier) => {
                const def = HIRE_TIERS[tier]
                const g = gate('labor_hire_boost', { hireTier: tier })
                const short =
                  tier === 'cheap' ? '临时' : tier === 'mid' ? '精英' : '顶级'
                return (
                  <button
                    key={tier}
                    type="button"
                    className="stake-btn"
                    disabled={!g.ok}
                    title={g.ok ? `${def.label} ${formatMoney(def.cost)}` : g.reason}
                    onClick={() =>
                      requestAction('labor_hire_boost', { hireTier: tier })
                    }
                  >
                    {short}
                    <span className="sub">
                      {def.cost >= 10000
                        ? `${def.cost / 10000}万`
                        : `${def.cost / 1000}k`}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 练号：有等级上限 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_train_char}</strong>
            <span className="price">
              {t.charLevel >= TORCH_CHAR_LEVEL_CAP
                ? `满级 Lv.${TORCH_CHAR_LEVEL_CAP}`
                : `${formatMoney(trainCost)} / 1 周 · Lv.${t.charLevel}/${TORCH_CHAR_LEVEL_CAP}`}
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              角色越强，挖装与赌卡期望越高。上限 Lv.{TORCH_CHAR_LEVEL_CAP}。
            </span>
            <button
              className="primary"
              disabled={!trainGate.ok}
              title={trainGate.ok ? '提升角色' : trainGate.reason}
              onClick={() => requestAction('labor_train_char')}
            >
              {trainGate.ok
                ? '肝角色'
                : trainGate.reason.includes('满级')
                  ? `已满级 Lv.${TORCH_CHAR_LEVEL_CAP}`
                  : trainGate.reason}
            </button>
          </div>

          {/* 赌卡：每周限次 + 冷却，防打工刷钱 */}
          <div className="shop-card">
            <strong>{ACTION_NAMES.labor_gamble_card}</strong>
            <span className="price" style={{ color: 'var(--danger)' }}>
              十赌九输 · 本周 {gambleWeek.left}/{GAMBLE_PER_WEEK}
              {gambleOnCd ? ` · 冷却${gambleCdLeft}周` : ''}
            </span>
            <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
              10% 赢（最多 {formatMoney(GAMBLE_WIN_CAP)}）· 每周 {GAMBLE_PER_WEEK}{' '}
              次 · 结束后冷却 {GAMBLE_COOLDOWN_WEEKS} 周，不能打工赌卡连刷。
            </span>
            {!gambleGate.ok && (
              <span style={{ color: 'var(--danger)', fontSize: '0.75rem' }}>
                {gambleGate.reason}
              </span>
            )}
            <div className="stake-grid">
              {GAMBLE_STAKES.map((stake) => {
                const g = gate('labor_gamble_card', { gambleStake: stake })
                const short =
                  stake >= 10000
                    ? `押${stake / 10000}万`
                    : `押${stake / 1000}k`
                return (
                  <button
                    key={stake}
                    type="button"
                    className="danger stake-btn"
                    disabled={!g.ok}
                    title={
                      g.ok ? `押注 ${formatMoney(stake)}` : g.reason
                    }
                    onClick={() =>
                      requestAction('labor_gamble_card', { gambleStake: stake })
                    }
                  >
                    <span>{short}</span>
                    {!g.ok && (
                      <span style={{ fontSize: '0.65rem', opacity: 0.85 }}>
                        {g.reason.includes('冷却')
                          ? '冷却中'
                          : g.reason.includes('上限')
                            ? '本周满'
                            : '不可用'}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
          小提示：先「提升游戏角色」再挖装更稳；代练别连着赌卡上头。
        </p>
        </div>

        <div className="modal-actions">
          <button className="primary" onClick={closeTorchPanel}>
            下机回现实
          </button>
        </div>
      </div>
    </div>
  )
}
