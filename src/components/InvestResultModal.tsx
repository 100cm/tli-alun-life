import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

export function InvestResultModal() {
  const result = useGameStore((s) => s.investResult)
  const dismiss = useGameStore((s) => s.dismissInvestResult)
  if (!result) return null

  const isBust = result.kind === 'bust'
  const pct = Math.round(result.roi * 100)

  return (
    <div className="modal-backdrop modal-on-top" onClick={dismiss}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2 style={{ color: isBust ? 'var(--danger)' : 'var(--gold)' }}>
            {isBust ? '💸 理财结果：血本无归' : '📈 理财结果：有收益'}
          </h2>
          <p style={{ color: 'var(--text)', fontSize: '1.05rem', fontWeight: 600 }}>
            {result.label}
          </p>
          <div className="preview-grid" style={{ marginTop: 12 }}>
            <span>投入本金</span>
            <span>{formatMoney(result.principal)}</span>
            <span>收回金额</span>
            <span style={{ color: isBust ? 'var(--danger)' : 'var(--green)' }}>
              {formatMoney(result.back)}
            </span>
            <span>收益率</span>
            <span style={{ color: isBust ? 'var(--danger)' : 'var(--green)' }}>
              {isBust ? '-100%' : `+${pct}%`}
            </span>
            <span>净盈亏</span>
            <span
              style={{
                fontWeight: 700,
                fontSize: '1.15rem',
                color: result.net >= 0 ? 'var(--green)' : 'var(--danger)',
              }}
            >
              {result.net >= 0 ? '+' : ''}
              {formatMoney(result.net)}
            </span>
          </div>
          {isBust ? (
            <p style={{ color: 'var(--muted)' }}>
              市场闪崩，本金清零。时间照样过去了四周……
            </p>
          ) : (
            <p style={{ color: 'var(--muted)' }}>
              本金连同收益已打回账户。期望虽一般，但这次你吃到了红利。
            </p>
          )}
        </div>
        <div className="modal-actions">
          <button className="primary" onClick={dismiss}>
            知道了
          </button>
        </div>
      </div>
    </div>
  )
}
