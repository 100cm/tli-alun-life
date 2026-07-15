import type { ItemDef } from '../types'

/** 把装备/资产 modifiers 格式化成中文属性列表，供商店展示 */
export function formatItemBonusLines(item: ItemDef): string[] {
  const lines: string[] = []
  const m = item.modifiers ?? {}

  const pushFlat = (label: string, v: number | undefined) => {
    if (v == null || v === 0) return
    lines.push(v > 0 ? `${label} +${v}` : `${label} ${v}`)
  }

  pushFlat('魅力', m.charm)
  pushFlat('体面', m.dignity)
  pushFlat('约会好感', m.dateAffFlat)

  if (m.workMul != null && m.workMul !== 0) {
    lines.push(`打工收入 +${Math.round(m.workMul * 100)}%`)
  }
  if (m.laborPayMul != null && m.laborPayMul !== 0) {
    lines.push(`搬砖收入 +${Math.round(m.laborPayMul * 100)}%`)
  }
  if (m.laborProtectMul != null && m.laborProtectMul !== 1) {
    const cut = Math.round((1 - m.laborProtectMul) * 100)
    lines.push(cut > 0 ? `搬砖伤血 -${cut}%` : `搬砖伤血 ×${m.laborProtectMul}`)
  }
  if (m.energyCostMul != null && m.energyCostMul !== 1) {
    const cut = Math.round((1 - m.energyCostMul) * 100)
    lines.push(cut > 0 ? `精力消耗 -${cut}%` : `精力消耗 ×${m.energyCostMul}`)
  }
  if (m.investSuccessBias != null && m.investSuccessBias !== 0) {
    lines.push(`投资好运 +${Math.round(m.investSuccessBias * 100)}%`)
  }
  if (m.giftCritBonus != null && m.giftCritBonus !== 0) {
    lines.push(`礼物暴击 +${Math.round(m.giftCritBonus * 100)}%`)
  }

  // 资产额外说明（写在 description 里的关键被动也补一行）
  if (item.id === 'house_small') {
    lines.push('有效体面 +10', '求婚成功率 +5%', '无房租（生活费-200/周）')
  }
  if (item.id === 'car_used') {
    lines.push('有效体面 +5', '约会好感 +2', '养车费 +150/周')
  }

  // 消耗品效果
  const c = item.consumable
  if (c) {
    if (c.mood) lines.push(c.mood > 0 ? `心情 +${c.mood}` : `心情 ${c.mood}`)
    if (c.energy) lines.push(c.energy > 0 ? `精力 +${c.energy}` : `精力 ${c.energy}`)
    if (c.health) lines.push(c.health > 0 ? `健康 +${c.health}` : `健康 ${c.health}`)
    if (c.dignity)
      lines.push(c.dignity > 0 ? `体面 +${c.dignity}` : `体面 ${c.dignity}`)
    lines.push('购买后立即使用')
  }

  return lines
}

export const ITEMS: Record<string, ItemDef> = {
  watch_digital: {
    id: 'watch_digital',
    name: '电子表',
    slot: 'watch',
    price: 200,
    kind: 'equip',
    modifiers: { dignity: 1 },
    description: '能看时间，勉强体面。',
  },
  watch_reliable: {
    id: 'watch_reliable',
    name: '靠谱机械表',
    slot: 'watch',
    price: 8000,
    kind: 'equip',
    modifiers: { workMul: 0.05, dignity: 3 },
    description: '打工时多一份靠谱气场。',
  },
  watch_luxury: {
    id: 'watch_luxury',
    name: '闪光名表',
    slot: 'watch',
    price: 50000,
    kind: 'equip',
    modifiers: { charm: 5, dignity: 8, dateAffFlat: 1 },
    description: '约会时腕上一亮。',
  },
  clothes_street: {
    id: 'clothes_street',
    name: '地摊T恤',
    slot: 'clothes',
    price: 50,
    kind: 'equip',
    modifiers: { charm: -1 },
    description: '便宜是真的便宜。',
  },
  clothes_basic: {
    id: 'clothes_basic',
    name: '基本款外套',
    slot: 'clothes',
    price: 1500,
    kind: 'equip',
    modifiers: { charm: 3, dignity: 2 },
  },
  clothes_premium: {
    id: 'clothes_premium',
    name: '轻奢夹克',
    slot: 'clothes',
    price: 12000,
    kind: 'equip',
    modifiers: { charm: 8, dignity: 5 },
  },
  shoes_sneakers: {
    id: 'shoes_sneakers',
    name: '干净球鞋',
    slot: 'shoes',
    price: 600,
    kind: 'equip',
    modifiers: { energyCostMul: 0.9 },
    description: '走路省力。',
  },
  shoes_leather: {
    id: 'shoes_leather',
    name: '商务皮鞋',
    slot: 'shoes',
    price: 2500,
    kind: 'equip',
    modifiers: { dateAffFlat: 1, dignity: 3 },
  },
  acc_necklace: {
    id: 'acc_necklace',
    name: '低调项链',
    slot: 'accessory',
    price: 3000,
    kind: 'equip',
    modifiers: { charm: 3 },
  },
  acc_charm: {
    id: 'acc_charm',
    name: '工地护符',
    slot: 'accessory',
    price: 1000,
    kind: 'equip',
    modifiers: { laborProtectMul: 0.85 },
    description: '搬砖少伤一点。',
  },
  phone_old: {
    id: 'phone_old',
    name: '老人机',
    slot: 'phone',
    price: 0,
    kind: 'equip',
    description: '能打电话就行。',
  },
  phone_smart: {
    id: 'phone_smart',
    name: '智能手机',
    slot: 'phone',
    price: 4000,
    kind: 'equip',
    modifiers: { investSuccessBias: 0.05, giftCritBonus: 0.05 },
  },
  phone_flagship: {
    id: 'phone_flagship',
    name: '旗舰机·闪光款',
    slot: 'phone',
    price: 8999,
    kind: 'equip',
    modifiers: {
      investSuccessBias: 0.08,
      giftCritBonus: 0.08,
      charm: 2,
      dignity: 2,
    },
    description: '拍照好看，理财 App 也更敢点。约会时假装「随手一拍」。',
  },
  watch_esports: {
    id: 'watch_esports',
    name: '电竞腕带',
    slot: 'watch',
    price: 399,
    kind: 'equip',
    modifiers: { laborPayMul: 0.04, dignity: -1 },
    description: '搬砖气场+1，职场面子-1。',
  },
  clothes_hoodie_pink: {
    id: 'clothes_hoodie_pink',
    name: '小粉卫衣',
    slot: 'clothes',
    price: 268,
    kind: 'equip',
    modifiers: { charm: 4, dignity: 1 },
    description: '显嫩。小美可能会说「挺可爱的」。',
  },
  clothes_suit_cheap: {
    id: 'clothes_suit_cheap',
    name: '拼多多西装',
    slot: 'clothes',
    price: 199,
    kind: 'equip',
    modifiers: { dignity: 4, charm: 1 },
    description: '远看像成功人士，近看像成功走光。',
  },
  clothes_gamer: {
    id: 'clothes_gamer',
    name: '火炬应援服',
    slot: 'clothes',
    price: 888,
    kind: 'equip',
    modifiers: { laborPayMul: 0.06, charm: -1, dignity: -2 },
    description: '群友狂喜，HR 沉默。搬砖收益小幅提升。',
  },
  shoes_slippers: {
    id: 'shoes_slippers',
    name: '人字拖·旗舰版',
    slot: 'shoes',
    price: 39,
    kind: 'equip',
    modifiers: { energyCostMul: 0.95, dignity: -3, charm: -2 },
    description: '省鞋钱，也省体面。',
  },
  shoes_boost: {
    id: 'shoes_boost',
    name: '缓震跑鞋',
    slot: 'shoes',
    price: 899,
    kind: 'equip',
    modifiers: { energyCostMul: 0.82 },
    description: '加班跑路更轻松，精力消耗明显下降。',
  },
  acc_ring_fake: {
    id: 'acc_ring_fake',
    name: '假钻戒指',
    slot: 'accessory',
    price: 128,
    kind: 'equip',
    modifiers: { charm: 2, dignity: -1, giftCritBonus: 0.03 },
    description: '送礼暴击微增。别给小美看钢印。',
  },
  acc_headset: {
    id: 'acc_headset',
    name: '降噪耳机',
    slot: 'accessory',
    price: 1599,
    kind: 'equip',
    modifiers: { workMul: 0.04, energyCostMul: 0.92, dignity: 1 },
    description: '屏蔽群友语音，打工更专注。',
  },
  acc_lucky_coin: {
    id: 'acc_lucky_coin',
    name: '乐哥同款幸运币',
    slot: 'accessory',
    price: 666,
    kind: 'equip',
    modifiers: { investSuccessBias: 0.06, laborPayMul: 0.03 },
    description: '据说能欧。乐哥说是心理作用，但你信。',
  },
  house_rent: {
    id: 'house_rent',
    name: '租房',
    price: 0,
    kind: 'asset',
    assetKey: 'house',
    description: '每周房租压力。',
  },
  house_small: {
    id: 'house_small',
    name: '小两房',
    price: 150000,
    kind: 'asset',
    assetKey: 'house',
    description: '体面+10，求婚加成，无房租。',
  },
  car_none: {
    id: 'car_none',
    name: '无车',
    price: 0,
    kind: 'asset',
    assetKey: 'car',
  },
  car_used: {
    id: 'car_used',
    name: '二手车',
    price: 40000,
    kind: 'asset',
    assetKey: 'car',
    description: '约会加分，养车费每周+150。',
  },

  // ——— 心情道具（购买即用）———
  item_toy_cup: {
    id: 'item_toy_cup',
    name: '飞机杯',
    price: 280,
    kind: 'consumable',
    consumable: { mood: 12, energy: -5, dignity: -1 },
    description: '独处解压。购买后立即使用，恢复心情。',
  },
  item_doll_inflate: {
    id: 'item_doll_inflate',
    name: '充气娃娃',
    price: 1200,
    kind: 'consumable',
    consumable: { mood: 28, energy: -8, dignity: -3 },
    description: '贵一点，爽一点。购买后立即使用，大幅回心情。',
  },
  item_snack_box: {
    id: 'item_snack_box',
    name: '深夜小零食套餐',
    price: 60,
    kind: 'consumable',
    consumable: { mood: 6, energy: 3 },
    description: '薯片饮料。小幅回心情，略回精力。',
  },
  item_whiskey: {
    id: 'item_whiskey',
    name: '一瓶劣质威士忌',
    price: 180,
    kind: 'consumable',
    consumable: { mood: 15, health: -2, energy: -5 },
    description: '借酒消愁。回心情，伤健康。',
  },

  // ——— 更多解压 / 离谱消耗品 ———
  item_energy_can: {
    id: 'item_energy_can',
    name: '功能性饮料·超浓',
    price: 12,
    kind: 'consumable',
    consumable: { energy: 18, mood: 2, health: -1 },
    description: '肝的味道。大幅回精力，轻微伤健康。',
  },
  item_hotpot_solo: {
    id: 'item_hotpot_solo',
    name: '一人食火锅',
    price: 68,
    kind: 'consumable',
    consumable: { mood: 14, energy: 5, health: 1 },
    description: '幸福得冒泡。心情+精力双回。',
  },
  item_face_mask: {
    id: 'item_face_mask',
    name: '补水面膜·五片装',
    price: 45,
    kind: 'consumable',
    consumable: { mood: 5, dignity: 2 },
    description: '皮肤和体面一起回春一点点。',
  },
  item_karaoke: {
    id: 'item_karaoke',
    name: 'KTV 单曲循环套餐',
    price: 99,
    kind: 'consumable',
    consumable: { mood: 18, energy: -12, dignity: -1 },
    description: '吼完《爱如潮水》，人空了，心满了。',
  },
  item_massage: {
    id: 'item_massage',
    name: '街头按摩椅 30 分钟',
    price: 25,
    kind: 'consumable',
    consumable: { energy: 12, health: 3, mood: 4 },
    description: '骨头咔咔响，像在给人生重启。',
  },
  item_scratch_card: {
    id: 'item_scratch_card',
    name: '刮刮乐×3',
    price: 30,
    kind: 'consumable',
    consumable: { mood: 8, dignity: -1 },
    description: '十刮九空，但过程很刺激。只回心情，不给钱（现实如此）。',
  },
  item_cat_cafe: {
    id: 'item_cat_cafe',
    name: '猫咖体验券',
    price: 88,
    kind: 'consumable',
    consumable: { mood: 20, energy: -4 },
    description: '被猫踩一脸。心情大回血。',
  },
  item_gym_day: {
    id: 'item_gym_day',
    name: '健身房日卡',
    price: 50,
    kind: 'consumable',
    consumable: { health: 6, energy: -10, mood: 5, dignity: 1 },
    description: '练完想死，但镜子里多了点人样。',
  },
  item_haircut: {
    id: 'item_haircut',
    name: '街边快剪',
    price: 35,
    kind: 'consumable',
    consumable: { dignity: 2, mood: 3 },
    description: '像个人了。体面小涨。',
  },
  item_bubble_tea: {
    id: 'item_bubble_tea',
    name: '全糖芋泥波波',
    price: 18,
    kind: 'consumable',
    consumable: { mood: 7, energy: 2, health: -1 },
    description: '快乐有糖分，医嘱有阴影。',
  },
  item_movie: {
    id: 'item_movie',
    name: '午夜场电影票',
    price: 45,
    kind: 'consumable',
    consumable: { mood: 12, energy: -6 },
    description: '哭完一场，心情清零重装。',
  },
  item_sleep_mask: {
    id: 'item_sleep_mask',
    name: '助眠眼罩+白噪音',
    price: 55,
    kind: 'consumable',
    consumable: { energy: 22, mood: 6, health: 2 },
    description: '真正的回笼觉。精力大幅恢复。',
  },
  item_redbook_detox: {
    id: 'item_redbook_detox',
    name: '戒短视频 24 小时挑战',
    price: 0,
    kind: 'consumable',
    consumable: { mood: -3, energy: 8, dignity: 2 },
    description: '免费但痛苦。精力回来了，快乐少了一点。',
  },
  item_lege_meal: {
    id: 'item_lege_meal',
    name: '乐哥请的那顿（AA）',
    price: 120,
    kind: 'consumable',
    consumable: { mood: 16, energy: 6, dignity: 1 },
    description: '名义上他请，结账时你付了一半。值。',
  },
  item_heige_flame: {
    id: 'item_heige_flame',
    name: '黑哥怒麦录音',
    price: 1,
    kind: 'consumable',
    consumable: { mood: -8, energy: 15, dignity: -2 },
    description: '听完精神抖擞，人格受损。搬砖前听效果最佳。',
  },
  item_vitamin: {
    id: 'item_vitamin',
    name: '复合维生素·打工人版',
    price: 40,
    kind: 'consumable',
    consumable: { health: 5, energy: 5, mood: 2 },
    description: '不能治穷，但能治心虚。',
  },
  item_spa: {
    id: 'item_spa',
    name: '澡堂搓澡套餐',
    price: 78,
    kind: 'consumable',
    consumable: { mood: 15, health: 4, energy: 8, dignity: 1 },
    description: '灵魂出窍又回来。全方位回血。',
  },
  item_fortune: {
    id: 'item_fortune',
    name: '庙里求的「发财符」',
    price: 50,
    kind: 'consumable',
    consumable: { mood: 10, dignity: 1 },
    description: '心理安慰包。心情变好，钱不会凭空出现。',
  },
  item_ice_cream: {
    id: 'item_ice_cream',
    name: '雪糕刺客（融了半根）',
    price: 15,
    kind: 'consumable',
    consumable: { mood: 5, health: -1 },
    description: '融得很快，快乐更短。',
  },
  item_therapy_meme: {
    id: 'item_therapy_meme',
    name: '赛博心理按摩（表情包疗程）',
    price: 6,
    kind: 'consumable',
    consumable: { mood: 11, energy: 2 },
    description: '群友发的「加油打工人」。意外有效。',
  },
}

export const SHOP_EQUIP_IDS = [
  'watch_digital',
  'watch_esports',
  'watch_reliable',
  'watch_luxury',
  'clothes_street',
  'clothes_suit_cheap',
  'clothes_hoodie_pink',
  'clothes_basic',
  'clothes_gamer',
  'clothes_premium',
  'shoes_slippers',
  'shoes_sneakers',
  'shoes_boost',
  'shoes_leather',
  'acc_necklace',
  'acc_charm',
  'acc_ring_fake',
  'acc_lucky_coin',
  'acc_headset',
  'phone_smart',
  'phone_flagship',
] as const

export const SHOP_ASSET_IDS = ['house_small', 'car_used'] as const

export const SHOP_CONSUMABLE_IDS = [
  'item_snack_box',
  'item_bubble_tea',
  'item_ice_cream',
  'item_energy_can',
  'item_vitamin',
  'item_whiskey',
  'item_hotpot_solo',
  'item_face_mask',
  'item_haircut',
  'item_massage',
  'item_sleep_mask',
  'item_gym_day',
  'item_movie',
  'item_karaoke',
  'item_cat_cafe',
  'item_spa',
  'item_scratch_card',
  'item_fortune',
  'item_redbook_detox',
  'item_therapy_meme',
  'item_lege_meal',
  'item_heige_flame',
  'item_toy_cup',
  'item_doll_inflate',
] as const
