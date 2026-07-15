/**
 * 游戏美术资源路径（public/assets）
 * 风格：暗色霓虹 + 半写实二次元手游立绘
 * 使用 Vite BASE_URL，兼容 GitHub Pages 子路径
 */

const baseUrl = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`
const BASE = `${baseUrl}assets`

export const CHAR = {
  alunDefault: `${BASE}/characters/alun_default.jpg`,
  alunHappy: `${BASE}/characters/alun_happy.jpg`,
  alunSick: `${BASE}/characters/alun_sick.jpg`,
  xiaomeiDefault: `${BASE}/characters/xiaomei_default.jpg`,
  xiaomeiCold: `${BASE}/characters/xiaomei_cold.jpg`,
} as const

export const BG = {
  title: `${BASE}/backgrounds/bg_title.jpg`,
  bus: `${BASE}/backgrounds/bg_bus.jpg`,
  rainNight: `${BASE}/backgrounds/bg_rain_night.jpg`,
  cafe: `${BASE}/backgrounds/bg_cafe_date.jpg`,
  office: `${BASE}/backgrounds/bg_office_night.jpg`,
  gaming: `${BASE}/backgrounds/bg_gaming_desk.jpg`,
  hospital: `${BASE}/backgrounds/bg_hospital.jpg`,
  wedding: `${BASE}/backgrounds/bg_wedding.jpg`,
} as const

export const UI = {
  btnPrimary: `${BASE}/ui/btn_primary.jpg`,
  btnPink: `${BASE}/ui/btn_pink.jpg`,
  btnGold: `${BASE}/ui/btn_gold.jpg`,
  iconBrideCoin: `${BASE}/ui/icon_bride_coin.jpg`,
} as const

export const ANIM = {
  alunIdle: `${BASE}/animations/alun_idle.mp4`,
  rainLoop: `${BASE}/animations/rain_night_loop.mp4`,
  gamingLoop: `${BASE}/animations/gaming_desk_loop.mp4`,
} as const

/** 按事件 id 选背景（无匹配则空） */
export function eventBackground(eventId: string | null | undefined): string | null {
  if (!eventId) return null
  if (eventId === 'story_meet') return BG.bus
  if (eventId === 'story_rain') return BG.rainNight
  if (eventId === 'story_chat') return BG.cafe
  if (eventId.startsWith('evt_gf_') || eventId.includes('torch') || eventId.includes('game'))
    return BG.gaming
  if (eventId.includes('hospital') || eventId.includes('sick')) return BG.hospital
  if (eventId.includes('work') || eventId.includes('office') || eventId.includes('bonus'))
    return BG.office
  if (eventId.includes('date') || eventId.includes('gift') || eventId.includes('cafe'))
    return BG.cafe
  if (eventId.includes('expose') || eventId.includes('crisis')) return BG.rainNight
  return BG.title
}

/** 伦哥哥立绘：健康/心情状态 */
export function alunPortrait(opts: {
  health: number
  mood: number
  isSick?: boolean
}): string {
  if (opts.isSick || opts.health < 25) return CHAR.alunSick
  if (opts.mood >= 70 && opts.health >= 50) return CHAR.alunHappy
  return CHAR.alunDefault
}

/** 小美立绘：关系紧张时用冷脸 */
export function xiaomeiPortrait(opts: {
  affection: number
  stage?: string
  wasExposed?: boolean
}): string {
  if (opts.wasExposed || opts.affection < 20) return CHAR.xiaomeiCold
  return CHAR.xiaomeiDefault
}
