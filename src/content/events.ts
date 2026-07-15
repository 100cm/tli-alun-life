import type { GameEventDef } from '../types'

export const EVENTS: Record<string, GameEventDef> = {
  story_meet: {
    id: 'story_meet',
    title: '初遇小美（主线加载 1/5）',
    body: '加班回家的公交上，你给一位差点摔倒的姑娘让了座——手速堪比抢火炬红装。她笑着说谢谢，自我介绍叫小美。系统提示：恋爱线已解锁，彩礼线尚未下载。',
    priority: 'story',
    once: true,
    options: [
      {
        id: 'nice',
        label: '笑着聊两句（装成正常人）',
        effects: [
          { type: 'metXiaomei' },
          { type: 'affection', delta: 3 },
          { type: 'setLastSocial' },
          { type: 'mood', delta: 5 },
        ],
      },
      {
        id: 'shy',
        label: '紧张地点头（CPU 过热）',
        effects: [
          { type: 'metXiaomei' },
          { type: 'affection', delta: 1 },
          { type: 'setLastSocial' },
        ],
      },
    ],
  },
  story_chat: {
    id: 'story_chat',
    title: '微信通过了（心跳过载）',
    body: '小美通过了好友申请：「周末有空一起喝咖啡吗？」你盯着屏幕，手心出汗，脑内循环播放：别提火炬、别提彩礼、别提夜班礼仪顾问。',
    priority: 'story',
    once: true,
    options: [
      {
        id: 'yes',
        label: '秒回当然！（手速像抢红包）',
        effects: [
          { type: 'affection', delta: 5 },
          { type: 'flag', key: 'story_chat_done', value: true },
          { type: 'setLastSocial' },
        ],
      },
      {
        id: 'later',
        label: '回「最近有点忙」…（其实在搬砖）',
        effects: [
          { type: 'affection', delta: 1 },
          { type: 'flag', key: 'story_chat_done', value: true },
        ],
      },
    ],
  },
  story_rain: {
    id: 'story_rain',
    title: '雨中的伞（预算有限的浪漫）',
    body: '暴雨突至。你只有一把伞，以及满肚子不该说的骚话。小美站在屋檐下望着你——像在等一个英雄，或一辆网约车。',
    priority: 'story',
    once: true,
    options: [
      {
        id: 'share',
        label: '撑伞送她（肩湿心热）',
        effects: [
          { type: 'affection', delta: 8 },
          { type: 'mood', delta: 5 },
          { type: 'energy', delta: -10 },
          { type: 'flag', key: 'story_rain_done', value: true },
          { type: 'setLastSocial' },
          { type: 'flag', key: 'xiaomeiTrust', value: true },
        ],
      },
      {
        id: 'taxi',
        label: '打车送走（-¥80，理性浪）',
        effects: [
          { type: 'money', delta: -80 },
          { type: 'affection', delta: 4 },
          { type: 'flag', key: 'story_rain_done', value: true },
          { type: 'setLastSocial' },
        ],
      },
    ],
  },
  story_family: {
    id: 'story_family',
    title: '她提起家里（丈母娘预告片）',
    body: '小美说父母总问「有对象了吗」。空气安静两秒。你脑内弹出：彩礼进度条、租房合同、以及群友的 debuff。',
    priority: 'story',
    once: true,
    options: [
      {
        id: 'honest',
        label: '认真谈未来与彩礼（硬核）',
        effects: [
          { type: 'affection', delta: 6 },
          { type: 'dignity', delta: 2 },
          { type: 'flag', key: 'story_family_done', value: true },
        ],
      },
      {
        id: 'joke',
        label: '用玩笑糊弄（社死风险）',
        effects: [
          { type: 'affection', delta: -2 },
          { type: 'mood', delta: -3 },
          { type: 'flag', key: 'story_family_done', value: true },
        ],
      },
    ],
  },
  story_crisis: {
    id: 'story_crisis',
    title: '信任危机（夜生活PPT）',
    body: '她听说你最近「夜生活」很丰富，声音发冷：「你能解释一下吗？」你想说那是夜班礼仪顾问，但连自己都觉得像假道具。',
    priority: 'story',
    once: true,
    options: [
      {
        id: 'truth',
        label: '坦白并保证收敛（痛但体面）',
        effects: [
          { type: 'affection', delta: -5 },
          { type: 'dignity', delta: 5 },
          { type: 'flag', key: 'story_crisis_done', value: true },
          { type: 'flag', key: 'xiaomeiTrust', value: true },
        ],
      },
      {
        id: 'deny',
        label: '矢口否认（雪上加霜）',
        effects: [
          { type: 'affection', delta: -12 },
          { type: 'mood', delta: -8 },
          { type: 'flag', key: 'story_crisis_done', value: true },
          { type: 'flag', key: 'xiaomeiTrust', value: false },
        ],
      },
    ],
  },
  evt_exposed_side_hustle: {
    id: 'evt_exposed_side_hustle',
    title: '风言风语（兼职翻车现场）',
    body: '有人把你「夜班礼仪顾问」的传说传到了小美耳朵里。她的微信已读不回——比你搬砖空大还安静。',
    priority: 'forced',
    options: [
      {
        id: 'sorry',
        label: '诚恳道歉（先活下来）',
        effects: [
          { type: 'affection', delta: -5 },
          { type: 'mood', delta: -5 },
          { type: 'dignity', delta: 2 },
        ],
      },
      {
        id: 'gift',
        label: '买好吃的赔罪（-¥500 封口费）',
        effects: [
          { type: 'money', delta: -500 },
          { type: 'affection', delta: 2 },
          { type: 'mood', delta: -2 },
        ],
      },
    ],
  },
  evt_bonus: {
    id: 'evt_bonus',
    title: '意外奖金',
    body: '老板难得良心发现，塞给你一笔小奖金。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'take',
        label: '笑纳',
        effects: [
          { type: 'money', delta: 2000 },
          { type: 'mood', delta: 5 },
        ],
      },
    ],
  },
  evt_flu: {
    id: 'evt_flu',
    title: '季节性感冒',
    body: '头痛欲裂。同事说你脸色像刚从工地爬出来。拖着不治可能变成正经大病。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'rest',
        label: '硬扛（可能生病）',
        effects: [
          { type: 'health', delta: -8 },
          { type: 'energy', delta: -10 },
          { type: 'flag', key: 'isSick', value: true },
        ],
      },
      {
        id: 'med',
        label: '买药扛一扛（-¥200）',
        effects: [
          { type: 'money', delta: -200 },
          { type: 'health', delta: -2 },
          { type: 'mood', delta: -2 },
        ],
      },
      {
        id: 'er',
        label: '立刻去医院挂号（-¥2000，治好）',
        effects: [
          { type: 'money', delta: -2000 },
          { type: 'health', delta: 15 },
          { type: 'flag', key: 'isSick', value: false },
        ],
      },
    ],
  },
  evt_found_money: {
    id: 'evt_found_money',
    title: '路边捡到钱包',
    body: '里面有现金和证件。你纠结了三秒。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'return',
        label: '交给警察',
        effects: [
          { type: 'dignity', delta: 5 },
          { type: 'mood', delta: 4 },
          { type: 'money', delta: 300 },
        ],
      },
      {
        id: 'keep',
        label: '据为己有',
        effects: [
          { type: 'money', delta: 1500 },
          { type: 'dignity', delta: -8 },
          { type: 'mood', delta: -3 },
        ],
      },
    ],
  },
  evt_neighbor: {
    id: 'evt_neighbor',
    title: '热心邻居',
    body: '对门阿姨塞给你一袋水果：「小伙子看着面善。」',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'thanks',
        label: '道谢收下',
        effects: [
          { type: 'mood', delta: 6 },
          { type: 'energy', delta: 5 },
        ],
      },
    ],
  },
  evt_gym_discount: {
    id: 'evt_gym_discount',
    title: '健身房促销',
    body: '办卡太贵，但单次体验只要一点点钱。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'go',
        label: '去练一下（-¥100）',
        effects: [
          { type: 'money', delta: -100 },
          { type: 'health', delta: 4 },
          { type: 'charm', delta: 1 },
        ],
      },
      {
        id: 'skip',
        label: '算了',
        effects: [],
      },
    ],
  },
  evt_clinic_tip: {
    id: 'evt_clinic_tip',
    title: '同事推荐诊所',
    body: '「别老去大医院，街口诊所便宜多了。」你记下了地址。',
    priority: 'conditional',
    once: true,
    options: [
      {
        id: 'ok',
        label: '解锁便宜诊所',
        effects: [{ type: 'unlockClinic' }],
      },
    ],
  },
  evt_xiaomei_msg: {
    id: 'evt_xiaomei_msg',
    title: '小美发来消息',
    body: '「今天好累……你在干嘛？」深夜的聊天框微微发亮。',
    priority: 'conditional',
    cooldownWeeks: 12,
    options: [
      {
        id: 'care',
        label: '关心她',
        effects: [
          { type: 'affection', delta: 4 },
          { type: 'setLastSocial' },
        ],
      },
      {
        id: 'meme',
        label: '回表情包',
        effects: [
          { type: 'affection', delta: 1 },
          { type: 'mood', delta: 2 },
        ],
      },
    ],
  },
  evt_raise: {
    id: 'evt_raise',
    title: '小幅涨薪',
    body: '绩效还行，工资卡多了一截。',
    priority: 'conditional',
    cooldownWeeks: 30,
    options: [
      {
        id: 'yes',
        label: '好耶',
        effects: [
          { type: 'money', delta: 3000 },
          { type: 'mood', delta: 8 },
        ],
      },
    ],
  },
  evt_scam: {
    id: 'evt_scam',
    title: '差点被骗',
    body: '「您的快递异常，请点击链接。」你差点点下去。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'dodge',
        label: '识破',
        effects: [{ type: 'mood', delta: 2 }],
      },
      {
        id: 'fall',
        label: '手滑点了（-¥800）',
        effects: [
          { type: 'money', delta: -800 },
          { type: 'mood', delta: -6 },
          { type: 'dignity', delta: -2 },
        ],
      },
    ],
  },
  evt_old_friend: {
    id: 'evt_old_friend',
    title: '老同学聚会',
    body: '有人炫车，有人炫娃。你夹着一筷子凉菜。',
    priority: 'random',
    cooldownWeeks: 25,
    options: [
      {
        id: 'humble',
        label: '默默喝酒',
        effects: [
          { type: 'mood', delta: -4 },
          { type: 'money', delta: -200 },
        ],
      },
      {
        id: 'brag',
        label: '吹自己在追梦',
        effects: [
          { type: 'mood', delta: 3 },
          { type: 'dignity', delta: 2 },
          { type: 'money', delta: -200 },
        ],
      },
    ],
  },
  evt_charity: {
    id: 'evt_charity',
    title: '街头公益',
    body: '志愿者在募捐。你口袋里的零钱叮当作响。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'give',
        label: '捐 ¥200',
        effects: [
          { type: 'money', delta: -200 },
          { type: 'dignity', delta: 6 },
          { type: 'mood', delta: 3 },
        ],
      },
      {
        id: 'pass',
        label: '路过',
        effects: [],
      },
    ],
  },
  evt_overwork: {
    id: 'evt_overwork',
    title: '连续加班综合征',
    body: '眼睛酸涩，脖子像生锈。',
    priority: 'conditional',
    cooldownWeeks: 15,
    options: [
      {
        id: 'push',
        label: '再撑撑',
        effects: [
          { type: 'health', delta: -5 },
          { type: 'energy', delta: -15 },
        ],
      },
      {
        id: 'sleep',
        label: '回家补觉',
        effects: [
          { type: 'energy', delta: 15 },
          { type: 'mood', delta: 3 },
        ],
      },
    ],
  },
  evt_xiaomei_gift: {
    id: 'evt_xiaomei_gift',
    title: '小美送的小点心',
    body: '她递给你一盒曲奇：「看你总加班。」',
    priority: 'conditional',
    cooldownWeeks: 16,
    options: [
      {
        id: 'happy',
        label: '开心地收下',
        effects: [
          { type: 'affection', delta: 5 },
          { type: 'mood', delta: 8 },
          { type: 'energy', delta: 5 },
          { type: 'setLastSocial' },
        ],
      },
    ],
  },
  evt_invest_tip: {
    id: 'evt_invest_tip',
    title: '理财小贴士',
    body: '短视频博主激情安利「稳赚不赔」。你将信将疑。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'learn',
        label: '记两笔',
        effects: [{ type: 'mood', delta: 1 }],
      },
    ],
  },
  evt_parent_call: {
    id: 'evt_parent_call',
    title: '父母来电',
    body: '「什么时候带对象回家？」你看了看空荡荡的日程。',
    priority: 'random',
    cooldownWeeks: 22,
    options: [
      {
        id: 'promise',
        label: '再等等，我在努力',
        effects: [
          { type: 'mood', delta: -3 },
          { type: 'dignity', delta: 1 },
        ],
      },
      {
        id: 'hang',
        label: '信号不好糊弄过去',
        effects: [
          { type: 'mood', delta: -1 },
          { type: 'dignity', delta: -2 },
        ],
      },
    ],
  },

  // ——— 好感下行 / 增难度 ———
  evt_late_reply: {
    id: 'evt_late_reply',
    title: '已读不回的代价',
    body: '小美昨晚的消息你隔了十几个小时才回。她回了个「哦」。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      {
        id: 'sorry',
        label: '疯狂道歉',
        effects: [
          { type: 'affection', delta: -3 },
          { type: 'mood', delta: -4 },
        ],
      },
      {
        id: 'excuse',
        label: '说在搬砖没空',
        effects: [
          { type: 'affection', delta: -6 },
          { type: 'mood', delta: -2 },
        ],
      },
    ],
  },
  evt_office_rumor: {
    id: 'evt_office_rumor',
    title: '女同事的误会',
    body: '有人拍到你和女同事一起吃午饭，传到了小美那边。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      {
        id: 'explain',
        label: '立刻解释清楚',
        effects: [
          { type: 'affection', delta: -4 },
          { type: 'energy', delta: -5 },
        ],
      },
      {
        id: 'joke',
        label: '开玩笑糊弄',
        effects: [
          { type: 'affection', delta: -9 },
          { type: 'mood', delta: -6 },
          { type: 'dignity', delta: -3 },
        ],
      },
    ],
  },
  evt_fake_rich: {
    id: 'evt_fake_rich',
    title: '朋友圈翻车',
    body: '你发了张「高端局」照片，结果被熟人拆穿是店里样机。小美也看到了。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'delete',
        label: '秒删并装死',
        effects: [
          { type: 'affection', delta: -5 },
          { type: 'dignity', delta: -4 },
          { type: 'mood', delta: -5 },
        ],
      },
      {
        id: 'double',
        label: '硬刚：那是艺术',
        effects: [
          { type: 'affection', delta: -8 },
          { type: 'dignity', delta: -6 },
          { type: 'mood', delta: 2 },
        ],
      },
    ],
  },
  evt_ghost_date: {
    id: 'evt_ghost_date',
    title: '临时放鸽子',
    body: '约好的见面，你因为加班/搬砖鸽了。小美站在风里等了二十分钟。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      {
        id: 'taxi',
        label: '补请吃饭（-¥600）',
        effects: [
          { type: 'money', delta: -600 },
          { type: 'affection', delta: -2 },
          { type: 'mood', delta: -3 },
        ],
      },
      {
        id: 'text',
        label: '只发了句对不起',
        effects: [
          { type: 'affection', delta: -7 },
          { type: 'mood', delta: -5 },
        ],
      },
    ],
  },
  evt_ex_compare: {
    id: 'evt_ex_compare',
    title: '有人提了前男友',
    body: '聚会上有人随口：「她前男友可是买了房的。」空气突然安静。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'smile',
        label: '尴尬微笑',
        effects: [
          { type: 'affection', delta: -3 },
          { type: 'mood', delta: -8 },
        ],
      },
      {
        id: 'brag_back',
        label: '吹自己马上暴富',
        effects: [
          { type: 'affection', delta: -6 },
          { type: 'mood', delta: -2 },
          { type: 'dignity', delta: -2 },
        ],
      },
    ],
  },
  evt_game_addict: {
    id: 'evt_game_addict',
    title: '「你是不是只爱游戏」',
    body: '小美看见你连续熬夜火炬搬砖的记录：「我们好久没好好说话了。」',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      {
        id: 'promise',
        label: '保证少玩点',
        effects: [
          { type: 'affection', delta: -2 },
          { type: 'mood', delta: -2 },
        ],
      },
      {
        id: 'defend',
        label: '解释在赚钱娶你',
        effects: [
          { type: 'affection', delta: -5 },
          { type: 'mood', delta: 1 },
        ],
      },
    ],
  },
  evt_cold_war: {
    id: 'evt_cold_war',
    title: '小冷战',
    body: '因为一句「你怎么总是这样」，你们互不说话了好几天。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'first',
        label: '先低头求和',
        effects: [
          { type: 'affection', delta: -1 },
          { type: 'mood', delta: -3 },
          { type: 'dignity', delta: -1 },
        ],
      },
      {
        id: 'pride',
        label: '死要面子硬刚',
        effects: [
          { type: 'affection', delta: -10 },
          { type: 'mood', delta: -6 },
        ],
      },
    ],
  },
  evt_meet_parents_bad: {
    id: 'evt_meet_parents_bad',
    title: '她爸妈的眼神',
    body: '视频里露了一面。挂断后小美沉默很久：「他们……希望再了解了解你。」',
    priority: 'random',
    cooldownWeeks: 22,
    options: [
      {
        id: 'try',
        label: '表示会更努力',
        effects: [
          { type: 'affection', delta: -4 },
          { type: 'mood', delta: -5 },
          { type: 'dignity', delta: 1 },
        ],
      },
      {
        id: 'vent',
        label: '吐槽太势利',
        effects: [
          { type: 'affection', delta: -8 },
          { type: 'mood', delta: 2 },
          { type: 'dignity', delta: -4 },
        ],
      },
    ],
  },
  evt_forgot_day: {
    id: 'evt_forgot_day',
    title: '忘记小日子',
    body: '今天是你们认识满月/某个她记得的日子。你完全忘了。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      {
        id: 'gift_rush',
        label: '紧急补偿（-¥500）',
        effects: [
          { type: 'money', delta: -500 },
          { type: 'affection', delta: -3 },
          { type: 'mood', delta: -4 },
        ],
      },
      {
        id: 'forget',
        label: '装不知道',
        effects: [
          { type: 'affection', delta: -8 },
          { type: 'mood', delta: -3 },
        ],
      },
    ],
  },
  evt_boast_leaked: {
    id: 'evt_boast_leaked',
    title: '吹牛截图外传',
    body: '你跟朋友吹「彩礼小意思、火炬月入十万」，聊天记录流到了小美手机里。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'admit',
        label: '承认爱吹牛，求放过',
        effects: [
          { type: 'affection', delta: -7 },
          { type: 'dignity', delta: -5 },
          { type: 'mood', delta: -6 },
        ],
      },
      {
        id: 'deny',
        label: '说是被盗号',
        effects: [
          { type: 'affection', delta: -12 },
          { type: 'dignity', delta: -8 },
          { type: 'mood', delta: -4 },
        ],
      },
    ],
  },
  evt_distance: {
    id: 'evt_distance',
    title: '她说想冷静一下',
    body: '「最近有点累，我们都冷静几天吧。」对话框停在那里。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'space',
        label: '尊重她，少打扰',
        effects: [
          { type: 'affection', delta: -4 },
          { type: 'mood', delta: -8 },
        ],
      },
      {
        id: 'spam',
        label: '连环消息轰炸',
        effects: [
          { type: 'affection', delta: -9 },
          { type: 'mood', delta: -5 },
          { type: 'energy', delta: -10 },
        ],
      },
    ],
  },
  evt_value_clash: {
    id: 'evt_value_clash',
    title: '三观小摩擦',
    body: '聊到未来时，你随口说「钱到位什么都好说」。小美脸色变了。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      {
        id: 'soft',
        label: '改口：感情最重要',
        effects: [
          { type: 'affection', delta: -3 },
          { type: 'mood', delta: -2 },
        ],
      },
      {
        id: 'double_down',
        label: '坚持现实很重要',
        effects: [
          { type: 'affection', delta: -7 },
          { type: 'dignity', delta: 2 },
          { type: 'mood', delta: -4 },
        ],
      },
    ],
  },

  // ——— 火炬之光无限 / 搬砖相关 ———
  evt_torch_stolen: {
    id: 'evt_torch_stolen',
    title: '火炬被盗号了',
    body: '登录界面跳验证。公会群里有人刷：你号在低价甩通货。手机在抖。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      {
        id: 'appeal',
        label: '立刻申诉绑回（-¥300 买验证/电话卡）',
        effects: [
          { type: 'money', delta: -300 },
          { type: 'mood', delta: -8 },
          { type: 'energy', delta: -10 },
        ],
      },
      {
        id: 'give_up',
        label: '算了当捐了（资产蒸发）',
        effects: [
          { type: 'money', delta: -2500 },
          { type: 'mood', delta: -15 },
          { type: 'dignity', delta: -3 },
        ],
      },
      {
        id: 'rage',
        label: '怒骂客服三小时',
        effects: [
          { type: 'mood', delta: -6 },
          { type: 'energy', delta: -20 },
          { type: 'health', delta: -3 },
          { type: 'money', delta: -800 },
        ],
      },
    ],
  },
  evt_torch_ban: {
    id: 'evt_torch_ban',
    title: '疑似误封',
    body: '提示「检测到异常行为」。你发誓自己只是通宵怒肝，从没开挂。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'wait',
        label: '老实等解封（心情崩）',
        effects: [
          { type: 'mood', delta: -12 },
          { type: 'energy', delta: -5 },
        ],
      },
      {
        id: 'new_account',
        label: '重练号（时间与心血归零感）',
        effects: [
          { type: 'mood', delta: -10 },
          { type: 'money', delta: -500 },
          { type: 'dignity', delta: -2 },
        ],
      },
    ],
  },
  evt_torch_scam_trade: {
    id: 'evt_torch_scam_trade',
    title: '交易行被骗',
    body: '「先货后款兄弟。」你信了。通货没了，对面也没了。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'report',
        label: '举报并认栽',
        effects: [
          { type: 'money', delta: -1200 },
          { type: 'mood', delta: -10 },
          { type: 'dignity', delta: -1 },
        ],
      },
      {
        id: 'chase',
        label: '在频道里对线（更丢人）',
        effects: [
          { type: 'money', delta: -1200 },
          { type: 'mood', delta: -6 },
          { type: 'dignity', delta: -5 },
        ],
      },
    ],
  },
  evt_torch_drop_god: {
    id: 'evt_torch_drop_god',
    title: '欧了一发',
    body: '地牢里金光一闪。聊天框刷屏：？？？你吃什么香的。',
    priority: 'random',
    cooldownWeeks: 22,
    options: [
      {
        id: 'sell',
        label: '立刻出货套现',
        effects: [
          { type: 'money', delta: 3500 },
          { type: 'mood', delta: 12 },
        ],
      },
      {
        id: 'keep',
        label: '自己留着装逼',
        effects: [
          { type: 'mood', delta: 15 },
          { type: 'dignity', delta: 2 },
          { type: 'charm', delta: 1 },
        ],
      },
    ],
  },
  evt_torch_allnighter: {
    id: 'evt_torch_allnighter',
    title: '通宵排期',
    body: '新赛季开启。你告诉自己「就肝一晚上」，天已经亮了。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      {
        id: 'push',
        label: '再来一把',
        effects: [
          { type: 'money', delta: 800 },
          { type: 'health', delta: -8 },
          { type: 'energy', delta: -25 },
          { type: 'mood', delta: 3 },
        ],
      },
      {
        id: 'sleep',
        label: '强制关机睡觉',
        effects: [
          { type: 'energy', delta: 20 },
          { type: 'health', delta: 3 },
          { type: 'mood', delta: -2 },
        ],
      },
    ],
  },
  evt_torch_guild_drama: {
    id: 'evt_torch_guild_drama',
    title: '公会内讧',
    body: '团长卷通货跑路。兄弟们在群里互骂谁最先不做人。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      {
        id: 'leave',
        label: '退会保平安',
        effects: [
          { type: 'mood', delta: -5 },
          { type: 'money', delta: -200 },
        ],
      },
      {
        id: 'takeover',
        label: '站出来收拾残局',
        effects: [
          { type: 'dignity', delta: 4 },
          { type: 'energy', delta: -15 },
          { type: 'mood', delta: -3 },
          { type: 'money', delta: 400 },
        ],
      },
    ],
  },
  evt_torch_pay_skin: {
    id: 'evt_torch_pay_skin',
    title: '限定外观诱惑',
    body: '商城倒计时 02:59:59。你对自己说：就这一次。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      {
        id: 'buy',
        label: '冲动消费',
        effects: [
          { type: 'money', delta: -888 },
          { type: 'mood', delta: 10 },
          { type: 'dignity', delta: -2 },
        ],
      },
      {
        id: 'resist',
        label: '关掉客户端冷静',
        effects: [
          { type: 'mood', delta: -4 },
          { type: 'dignity', delta: 3 },
        ],
      },
    ],
  },
  evt_torch_xiaomei_catch: {
    id: 'evt_torch_xiaomei_catch',
    title: '她看到你在打火炬',
    body: '视频通话里背景是技能特效。小美：「你又在打游戏？」',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      {
        id: 'honest',
        label: '坦白：在搬砖赚钱',
        effects: [
          { type: 'affection', delta: -2 },
          { type: 'mood', delta: -3 },
          { type: 'dignity', delta: 1 },
        ],
      },
      {
        id: 'lie',
        label: '说在加班做表',
        effects: [
          { type: 'affection', delta: -6 },
          { type: 'mood', delta: -2 },
          { type: 'dignity', delta: -3 },
        ],
      },
      {
        id: 'invite',
        label: '邀请她看你欧一发',
        effects: [
          { type: 'affection', delta: 2 },
          { type: 'mood', delta: 5 },
          { type: 'energy', delta: -5 },
        ],
      },
    ],
  },
  evt_torch_rsi: {
    id: 'evt_torch_rsi',
    title: '鼠标手发作',
    body: '手腕发麻，指关节咔咔响。医生说：少玩点。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      {
        id: 'ignore',
        label: '贴个膏药继续肝',
        effects: [
          { type: 'health', delta: -6 },
          { type: 'money', delta: -50 },
          { type: 'mood', delta: 2 },
        ],
      },
      {
        id: 'rest_hand',
        label: '停手两天',
        effects: [
          { type: 'health', delta: 4 },
          { type: 'mood', delta: -6 },
          { type: 'energy', delta: 8 },
        ],
      },
    ],
  },
  evt_torch_patch: {
    id: 'evt_torch_patch',
    title: '版本大削弱',
    body: '公告：你的主力技能伤害下调。论坛哀嚎一片。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      {
        id: 'reroll',
        label: '重练新 BD（花钱买攻略/材料）',
        effects: [
          { type: 'money', delta: -600 },
          { type: 'mood', delta: -5 },
          { type: 'energy', delta: -10 },
        ],
      },
      {
        id: 'quit_season',
        label: '摆烂到下赛季',
        effects: [
          { type: 'mood', delta: -10 },
          { type: 'dignity', delta: -1 },
        ],
      },
    ],
  },

  // ——— 群友事件：仅 乐哥 / 黑哥 / 大亚当 / 冰环探索者 / 素质单男（约 32 条，正负各半）———
  evt_gf_lege_treat: {
    id: 'evt_gf_lege_treat',
    title: '乐哥请吃饭',
    body: '乐哥在群里发红包：「今天欧了，出来搓一顿。」你犹豫了两秒。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'go', label: '去，不吃白不吃', effects: [{ type: 'mood', delta: 10 }, { type: 'health', delta: 3 }, { type: 'money', delta: 200 }] },
      { id: 'busy', label: '说搬砖走不开', effects: [{ type: 'mood', delta: -2 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_gf_lege_flex: {
    id: 'evt_gf_lege_flex',
    title: '乐哥又在凡尔赛',
    body: '乐哥：「随便肝肝就毕业了，你们怎么这么慢。」群里一片死寂。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'clap', label: '尬吹两句', effects: [{ type: 'mood', delta: -4 }, { type: 'dignity', delta: -2 }] },
      { id: 'mute', label: '默默屏蔽', effects: [{ type: 'mood', delta: 3 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_gf_lege_loan: {
    id: 'evt_gf_lege_loan',
    title: '乐哥借钱',
    body: '乐哥：「周转三天，回头双倍请你。」历史消息里他上周也这么说。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'lend', label: '借 ¥500', effects: [{ type: 'money', delta: -500 }, { type: 'mood', delta: -3 }, { type: 'dignity', delta: 1 }] },
      { id: 'refuse', label: '婉拒', effects: [{ type: 'mood', delta: -1 }, { type: 'dignity', delta: 2 }] },
    ],
  },
  evt_gf_lege_job: {
    id: 'evt_gf_lege_job',
    title: '乐哥内推兼职',
    body: '乐哥：「我这边缺人手，一天管一顿饭还结钱。」',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'go', label: '去干两天', effects: [{ type: 'money', delta: 1100 }, { type: 'energy', delta: -20 }, { type: 'health', delta: -3 }, { type: 'mood', delta: 4 }] },
      { id: 'no', label: '专心搬砖', effects: [{ type: 'mood', delta: 1 }] },
    ],
  },
  evt_gf_lege_boost: {
    id: 'evt_gf_lege_boost',
    title: '乐哥送你加速',
    body: '乐哥：「体验卡还有时长，给你用。」游戏邮箱叮了一声。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'take', label: '笑纳', effects: [{ type: 'money', delta: 700 }, { type: 'mood', delta: 8 }, { type: 'energy', delta: -5 }] },
      { id: 'polite', label: '说下次请他', effects: [{ type: 'mood', delta: 5 }, { type: 'dignity', delta: 2 }] },
    ],
  },
  evt_gf_lege_spill: {
    id: 'evt_gf_lege_spill',
    title: '乐哥群里晒你糗事',
    body: '乐哥把你空大的录像发群里，配文：「古典艺术。」',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'laugh', label: '自嘲跟梗', effects: [{ type: 'mood', delta: 4 }, { type: 'charm', delta: 1 }] },
      { id: 'angry', label: '让他删', effects: [{ type: 'mood', delta: -8 }, { type: 'dignity', delta: -3 }] },
    ],
  },
  evt_gf_heige_carry: {
    id: 'evt_gf_heige_carry',
    title: '黑哥带飞',
    body: '黑哥私聊：「来，今晚带你刷，别 ren。」你手心出汗。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'join', label: '上号跟车', effects: [{ type: 'money', delta: 1500 }, { type: 'mood', delta: 8 }, { type: 'energy', delta: -15 }] },
      { id: 'pass', label: '今晚不行', effects: [{ type: 'mood', delta: -1 }] },
    ],
  },
  evt_gf_heige_rage: {
    id: 'evt_gf_heige_rage',
    title: '黑哥炸麦',
    body: '黑哥在语音里问候你全家操作：「这都能空大？」你耳膜在震。',
    priority: 'random',
    cooldownWeeks: 13,
    options: [
      { id: 'apologize', label: '连说对不起', effects: [{ type: 'mood', delta: -10 }, { type: 'dignity', delta: -4 }] },
      { id: 'quit_voice', label: '退出语音装死', effects: [{ type: 'mood', delta: -5 }, { type: 'energy', delta: 5 }] },
    ],
  },
  evt_gf_heige_gear: {
    id: 'evt_gf_heige_gear',
    title: '黑哥甩装备',
    body: '黑哥：「这件你用得上，友情价。」其实挺良心。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'buy', label: '买了（划算）', effects: [{ type: 'money', delta: -400 }, { type: 'mood', delta: 7 }, { type: 'charm', delta: 1 }] },
      { id: 'skip', label: '囊中羞涩', effects: [{ type: 'mood', delta: -2 }] },
    ],
  },
  evt_gf_heige_bet: {
    id: 'evt_gf_heige_bet',
    title: '黑哥赌约',
    body: '黑哥：「今晚谁先毕业谁请客。输的请奶茶。」',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'win', label: '拼命肝，居然赢了', effects: [{ type: 'money', delta: 80 }, { type: 'mood', delta: 9 }, { type: 'energy', delta: -18 }] },
      { id: 'lose', label: '输了请奶茶', effects: [{ type: 'money', delta: -60 }, { type: 'mood', delta: -3 }, { type: 'energy', delta: -12 }] },
    ],
  },
  evt_gf_heige_coach: {
    id: 'evt_gf_heige_coach',
    title: '黑哥复盘你操作',
    body: '黑哥发了你录屏批注：「这里不该交技能。」你被说中了。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'fix', label: '按他说的改', effects: [{ type: 'money', delta: 700 }, { type: 'mood', delta: 5 }, { type: 'energy', delta: -8 }] },
      { id: 'pride', label: '嘴硬不改', effects: [{ type: 'mood', delta: -3 }, { type: 'dignity', delta: -1 }] },
    ],
  },
  evt_gf_heige_night: {
    id: 'evt_gf_heige_night',
    title: '黑哥拉通宵',
    body: '黑哥：「就差一个人，成团了。」窗外鸟已经在叫。',
    priority: 'random',
    cooldownWeeks: 13,
    options: [
      { id: 'go', label: '上了', effects: [{ type: 'money', delta: 600 }, { type: 'health', delta: -7 }, { type: 'energy', delta: -25 }, { type: 'mood', delta: 4 }] },
      { id: 'sleep', label: '睡觉更重要', effects: [{ type: 'health', delta: 3 }, { type: 'energy', delta: 15 }, { type: 'mood', delta: -1 }] },
    ],
  },
  evt_gf_adam_invest: {
    id: 'evt_gf_adam_invest',
    title: '大亚当的理财课',
    body: '大亚当：「跟我这个仓位，稳的。」图表花里胡哨。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      { id: 'follow', label: '跟一波（小赌）', effects: [{ type: 'money', delta: 800 }, { type: 'mood', delta: 6 }] },
      { id: 'no', label: '已读不回', effects: [{ type: 'mood', delta: 1 }] },
    ],
  },
  evt_gf_adam_rekt: {
    id: 'evt_gf_adam_rekt',
    title: '大亚当带崩盘',
    body: '大亚当凌晨发：「=======。」你的跟单界面一片血红。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'cut', label: '割肉离场', effects: [{ type: 'money', delta: -1800 }, { type: 'mood', delta: -12 }] },
      { id: 'hold', label: '加仓回本（？）', effects: [{ type: 'money', delta: -2800 }, { type: 'mood', delta: -8 }, { type: 'dignity', delta: -2 }] },
    ],
  },
  evt_gf_adam_lecture: {
    id: 'evt_gf_adam_lecture',
    title: '大亚当深夜训话',
    body: '大亚当连麦复盘你的人生选择：「你这节奏，彩礼遥遥无期。」',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'listen', label: '硬着头皮听', effects: [{ type: 'mood', delta: -8 }, { type: 'dignity', delta: -3 }, { type: 'energy', delta: -10 }] },
      { id: 'hangup', label: '网络卡了（挂断）', effects: [{ type: 'mood', delta: 2 }, { type: 'dignity', delta: -1 }] },
    ],
  },
  evt_gf_adam_party: {
    id: 'evt_gf_adam_party',
    title: '大亚当局',
    body: '大亚当组局线下：咖啡、投影、复盘市场。你被@了。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      { id: 'join', label: '到场社交', effects: [{ type: 'money', delta: -150 }, { type: 'mood', delta: 7 }, { type: 'charm', delta: 1 }, { type: 'dignity', delta: 2 }] },
      { id: 'skip', label: '潜水', effects: [{ type: 'mood', delta: -2 }] },
    ],
  },
  evt_gf_adam_tip: {
    id: 'evt_gf_adam_tip',
    title: '大亚当塞你干货',
    body: '大亚当转发一篇报告：「这逻辑你搬砖也能用。」你居然看懂了两句。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'read', label: '认真读完', effects: [{ type: 'money', delta: 500 }, { type: 'mood', delta: 5 }, { type: 'energy', delta: -8 }] },
      { id: 'collect', label: '收藏吃灰', effects: [{ type: 'mood', delta: 2 }] },
    ],
  },
  evt_gf_adam_flex_car: {
    id: 'evt_gf_adam_flex_car',
    title: '大亚当晒车',
    body: '大亚当发朋友圈截图到群：「新入手。」配图角度很专业。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'envy', label: '心态微妙', effects: [{ type: 'mood', delta: -6 }, { type: 'dignity', delta: -1 }] },
      { id: 'cheer', label: '真诚恭喜', effects: [{ type: 'mood', delta: 3 }, { type: 'dignity', delta: 2 }] },
    ],
  },
  evt_gf_ice_share: {
    id: 'evt_gf_ice_share',
    title: '冰环探索者发攻略',
    body: '冰环探索者贴了一篇万字图文：「赛季最优路径，别走歪了。」',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'learn', label: '照着肝，省时间', effects: [{ type: 'money', delta: 900 }, { type: 'mood', delta: 5 }, { type: 'energy', delta: -8 }] },
      { id: 'thanks', label: '表情包感谢', effects: [{ type: 'mood', delta: 3 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_gf_ice_map: {
    id: 'evt_gf_ice_map',
    title: '冰环探索者带迷路',
    body: '冰环探索者：「跟我走捷径。」三小时后你们还在图里转圈。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'blame', label: '阴阳一句', effects: [{ type: 'mood', delta: -6 }, { type: 'energy', delta: -20 }, { type: 'dignity', delta: -2 }] },
      { id: 'laugh', label: '自嘲跟笑', effects: [{ type: 'mood', delta: -3 }, { type: 'energy', delta: -15 }, { type: 'money', delta: -100 }] },
    ],
  },
  evt_gf_ice_item: {
    id: 'evt_gf_ice_item',
    title: '冰环探索者掉好东西',
    body: '冰环探索者：「滚到了，不需要，给你。」游戏邮件叮了一声。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      { id: 'accept', label: '笑纳并感谢', effects: [{ type: 'money', delta: 1200 }, { type: 'mood', delta: 10 }] },
      { id: 'share', label: '转手分群友一点', effects: [{ type: 'money', delta: 600 }, { type: 'mood', delta: 8 }, { type: 'dignity', delta: 3 }] },
    ],
  },
  evt_gf_ice_bug: {
    id: 'evt_gf_ice_bug',
    title: '冰环探索者发现BUG',
    body: '冰环探索者：「坐标发你们了，趁热。」你知道这可能被修。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'abuse', label: '赶紧刷一波', effects: [{ type: 'money', delta: 2000 }, { type: 'mood', delta: 6 }, { type: 'dignity', delta: -3 }] },
      { id: 'report', label: '劝他别传', effects: [{ type: 'mood', delta: 2 }, { type: 'dignity', delta: 4 }] },
    ],
  },
  evt_gf_ice_care: {
    id: 'evt_gf_ice_care',
    title: '冰环探索者劝你睡觉',
    body: '冰环探索者：「别通宵了，地图明天还在。」附带作息表。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'accept', label: '听劝', effects: [{ type: 'health', delta: 5 }, { type: 'energy', delta: 12 }, { type: 'mood', delta: 5 }] },
      { id: 'ignore', label: '再来一把', effects: [{ type: 'health', delta: -4 }, { type: 'mood', delta: 2 }, { type: 'money', delta: 300 }] },
    ],
  },
  evt_gf_ice_leak: {
    id: 'evt_gf_ice_leak',
    title: '冰环探索者剧透剧情',
    body: '冰环探索者在群里剧透你还没打的副本。你已经看到了。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'spoiled', label: '心态崩了', effects: [{ type: 'mood', delta: -8 }, { type: 'energy', delta: -5 }] },
      { id: 'mute', label: '退群三分钟冷静', effects: [{ type: 'mood', delta: -3 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_gf_suzhi_gift: {
    id: 'evt_gf_suzhi_gift',
    title: '素质单男发红包',
    body: '素质单男：「兄弟们，一点心意，别见外。」金额不小。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'take', label: '谢谢老板', effects: [{ type: 'money', delta: 666 }, { type: 'mood', delta: 8 }] },
      { id: 'return', label: '不好意思，回个表情', effects: [{ type: 'mood', delta: 4 }, { type: 'dignity', delta: 2 }] },
    ],
  },
  evt_gf_suzhi_toxic: {
    id: 'evt_gf_suzhi_toxic',
    title: '素质单男开麦输出',
    body: '素质单男素质极高地评价了你的每一次走位，用词丰富。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'endure', label: '忍着听完', effects: [{ type: 'mood', delta: -12 }, { type: 'dignity', delta: -5 }, { type: 'health', delta: -2 }] },
      { id: 'kick', label: '举报/退队', effects: [{ type: 'mood', delta: -4 }, { type: 'dignity', delta: 1 }, { type: 'energy', delta: -5 }] },
    ],
  },
  evt_gf_suzhi_date_mock: {
    id: 'evt_gf_suzhi_date_mock',
    title: '素质单男嘲你追人',
    body: '素质单男：「还追小美呢？你看你这德行。」语音转文字特别清晰。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'argue', label: '回喷', effects: [{ type: 'mood', delta: -6 }, { type: 'dignity', delta: -2 }, { type: 'affection', delta: -1 }] },
      { id: 'ignore', label: '装没看见', effects: [{ type: 'mood', delta: -4 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_gf_suzhi_help: {
    id: 'evt_gf_suzhi_help',
    title: '素质单男突然靠谱',
    body: '素质单男远程帮你改了键位和过滤器：「谢我就完了。」',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'thank', label: '真心感谢', effects: [{ type: 'mood', delta: 8 }, { type: 'money', delta: 400 }, { type: 'energy', delta: 5 }] },
      { id: 'redpack', label: '发个红包回礼', effects: [{ type: 'money', delta: -50 }, { type: 'mood', delta: 10 }, { type: 'dignity', delta: 2 }] },
    ],
  },
  evt_gf_suzhi_pk: {
    id: 'evt_gf_suzhi_pk',
    title: '素质单男约 PK',
    body: '素质单男：「单挑，输的发红包。」你的胜率……微妙。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'win', label: '意外赢了', effects: [{ type: 'money', delta: 50 }, { type: 'mood', delta: 11 }, { type: 'dignity', delta: 2 }] },
      { id: 'lose', label: '寄了，发红包', effects: [{ type: 'money', delta: -50 }, { type: 'mood', delta: -6 }, { type: 'dignity', delta: -1 }] },
    ],
  },
  evt_gf_suzhi_virus: {
    id: 'evt_gf_suzhi_virus',
    title: '素质单男安利「脚本」',
    body: '素质单男：「这助手真香。」杀毒软件已经在报警。',
    priority: 'random',
    cooldownWeeks: 17,
    options: [
      { id: 'run', label: '手贱运行', effects: [{ type: 'money', delta: -1500 }, { type: 'mood', delta: -14 }, { type: 'dignity', delta: -4 }] },
      { id: 'delete', label: '删除并警告他', effects: [{ type: 'mood', delta: 3 }, { type: 'dignity', delta: 3 }] },
    ],
  },
  evt_gf_qun_spam: {
    id: 'evt_gf_qun_spam',
    title: '群消息爆炸',
    body: '乐哥、黑哥、大亚当同时@全体。冰环探索者还在刷攻略。你的手机像按摩仪。',
    priority: 'random',
    cooldownWeeks: 12,
    options: [
      { id: 'read_all', label: '全看完', effects: [{ type: 'energy', delta: -12 }, { type: 'mood', delta: -5 }] },
      { id: 'dnd', label: '免打扰', effects: [{ type: 'mood', delta: 4 }, { type: 'energy', delta: 5 }] },
    ],
  },
  evt_gf_qun_banquet: {
    id: 'evt_gf_qun_banquet',
    title: '群友聚会 AA',
    body: '乐哥牵头，黑哥订座，大亚当买单失败，素质单男开始输出，最后还是 AA。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'go', label: '到场', effects: [{ type: 'money', delta: -220 }, { type: 'mood', delta: 12 }, { type: 'charm', delta: 1 }, { type: 'health', delta: 2 }] },
      { id: 'skip', label: '在家搬砖', effects: [{ type: 'money', delta: 400 }, { type: 'mood', delta: -4 }, { type: 'energy', delta: -10 }] },
    ],
  },
  evt_gf_voice_room: {
    id: 'evt_gf_voice_room',
    title: '语音房修罗场',
    body: '素质单男和冰环探索者吵起来了。乐哥在中间劝架，黑哥在旁边拱火，大亚当复盘谁有理。',
    priority: 'random',
    cooldownWeeks: 13,
    options: [
      { id: 'mediate', label: '劝架', effects: [{ type: 'mood', delta: -7 }, { type: 'dignity', delta: 2 }, { type: 'energy', delta: -10 }] },
      { id: 'leave', label: '溜了', effects: [{ type: 'mood', delta: 3 }, { type: 'energy', delta: 5 }] },
    ],
  },
  evt_gf_five_redpack: {
    id: 'evt_gf_five_redpack',
    title: '五人群红包雨',
    body: '乐哥、黑哥、大亚当、冰环探索者、素质单男轮流发拼手气。你手速决定命运。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'grab', label: '手速拼红包', effects: [{ type: 'money', delta: 128 }, { type: 'mood', delta: 7 }] },
      { id: 'late', label: '手慢无', effects: [{ type: 'mood', delta: -2 }] },
    ],
  },
  evt_gf_five_review: {
    id: 'evt_gf_five_review',
    title: '五人轮流点评你',
    body: '群里开始轮流复盘你的搬砖与追美进度。每人一句，句句在点上。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'take', label: '当激励听', effects: [{ type: 'mood', delta: 6 }, { type: 'dignity', delta: 1 }, { type: 'energy', delta: -5 }] },
      { id: 'hurt', label: '破防', effects: [{ type: 'mood', delta: -10 }, { type: 'dignity', delta: -3 }] },
    ],
  },

  // ——— 新增：正面 / 负面约各半 ———
  evt_salary_snack: {
    id: 'evt_salary_snack',
    title: '老板突然发零食',
    body: '工位上多了一箱牛奶和面包，附言：「别累死。」你感动了三秒，然后继续加班。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'eat', label: '先干为敬', effects: [{ type: 'mood', delta: 8 }, { type: 'energy', delta: 8 }, { type: 'health', delta: 2 }] },
      { id: 'share', label: '分给同事', effects: [{ type: 'mood', delta: 5 }, { type: 'dignity', delta: 3 }] },
    ],
  },
  evt_lucky_refund: {
    id: 'evt_lucky_refund',
    title: '意外退款到账',
    body: '三年前的购物纠纷突然退款成功。你盯着短信，怀疑是诈骗——然后钱真到了。',
    priority: 'random',
    cooldownWeeks: 22,
    options: [
      { id: 'keep', label: '笑纳', effects: [{ type: 'money', delta: 680 }, { type: 'mood', delta: 10 }] },
      { id: 'bride', label: '先塞进彩礼梦', effects: [{ type: 'money', delta: 680 }, { type: 'mood', delta: 6 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_park_music: {
    id: 'evt_park_music',
    title: '公园免费演出',
    body: '路过市民公园，大爷乐队在唱老歌，人也不多。晚风意外舒服。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'listen', label: '坐下听完', effects: [{ type: 'mood', delta: 12 }, { type: 'energy', delta: 5 }, { type: 'charm', delta: 1 }] },
      { id: 'record', label: '录一段发给小美', effects: [{ type: 'mood', delta: 6 }, { type: 'affection', delta: 2 }, { type: 'setLastSocial' }] },
    ],
  },
  evt_good_sleep: {
    id: 'evt_good_sleep',
    title: '睡了个回笼觉',
    body: '闹钟没响，你却自然醒了。窗外阳光不刺眼，像系统偷偷给你回满血。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'stretch', label: '伸个懒腰起床', effects: [{ type: 'energy', delta: 20 }, { type: 'health', delta: 4 }, { type: 'mood', delta: 8 }] },
    ],
  },
  evt_stranger_help: {
    id: 'evt_stranger_help',
    title: '扶了老人过马路',
    body: '红绿灯前你下意识扶了一把。老人塞给你一颗糖：「小伙子不错。」',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'accept', label: '收下糖', effects: [{ type: 'dignity', delta: 5 }, { type: 'mood', delta: 7 }, { type: 'charm', delta: 1 }] },
      { id: 'refuse', label: '婉拒只要谢', effects: [{ type: 'dignity', delta: 6 }, { type: 'mood', delta: 4 }] },
    ],
  },
  evt_xiaomei_meme: {
    id: 'evt_xiaomei_meme',
    title: '小美发来表情包',
    body: '她甩来一张猫猫表情包，配文：「今天也要搬砖吗？」你不知道回什么，但嘴角先动了。',
    priority: 'random',
    cooldownWeeks: 12,
    options: [
      { id: 'cute', label: '回一串猫猫', effects: [{ type: 'affection', delta: 3 }, { type: 'mood', delta: 10 }, { type: 'setLastSocial' }] },
      { id: 'honest', label: '认真汇报进度', effects: [{ type: 'affection', delta: 2 }, { type: 'mood', delta: 5 }, { type: 'setLastSocial' }] },
    ],
  },
  evt_coupon_windfall: {
    id: 'evt_coupon_windfall',
    title: '外卖神券降临',
    body: '系统塞给你一张离谱满减券，今天的晚饭突然变得「可规划」。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'feast', label: '点顿好的', effects: [{ type: 'money', delta: -25 }, { type: 'mood', delta: 11 }, { type: 'energy', delta: 6 }] },
      { id: 'save', label: '点便宜的省着', effects: [{ type: 'money', delta: 40 }, { type: 'mood', delta: 4 }] },
    ],
  },
  evt_skill_praise: {
    id: 'evt_skill_praise',
    title: '领导当众夸你',
    body: '周会上领导点名表扬你「靠谱」。同事眼神复杂，你装作淡定。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      { id: 'humble', label: '谦虚接下', effects: [{ type: 'dignity', delta: 4 }, { type: 'mood', delta: 8 }, { type: 'charm', delta: 1 }] },
      { id: 'ask', label: '顺便要资源', effects: [{ type: 'money', delta: 500 }, { type: 'mood', delta: 5 }, { type: 'dignity', delta: 1 }] },
    ],
  },

  evt_phone_crack: {
    id: 'evt_phone_crack',
    title: '手机屏碎了',
    body: '从裤袋滑落，屏幕开出一朵花。维修报价让你怀疑人生。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'fix', label: '修（-¥600）', effects: [{ type: 'money', delta: -600 }, { type: 'mood', delta: -6 }] },
      { id: 'tape', label: '贴膜硬撑', effects: [{ type: 'mood', delta: -10 }, { type: 'dignity', delta: -2 }, { type: 'charm', delta: -1 }] },
    ],
  },
  evt_traffic_ticket: {
    id: 'evt_traffic_ticket',
    title: '电子眼的凝视',
    body: '短信提醒：违法停车。照片里你的车（或共享单车）很清楚。',
    priority: 'random',
    cooldownWeeks: 20,
    options: [
      { id: 'pay', label: '认栽交罚款（-¥200）', effects: [{ type: 'money', delta: -200 }, { type: 'mood', delta: -5 }, { type: 'dignity', delta: -1 }] },
      { id: 'rage', label: '先破防再交', effects: [{ type: 'money', delta: -200 }, { type: 'mood', delta: -10 }, { type: 'health', delta: -2 }] },
    ],
  },
  evt_rain_soak: {
    id: 'evt_rain_soak',
    title: '暴雨没带伞',
    body: '出地铁的瞬间天空裂开。你冲刺回家，像落汤搬砖侠。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'run', label: '硬冲', effects: [{ type: 'health', delta: -4 }, { type: 'mood', delta: -8 }, { type: 'energy', delta: -10 }] },
      { id: 'buy', label: '买把破伞（-¥25）', effects: [{ type: 'money', delta: -25 }, { type: 'mood', delta: -3 }, { type: 'health', delta: -1 }] },
    ],
  },
  evt_work_rework: {
    id: 'evt_work_rework',
    title: '需求又改了',
    body: '客户：「小改一下。」附件里是整页红字。你的周末开始蒸发。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'do', label: '连夜改完', effects: [{ type: 'energy', delta: -25 }, { type: 'mood', delta: -8 }, { type: 'health', delta: -3 }, { type: 'money', delta: 300 }] },
      { id: 'push', label: '推到周一', effects: [{ type: 'mood', delta: -4 }, { type: 'dignity', delta: -2 }] },
    ],
  },
  evt_bad_takeout: {
    id: 'evt_bad_takeout',
    title: '外卖翻车',
    body: '包装精美，内容抽象。吃完三小时后，胃开始发表演讲。',
    priority: 'random',
    cooldownWeeks: 15,
    options: [
      { id: 'endure', label: '硬抗', effects: [{ type: 'health', delta: -8 }, { type: 'mood', delta: -7 }, { type: 'energy', delta: -10 }] },
      { id: 'medicine', label: '买药（-¥45）', effects: [{ type: 'money', delta: -45 }, { type: 'health', delta: -3 }, { type: 'mood', delta: -4 }] },
    ],
  },
  evt_insomnia: {
    id: 'evt_insomnia',
    title: '凌晨三点的天花板',
    body: '你数羊、数彩礼、数群友黑话，还是睡不着。手机亮度像审判。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'scroll', label: '继续刷', effects: [{ type: 'energy', delta: -15 }, { type: 'mood', delta: -6 }, { type: 'health', delta: -2 }] },
      { id: 'milk', label: '热牛奶硬睡（-¥12）', effects: [{ type: 'money', delta: -12 }, { type: 'energy', delta: -6 }, { type: 'mood', delta: -2 }] },
    ],
  },
  evt_classmate_flex: {
    id: 'evt_classmate_flex',
    title: '同学晒年终奖',
    body: '朋友圈九宫格：海边、跑车、数字。你默默点了个赞，然后关掉。',
    priority: 'random',
    cooldownWeeks: 18,
    options: [
      { id: 'like', label: '点赞装死', effects: [{ type: 'mood', delta: -9 }, { type: 'dignity', delta: -2 }] },
      { id: 'mute', label: '屏蔽三天', effects: [{ type: 'mood', delta: -4 }, { type: 'dignity', delta: 1 }] },
    ],
  },
  evt_group_debt_joke: {
    id: 'evt_group_debt_joke',
    title: '群友「开玩笑」催债',
    body: '乐哥：「上次请你那顿什么时候回请？」后面跟了三个奸笑表情。',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'pay', label: '红包了事（-¥88）', effects: [{ type: 'money', delta: -88 }, { type: 'mood', delta: -3 }, { type: 'dignity', delta: 1 }] },
      { id: 'joke', label: '用梗糊弄', effects: [{ type: 'mood', delta: -6 }, { type: 'dignity', delta: -2 }] },
    ],
  },
  evt_xiaomei_busy: {
    id: 'evt_xiaomei_busy',
    title: '小美说这周很忙',
    body: '她回：「最近项目疯了，可能回消息慢。」语气正常，你却开始脑补一百种剧情。',
    priority: 'random',
    cooldownWeeks: 14,
    options: [
      { id: 'support', label: '体贴鼓励', effects: [{ type: 'affection', delta: 1 }, { type: 'mood', delta: -2 }, { type: 'setLastSocial' }] },
      { id: 'overthink', label: '连发关心轰炸', effects: [{ type: 'affection', delta: -3 }, { type: 'mood', delta: -8 }, { type: 'setLastSocial' }] },
    ],
  },
  evt_missed_call: {
    id: 'evt_missed_call',
    title: '错过父母来电',
    body: '未接来电 2 通。回拨时那边说：「没事，就是问问你吃了吗。」',
    priority: 'random',
    cooldownWeeks: 16,
    options: [
      { id: 'talk', label: '聊半小时', effects: [{ type: 'mood', delta: 4 }, { type: 'energy', delta: -8 }, { type: 'dignity', delta: 2 }] },
      { id: 'short', label: '草草说在忙', effects: [{ type: 'mood', delta: -5 }, { type: 'dignity', delta: -1 }] },
    ],
  },
}

/** 常规随机池（含大量好感下行事件以增难度） */
export const RANDOM_EVENT_IDS = [
  'evt_bonus',
  'evt_flu',
  'evt_found_money',
  'evt_neighbor',
  'evt_gym_discount',
  'evt_scam',
  'evt_old_friend',
  'evt_charity',
  'evt_invest_tip',
  'evt_parent_call',
  // 火炬相关（提高权重）
  'evt_torch_stolen',
  'evt_torch_stolen',
  'evt_torch_ban',
  'evt_torch_scam_trade',
  'evt_torch_scam_trade',
  'evt_torch_drop_god',
  'evt_torch_allnighter',
  'evt_torch_allnighter',
  'evt_torch_guild_drama',
  'evt_torch_pay_skin',
  'evt_torch_rsi',
  'evt_torch_patch',
  'evt_torch_xiaomei_catch',
  'evt_torch_xiaomei_catch',
  // 群友事件：仅 乐哥/黑哥/大亚当/冰环探索者/素质单男
  'evt_gf_lege_treat',
  'evt_gf_lege_flex',
  'evt_gf_lege_loan',
  'evt_gf_lege_job',
  'evt_gf_lege_boost',
  'evt_gf_lege_spill',
  'evt_gf_heige_carry',
  'evt_gf_heige_rage',
  'evt_gf_heige_gear',
  'evt_gf_heige_bet',
  'evt_gf_heige_coach',
  'evt_gf_heige_night',
  'evt_gf_adam_invest',
  'evt_gf_adam_rekt',
  'evt_gf_adam_lecture',
  'evt_gf_adam_party',
  'evt_gf_adam_tip',
  'evt_gf_adam_flex_car',
  'evt_gf_ice_share',
  'evt_gf_ice_map',
  'evt_gf_ice_item',
  'evt_gf_ice_bug',
  'evt_gf_ice_care',
  'evt_gf_ice_leak',
  'evt_gf_suzhi_gift',
  'evt_gf_suzhi_toxic',
  'evt_gf_suzhi_date_mock',
  'evt_gf_suzhi_help',
  'evt_gf_suzhi_pk',
  'evt_gf_suzhi_virus',
  'evt_gf_qun_spam',
  'evt_gf_qun_banquet',
  'evt_gf_voice_room',
  'evt_gf_five_redpack',
  'evt_gf_five_review',
  // 新增正面（与负面等量列入，平衡随机池）
  'evt_salary_snack',
  'evt_lucky_refund',
  'evt_park_music',
  'evt_good_sleep',
  'evt_stranger_help',
  'evt_xiaomei_meme',
  'evt_coupon_windfall',
  'evt_skill_praise',
  // 新增负面
  'evt_phone_crack',
  'evt_traffic_ticket',
  'evt_rain_soak',
  'evt_work_rework',
  'evt_bad_takeout',
  'evt_insomnia',
  'evt_classmate_flex',
  'evt_group_debt_joke',
  'evt_xiaomei_busy',
  'evt_missed_call',
  // 好感下行（略降重复权重，避免全是虐）
  'evt_late_reply',
  'evt_office_rumor',
  'evt_fake_rich',
  'evt_ghost_date',
  'evt_ex_compare',
  'evt_game_addict',
  'evt_cold_war',
  'evt_meet_parents_bad',
  'evt_forgot_day',
  'evt_boast_leaked',
  'evt_distance',
  'evt_value_clash',
] as const

/** 仅在已结识小美后才进随机池的下行事件 */
export const AFFECTION_DOWN_EVENT_IDS = [
  'evt_late_reply',
  'evt_office_rumor',
  'evt_fake_rich',
  'evt_ghost_date',
  'evt_ex_compare',
  'evt_game_addict',
  'evt_cold_war',
  'evt_meet_parents_bad',
  'evt_forgot_day',
  'evt_boast_leaked',
  'evt_distance',
  'evt_value_clash',
  'evt_torch_xiaomei_catch',
  'evt_xiaomei_busy',
] as const

/** 正面向随机（可与综合池并用） */
export const POSITIVE_EVENT_IDS = [
  'evt_bonus',
  'evt_found_money',
  'evt_neighbor',
  'evt_gym_discount',
  'evt_salary_snack',
  'evt_lucky_refund',
  'evt_park_music',
  'evt_good_sleep',
  'evt_stranger_help',
  'evt_xiaomei_meme',
  'evt_coupon_windfall',
  'evt_skill_praise',
  'evt_gf_lege_treat',
  'evt_gf_heige_carry',
  'evt_gf_suzhi_help',
  'evt_gf_five_redpack',
] as const
