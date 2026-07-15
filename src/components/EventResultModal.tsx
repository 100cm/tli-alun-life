import { ENDING_COPY } from '../game/constants'
import { useGameStore } from '../store/gameStore'

export function EventResultModal() {
  const result = useGameStore((s) => s.eventResult)
  const dismiss = useGameStore((s) => s.dismissEventResult)
  if (!result) return null

  const ending =
    result.endingId && ENDING_COPY[result.endingId]
      ? ENDING_COPY[result.endingId]
      : null

  return (
    <div className="modal-backdrop modal-on-top" onClick={dismiss}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2>事件结果</h2>
          <p className="event-result-title">{result.title}</p>
          <p className="event-result-choice">
            你的选择：<strong>{result.choiceLabel}</strong>
          </p>
          <div className="event-result-box">
            <div className="event-result-box-label">产生的后果</div>
            <ul className="event-result-list">
              {result.consequences.map((line) => (
                <li
                  key={line}
                  className={
                    line.includes('+')
                      ? 'pos'
                      : line.includes('-') || line.includes('生病') || line.includes('下降')
                        ? 'neg'
                        : ''
                  }
                >
                  {line}
                </li>
              ))}
            </ul>
          </div>
          {ending && (
            <p style={{ color: 'var(--warn)', marginTop: 10 }}>
              触发结局：{ending.title}
            </p>
          )}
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
