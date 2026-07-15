import { CONFIRM_HINTS } from '../content/copy'
import { useGameStore } from '../store/gameStore'

export function ConfirmModal() {
  const confirm = useGameStore((s) => s.confirm)
  const confirmAction = useGameStore((s) => s.confirmAction)
  const cancelConfirm = useGameStore((s) => s.cancelConfirm)
  if (!confirm) return null
  const p = confirm.preview
  const hint = CONFIRM_HINTS[confirm.actionId]

  return (
    <div className="modal-backdrop modal-on-top" onClick={cancelConfirm}>
      <div className="modal modal-compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
          <h2>确认：{p.name}</h2>
          {hint && <p>{hint}</p>}
          <div className="preview-grid">
            {p.moneyDelta && (
              <>
                <span>金钱</span>
                <span>{p.moneyDelta}</span>
              </>
            )}
            {p.healthDelta && (
              <>
                <span>健康</span>
                <span>{p.healthDelta}</span>
              </>
            )}
            {p.energyDelta && (
              <>
                <span>精力</span>
                <span>{p.energyDelta}</span>
              </>
            )}
            {p.dignityDelta && (
              <>
                <span>体面</span>
                <span>{p.dignityDelta}</span>
              </>
            )}
            <span>时间</span>
            <span>
              {p.weeksNormal} 周
              {p.weeksBurn > 0 ? ` + 折寿 ${p.weeksBurn} 周` : ''}
            </span>
            {p.exposeChance && (
              <>
                <span>暴露概率</span>
                <span style={{ color: 'var(--warn)' }}>{p.exposeChance}</span>
              </>
            )}
            {p.proposeRate && (
              <>
                <span>预估成功率</span>
                <span style={{ color: 'var(--pink)' }}>{p.proposeRate}</span>
              </>
            )}
          </div>
          {p.notes.map((n) => (
            <p key={n}>· {n}</p>
          ))}
        </div>
        <div className="modal-actions">
          <button className="ghost" onClick={cancelConfirm}>
            取消
          </button>
          <button className="danger" onClick={confirmAction}>
            确认执行
          </button>
        </div>
      </div>
    </div>
  )
}
