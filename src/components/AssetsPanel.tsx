import { ITEMS } from '../content/items'
import { BRIDE_TARGET } from '../game/constants'
import { formatMoney, weeklyLivingCost } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

export function AssetsPanel({ className = '' }: { className?: string }) {
  const state = useGameStore((s) => s.state)!
  const openBride = useGameStore((s) => s.openBride)
  const house = ITEMS[state.inventory.assets.house]
  const car = ITEMS[state.inventory.assets.car]
  const p = state.player
  const t = state.torch
  const bridePct = Math.min(100, Math.floor((p.bridePriceFund / BRIDE_TARGET) * 100))

  return (
    <aside className={`panel side-panel ${className}`}>
      <h3>资产 / 状态总览</h3>
      <div className="asset-list">
        <div className="slot-row">
          <span className="slot-name">现金</span>
          <span
            style={{
              color: p.money < 0 ? 'var(--danger)' : 'var(--gold)',
              fontWeight: 700,
            }}
          >
            {formatMoney(p.money)}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">彩礼</span>
          <span style={{ color: 'var(--gold)', fontWeight: 600 }}>
            {formatMoney(p.bridePriceFund)} / {formatMoney(BRIDE_TARGET)}（{bridePct}%）
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">房</span>
          <span>{house?.name ?? '—'}</span>
        </div>
        <div className="slot-row">
          <span className="slot-name">车</span>
          <span>{car?.name ?? '—'}</span>
        </div>
        <div className="slot-row">
          <span className="slot-name">生活费</span>
          <span>{formatMoney(weeklyLivingCost(state))}/周</span>
        </div>
        <div className="slot-row">
          <span className="slot-name">年龄</span>
          <span>
            {p.ageYears}岁 · 第{state.globalWeek}周
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">四维</span>
          <span>
            健{Math.round(p.health)} 精{Math.round(p.energy)}/{p.energyMax ?? 100} 心
            {Math.round(p.mood)} 感{p.affection}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">技能</span>
          <span>
            工{p.skillWork} 砖{p.skillLabor} 投{p.skillInvest} 社{p.skillSocial}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">火炬</span>
          <span>
            Lv{t?.charLevel ?? 1} · 战力{t?.gearPower ?? 0}
            {t?.boostCharges ? ` · 代练×${t.boostMul}剩${t.boostCharges}` : ''}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">状态</span>
          <span>
            {state.flags.isSick ? '生病 ' : ''}
            {state.flags.debtStress || p.money < 0 ? '负债 ' : ''}
            {state.flags.socialDignityLocked ? '体面锁 ' : ''}
            {state.xiaomei.knownPlayerSideHustle ? '兼职暴露 ' : ''}
            {state.flags.wasExposedTwice ? '二次翻车 ' : ''}
            {!state.flags.introDone ? '新手保护 ' : ''}
            {state.flags.metXiaomei ? '已遇小美' : '未遇小美'}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">轮回</span>
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
            第 {Math.max(1, state.stats.lifeIndex ?? 1)} 世
            {(state.stats.lifeIndex ?? 1) > 1
              ? ` · 已重生 ${(state.stats.lifeIndex ?? 1) - 1} 次`
              : ' · 首世'}
          </span>
        </div>
        <div className="slot-row">
          <span className="slot-name">战绩</span>
          <span>
            送礼{state.stats.giftCount} 兼职{state.stats.sideHustleCount} 赌
            {state.stats.gambleWins}/{state.stats.gambleLosses}
          </span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
        <button type="button" onClick={() => openBride('deposit')}>
          存入彩礼
        </button>
        <button type="button" onClick={() => openBride('withdraw')}>
          取出
        </button>
      </div>
      {state.flags.socialDignityLocked && (
        <p style={{ color: 'var(--danger)', fontSize: '0.82rem', marginTop: 10 }}>
          体面崩溃：约会/送礼已锁定，需有效体面≥25
        </p>
      )}
      {state.xiaomei.exposeCount > 0 && (
        <p style={{ color: 'var(--warn)', fontSize: '0.82rem' }}>
          暴露次数 {state.xiaomei.exposeCount}（影响求婚成功率）
        </p>
      )}
      {state.flags.isSick && (
        <p style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>
          生病中：必须医院就医，否则每周健康-20
        </p>
      )}
    </aside>
  )
}