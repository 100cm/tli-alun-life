export const RECHARGE_MAX = 20
export const RECHARGE_SUCCESS_RATE = 0.08
export const RECHARGE_REWARD = 800

/** 充值失败时伦哥哥的羞辱语录 */
export const RECHARGE_INSULTS: string[] = [
  '就这还想充？先把火炬搬明白再说。',
  '钱包比你的好感进度还空。',
  '充值失败：银行都看不上你这点出息。',
  '省省吧，彩礼池都比你脸干净。',
  '系统提示：检测到穷鬼，已自动拦截。',
  '你充的不是钱，是尴尬。',
  '再点也没用，命运都嫌你烦。',
  '失败了？正常，你人生里成功的事本来就少。',
  '建议先打工，再谈贵族消费。',
  '伦哥哥摇了摇头：穷成这样还装土豪。',
  '支付渠道已拒绝：理由是「笑死」。',
  '充值失败，但羞辱成功送达。',
  '你的银行卡和你的脸一样：都撑不起场面。',
  '别点了，小美知道会更看不起你。',
  '这次失败免费，下次照样失败。',
  '提示：90% 的人会失败——你就是那 90%。',
  '充值通道：未接通。原因：穷。',
  '伦哥哥冷笑：连运气都在针对你。',
  '获得成就：假装有钱失败。',
  '系统已记录：又一个想开挂的失败者。',
]

export function pickInsult(random01: number): string {
  const i = Math.floor(random01 * RECHARGE_INSULTS.length) % RECHARGE_INSULTS.length
  return RECHARGE_INSULTS[i]
}
