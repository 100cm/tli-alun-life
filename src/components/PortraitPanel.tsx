import { alunPortrait, xiaomeiPortrait } from '../content/assets'
import { STAGE_LABEL, BRIDE_TARGET } from '../game/constants'
import { canPropose } from '../game/engine'
import { effectiveCharm, effectiveDignity, formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

function Bar({
  label,
  value,
  kind,
  max = 100,
}: {
  label: string
  value: number
  kind: string
  max?: number
}) {
  const cap = Math.max(1, max)
  const pct = Math.max(0, Math.min(100, (value / cap) * 100))
  return (
    <div className="bar-row">
      <span className="label">{label}</span>
      <div className="bar-track">
        <div className={`bar-fill ${kind}`} style={{ width: `${pct}%` }} />
      </div>
      <span>
        {kind === 'energy'
          ? `${Math.round(value)}/${Math.round(cap)}`
          : Math.round(value)}
      </span>
    </div>
  )
}

export function PortraitPanel() {
  const state = useGameStore((s) => s.state)!
  const p = state.player
  const low = p.health < 20
  const happy = p.mood >= 70 && p.health >= 50
  const sick = !!state.flags.isSick
  const proposeOk = canPropose(state).ok
  const charm = effectiveCharm(state)
  const dig = effectiveDignity(state)
  const alunSrc = alunPortrait({
    health: p.health,
    mood: p.mood,
    isSick: sick,
  })
  const xiaomeiSrc = state.flags.metXiaomei
    ? xiaomeiPortrait({
        affection: p.affection,
        stage: state.xiaomei.stage,
        wasExposed: state.flags.wasExposed,
      })
    : null

  return (
    <section className="panel center-stage">
      <div
        className={`portrait art ${low || sick ? 'low-health' : ''} ${happy && !sick ? 'happy' : ''}`}
      >
        <img src={alunSrc} alt={p.name} className="portrait-art" draggable={false} />
      </div>
      <div className="hero-name">{p.name}</div>
      {state.flags.metXiaomei ? (
        <div className="xiaomei-row">
          <img
            src={xiaomeiSrc!}
            alt="小美"
            className="xiaomei-thumb"
            draggable={false}
          />
          <div className="xiaomei-chip">
            小美 · {STAGE_LABEL[state.xiaomei.stage]}
          </div>
        </div>
      ) : (
        <div
          className="xiaomei-chip"
          style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}
        >
          小美 · 未相遇
        </div>
      )}
      {sick && (
        <div className="health-warn">生病中！去医院，否则每周健康-20</div>
      )}
      {proposeOk && <div className="propose-banner">可以求婚了</div>}
      {low && !sick && <div className="health-warn">健康过低！快休息/就医</div>}
      <div className="stat-bars">
        <Bar label="健康" value={p.health} kind="health" />
        <Bar
          label="精力"
          value={p.energy}
          kind="energy"
          max={p.energyMax ?? 100}
        />
        <Bar label="心情" value={p.mood} kind="mood" />
        <Bar label="好感" value={p.affection} kind="affection" />
      </div>
      <div className="eff-stats">
        <span>
          魅力 <b>{charm}</b>
          <i className="eff-sub">基{p.charm}</i>
        </span>
        <span>
          体面 <b>{dig}</b>
          <i className="eff-sub">基{p.dignity}</i>
        </span>
      </div>
      <div className="info-grid">
        <div>
          现金{' '}
          <b style={{ color: p.money < 0 ? 'var(--danger)' : undefined }}>
            {formatMoney(p.money)}
          </b>
        </div>
        <div>
          彩礼 <b>{p.bridePriceFund.toLocaleString('zh-CN')}</b>
        </div>
        <div>
          年龄 <b>
            {p.ageYears}岁
          </b>
        </div>
        <div>
          周数 <b>{state.globalWeek}</b>
        </div>
      </div>
      <div className="goal-line">
        目标：彩礼 {BRIDE_TARGET.toLocaleString('zh-CN')} + 好感 100 · 30 岁前
      </div>
    </section>
  )
}
