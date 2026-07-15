import { useGameStore } from '../store/gameStore'

const KIND_STYLE: Record<
  string,
  { emoji: string; color: string; label: string }
> = {
  gain: { emoji: '💰', color: 'var(--green)', label: '收获' },
  loss: { emoji: '📉', color: 'var(--danger)', label: '损耗' },
  mixed: { emoji: '⚖️', color: 'var(--warn)', label: '有得有失' },
  neutral: { emoji: '📋', color: 'var(--accent)', label: '结算' },
}

function toneColor(tone?: string) {
  if (tone === 'good') return 'var(--green)'
  if (tone === 'bad') return 'var(--danger)'
  if (tone === 'gold') return 'var(--gold)'
  return 'var(--text)'
}

export function ActionResultModal() {
  const result = useGameStore((s) => s.actionResult)
  const dismiss = useGameStore((s) => s.dismissActionResult)
  if (!result) return null

  const meta = KIND_STYLE[result.kind] ?? KIND_STYLE.neutral

  return (
    <div className="modal-backdrop modal-on-top" onClick={dismiss}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2 style={{ color: meta.color, marginBottom: 4 }}>
            {meta.emoji} {result.title}
          </h2>
          <p
            style={{
              color: 'var(--text)',
              fontWeight: 600,
              lineHeight: 1.5,
              margin: '0.25rem 0 0.85rem',
            }}
          >
            {result.summary}
          </p>
          <div
            style={{
              background: 'rgba(0,0,0,0.28)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '10px 12px',
            }}
          >
            <div className="preview-grid" style={{ margin: 0 }}>
              {result.rows.map((row) => (
                <div key={row.label + row.value} style={{ display: 'contents' }}>
                  <span style={{ color: 'var(--muted)' }}>{row.label}</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: toneColor(row.tone),
                      wordBreak: 'break-all',
                    }}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          {result.tips && result.tips.length > 0 && (
            <ul
              style={{
                margin: '10px 0 0',
                paddingLeft: '1.1rem',
                color: 'var(--muted)',
                fontSize: '0.82rem',
                lineHeight: 1.45,
              }}
            >
              {result.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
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
