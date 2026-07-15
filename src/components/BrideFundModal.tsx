import { useState } from 'react'
import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

export function BrideFundModal() {
  const mode = useGameStore((s) => s.brideModal)
  const state = useGameStore((s) => s.state)
  const closeBride = useGameStore((s) => s.closeBride)
  const doBride = useGameStore((s) => s.doBride)
  const [custom, setCustom] = useState('')
  if (!mode || !state) return null

  const max =
    mode === 'deposit' ? state.player.money : state.player.bridePriceFund
  const presets = [10000, 50000, 100000, max].filter((v, i, a) => v > 0 && a.indexOf(v) === i)

  return (
    <div className="modal-backdrop" onClick={closeBride}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2>{mode === 'deposit' ? '存入彩礼池' : '取出彩礼'}</h2>
          <p>
            可用 {formatMoney(max)} · 当前池{' '}
            {formatMoney(state.player.bridePriceFund)}
          </p>
          <div className="invest-row">
            {presets.map((v) => (
              <button key={v} disabled={v > max} onClick={() => doBride(v)}>
                {v === max ? '全部' : formatMoney(v)}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
            <input
              type="number"
              min={1}
              max={max}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="自定义金额"
              style={{
                flex: 1,
                background: '#0c121a',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                borderRadius: 10,
                padding: '0.5rem 0.7rem',
              }}
            />
            <button
              className="primary"
              onClick={() => {
                const n = Math.floor(Number(custom))
                if (n > 0 && n <= max) doBride(n)
              }}
            >
              确认
            </button>
          </div>
        </div>
        <div className="modal-actions">
          <button className="ghost" onClick={closeBride}>
            取消
          </button>
        </div>
      </div>
    </div>
  )
}
