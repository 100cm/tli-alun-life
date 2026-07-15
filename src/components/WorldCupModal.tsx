import { useState, type CSSProperties } from 'react'
import {
  WORLD_CUP_PENALTY,
  WORLD_CUP_QUESTIONS,
  WORLD_CUP_REWARD,
  pickRandomQuestion,
  type QuizQuestion,
} from '../content/worldCupQuiz'
import { QUIZ_PER_WEEK } from '../game/constants'
import { weeklyRemaining } from '../game/engine'
import { formatMoney } from '../game/formulas'
import { useGameStore } from '../store/gameStore'

type RoundResult = {
  correct: boolean
  picked: number
  question: QuizQuestion
  delta: number
}

export function WorldCupModal() {
  const state = useGameStore((s) => s.state)
  const closeWorldCupPanel = useGameStore((s) => s.closeWorldCupPanel)
  const answerWorldCup = useGameStore((s) => s.answerWorldCup)
  const [question, setQuestion] = useState<QuizQuestion>(() => pickRandomQuestion())
  const [result, setResult] = useState<RoundResult | null>(null)
  const [recentIds, setRecentIds] = useState<number[]>([])

  const money = state?.player.money ?? 0
  const week = state ? weeklyRemaining(state, 'quiz') : { left: 0, max: QUIZ_PER_WEEK }
  const canAfford = money >= WORLD_CUP_PENALTY
  const canPlay = canAfford && week.left > 0

  const nextQuestion = () => {
    const next = pickRandomQuestion(recentIds)
    setRecentIds((ids) => [...ids.slice(-30), next.id])
    setQuestion(next)
    setResult(null)
  }

  if (!state || state.phase !== 'world_cup') return null

  const onPick = (idx: number) => {
    if (result) return
    if (!canPlay) return
    const r = answerWorldCup(question.id, idx)
    if (!r) return
    setResult({
      correct: idx === question.answer,
      picked: idx,
      question,
      delta: idx === question.answer ? WORLD_CUP_REWARD : -WORLD_CUP_PENALTY,
    })
  }

  return (
    <div className="modal-backdrop" onClick={closeWorldCupPanel}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body">
        <h2>⚽ 世界杯体彩</h2>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>
          题库 {WORLD_CUP_QUESTIONS.length} 题 · 答对{' '}
          <span style={{ color: 'var(--green)' }}>+{formatMoney(WORLD_CUP_REWARD)}</span>
          {' · '}
          答错{' '}
          <span style={{ color: 'var(--danger)' }}>-{formatMoney(WORLD_CUP_PENALTY)}</span>
          {' · '}
          本周剩余{' '}
          <span style={{ color: week.left > 0 ? 'var(--accent)' : 'var(--danger)' }}>
            {week.left}/{week.max}
          </span>
          {' · '}
          现金 {formatMoney(money)}
        </p>

        {!canAfford && (
          <p style={{ color: 'var(--danger)' }}>
            现金不足 ¥{WORLD_CUP_PENALTY}，先去赚点再来赌球知识。
          </p>
        )}
        {canAfford && week.left <= 0 && (
          <p style={{ color: 'var(--danger)' }}>
            本周体彩已达上限（{QUIZ_PER_WEEK} 次），过周后再来。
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
            第 {question.id} 题
          </div>
          <div style={{ fontWeight: 600, fontSize: '1.05rem', lineHeight: 1.5 }}>
            {question.question}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gap: 8,
          }}
        >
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
                style={{
                  textAlign: 'left',
                  padding: '0.75rem 1rem',
                  ...extra,
                }}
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
              {result.correct ? '✅ 猜中了！' : '❌ 猜错了'}
            </div>
            <div style={{ marginTop: 4 }}>
              {result.correct ? (
                <>
                  奖金{' '}
                  <strong style={{ color: 'var(--green)' }}>
                    +{formatMoney(result.delta)}
                  </strong>
                </>
              ) : (
                <>
                  正确答案：
                  <strong>{result.question.options[result.question.answer]}</strong>
                  {' · '}
                  损失{' '}
                  <strong style={{ color: 'var(--danger)' }}>
                    {formatMoney(result.delta)}
                  </strong>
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
                  !canAfford
                    ? '现金不足'
                    : week.left <= 0
                      ? '本周次数已满'
                      : '再来一题'
                }
              >
                {week.left <= 0 ? '本周已满' : '再来一题'}
              </button>
              <button className="ghost" onClick={closeWorldCupPanel}>
                收手
              </button>
            </>
          ) : (
            <button className="ghost" onClick={closeWorldCupPanel}>
              离开
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
