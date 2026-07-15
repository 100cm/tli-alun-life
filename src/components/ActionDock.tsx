import { useState } from 'react'
import { ACTION_NAMES } from '../content/copy'
import {
  CHAT_PER_WEEK,
  QUIZ_PER_WEEK,
  WORK_NORMAL_BASE,
  WORK_OVERTIME_BASE,
} from '../game/constants'
import { weeklyRemaining } from '../game/engine'
import type { ActionId, InvestTier } from '../types'
import { useGameStore } from '../store/gameStore'

type Tab = 'money' | 'life' | 'social' | 'main'

const TABS: { id: Tab; label: string }[] = [
  { id: 'money', label: '赚钱' },
  { id: 'life', label: '生活' },
  { id: 'social', label: '社交' },
  { id: 'main', label: '主线' },
]

const ACTIONS: Record<Tab, ActionId[]> = {
  money: [
    'work_normal',
    'work_overtime',
    'labor_torch',
    'side_hustle',
    'world_cup_lottery',
    'invest',
  ],
  life: [
    'rest_home',
    'solo_flight',
    'hospital',
    'clinic',
    'gym',
    'study_charm',
    'volunteer',
    'part_time_skill',
    'shop',
  ],
  social: [
    'chat_wechat',
    'hotel_room',
    'date_park',
    'date_dinner',
    'date_premium',
    'gift_small',
    'gift_medium',
    'gift_luxury',
  ],
  main: ['deposit_bride', 'withdraw_bride', 'propose'],
}

const SUB: Partial<Record<ActionId, string>> = {
  work_normal: `4周·约${(WORK_NORMAL_BASE / 1000).toFixed(0)}k`,
  work_overtime: `4周·约${(WORK_OVERTIME_BASE / 1000).toFixed(0)}k`,
  labor_torch: '子玩法',
  side_hustle: '伤身递增',
  invest: '略正期望',
  world_cup_lottery: '对+1000',
  rest_home: '回血+心',
  solo_flight: '心情↑健康↓↓',
  chat_wechat: '回心情',
  hotel_room: '心↑好感↓',
  hospital: '¥2000',
  clinic: '¥800',
  gym: '升上限',
  study_charm: '形象',
  volunteer: '体面+',
  part_time_skill: '考证',
  propose: '失败退75%',
  deposit_bride: '存彩礼',
  withdraw_bride: '取彩礼',
  date_park: '1周',
  date_dinner: '1周',
  date_premium: '1周',
  gift_small: '1周',
  gift_medium: '1周',
  gift_luxury: '1周',
}

/** 门控失败时按钮上只显示短标签，完整原因放 title */
function shortGateReason(reason: string): string {
  if (reason.includes('尚未结识') || reason.includes('未结识')) return '未遇小美'
  if (reason.includes('体面')) return '体面不足'
  if (reason.includes('联系') || reason.includes('约出来')) return '先约会'
  if (reason.includes('正式约')) return '先约会'
  if (reason.includes('相识')) return '需相识'
  if (reason.includes('暧昧')) return '需暧昧'
  if (reason.includes('朋友')) return '需朋友'
  if (reason.includes('好感')) return '好感不足'
  if (reason.includes('彩礼')) return '彩礼不足'
  if (reason.includes('现金') || reason.includes('金钱')) return '钱不够'
  if (reason.includes('精力')) return '精力不足'
  if (reason.includes('健康')) return '健康不足'
  if (reason.includes('冷却')) return '冷却中'
  if (reason.includes('诊所')) return '未解锁'
  if (reason.includes('上限')) return '本周已满'
  if (reason.includes('心情')) return '心情低'
  return '不可用'
}

export function ActionDock({ className = '' }: { className?: string }) {
  const [tab, setTab] = useState<Tab>('money')
  const [investOpen, setInvestOpen] = useState(false)
  const requestAction = useGameStore((s) => s.requestAction)
  const gate = useGameStore((s) => s.gate)
  const state = useGameStore((s) => s.state)!

  const chatLeft = weeklyRemaining(state, 'chat')
  const quizLeft = weeklyRemaining(state, 'quiz')

  const run = (id: ActionId, params?: { investTier?: InvestTier }) => {
    if (id === 'invest' && !params?.investTier) {
      setInvestOpen((v) => !v)
      return
    }
    requestAction(id, params)
    setInvestOpen(false)
  }

  const subFor = (id: ActionId, disabled: boolean, reason: string): string => {
    if (disabled && id !== 'invest') return shortGateReason(reason)
    if (id === 'chat_wechat') {
      return `剩${chatLeft.left}/${CHAT_PER_WEEK}`
    }
    if (id === 'world_cup_lottery') {
      return `剩${quizLeft.left}/${QUIZ_PER_WEEK}`
    }
    return SUB[id] ?? ''
  }

  return (
    <section className={`action-dock ${className}`}>
      <div className="action-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'active' : ''}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="action-grid">
        {ACTIONS[tab].map((id) => {
          const g = gate(id)
          const disabled = !g.ok
          const title = !g.ok ? g.reason : ACTION_NAMES[id]
          const sub = subFor(id, disabled, g.ok ? '' : g.reason)
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              title={title}
              className={id === 'propose' ? 'pink' : id === 'labor_torch' ? 'danger' : ''}
              onClick={() => run(id)}
            >
              <span className="action-name">{ACTION_NAMES[id]}</span>
              {sub ? <span className="sub">{sub}</span> : null}
            </button>
          )
        })}
      </div>
      {tab === 'money' && investOpen && (
        <div className="invest-row">
          <span className="invest-label">本金档</span>
          {(
            [
              ['safe', '¥2,000'],
              ['mid', '¥10,000'],
              ['hot', '¥50,000'],
            ] as const
          ).map(([tier, label]) => {
            const g = gate('invest', { investTier: tier })
            return (
              <button
                key={tier}
                disabled={!g.ok}
                title={g.ok ? `投入 ${label}` : g.reason}
                onClick={() => run('invest', { investTier: tier })}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}
      {tab === 'money' && (
        <p className="action-hint">
          火炬：修车 / 怒肝 / 挖装 / 代练 / 练号 / 赌卡 · 理财先点开再选本金
        </p>
      )}
    </section>
  )
}
