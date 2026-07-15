import { useState, type CSSProperties } from 'react'
import {
  TORCH_REPAIR_REWARD,
  TORCHLIGHT_QUESTIONS,
  pickTorchQuestion,
  type TorchQuizQuestion,
} from '../content/torchlightQuiz'
import { REPAIR_PER_WEEK, TORCH_MIN_MOOD } from '../game/constants'
import { weeklyRemaining } from '../game/engine'
import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

type RoundResult = {
  correct: boolean
  picked: number
  question: TorchQuizQuestion
}

export function TorchRepairModal() {
  const state = useGameStore((s) => s.state)
  const closeTorchRepairPanel = useGameStore((s) => s.closeTorchRepairPanel)
  const answerTorchRepair = useGameStore((s) => s.answerTorchRepair)
  const [question, setQuestion] = useState<TorchQuizQuestion>(() =>
    pickTorchQuestion(),
  )
  const [result, setResult] = useState<RoundResult | null>(null)
  const [recentIds, setRecentIds] = useState<number[]>([])

  if (!state || state.phase !== 'torch_repair') return null

  const week = weeklyRemaining(state, 'repair')
  const moodOk = state.player.mood >= TORCH_MIN_MOOD
  const canPlay = week.left > 0 && moodOk

  const nextQuestion = () => {
    const next = pickTorchQuestion(recentIds)
    setRecentIds((ids) => [...ids.slice(-30), next.id])
    setQuestion(next)
    setResult(null)
  }

  const onPick = (idx: number) => {
    if (result) return
    if (!canPlay) return
    const ok = answerTorchRepair(question.id, idx)
    if (!ok) return
    setResult({
      correct: idx === question.answer,
      picked: idx,
      question,
    })
  }

  return (
    <div className="modal-backdrop" onClick={closeTorchRepairPanel}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
        <h2>🔧 帮人修车</h2>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>
          用《火炬之光：无限》知识帮别人修车 · 题库{' '}
          {TORCHLIGHT_QUESTIONS.length} 题 · 修好一单固定{' '}
          <span style={{ color: 'var(--green)' }}>
            +{formatMoney(TORCH_REPAIR_REWARD)}
          </span>
          {' · '}
          答错不扣钱 · 本周剩余{' '}
          <span style={{ color: week.left > 0 ? 'var(--accent)' : 'var(--danger)' }}>
            {week.left}/{week.max}
          </span>
          {' · '}
          现金 {formatMoney(state.player.money)}
        </p>

        {!moodOk && (
          <p style={{ color: 'var(--danger)' }}>
            心情≥{TORCH_MIN_MOOD} 才能修车。
          </p>
        )}
        {moodOk && week.left <= 0 && (
          <p style={{ color: 'var(--danger)' }}>
            本周修车已达上限（{REPAIR_PER_WEEK} 次），过周后再来。
          </p>
        )}

        <div
          style={{
            background: 'rgba(0,0,0,0.25)',
            borderRadius: 12,
            padding: '1rem',
            marginBottom: 12,
          }}
        >
          <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 6 }}>
            客户工单 #{question.id}
          </div>
          <div style={{ fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.5 }}>
            {question.question}
          </div>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          {question.options.map((opt, idx) => {
            let extra: CSSProperties = {}
            if (result) {
              if (idx === result.question.answer) {
                extra = {
                  borderColor: 'var(--green)',
                  background: 'rgba(62, 207, 142, 0.15)',
                }
              } else if (idx === result.picked && !result.correct) {
                extra = {
                  borderColor: 'var(--danger)',
                  background: 'rgba(255, 107, 107, 0.12)',
                }
              }
            }
            return (
              <button
                key={idx}
                disabled={!!result || !canPlay}
                onClick={() => onPick(idx)}
                style={{ textAlign: 'left', padding: '0.75rem 1rem', ...extra }}
              >
                <span style={{ color: 'var(--muted)', marginRight: 8 }}>
                  {String.fromCharCode(65 + idx)}.
                </span>
                {opt}
              </button>
            )
          })}
        </div>

        {result && (
          <div
            style={{
              marginTop: 14,
              padding: '0.85rem 1rem',
              borderRadius: 12,
              background: result.correct
                ? 'rgba(62, 207, 142, 0.12)'
                : 'rgba(255, 107, 107, 0.12)',
              border: `1px solid ${result.correct ? 'var(--green)' : 'var(--danger)'}`,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              {result.correct ? '✅ 帮人修好了' : '❌ 没修好'}
            </div>
            <div style={{ marginTop: 4 }}>
              {result.correct ? (
                <>
                  客户付了工钱{' '}
                  <strong style={{ color: 'var(--green)' }}>
                    +{formatMoney(TORCH_REPAIR_REWARD)}
                  </strong>
                </>
              ) : (
                <>
                  正确答案：
                  <strong>{result.question.options[result.question.answer]}</strong>
                  {' · '}
                  白干一单，不扣钱
                </>
              )}
            </div>
          </div>
        )}
        </div>

        <div className="modal-actions">
          {result ? (
            <>
              <button
                className="primary"
                disabled={!canPlay}
                onClick={nextQuestion}
                title={
                  !moodOk
                    ? '心情不足'
                    : week.left <= 0
                      ? '本周次数已满'
                      : '再帮一单'
                }
              >
                {week.left <= 0 ? '本周已满' : '再帮一单'}
              </button>
              <button className="ghost" onClick={closeTorchRepairPanel}>
                回工位
              </button>
            </>
          ) : (
            <button className="ghost" onClick={closeTorchRepairPanel}>
              回工位
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
