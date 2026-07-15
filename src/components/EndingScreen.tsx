import { BG, CHAR } from '../content/assets'
import { ENDING_COPY } from '../game/constants'
import { formatMoney } from '../game/formulas'
import {
  formatRebirthSummary,
  loadMeta,
} from '../game/meta'
import { useGameStore } from '../store/gameStore'

export function EndingScreen() {
  const state = useGameStore((s) => s.state)
  const newGame = useGameStore((s) => s.newGame)
  const backToTitle = useGameStore((s) => s.backToTitle)
  if (!state?.endingId) return null
  const copy = ENDING_COPY[state.endingId]
  const lifeIndex = Math.max(1, state.stats.lifeIndex ?? 1)
  const rebirths = lifeIndex - 1
  const meta = loadMeta()
  const married = state.endingId === 'ending_marriage_success'
  const bg = married
    ? BG.wedding
    : state.endingId === 'ending_health_collapse'
      ? BG.hospital
      : BG.title
  const face = married
    ? CHAR.alunHappy
    : state.endingId === 'ending_health_collapse'
      ? CHAR.alunSick
      : CHAR.alunDefault

  return (
    <div
      className="ending-screen"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(8,10,16,0.55), rgba(8,10,16,0.92)), url(${bg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="ending-card">
        <img src={face} alt="" className="ending-face" draggable={false} />
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>
        <div className="ending-stats">
          <div
            style={{
              color: married ? 'var(--pink)' : 'var(--accent)',
              fontWeight: 700,
            }}
          >
            {married
              ? formatRebirthSummary(lifeIndex)
              : `本世为第 ${lifeIndex} 世 · 已重生 ${rebirths} 次（轮回未圆满）`}
          </div>
          {married && meta.bestLifeIndex != null && (
            <div>
              历史最快通关：第 {meta.bestLifeIndex} 世
              {meta.totalMarriages > 1
                ? ` · 累计喜结 ${meta.totalMarriages} 次`
                : ''}
            </div>
          )}
          {!married && meta.totalMarriages > 0 && (
            <div>
              档案：曾通关 {meta.totalMarriages} 次
              {meta.bestLifeIndex != null
                ? ` · 最快第 ${meta.bestLifeIndex} 世`
                : ''}
            </div>
          )}
          <div>终局年龄：{state.player.ageYears} 岁 · 第 {state.globalWeek} 周</div>
          <div>
            现金 {formatMoney(state.player.money)} · 彩礼池{' '}
            {formatMoney(state.player.bridePriceFund)}
            {state.flags.debtStress ? ' · 负债压力' : ''}
          </div>
          <div>
            好感 {state.player.affection} · 约会 {state.stats.dateCount} 次 · 送礼{' '}
            {state.stats.giftCount} 次
          </div>
          <div>
            搬砖 {state.stats.laborCount} · 兼职 {state.stats.sideHustleCount} · 赌卡{' '}
            {state.stats.gambleWins}/{state.stats.gambleLosses}（胜/负）
          </div>
          <div>
            行动 {state.stats.actionCount} · 求婚 {state.stats.proposeAttempts} · 充值{' '}
            {state.stats.rechargeCount}
            {state.xiaomei.knownPlayerSideHustle ? ' · 兼职已暴露' : ''}
            {state.flags.wasExposedTwice ? ' · 二次翻车' : ''}
          </div>
          <div>
            技能 工{state.player.skillWork} 砖{state.player.skillLabor} 投
            {state.player.skillInvest} 社{state.player.skillSocial}
          </div>
        </div>
        <div className="modal-actions" style={{ justifyContent: 'center' }}>
          <button className="primary" onClick={newGame}>
            再来一次
          </button>
          <button className="ghost" onClick={backToTitle}>
            返回标题
          </button>
        </div>
      </div>
    </div>
  )
}
