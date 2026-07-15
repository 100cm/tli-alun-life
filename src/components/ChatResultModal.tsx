import { useGameStore } from '../store/gameStore'

const KIND_META: Record<
  string,
  { emoji: string; label: string; color: string }
> = {
  great: { emoji: '💖', label: '聊嗨了', color: 'var(--pink)' },
  good: { emoji: '💬', label: '聊得不错', color: 'var(--green)' },
  flat: { emoji: '😐', label: '平平无奇', color: 'var(--muted)' },
  awkward: { emoji: '😶', label: '有点尴尬', color: 'var(--warn)' },
  brag_fail: { emoji: '🤡', label: '吹牛翻车', color: 'var(--danger)' },
}

export function ChatResultModal() {
  const result = useGameStore((s) => s.chatResult)
  const dismiss = useGameStore((s) => s.dismissChatResult)
  if (!result) return null

  const meta = KIND_META[result.kind] ?? KIND_META.flat
  const affColor =
    result.affDelta > 0
      ? 'var(--green)'
      : result.affDelta < 0
        ? 'var(--danger)'
        : 'var(--muted)'

  return (
    <div className="modal-backdrop modal-on-top" onClick={dismiss}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2 style={{ color: meta.color }}>
            {meta.emoji} 微信 · {meta.label}
          </h2>
          <p
            style={{
              color: 'var(--text)',
              fontSize: '0.95rem',
              fontWeight: 600,
              lineHeight: 1.55,
              margin: '0.35rem 0 0.75rem',
            }}
          >
            {result.story}
          </p>
          <div
            className="chat-result-box"
            style={{
              background: 'rgba(0,0,0,0.28)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '10px 12px',
            }}
          >
            <div className="preview-grid" style={{ margin: 0 }}>
              <span>好感</span>
              <span style={{ fontWeight: 700, color: affColor }}>
                {result.affDelta > 0 ? '+' : ''}
                {result.affDelta}
              </span>
              <span>心情</span>
              <span style={{ fontWeight: 700, color: 'var(--gold)' }}>
                +{result.moodDelta}
              </span>
              <span>本周剩余</span>
              <span>
                {result.leftThisWeek} / {result.maxPerWeek} 次
              </span>
            </div>
          </div>
          {result.title && result.title !== meta.label && (
            <p style={{ color: 'var(--muted)', fontSize: '0.8rem', marginTop: 10 }}>
              {result.title}
            </p>
          )}
        </div>
        <div className="modal-actions">
          <button className="primary" onClick={dismiss}>
            收起手机
          </button>
        </div>
      </div>
    </div>
  )
}
