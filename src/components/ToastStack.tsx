import { useGameStore } from '../store/gameStore'

export function ToastStack() {
  const logs = useGameStore((s) => s.logs)
  return (
    <div className="toast-stack" aria-live="polite">
      {logs.length === 0 ? (
        <div className="line">行动日志…</div>
      ) : (
        <div className="line" key={logs[0].id}>
          {logs[0].text}
        </div>
      )}
    </div>
  )
}
