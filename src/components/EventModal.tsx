import { eventBackground } from '../content/assets'
import { describeEffects } from '../game/engine'
import { getEventDef, useGameStore } from '../store/gameStore'

export function EventModal() {
  const state = useGameStore((s) => s.state)
  const resolveEvent = useGameStore((s) => s.resolveEvent)
  // 有待处理事件结果时，先别叠事件选择框
  const eventResult = useGameStore((s) => s.eventResult)
  if (eventResult) return null
  if (!state || state.phase !== 'event' || !state.pendingEventId) return null
  const def = getEventDef(state.pendingEventId)
  if (!def) return null
  const bg = eventBackground(state.pendingEventId)

  return (
    <div className="modal-backdrop modal-on-top">
      <div className="modal event-modal">
        {bg && (
          <div
            className="event-bg"
            style={{ backgroundImage: `url(${bg})` }}
            aria-hidden
          />
        )}
        <div className="modal-body event-body">
          <h2>{def.title}</h2>
          <p style={{ color: 'var(--text)', lineHeight: 1.6 }}>{def.body}</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            请选择一项（下方预览大致后果）
          </p>
        </div>
        <div
          className="modal-actions"
          style={{ flexDirection: 'column', alignItems: 'stretch' }}
        >
          {def.options.map((o) => {
            const preview = describeEffects(o.effects).slice(0, 3).join(' · ')
            return (
              <button
                key={o.id}
                className="primary"
                type="button"
                onClick={() => resolveEvent(o.id)}
                style={{ textAlign: 'left', padding: '0.65rem 0.85rem' }}
              >
                <span>{o.label}</span>
                {preview && <span className="event-option-preview">{preview}</span>}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
