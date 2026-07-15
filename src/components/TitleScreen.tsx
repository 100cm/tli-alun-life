import { ANIM, CHAR, BG } from '../content/assets'
import { GAME_SUBTITLE, GAME_TITLE } from '../content/copy'
import { loadMeta } from '../game/meta'
import { useGameStore } from '../store/gameStore'

export function TitleScreen() {
  const hasSave = useGameStore((s) => s.hasSave)
  const newGame = useGameStore((s) => s.newGame)
  const continueGame = useGameStore((s) => s.continueGame)
  const meta = loadMeta()

  return (
    <div
      className="title-screen"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(10,14,22,0.55), rgba(10,14,22,0.92)), url(${BG.title})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="title-card">
        <div className="title-heroes" aria-hidden>
          <img src={CHAR.alunDefault} alt="" className="title-hero-img" />
          <img src={CHAR.xiaomeiDefault} alt="" className="title-hero-img" />
        </div>
        <video
          className="title-loop"
          src={ANIM.alunIdle}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        />
        <h1>{GAME_TITLE}</h1>
        <p className="subtitle">{GAME_SUBTITLE}</p>
        <div className="title-actions">
          <button className="primary art-btn" onClick={newGame}>
            重开一个笑话
          </button>
          <button disabled={!hasSave} onClick={continueGame}>
            继续社死
          </button>
        </div>
        <div className="title-tips">
          <div>· 正经目标：彩礼 ¥30 万 + 好感 100，三十岁前求婚</div>
          <div>· 不正经手段：打工、火炬搬砖、修车答题、夜班礼仪顾问</div>
          <div>· 十赌九输、负债可负、打飞机会寄——失败也是段子</div>
          <div>· 本地加密存档（防随手改）；笑不出来就刷新重来</div>
          {meta.totalLivesStarted > 0 && (
            <div style={{ color: 'var(--accent)', marginTop: 6 }}>
              · 轮回档案：已开启 {meta.totalLivesStarted} 世
              {meta.totalMarriages > 0
                ? ` · 通关 ${meta.totalMarriages} 次 · 最快第 ${meta.bestLifeIndex} 世`
                : ' · 尚未娶到小美'}
              {meta.lastWinRebirths != null && meta.totalMarriages > 0
                ? ` · 上次重生 ${meta.lastWinRebirths} 次后成功`
                : ''}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
