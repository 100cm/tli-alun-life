import { RECHARGE_MAX } from '../content/recharge'
import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

export function RechargeResultModal() {
  const result = useGameStore((s) => s.rechargeResult)
  const dismiss = useGameStore((s) => s.dismissRechargeResult)
  if (!result) return null

  return (
    <div className="modal-backdrop modal-on-top" onClick={dismiss}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2 style={{ color: result.success ? 'var(--gold)' : 'var(--danger)' }}>
            {result.success ? '💰 充值成功' : '💀 充值失败'}
          </h2>
          {result.success ? (
            <p style={{ color: 'var(--text)', fontSize: '1.05rem', fontWeight: 600 }}>
              {result.message}
            </p>
          ) : (
            <>
              <p style={{ color: 'var(--muted)', marginBottom: 6 }}>伦哥哥说：</p>
              <p
                style={{
                  color: 'var(--text)',
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  lineHeight: 1.5,
                  background: 'rgba(255,107,107,0.1)',
                  border: '1px solid rgba(255,107,107,0.35)',
                  borderRadius: 12,
                  padding: '0.75rem 0.9rem',
                }}
              >
                「{result.message}」
              </p>
            </>
          )}
          <div className="preview-grid" style={{ marginTop: 12 }}>
            <span>金钱变化</span>
            <span style={{ color: result.success ? 'var(--green)' : 'var(--muted)' }}>
              {result.moneyDelta > 0 ? `+${formatMoney(result.moneyDelta)}` : '±¥0'}
            </span>
            <span>剩余次数</span>
            <span>
              {result.remaining} / {RECHARGE_MAX}
            </span>
          </div>
        </div>
        <div className="modal-actions">
          <button className="primary" type="button" onClick={dismiss}>
            知道了
          </button>
        </div>
      </div>
    </div>
  )
}
