# 设计文档：模拟人生游戏「伦哥哥的追美之路」

| 字段 | 内容 |
|------|------|
| **文档标题** | 伦哥哥的追美之路 — 系统设计与实现规格 |
| **作者** | TBD |
| **日期** | 2026-07-15 |
| **状态** | Draft（Rev 2.3 — 对外文案与 MVP 立绘决议落地） |
| **仓库** | `/Users/icepoint1999/code/tli-alun-life`（空仓库，从零实现） |
| **目标受众** | 实现工程师 / 数值策划 / UI 实现 |

---

## Overview

「伦哥哥的追美之路」是一款**单机、数值驱动、中文界面**的人生模拟游戏。玩家扮演**伦哥哥**，在约 **2 小时**内通过打工、火炬搬砖、特殊兼职、投资等途径向**彩礼池**存入足够资金，并通过约会、送礼、提升形象等途径拉高 **NPC 小美** 的好感度。

**胜利流程（三道门，对外话术分层）：**

1. **解锁求婚（双条件）：** `bridePriceFund >= 500_000` **且** `affection >= 100` → UI 高亮「可以求婚了」（**尚未通关**）。
2. **执行求婚（独立行动 + RNG 检定）：** 玩家点击求婚，扣彩礼、结算成功率（见 §4.9）。
3. **通关：** 仅当求婚检定**成功** → `ending_marriage_success`。

失败不自动通关：求婚失败有明确经济与保底规则（部分退款 + 次数怜悯 + 第 3 次必成），避免晚年软锁。若拖到 **30 岁**仍未通关，或健康归零，则进入失败结局分支。

技术上采用 **Vite + React + TypeScript** 纯前端方案，本地 `localStorage` 存档，桌面优先、移动端可玩。表现层以**文字 + 简单立绘/图标 UI** 为主，不做 3D/重动画。本文给出可直接编码的 **Core Loop、数值表、状态机、存档结构、事件骨架、目录划分与 PR 切片**。

> **对外文案约定：** 设计文档可用「特殊兼职」作机制/平衡类别称呼；**玩家可见 UI / README 灰色路径显示名固定为「夜班礼仪顾问」**（`actionId: side_hustle`），全部走 `content/copy.ts`。**禁止**在 README/UI 使用内部玩笑名。

---

## Background & Motivation

### 为什么做

- 仓库为空，需要一份**实现级**设计，避免边写边猜数值与流程。
- 核心笑点与玩法张力来自「打工人追梦/追人」：高收益路径往往伤健康、伤体面、伤好感；稳妥路径慢，逼近年龄墙。
- 需在 **2 小时主线**内完成完整弧线（相识→暧昧→告白→求婚），并支持重玩（不同赚钱路线、不同结局）。

### 当前状态

- 无既有代码、无资产管线、无存档协议。
- 需同时定义：玩法规则、UI 信息架构、工程模块边界、内容生产最小集（**5 主线 + 15 随机 = 20 个事件定义**）。

### 痛点（设计要解决的）

| 痛点 | 设计对策 |
|------|----------|
| 数值爆炸 | 核心属性 ≤ 8 个；派生属性由装备/技能只读计算 |
| 2 小时节奏失控 | 行动驱动时间 + 明确时间成本表 + 阶段目标 |
| 送礼刷好感 / 副业刷钱 | 礼物耗时+软顶+约会前置；副业降收益+门槛+暴露 |
| 成人向尺度 | 符号化文案/图标，无露骨描写；README 禁用内部梗名 |
| 空项目范围蔓延 | 明确 Non-Goals；MVP 只做主线通关 |

---

## Goals & Non-Goals

### Goals

1. 完整可通关主线：**双条件解锁求婚 + 求婚检定成功**为唯一胜利；30 岁/健康归零失败；MVP **5 种结局**（见 §8）。
2. 至少 **4 种赚钱途径**（打工、火炬搬砖、特殊兼职、投资），数值闭环可算，且无单一严格支配策略。
3. 行动驱动时间系统；起始 **22 岁**，截止 **30 岁**。
4. 主界面固定布局：中心立绘+属性，四周装备/资产，下方行动。
5. 本地存档/读档/自动存档；中文 UI。
6. **MVP 事件：5 主线 + 15 随机/条件 = 20 个 `GameEventDef`**。
7. 工程可增量交付（见 PR Plan）。

### Non-Goals（明确不做）

- 多人联机、排行榜、账号系统。
- 3D、复杂战斗、开放大地图。
- 完整恋爱 AVG 分支剧情树（以数值+短事件为主，不做上百条长对话）。
- 真实色情内容与露骨描写。
- 服务端权威逻辑、反作弊。
- 首版不做 Mod 系统、成就云同步、多语言。
- **`ending_propose_eternal_wait` 不在 MVP**（v1.1 候选）。

---

## Key Decisions

| # | 决策 | 选择 | 理由 |
|---|------|------|------|
| K1 | 技术栈 | **Vite + React 18 + TypeScript + Zustand** | 空仓库最快落地；数值 UI 用 React 足够；Zustand 轻量适合单一 GameState |
| K2 | 渲染风格 | **DOM/CSS UI**；立绘见 **K18**；不用 Phaser/Pixi | 内容是数值+事件，引擎开销无收益；桌面优先布局更易做 |
| K3 | 时间模型 | **行动驱动，最小单位「周」**；年龄按周累加 | 避免实时挂机；周粒度兼顾打工月薪换算与短行动（约会/休息） |
| K4 | 起始/截止年龄 | **22 → 30**（可用寿命 8 年 = 416 周） | 贴合「三十而立前成家」叙事；节奏更紧 |
| K5 | 胜利结构 | **双条件仅解锁求婚**；求婚为独立 RNG；失败经济见 §4.9（50% 退款 + 怜悯 + 第 3 次必成） | 避免 Overview「双条件即通关」与检定冲突；防止晚年软锁 |
| K6 | 彩礼资金 | 独立字段 `bridePriceFund`（从现金划入） | 防止玩家把全部现金当彩礼又无法生活；增加存/取决策 |
| K7 | 灰色路径 id | 代码 id: **`side_hustle`**；机制类别可称「特殊兼职」 | 高收益+多维惩罚；尺度可控 |
| K8 | 火炬搬砖 | 高金高伤，**直接扣健康与「寿命周」**（额外衰老） | 核心黑色喜剧机制：用命换钱 |
| K9 | 存档 | `localStorage` 单槽 + 导出 JSON；schemaVersion 迁移 | 单机够用；版本字段避免改字段后坏档 |
| K10 | 随机 | **seeded RNG**（mulberry32），写入存档 | 可复现调试；重玩可新 seed |
| K11 | 内容量 MVP | **5 主线 + 15 随机 = 20 事件定义** | 统一 Goals/PR 计数，撑满 2 小时 |
| K12 | 状态机 | `GamePhase = title \| playing \| confirm_action \| event \| shop \| ending`（**无 gameover**） | 失败也走 `ending` + `endingId`，减少相位分叉 bug |
| K13 | 好感唯一源 | **`player.affection` 唯一写入**；`XiaomeiState` 只存阶段/社交元数据 | 消灭 §5/§9 双写分歧 |
| K14 | 装备模型 | 装备**不改 base 属性**，只贡献 `effectiveCharm` / `effectiveDignity` 等 | 社交门控与求婚统一读 effective* |
| K15 | 礼物经济 | 礼物 **耗时 1 周** + **每 4 周好感软顶** + **需近期约会** | 堵住零时间刷好感 |
| K16 | 副业平衡 | 降薪、2 周时长、体面门槛、更高暴露；目标期望收益 ≤ 搬砖 | 防止特殊兼职严格支配 |
| K17 | 灰色路径显示名 | 玩家/UI/README 固定 **「夜班礼仪顾问」**（`copy.ts`） | 用户决议；禁止 README 内部玩笑名 |
| K18 | MVP 立绘 | **CSS 几何占位**（色块/剪影 + 简单 emoji 表情）；资源路径可后换 PNG | 用户决议；零美术阻塞开工 |

---

## Proposed Design

### 1. 完整游戏循环（Core Loop）

```mermaid
flowchart TD
  A[标题/新游戏/读档] --> B[主界面 Playing]
  B --> C{选择行动}
  C --> D[前置校验: 精力/金钱/冷却/年龄/metXiaomei]
  D -->|失败| B
  D -->|成功| E[结算属性增减]
  E --> F[推进游戏时间 advanceTime]
  F --> G{checkDeathOrTimeout}
  G -->|health≤0 或 跨过50岁| H[Ending 失败分支]
  G -->|存活| I[tryTriggerEvent 优先级管道]
  I -->|有事件| J[Event 相位 单 pending]
  J --> K[玩家选选项 resolveEvent]
  K --> B
  I -->|无事件| L[checkMilestones 阶段/可求婚提示]
  L --> B
  B --> M{玩家主动求婚}
  M -->|成功| N[ending_marriage_success]
  M -->|失败| B
```

**说明：** 求婚**不是**自动在 milestone 触发，必须玩家点击；双条件仅控制按钮可点与提示文案。

**单次行动微循环（实现顺序固定）：**

1. `canPerform(actionId, params)` — 资源、冷却、相位、`metXiaomei`、体面门槛等  
2. `preview(actionId, params)` — UI 展示预估（高风险必显）  
3. `applyAction(actionId, params)` — 改属性 / 技能计数  
3b. `refreshSocialDignityLock(state)` — 若本步改了 base dignity 或将换装（换装路径同样调用）  
4. `advanceTime(weeks, meta)` — 年龄、生活费；**无被动精力回复**  
5. `checkDeathOrTimeout()` — 见 §2 边界语义；若触发 ending 则停止后续  
6. `tryTriggerEvent()` — **最多 1 个** `pendingEventId`；管道见 §10.1  
7. `checkMilestones()` — 关系阶段升级、可求婚 toast（不自动求婚）  
8. `autosave()`

**会话级循环：**

- 玩家在「赚钱 / 提升形象 / 约会经营 / 恢复」四类行动间权衡。  
- 中期解锁投资与更好装备，缩短到达 20 万彩礼的时间。  
- 后期若健康/体面崩盘，需医疗与体面修复再约会。

### 1.1 胜利/失败判定树（QA 用）

```mermaid
flowchart TD
  Start[每次 perform 结算后 / 求婚结算后] --> WinCheck{本次是否求婚成功?}
  WinCheck -->|是| W[ending_marriage_success]
  WinCheck -->|否| H{health <= 0?}
  H -->|是| HC[ending_health_collapse]
  H -->|否| A{ageYears >= 30 或 globalWeek >= 416?}
  A -->|否| Cont[继续 playing]
  A -->|是| Aff{affection >= 100 且 bridePriceFund < 2000000?}
  Aff -->|是| BP[ending_beloved_poor]
  Aff -->|否| Rich{money + bridePriceFund >= 500000 且 affection < 60?}
  Rich -->|是| RA[ending_rich_alone]
  Rich -->|否| TO[ending_too_old]
```

**优先级硬规则（实现 `resolveEnding()`）：**

1. **胜利**仅来自求婚成功（不与其它失败同 tick 竞争）。  
2. 若 `health <= 0` → **一律** `ending_health_collapse`（即使同 tick 跨过 30 岁）。  
3. 若年龄墙触发 → 按上图分支 `beloved_poor` > `rich_alone` > `too_old`。  
4. `ending_propose_eternal_wait`：**非 MVP**，代码可留 TODO，不进 `EndingId` 联合类型发布版。

### 2. 时间与节奏

| 参数 | 数值 | 说明 |
|------|------|------|
| 起始年龄 | **22 岁 0 周** | `ageYears=22`, `ageWeeksInYear=0`, `globalWeek=0` |
| 截止 | **30 岁 0 周** | `globalWeek >= 416`（8×52）或 `ageYears >= 30` |
| 总可用周 | **416 周** | 理论硬顶 |
| 寿命计数 | **`totalWeeksLived ≡ globalWeek`** | **不另存字段**；凡文档/伪代码中的 `totalWeeksLived` 均指 `globalWeek`。`advanceTime` 是唯一推进入口（含搬砖 burn 周） |
| 时间单位 | **1 周** | 所有推进年龄的行动 `timeCostWeeks` 为整数 ≥0 |
| 目标通关墙钟 | **90–130 分钟** | 中位约 2 小时 |
| 目标行动次数 | **110–160 次**有效行动 | 含休息/购物 |
| 平均操作间隔 | **40–55 秒** | 事件多时偏慢 |

**年龄边界语义（`checkDeathOrTimeout` / `canPerform`）：**

| 规则 | 行为 |
|------|------|
| 行动开始前已 `ageYears >= 30` | `canPerform` 全部拒绝（除系统只读） |
| 行动结算中 `advanceTime` **跨越** 30 岁边界 | **先发完整行动奖励/惩罚**，再强制进入年龄墙结局分支；**不再** `tryTriggerEvent`，不再接受新行动 |
| 求婚 | 要求结算前 `ageYears < 30`；若求婚自身 `advanceTime(1)` 跨过 30 且检定失败 → 先应用失败效果，再年龄墙结局 |
| 健康 | `apply` 后若 `health <= 0`，优先健康结局（见判定树） |

**节奏锚点（推荐通关曲线）：**

| 现实时间 | 游戏年龄 | 目标状态 |
|----------|----------|----------|
| 0–15 min | 22–24 | 触发 `story_meet`；好感 0→15；现金 0→2万 |
| 15–40 min | 24–28 | 好感→35；尝试搬砖/副业；开始划彩礼 |
| 40–70 min | 28–34 | 好感→60；彩礼池 8–12万；装备成型 |
| 70–100 min | 34–42 | 好感→85；彩礼池 16–20万 |
| 100–120 min | 38–48 | 解锁求婚并冲刺；缓冲 1–2 次失败重试 |

**年龄推进公式：**

```ts
// advanceTime(W, { burnWeeks?: number })
// 生活费按 W 结算；年龄按 W 推进
ageWeeksInYear += W
globalWeek += W
while (ageWeeksInYear >= 52) {
  ageWeeksInYear -= 52
  ageYears += 1
}
// 搬砖：调用 advanceTime(4, { normalWeeks: 2, burnWeeks: 2 })
// Toast 区分「工作 2 周 + 折寿 2 周」
```

### 3. 主角数值系统

#### 3.1 核心属性（写入存档）

| 属性 | 字段 | 范围 | 初始 | UI 展示 |
|------|------|------|------|---------|
| 健康 | `health` | 0–100 | 80 | 心形条 |
| 精力 | `energy` | 0–100 | 80 | 闪电图标 |
| 心情 | `mood` | 0–100 | 60 | 表情 |
| 金钱 | `money` | 0–9,999,999 | 3,000 | ¥ |
| 彩礼池 | `bridePriceFund` | 0–9,999,999 | 0 | 专用 |
| 小美好感 | `affection` | 0–100 | 0 | 粉色条（**唯一存储**） |
| 魅力（基础） | `charm` | 0–100 | 25 | 显示 **effectiveCharm** |
| 体面（基础） | `dignity` | 0–100 | 50 | 显示 **effectiveDignity** |
| 年龄年 | `ageYears` | 22–50 | 22 | 「22岁」 |
| 年内周 | `ageWeeksInYear` | 0–51 | 0 | 可选高级显示 |

**死亡/失败：** 见 §1.1 判定树；胜利后 `phase='ending'`，锁输入。

#### 3.2 派生属性（装备不改 base，只读计算）

```ts
// formulas.ts — 所有社交门控、约会、求婚、副业门槛只读 effective*

type EquipMods = {
  charm: number              // flat sum
  dignity: number            // flat sum
  workMul: number            // 1 + sum(bonus)；默认 1
  laborProtectMul: number    // product of defined；默认 1；越小越抗伤
  laborPayMul: number        // 1 + sum(bonus)；默认 1
  dateAffFlat: number        // flat sum
  investSuccessBias: number  // flat sum；加到成功档权重再归一化
  energyCostMul: number      // product of defined；默认 1；球鞋 0.9
  giftCritBonus: number      // flat sum；如 phone_smart +0.05
}

/** 仅已装备槽贡献；空槽不参与。勿对乘区字段做「默认 1 再相加」。 */
function aggregateEquipMods(inv: InventoryState, items: Record<string, ItemDef>): EquipMods {
  const flats = { charm: 0, dignity: 0, dateAffFlat: 0, investSuccessBias: 0, giftCritBonus: 0 }
  let workBonus = 0
  let laborPayBonus = 0
  let energyCostMul = 1
  let laborProtectMul = 1

  for (const slot of ['watch', 'clothes', 'shoes', 'accessory', 'phone'] as const) {
    const id = inv.equipment[slot]
    if (!id) continue
    const m = items[id]?.modifiers ?? {}
    flats.charm += m.charm ?? 0
    flats.dignity += m.dignity ?? 0
    flats.dateAffFlat += m.dateAffFlat ?? 0
    flats.investSuccessBias += m.investSuccessBias ?? 0
    flats.giftCritBonus += m.giftCritBonus ?? 0
    // workMul / laborPayMul 在 ItemDef 中存的是相对 1 的增量，如 +0.05
    workBonus += m.workMul ?? 0
    laborPayBonus += m.laborPayMul ?? 0
    // 乘区：仅当该件定义了该字段时才乘入
    if (m.energyCostMul != null) energyCostMul *= m.energyCostMul
    if (m.laborProtectMul != null) laborProtectMul *= m.laborProtectMul
  }

  return {
    ...flats,
    workMul: 1 + workBonus,       // watch_reliable → 1.05
    laborPayMul: 1 + laborPayBonus,
    energyCostMul,
    laborProtectMul,
  }
}

const moodBonusCharm = mood >= 80 ? 5 : mood <= 20 ? -5 : 0
const assetDignity =
  (assets.house === 'house_small' ? 10 : 0) +
  (assets.car === 'car_used' ? 5 : 0)

effectiveCharm = clamp(0, 100, charm + mods.charm + moodBonusCharm)
effectiveDignity = clamp(0, 100, dignity + mods.dignity + assetDignity)

// 精力消耗：actionBaseEnergyCost * mods.energyCostMul（休息/医院不加此乘区）
// 打工：
energyMul = energy >= 60 ? 1.0 : energy >= 30 ? 0.85 : 0.6
moodMul = mood >= 50 ? 1.0 : 0.9
effectiveWorkPay = floor(basePay * (1 + skillWork * 0.04) * energyMul * moodMul * mods.workMul)

weeklyLivingCost = 400 + (assets.house === 'house_rent' ? 200 : 0) + (assets.car === 'car_used' ? 150 : 0)
// 默认租房无车 = 600/周
```

**聚合规则摘要：**

| 字段 | 聚合 |
|------|------|
| charm, dignity, dateAffFlat, investSuccessBias, giftCritBonus | **sum** 已装备件的值 |
| workMul, laborPayMul | **`1 + sum(各件增量)`**（ItemDef 写 `0.05` 表示 +5%） |
| energyCostMul, laborProtectMul | **product** 已定义该字段的已装备件（缺省不乘，积初始为 1） |

**门控一律用 effective（规范性）：**

| 门控 | 使用字段 |
|------|----------|
| 约会/礼物禁用 | 见下方 **社交体面滞后锁** `isSocialAllowed()`（**非**单纯 `dig<=10` 地板） |
| 约会惩罚 | `effectiveDignity < 20` → 好感×0.5 等（在已允许社交时） |
| 约会/礼物 charm 修正 | `effectiveCharm` |
| 求婚成功率 | `effectiveDignity`、`effectiveCharm`（求婚**不**走社交锁；见 §4.9） |
| 特殊兼职接单门槛 | `effectiveDignity >= 25`（独立门槛，与社交锁无关） |
| 暴露加成 | 用结算前 `effectiveDignity < 30` |
| 高档约会暴击 | `effectiveDignity >= 50` |

Base `dignity`/`charm` 仅被行动/事件的 `delta` 修改；穿脱装备**瞬间**改变 effective，不写回 base。

##### 社交体面滞后锁（规范性 — 全社交共用）

**设计选择：粘性双阈值（hysteresis），不用「永远 dig≥25」。**  
崩到极低体面后需修到 25 才恢复约会/送礼；11–24 在**未锁**时仍可社交（&lt;20 仅收益惩罚）。

```ts
// formulas.ts — 每次 effectiveDignity 可能变化后调用（行动结算、事件 EffectOp、equip/unequip）
function refreshSocialDignityLock(state: SaveGame): void {
  const dig = effectiveDignity(state) // 只读派生
  if (dig <= 10) state.flags.socialDignityLocked = true
  if (dig >= 25) state.flags.socialDignityLocked = false
  // 11–24：保持 flags 原值（滞后带）
}

/** 约会与礼物的统一门控核心（再叠加各行动自己的条件） */
function isSocialAllowed(state: SaveGame): { ok: true } | { ok: false; reason: string } {
  if (!state.flags.metXiaomei) return { ok: false, reason: '尚未结识小美' }
  // 先按当前 effective 刷新锁，再判定（穿名表可能直接 dig>=25 解锁）
  refreshSocialDignityLock(state)
  if (state.flags.socialDignityLocked) {
    return { ok: false, reason: '体面太差，她不想见你（需有效体面≥25）' }
  }
  return { ok: true }
}

// date_* canPerform 额外：
//   isSocialAllowed ok && energy >= 15 && stage 门槛 && 冷却
// gift_* canPerform：
//   isSocialAllowed ok && canGift 的 fresh / datesSucceeded / stage 规则
// propose：不调用 isSocialAllowed（已达 aff 100 仍可求婚；低体面只降成功率）
```

| 有效体面 | 锁状态变化 | 约会/礼物 |
|----------|------------|-----------|
| ≤10 | 强制 `socialDignityLocked=true` | 禁止 |
| 11–24 | 不改 flag | 若已锁→禁止；未锁→允许（&lt;20 约会收益惩罚） |
| ≥25 | 强制 `socialDignityLocked=false` | 允许 |

初始：`socialDignityLocked=false`（开局 dig≈50）。  
存档字段见 §9.2 `QuestFlags.socialDignityLocked`。

#### 3.3 技能（0–10 级）与计数规则

| 技能 | 字段 | 作用 |
|------|------|------|
| 职业技能 | `skillWork` | 每级 +4% 打工收入 |
| 搬砖熟练 | `skillLabor` | 每级 +5% 搬砖收入；健康伤害 ×(1 - 0.02×级) |
| 投资脑 | `skillInvest` | 成功档权重 ×(1+0.03×级)，巨亏档 ×(1-0.02×级)，后归一化 |
| 社交 | `skillSocial` | 约会 aff +0.5/级（floor）；礼物暴击率 +2%/级 |

**升级阈值（`skillCounters.*` 累计达到即升级，级=阈值索引）：**

| 技能 | 升级阈值（累计次数 → 级 1..10） |
|------|--------------------------------|
| skillWork | 5 / 15 / 30 / 50 / 80 / 110 / 150 / 200 / 260 / 330 |
| skillLabor | 3 / 8 / 15 / 25 / 40 / 60 / 85 / 115 / 150 / 200 |
| skillInvest | 2 / 5 / 10 / 18 / 28 / 40 / 55 / 75 / 100 / 130 |
| skillSocial | 4 / 10 / 20 / 35 / 55 / 80 / 110 / 150 / 200 / 260 |

**技能计数列（规范性 — 失败是否计数）：**

| actionId | skillCounter | counterDelta | 失败/取消是否计数 |
|----------|--------------|--------------|-------------------|
| `work_normal` | `work` | +1 | 执行成功即计（无失败态） |
| `work_overtime` | `work` | +1 | 同上（与普通打工共享 work 计数） |
| `labor_torch` | `labor` | +1 | 成功结算即计（即使随后触发伤病事件） |
| `side_hustle` | — | 0 | 不计技能（故意：副业不养成正技能） |
| `invest` | `invest` | +1 | **计**（含巨亏；「交过学费」） |
| `date_park` / `date_dinner` / `date_premium` | `social` | +1 | 成功约会即计 |
| `gift_*` | `social` | +1 | 成功送礼即计 |
| `part_time_skill` | `work` | **+2** | 一次行动 +2 计数 |
| 其它 | — | 0 | — |

#### 3.4 边界与 clamp

```ts
health = clamp(0, 100, health)
energy = clamp(0, 100, energy)
mood = clamp(0, 100, mood)
charm = clamp(0, 100, charm)       // base
dignity = clamp(0, 100, dignity)   // base
affection = clamp(0, 100, affection)
money = clamp(0, 9_999_999, money)
bridePriceFund = clamp(0, 9_999_999, bridePriceFund)
```

### 4. 数值表（赚钱 / 消耗 / 好感 / 时间）

#### 4.1 行动总表

**约定：** 区间为「基础值」；最终值再乘技能/装备/状态修正后 `floor`。  
**确认：** 高风险行动（搬砖、特殊兼职、投资稳健/激进、求婚）需二次确认弹窗。  
**技能列：** 见 §3.3。

| actionId | UI 名称 | 分类 | 时间(周) | 精力 | 金钱期望 | 其他主要效果 | 冷却 / 门控 |
|----------|---------|------|----------|------|----------|--------------|-------------|
| `work_normal` | 普通打工 | 赚钱 | 4 | -25×em | +5,500 | mood -2；**base dignity +1**；work+1 | 无 |
| `work_overtime` | 加班打工 | 赚钱 | 4 | -40×em | +8,500 | health -3；mood -6；dignity +0；work+1 | 无 |
| `labor_torch` | 火炬搬砖 | 赚钱 | 2+**2 burn** | -35×em | +18,000 | health -12；mood -4；labor+1 | **无时间冷却**；`health >= 40` 才可点 |
| `side_hustle` | **夜班礼仪顾问** | 赚钱 | **2** | -20×em | **+12,000** | health -6；**base dignity -8**；mood -5；暴露检定 | 冷却 2 周；`effectiveDignity >= 25`；`health >= 10` |
| `invest` | 理财投资 | 赚钱 | 4 | -5×em | 见投资表 | invest+1 | 无 |
| `rest_home` | 在家休息 | 恢复 | 1 | +35 | 0 | health +4；mood +6 | 无 |
| `hospital` | 医院就医 | 恢复 | 1 | +10 | **-2,000** | health +25；mood -2 | money≥2000 |
| `clinic` | 便宜诊所 | 恢复 | 1 | +5 | -800 | health +12 | `flags.unlockedClinic` |
| `gym` | 健身 | 提升 | 1 | -15×em | -300 | health +3；base charm +1（30% 再+1）；mood +2 | 无 |
| `study_charm` | 形象管理 | 提升 | 1 | -10×em | -500 | base charm +2；**base dignity +3** | 无 |
| `volunteer` | 社区志愿 | 提升 | 1 | -15×em | 0 | **base dignity +8**；mood +2 | 冷却 4 周（常驻行动，替代纯随机慈善） |
| `part_time_skill` | 考证提升 | 提升 | 2 | -20×em | -800 | work 计数 +2 | 冷却 4 周 |
| `date_park` | 公园约会 | 社交 | 1 | -15×em | -400 | 好感见表；social+1 | `isSocialAllowed`；精力≥15 |
| `date_dinner` | 正餐约会 | 社交 | 1 | -15×em | -1,200 | 需 stage≥acquaintance | 同上 |
| `date_premium` | 高档约会 | 社交 | 1 | -20×em | -4,000 | 需 stage≥ambiguous；冷却 2 周 | 同上 |
| `gift_small` | 小礼物 | 社交 | **1** | -5×em | -800 | aff +2~4；social+1 | 见 §4.8 礼物规则 |
| `gift_medium` | 心意礼物 | 社交 | **1** | -5×em | -3,000 | aff +5~8；冷却 1 周 | 见 §4.8 |
| `gift_luxury` | 奢侈礼物 | 社交 | **1** | -5×em | -15,000 | aff +12~18；冷却 2 周；低体面×0.5 | 见 §4.8 |
| `shop` | 购物 | 消费 | 0 | 0 | 见商店 | 打开商店；**不推进时间** | 无 |
| `deposit_bride` | 存入彩礼 | 系统 | 0 | 0 | 现金→池 | 见 BrideFundModal | 无 |
| `withdraw_bride` | 取出彩礼 | 系统 | 0 | 0 | 池→现金 | mood -3 | 无 |
| `propose` | 求婚 | 主线 | 1 | -30×em | 见 §4.9 | 解锁条件+检定 | 无冷却；失败可再挑战 |

`em` = `mods.energyCostMul`。  
**时间 0：** 仅 `shop` / 彩礼存取 — 不老化、不扣生活费。礼物**不再**为 0。

#### 4.2 打工收入公式

```ts
base = actionId === 'work_overtime' ? 8500 : 5500
pay = effectiveWorkPay(base) // §3.2
money += pay
if (actionId === 'work_normal') dignity = clamp(0, 100, dignity + 1)
// overtime: 无 dignity 回复
```

#### 4.3 火炬搬砖公式

```ts
// 门控：health >= 40；否则按钮 disabled + tooltip「身体吃不消」
base = 18000
pay = floor(base * (1 + skillLabor * 0.05) * mods.laborPayMul)
healthLoss = max(6, floor(12 * (1 - skillLabor * 0.02) * mods.laborProtectMul))
money += pay
health -= healthLoss
energy -= floor(35 * mods.energyCostMul)
mood -= 4
advanceTime(4, { normalWeeks: 2, burnWeeks: 2 }) // 无单独冷却
```

#### 4.4 特殊兼职 / 夜班礼仪顾问（符号化；id=`side_hustle`）

- **玩家显示名（锁定）：** `copy.ts` → **「夜班礼仪顾问」**（按钮、确认框、Toast、结局统计标签均用此名）。  
- **设计/平衡叙述**可称「特殊兼职」指同一 `side_hustle` 机制。  
- **平衡目标：** 熟练玩家该路径期望净收益 / 日历周 **≤** 搬砖期望净收益 / 老化周（含暴露与体面修复机会成本）。见附录 B。

```ts
// 门控：effectiveDignity >= 25 && health >= 10 && cooldown ready
pay = floor(12000 * (1 + effectiveCharm * 0.003)) // 魅力影响弱化；约 +0~30%
money += pay
health -= 6
energy -= floor(20 * mods.energyCostMul)
dignity -= 8   // base
mood -= 5
// 记录历史（全局周，当前周号在 advance 前或后需固定：用 advance 前的 globalWeek）
sideHustleHistoryWeeks.push(globalWeek)
// 只保留最近 52 条
advanceTime(2)
cooldowns.side_hustle = globalWeek + 2  // 结束后再 2 周可接（与时长对齐，防连点）

// 暴露检定（用本次结算前的 effectiveDignity）
recentSideHustleCount4w = count(history where globalWeek - w <= 4)
exposeChance = 0.18
  + (effectiveDignity < 30 ? 0.12 : 0)
  + recentSideHustleCount4w * 0.06
exposeChance = min(0.55, exposeChance)

if (random() < exposeChance) {
  affection -= 15
  mood -= 10
  xiaomei.exposeCount += 1
  xiaomei.knownPlayerSideHustle = true
  flags.wasExposed = true
  flags.wasExposedTwice = xiaomei.exposeCount >= 2
  // 强制事件：本 perform 的 tryTriggerEvent 第一优先插入
  forceEvent = 'evt_exposed_side_hustle'
}
```

#### 4.5 投资表

`ActionParams.investTier: 'safe' | 'mid' | 'hot'`

| 档位 | tier | 本金 | 时间 | 结果分布（基础权重 + skillInvest + mods.investSuccessBias） |
|------|------|------|------|--------------------------------------------------------------|
| 保守 | safe | 5,000 | 4 周 | 70% +8%；25% +0%；5% -10% |
| 稳健 | mid | 20,000 | 4 周 | 50% +20%；30% +5%；15% -15%；5% -40% |
| 激进 | hot | 50,000 | 4 周 | 35% +50%；25% +10%；20% -20%；20% -60% |

```ts
// skillInvest：成功类权重 *(1+0.03*level)，巨亏类 *(1-0.02*level)
// mods.investSuccessBias：加到「正收益档」原始权重后归一化（手机 +0.05 表示 +5 百分点权重再归一）
money -= principal
// MVP 即时结算
money += floor(principal * (1 + roi))
skillCounters.invest += 1 // 含亏损
```

#### 4.6 生活费与被动

```ts
// advanceTime(W):
cost = weeklyLivingCost * W
if (money >= cost) money -= cost
else {
  money = 0
  mood -= 5 * W
  dignity -= 2 * W
  health -= 1 * W
  flags.debtStress = true
}
// MVP：无被动精力回复。精力只靠 rest / hospital / clinic / 事件 EffectOp。
```

#### 4.7 恢复、医疗与**体面回复表**

| 行动 / 来源 | health | energy | mood | base dignity | 金钱 | 时间 |
|-------------|--------|--------|------|--------------|------|------|
| `rest_home` | +4 | +35 | +6 | **0** | 0 | 1 |
| `hospital` | +25 | +10 | -2 | 0 | -2000 | 1 |
| `clinic` | +12 | +5 | 0 | 0 | -800 | 1 |
| `work_normal` | 0 | -25em | -2 | **+1** | +pay | 4 |
| `work_overtime` | -3 | -40em | -6 | **0** | +pay | 4 |
| `study_charm` | 0 | -10em | 0 | **+3** | -500 | 1 |
| `volunteer` | 0 | -15em | +2 | **+8** | 0 | 1 |
| `gym` | +3 | -15em | +2 | 0 | -300 | 1 |
| 装备/房产 | — | — | — | **不计 base**；加在 effectiveDignity | — | — |
| `evt_charity` 等事件 | 按 EffectOp | | | 按定义 | | |
| 特殊兼职 | -6 | -20em | -5 | **-8** | +pay | 2 |

**从 dignity base 2 回到可约会：** 需 `effectiveDignity >= 25`。  
例：裸装 base 2 → 需 base 抬到约 25，或 base 15 + 装备/房车 effective 补齐。  
`volunteer` 约 3 次（3 周）可 base +24；或 `study_charm` 约 8 周。**有意摩擦**，但不再是 23 周 +1 爬坡。

`health < 20` 主界面红色警告；`health < 10` 禁用搬砖与特殊兼职；搬砖额外要求 `health >= 40`。

#### 4.8 约会与好感

**阶段门槛（stage 只升不降；affection 可降）：**

| 阶段 | id | 好感阈值 | 解锁 |
|------|-----|----------|------|
| 陌生 | `stranger` | 0 | 公园约会、小礼物（需已 `metXiaomei`） |
| 相识 | `acquaintance` | 15 | 正餐约会 |
| 朋友 | `friend` | 35 | 中礼物；部分事件 |
| 暧昧 | `ambiguous` | 60 | 高档约会；奢侈礼物 |
| 恋人 | `lover` | 85 | 恋人阶段；**求婚仍需好感 100 + 彩礼池**（本阶段不解锁求婚按钮） |
| 可婚 | `ready` | 100 | 好感侧满足；求婚按钮还需 `bridePriceFund >= 500_000` 等 §4.9 全部门控 |

**社交总门控：** 所有 `date_*` / `gift_*` 必须先过 §3.2 **`isSocialAllowed()`**（内含 `metXiaomei` + `socialDignityLocked` 滞后锁）。  
**求婚按钮：** 仅 §4.9 全部门控（含 `affection >= 100`）；**不得**仅因 `stage === 'lover'` 高亮；**不**检查 `socialDignityLocked`。

**约会基础好感：**

```ts
charmBonus =
  effectiveCharm >= 60 ? 2 : effectiveCharm >= 40 ? 1 : effectiveCharm < 20 ? -1 : 0

// date_park
aff = randomInt(2, 4) + floor(skillSocial * 0.5) + charmBonus + mods.dateAffFlat
// date_dinner
aff = randomInt(4, 7) + floor(skillSocial * 0.5) + charmBonus + mods.dateAffFlat
// date_premium
aff = randomInt(8, 12) + floor(skillSocial * 0.8) + charmBonus
  + (effectiveDignity >= 50 ? 2 : 0) + mods.dateAffFlat

// 成功约会后（规范性 — 必须写盘）：
xiaomei.datesSucceeded += 1
xiaomei.lastSocialGlobalWeek = globalWeek // advanceTime 之后的 globalWeek
stats.dateCount += 1
```

**约会惩罚 / 门控：**

- **禁用：** `isSocialAllowed()` 失败（含体面滞后锁）→ 全部 `date_*` disabled  
- `energy < 15`：禁止约会  
- `mood < 25`：好感收益 ×0.5；30% 可进条件事件池  
- `effectiveDignity < 20` 且已允许社交：好感 ×0.5；20% affection -3  

##### 礼物规则（反刷 — 规范性）

1. **耗时：** 所有 `gift_*` 的 `timeCostWeeks = 1`（扣生活费、推进年龄）。  
2. **社交前置（显式布尔，实现照抄）：**

```ts
const fresh = globalWeek - xiaomei.lastSocialGlobalWeek <= 8
// gift_small：见面后在 freshness 窗口内即可（datesSucceeded 可为 0）
// gift_medium / gift_luxury：必须至少成功约会过 1 次，且仍 fresh
function canGift(
  state: SaveGame,
  actionId: 'gift_small' | 'gift_medium' | 'gift_luxury',
): { ok: true } | { ok: false; reason: string } {
  const social = isSocialAllowed(state) // metXiaomei + socialDignityLocked 滞后锁
  if (!social.ok) return social
  if (!fresh) return { ok: false, reason: '最近没联系，先约出来再说' }
  if (actionId !== 'gift_small' && state.xiaomei.datesSucceeded < 1) {
    return { ok: false, reason: '先正式约一次再送重礼' }
  }
  // stage 门槛：medium≥friend / luxury≥ambiguous（另检）
  return { ok: true }
}
```

   - `story_meet` 将 `lastSocialGlobalWeek` 设为见面当周 → **仅 `gift_small` 在 8 周内可送**；中/奢礼仍要先约会。  
   - **禁止**在 `canGift` 内再写 `effectiveDignity <= 10` 地板判断——一律走 `isSocialAllowed` / `refreshSocialDignityLock`。
3. **好感软顶：** 滚动窗口 4 周内，礼物来源 affection 增量总和 ≤ **+10**。超出部分丢弃（Toast：「她说礼物太密了，心领了」）。  
4. **阶段限制：** medium 需 stage≥friend；luxury 需 stage≥ambiguous。  
5. **低体面：** `effectiveDignity < 30` 时 luxury 收益 ×0.5（在暴击之后、软顶之前）。  
6. **礼物暴击（MVP 公式）：**

```ts
// 基础区间
let rawGain =
  actionId === 'gift_small' ? randomInt(2, 4)
  : actionId === 'gift_medium' ? randomInt(5, 8)
  : randomInt(12, 18)

// 暴击：skillSocial 每级 +2pp；装备 giftCritBonus（phone_smart = 0.05）
const critChance = clamp(0, 0.5, skillSocial * 0.02 + mods.giftCritBonus)
const didCrit = random() < critChance
if (didCrit) rawGain = floor(rawGain * 1.5)

if (actionId === 'gift_luxury' && effectiveDignity < 30) rawGain = floor(rawGain * 0.5)

// 软顶窗口
if (globalWeek - flags.giftWindowStartWeek >= 4) {
  flags.giftWindowStartWeek = globalWeek
  flags.giftAffGainedInWindow = 0
}
const allowed = max(0, 10 - flags.giftAffGainedInWindow)
const applied = min(rawGain, allowed)
if (applied < rawGain) Toast「她说礼物太密了，心领了」
flags.giftAffGainedInWindow += applied
affection += applied
// 成功送礼：lastSocialGlobalWeek 不强制刷新为「约会等价」——仅 date_* 与 story_meet 刷新；
// 但 gifts 仍推进时间 1 周。social 技能计数 +1 见 §3.3。
stats.giftCount += 1
if (didCrit) Toast`暴击！好感+${applied}`
```

**粗算到 100 好感：** 纯礼物受软顶限制，每 4 周最多 +10 → 至少 **40 周** 礼物时间，且需穿插约会刷新前置；约会主路径仍是主渠道。附录 B 已按此重算。

**阶段提示文案（解锁求婚前）：**

| 阶段目标 | 好感 | 建议彩礼池 | 提示 |
|----------|------|------------|------|
| 认识她 | 15 | 0 | 「先混个脸熟」 |
| 成为朋友 | 35 | 2万+ | 「别空手套白狼」 |
| 暧昧升温 | 60 | 8万+ | 「高档约会与体面」 |
| 确认关系 | 85 | 15万+ | 「该认真考虑未来了」 |
| **可求婚** | 100 且池≥50万 | 50万 | 「条件齐全——但求婚仍可能被拒，做好准备」 |
| **求婚成功** | — | — | 仅检定成功后进入结局 |

**彩礼目标：¥500,000。**

#### 4.9 求婚检定（失败经济已关闭 Open Question #4）

**解锁（按钮可点，非通关）：**

- `affection >= 100`  
- `bridePriceFund >= 500_000`  
- `ageYears < 50`  
- `health > 0`  
- `flags.metXiaomei`

**UI：**

- 未解锁：灰置 + tooltip 缺哪一项。  
- 已解锁未成功：「可以求婚了（仍需她点头）」  
- 确认框：显示当前预估成功率区间、将扣除 ¥500,000、失败退回规则。

**结算：**

```ts
const cost = 500_000
bridePriceFund -= cost

// 暴露惩罚：用 exposeCount 分档，避免双布尔叠乘
// 0 → 0; 1 → -0.20; ≥2 → -0.30（不再 -0.20-0.15）
const exposePenalty = xiaomei.exposeCount <= 0 ? 0
  : xiaomei.exposeCount === 1 ? 0.20 : 0.30

let rate = 0.55
rate += (effectiveDignity - 50) * 0.005
rate += (effectiveCharm - 40) * 0.003
rate += flags.xiaomeiTrust ? 0.10 : 0
rate += inventory.assets.house === 'house_small' ? 0.05 : 0
rate -= exposePenalty

// 失败次数怜悯：第 2 次起每次 +0.15（在 clamp 前）
rate += flags.proposeFailedCount * 0.15

// 第 3 次求婚（proposeFailedCount >= 2 时发起的这一次）必成
const attemptIndex = flags.proposeFailedCount + 1 // 1-based
if (attemptIndex >= 3) rate = 1.0

rate = clamp(0.15, 0.95, rate)
if (attemptIndex >= 3) rate = 1.0 // 绕过 0.95 上限

if (random() < rate) {
  // 成功：彩礼已扣，不退
  return ending_marriage_success
} else {
  // 失败经济：退回 50% 至彩礼池（黑色喜剧：另一半「人事开销/面子成本」蒸发）
  bridePriceFund += floor(cost * 0.5) // +100_000
  affection = clamp(0, 100, affection - 20)
  mood -= 15
  flags.proposeFailedCount += 1
  Toast「她说再等等……彩礼退回一半，改日再战」
}
advanceTime(1)
```

| 尝试次数 | 经济 | 成功率 |
|----------|------|--------|
| 第 1 次 | 扣 20 万；失败退 10 万到池 | 基础公式 clamp 0.15–0.95 |
| 第 2 次 | 同上 | 基础 +0.15 怜悯 |
| 第 3 次+ | 成功则扣 20 万不退 | **100%** |

最坏再攒：失败一次净损 10 万彩礼池，需再存 10 万可再求；配合怜悯与第 3 次必成，**不可软锁**。

### 5. 小美系统

#### 5.1 数据所有权（唯一规范）

**好感唯一源：`player.affection`。**  
**`XiaomeiState` 不存 affection。**

```ts
// 与 §9.2 一致 — 本节非第二套 schema
export interface XiaomeiState {
  stage: RelationshipStage
  lastSocialGlobalWeek: number // 上次约会或 story_meet 的 globalWeek
  knownPlayerSideHustle: boolean
  exposeCount: number
  datesSucceeded: number // 成功约会次数；礼物前置用
}

// 小美偏好 — 内容常量，不进存档
export const XIAOMEI_PREFERENCE = {
  likedGiftTags: ['cute', 'status'] as const,
  // MVP：标签仅影响文案/未来扩展，数值已用统一公式
} as const
```

§5.1 旧版含 `affection` / `preference` 入存档的写法 **作废**。

#### 5.2 好感来源汇总

| 来源 | 好感变化 | 备注 |
|------|----------|------|
| 约会 | +2~+12 | 主渠道 |
| 送礼 | +2~+18，受软顶 | 每 4 周礼物源 ≤+10 |
| 随机赞赏事件 | +3~+5 | |
| 阶段剧情正确选项 | +5~+10 | |
| 暴露特殊兼职 | -15 | exposeCount++ |
| 差状态约会 | 减半或 -3 | |
| 长期不联系（>24 周无 date/gift） | 每再过 4 周 -2 | 不低于 0；stage 不降 |

#### 5.3 负面行为

- 暴露：见 §4.4。  
- 连续 3 次搬砖后约会：20% affection -2。  
- 体面崩盘：`refreshSocialDignityLock`（§3.2）；`socialDignityLocked` 时禁用全部约会/礼物，直至 effectiveDignity ≥ 25。

### 6. 装备与资产

#### 6.1 装备槽位

| 槽位 | slotId | 影响（均进 EquipMods / effective） |
|------|--------|-------------------------------------|
| 手表 | `watch` | workMul、dignity |
| 上装 | `clothes` | charm、dignity |
| 鞋子 | `shoes` | energyCostMul、dateAffFlat、dignity |
| 饰品 | `accessory` | charm 或 laborProtectMul |
| 手机 | `phone` | investSuccessBias；礼物暴击（公式内） |

#### 6.2 装备表（**英文 id** + 中文 name）

| itemId | name | 槽 | 价格 | modifiers |
|--------|------|-----|------|-----------|
| `watch_digital` | 电子表 | watch | 200 | dignity+1 |
| `watch_reliable` | 靠谱机械表 | watch | 8,000 | workMul **增量** +0.05（聚合后 1.05）；dignity+3 |
| `watch_luxury` | 闪光名表 | watch | 50,000 | charm+5；dignity+8；dateAffFlat+1 |
| `clothes_street` | 地摊T恤 | clothes | 50 | charm-1 |
| `clothes_basic` | 基本款外套 | clothes | 1,500 | charm+3；dignity+2 |
| `clothes_premium` | 轻奢夹克 | clothes | 12,000 | charm+8；dignity+5 |
| `shoes_sneakers` | 干净球鞋 | shoes | 600 | energyCostMul **0.9**（乘区 product） |
| `shoes_leather` | 商务皮鞋 | shoes | 2,500 | dateAffFlat+1；dignity+3 |
| `acc_necklace` | 低调项链 | accessory | 3,000 | charm+3 |
| `acc_charm` | 工地护符 | accessory | 1,000 | laborProtectMul **0.85**（乘区 product） |
| `phone_old` | 老人机 | phone | 0（初始） | 无 |
| `phone_smart` | 智能手机 | phone | 4,000 | investSuccessBias+0.05；**giftCritBonus+0.05** |

初始：`phone_old` 已装备；其余空；现金 3000。

#### 6.3 资产

| assetId | 名称 | 价格 | 效果 |
|---------|------|------|------|
| `house_rent` | 租房 | 0 | 生活费 +200/周 |
| `house_small` | 小两房 | 150,000 | 无租房费；effectiveDignity+10；求婚 rate+0.05 |
| `car_none` | 无车 | 0 | — |
| `car_used` | 二手车 | 40,000 | dateAffFlat+2；生活费+150/周；effectiveDignity+5 |

房产**不计入**彩礼池。

### 7. UI 布局详细设计

#### 7.1 主界面线框图（桌面 1280×800）

```
┌──────────────────────────────────────────────────────────────────────────┐
│ [菜单] 伦哥哥的追美之路   年龄26岁·周14   现金¥12,480  彩礼¥3,000        │
│ 存档 设置                                              技能 工2砖0投0社1 │
├────────────┬─────────────────────────────────────────────┬───────────────┤
│ 装备        │              ┌─────────────┐               │ 资产/状态      │
│ [表][衣]…   │              │  主角立绘    │               │ 房/车          │
│             │              └─────────────┘               │ 健康/精力/心情 │
│             │         魅力(有效)32 体面(有效)45          │ 好感/阶段      │
│             │         [可求婚!] 或 缺条件提示             │               │
├────────────┴─────────────────────────────────────────────┴───────────────┤
│ 行动（冷却中按钮灰置，hover tooltip 剩余周）                                │
│ [赚钱][生活][社交][主线:彩礼/求婚]  （赚钱含：打工/搬砖/夜班礼仪顾问/理财）   │
├──────────────────────────────────────────────────────────────────────────┤
│ Toast/ActionLog：最近 3 条（「+¥18000 健康-11 工作2周+折寿2周」）            │
└──────────────────────────────────────────────────────────────────────────┘
```

**移动端（≤768px）：**

```
┌─────────────────────┐
│ TopBar 年龄/钱/彩礼  │
│ 立绘 + 核心条        │
│ [行动|装备|资产] Tab │
│ Tab=行动: 全宽按钮   │
│ Tab=装备: 5 槽列表   │
│   点槽→详情→装备/卸下│
│ Tab=资产: 房车+加成  │
│ 底: Toast 单行       │
└─────────────────────┘
```

#### 7.2 各面板职责

| 面板 | 职责 |
|------|------|
| `TopBar` | 年龄、`globalWeek`、现金、彩礼、菜单、**技能四级缩写** |
| `PortraitPanel` | **CSS 几何占位**立绘：色块/剪影身体 + 头部圆 + emoji 表情（health/mood 三态换 emoji 即可）；`class` 预留，日后可换 `<img src=png>` |
| `StatsPanel` | 条；展示 **effective** 魅力/体面（tooltip 分解 base+装备+资产） |
| `EquipmentRail` | 5 槽；点击详情/装备/卸下 |
| `AssetsPanel` | 房车与被动 |
| `ActionDock` | 分类按钮；**冷却中 disabled + 剩余周 tooltip**；不满足门控同理 |
| `ToastStack` / `ActionLog` | 结算反馈；折寿、暴露、软顶丢弃必须可见 |
| `ConfirmModal` | 必显字段：`moneyDelta`, `healthDelta`, `energyDelta`, `weeksNormal`, `weeksBurn`, `dignityDelta`, `exposeChance?`, `proposeRate?` |
| `EventModal` | 事件；Esc 不可跳过 |
| `ShopModal` | 装备/资产 Tab |
| `BrideFundModal` | 存/取；金额：**预设 1万 / 5万 / 10万 / 全部可用** + 自定义数字输入；校验不超过来源余额 |
| `EndingScreen` | 结局+统计 |
| `TitleScreen` | 新游戏/继续；README 级说明不含内部梗 |

#### 7.3 行动确认流程

高风险（搬砖/特殊兼职/投资 mid|hot/求婚）→ ConfirmModal → perform。  
普通打工/休息：单击执行（设置可改为全部确认）。

#### 7.4 事件弹窗

标题、正文≤120 字、1–3 选项；必须点选。

#### 7.5 结局界面

结局名 + 结语 + `RunStats`；按钮：再来一次 / 返回标题。

### 8. 胜利 / 失败 / 多结局

| endingId | 名称 | 条件 | MVP |
|----------|------|------|-----|
| `ending_marriage_success` | 喜结连理 | 求婚检定成功 | **必做** |
| `ending_health_collapse` | 油尽灯枯 | health≤0（优先于年龄墙） | **必做** |
| `ending_beloved_poor` | 情深金尽 | 年龄墙且 aff≥100 且 fund&lt;200k | **必做** |
| `ending_rich_alone` | 财大气冷 | 年龄墙且 money+fund≥500k 且 aff&lt;60 | **必做** |
| `ending_too_old` | 韶华已逝 | 年龄墙且不满足上述分支 | **必做** |
| `ending_propose_eternal_wait` | 再等一等 | — | **非 MVP** |

选择器伪代码：

```ts
function crossedAgeCap(state: SaveGame): boolean {
  // totalWeeksLived ≡ globalWeek（不另存）
  return state.player.ageYears >= 30 || state.globalWeek >= 416
}

function resolveEnding(state: SaveGame, ctx: { justWonPropose?: boolean }): EndingId | null {
  if (ctx.justWonPropose) return 'ending_marriage_success'
  if (state.player.health <= 0) return 'ending_health_collapse'
  if (!crossedAgeCap(state)) return null
  const { affection, money, bridePriceFund } = state.player
  if (affection >= 100 && bridePriceFund < 500_000) return 'ending_beloved_poor'
  if (money + bridePriceFund >= 500_000 && affection < 60) return 'ending_rich_alone'
  return 'ending_too_old'
}
```

### 9. 状态机与存档结构

#### 9.1 相位状态机

```ts
type GamePhase =
  | 'title'
  | 'playing'
  | 'confirm_action'
  | 'event'
  | 'shop'
  | 'ending'  // 胜/负统一；用 endingId 区分。无 gameover。

// title -> playing
// playing -> confirm_action | event | shop | ending
// confirm_action -> playing | event | ending
// event -> playing | ending
// shop -> playing
// ending -> title
```

```mermaid
stateDiagram-v2
  [*] --> title
  title --> playing: new/load
  playing --> confirm_action: risky
  confirm_action --> playing: cancel/apply
  confirm_action --> event: apply+event
  confirm_action --> ending: death/win
  playing --> event: pipeline
  event --> playing: resolve
  event --> ending: resolve to end
  playing --> shop: open
  shop --> playing: close
  playing --> ending: lose/win
  ending --> title: restart
```

#### 9.2 TypeScript 存档接口

```ts
/** schemaVersion: 1 */
export interface SaveGame {
  schemaVersion: 1
  savedAt: string
  seed: number
  rngState: number
  phase: GamePhase
  player: PlayerState
  xiaomei: XiaomeiState
  inventory: InventoryState
  flags: QuestFlags
  stats: RunStats
  cooldowns: Record<string, number> // actionId -> availableAtGlobalWeek
  eventCooldowns: Record<string, number> // eventId -> lastFiredGlobalWeek
  sideHustleHistoryWeeks: number[] // 最近最多 52 次接单时的 globalWeek
  globalWeek: number
  pendingEventId: string | null // 0~1；无事件链队列
  endingId: EndingId | null
}

export type EndingId =
  | 'ending_marriage_success'
  | 'ending_health_collapse'
  | 'ending_beloved_poor'
  | 'ending_rich_alone'
  | 'ending_too_old'

export interface PlayerState {
  name: string
  health: number
  energy: number
  mood: number
  money: number
  bridePriceFund: number
  affection: number // 唯一好感
  charm: number
  dignity: number
  ageYears: number
  ageWeeksInYear: number
  skillWork: number
  skillLabor: number
  skillInvest: number
  skillSocial: number
  skillCounters: {
    work: number
    labor: number
    invest: number
    social: number
  }
}

export type RelationshipStage =
  | 'stranger'
  | 'acquaintance'
  | 'friend'
  | 'ambiguous'
  | 'lover'
  | 'ready'

export interface XiaomeiState {
  stage: RelationshipStage
  lastSocialGlobalWeek: number
  knownPlayerSideHustle: boolean
  exposeCount: number
  datesSucceeded: number
}

export interface InventoryState {
  equipment: {
    watch: string | null
    clothes: string | null
    shoes: string | null
    accessory: string | null
    phone: string | null
  }
  ownedItemIds: string[]
  assets: {
    house: 'house_rent' | 'house_small'
    car: 'car_none' | 'car_used'
  }
}

export interface QuestFlags {
  introDone: boolean
  metXiaomei: boolean
  story_meet_done: boolean
  story_chat_done: boolean
  story_rain_done: boolean
  story_family_done: boolean
  story_crisis_done: boolean
  wasExposed: boolean
  wasExposedTwice: boolean // exposeCount>=2 的缓存，写规则与 exposeCount 同步
  xiaomeiTrust: boolean
  proposeFailedCount: number
  unlockedClinic: boolean
  debtStress: boolean
  giftWindowStartWeek: number
  giftAffGainedInWindow: number
  /** 社交体面滞后锁：dig≤10 置 true，dig≥25 置 false；11–24 保持 */
  socialDignityLocked: boolean
}

export interface RunStats {
  actionsTotal: number
  laborCount: number
  sideHustleCount: number
  dateCount: number
  giftCount: number
  maxMoney: number
  weeksLived: number
  proposeAttempts: number
}
```

**存档 Key：** `tli-alun-life/save/v1`；备份 `.../v1.bak`。  
**导入：** `JSON.parse` → **zod/valibot 校验** → **strip unknown keys** → 拒绝 `> 256KB` 文本 → `migrate`。

#### 9.3 GameService 与参数类型

```ts
export type ActionParams = {
  amount?: number // 彩礼存取金额
  investTier?: 'safe' | 'mid' | 'hot'
}

export type ActionPreview = {
  moneyDelta: [number, number] // 期望区间
  healthDelta: number
  energyDelta: number
  dignityDelta: number
  weeksNormal: number
  weeksBurn: number
  exposeChance?: number
  proposeRate?: number
  notes: string[]
}

export type ActionId = string // 联合类型实现时收窄为表内 id

export type PerformResult =
  | {
      ok: true
      state: SaveGame // 结算后快照（只读引用即可）
      toasts: string[] // 如「+¥18000」「折寿 2 周」「礼物暴击」
      pendingEventId: string | null
      endingId: EndingId | null // 若本 perform 已结束游戏
    }
  | { ok: false; reason: string } // 与 canPerform 失败对齐；不应在 UI 已校验后出现，作兜底

interface GameService {
  newGame(seed?: number): void
  load(): boolean
  save(): void
  importSave(json: string): Result // 256KB + schema
  exportSave(): string
  getState(): Readonly<SaveGame>
  preview(actionId: ActionId, params?: ActionParams): ActionPreview
  canPerform(actionId: ActionId, params?: ActionParams): { ok: true } | { ok: false; reason: string }
  perform(actionId: ActionId, params?: ActionParams): PerformResult
  resolveEvent(optionId: string): void
  equip(itemId: string): void
  unequip(slot: EquipSlot): void
}
```

### 10. 事件系统

#### 10.1 触发优先级管道（每次 perform 最多 1 事件）

```ts
// tryTriggerEvent() — 确定性顺序，取第一个命中
// 1) forced：本 action 写入的 forceEvent（如暴露）
// 2) story：按固定顺序检查未完成主线
//    story_meet → story_chat → story_rain → story_family → story_crisis
// 3) conditional：如 evt_sick、evt_torch_injury（带条件与权重 roll）
// 4) weighted random：通用池
// 规则：
// - pendingEventId 非空时不再触发（MVP 无队列、无连锁：resolve 后下一次 perform 再 roll）
// - resolveEvent 内 EffectOp 可改属性，但不得再调用 tryTriggerEvent
// - multi-week 行动：整次 perform 只 roll 一次（不在 advance 的每周循环 roll）
// - 同 eventId：若 eventCooldowns[id] 存在且 globalWeek - last < 20 → 跳过
// - 命中后 eventCooldowns[id] = globalWeek；pendingEventId = id；phase = 'event'
```

#### 10.2 主线 5 段

| id | 触发 | 摘要 |
|----|------|------|
| `story_meet` | **`globalWeek >= 1` 且 !metXiaomei**（强制故事优先级） | 便利店邂逅；选项成功/失败均可 `metXiaomei=true`，成功 aff+5 魅力检定 |
| `story_chat` | affection≥15 且 meet 完成 | 微信好友 |
| `story_rain` | affection≥35 | 雨天共伞 |
| `story_family` | affection≥60 | 提及彩礼期望 |
| `story_crisis` | affection≥85 | 加班崩溃陪伴 |

**`story_meet` 时序（锁定）：** 开局 `globalWeek=0`。玩家**第一次**使 `globalWeek >= 1` 的 `advanceTime` 结束后，管道故事层强制插入 `story_meet`（若尚未 meet）。不是「≥2」。见面选项结算后：`flags.metXiaomei=true`，`lastSocialGlobalWeek=globalWeek`，`datesSucceeded` **保持 0**（见面≠约会）。按 §4.8：`fresh` 成立时仅 **`gift_small`** 可送；`gift_medium` / `gift_luxury` 仍要求 `datesSucceeded >= 1`。

#### 10.3 随机/条件 15 个

| id | 条件/权重 | 摘要 |
|----|-----------|------|
| `evt_bonus_pay` | 打工后 8% | 红包 |
| `evt_sick` | health&lt;40，每 4 周检定 15% | 感冒 |
| `evt_old_friend` | 5% | 饭局 |
| `evt_scam` | 投资后 10% | 假项目 |
| `evt_exposed_side_hustle` | 强制 | 暴露对话 |
| `evt_neighbor_noise` | 约 10%/8 周 | 邻居 |
| `evt_found_wallet` | 3% | 钱包 |
| `evt_gym_card` | 购物后 15% | 健身卡 |
| `evt_xiaomei_gift` | stage≥friend 6% | 小美送吃的 |
| `evt_torch_injury` | 搬砖后 12% | 闪腰 |
| `evt_promotion` | skillWork≥3 且打工 10% | 升职 base+800 |
| `evt_charity` | base dignity&lt;40 且 8% | 额外志愿（与行动 `volunteer` 并存） |
| `evt_car_break` | hasCar 5% | 车坏 |
| `evt_relative_money` | age≥28 8% | 借钱 |
| `evt_matchmaker` | age≥35 & aff&lt;50 | 催婚 |

#### 10.4 EffectOp 闭集

```ts
export type EffectOp =
  | { type: 'money'; delta: number }
  | { type: 'health'; delta: number }
  | { type: 'energy'; delta: number }
  | { type: 'mood'; delta: number }
  | { type: 'charm'; delta: number }      // base
  | { type: 'dignity'; delta: number }    // base
  | { type: 'affection'; delta: number }
  | { type: 'flag'; key: keyof QuestFlags; value: boolean | number }
  | { type: 'advanceWeeks'; weeks: number }
  | { type: 'unlock'; what: 'clinic' | string }
  | { type: 'setMetXiaomei'; value: true }
  | { type: 'skillCounter'; key: 'work'|'labor'|'invest'|'social'; delta: number }

export interface GameEventDef {
  id: string
  title: string
  body: string
  options: Array<{ id: string; label: string; effects: EffectOp[] }>
}
```

### 11. 模块划分与目录结构

```
tli-alun-life/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── README.md                 # 灰色路径写「夜班礼仪顾问」；禁内部玩笑名
├── public/assets/...         # MVP 可空；立绘用 CSS 占位，PNG 可选后期
└── src/
    ├── main.tsx / App.tsx
    ├── styles/
    ├── app/store.ts / selectors.ts
    ├── game/
    │   ├── types.ts
    │   ├── constants.ts
    │   ├── rng.ts / clamp.ts / time.ts
    │   ├── formulas.ts          # effective*、收入、好感、求婚
    │   ├── endings.ts           # resolveEnding 判定树
    │   ├── actions/*.ts
    │   ├── events/
    │   │   ├── pipeline.ts      # 优先级
    │   │   ├── triggers.ts
    │   │   ├── resolver.ts
    │   │   └── defs/            # 20 个事件
    │   ├── items/equipment.ts / assets.ts
    │   ├── GameService.ts
    │   └── migrations.ts
    ├── ui/ ... ToastStack, BrideFundModal, ...
    ├── save/storage.ts          # 256KB + zod
    └── content/copy.ts / balance.json / xiaomeiPreference.ts
```

### 12. 技术选型

| 层 | 选择 |
|----|------|
| 语言/构建 | TypeScript + Vite 5+ |
| UI | React 18 |
| 状态 | Zustand |
| 校验 | zod 或 valibot（存档导入） |
| 测试 | vitest（公式 + 1000 局策略） |

性能：低端 60fps UI；JS gzip &lt;500KB（无大图）。

### 13. Security & Privacy

| 威胁 | 缓解 |
|------|------|
| 存档篡改 | 单机可接受；可选 checksum |
| 导入 XSS / 原型污染 | 禁止 dangerouslySetInnerHTML；**schema strip unknown**；**max 256KB** |
| 内容尺度 | `enableSideHustle`；copy.ts 统一；README 无内部梗 |
| 依赖 | lockfile |

### 14. Observability 与平衡验收门槛

Dev 面板：seed、globalWeek、强制事件、改属性、actionLog 50 条。

**PR10 平衡验收（必须写入测试断言，数值可 ±5% 调参但门槛形态不变）：**

| 策略脚本 | 验收 |
|----------|------|
| `pure_work`（只打工+必要休息+约会礼物合规） | 通关率 **20%–70%**；通关者 median 结束年龄 **30–42** |
| `labor_focus` | 通关率 **40%–85%**；median 结束年龄 **28–38** |
| `side_hustle_greedy`（无视体面狂接） | 通关率 **≤35%**（暴露+社交锁惩罚）；若 &gt;35% 则降薪/提高暴露 |
| `gift_only_romance`（合规礼物规则下） | 从 0 到 100 好感 **≥40 游戏周** |
| 全策略 | 软锁率（无法再合法进展）**0%**；求婚 ≤3 次内可结束胜利路径（第 3 次必成） |

### 15. Rollout Plan

| 阶段 | 内容 |
|------|------|
| P0 | 骨架+时间+存档+打工休息 |
| P1 | 全赚钱+装备 |
| P2 | meet+社交+彩礼+求婚结局 |
| P3 | 事件 20 + 打磨 |
| P4 | 平衡门槛绿 + 移动端 |

特性开关：`contentFlags.enableSideHustle`。

### 16. Alternatives Considered

#### 方案 A：Phaser 2D  
否决 MVP（过重）。

#### 方案 B：每月自动结算  
否决（削弱决策）。

#### 方案 C：Vue + Pinia  
等价栈；文档默认 React。

#### 方案 D：彩礼=现金阈值  
否决；独立池。

#### 方案 E：周内行动点（AP）制  
- **做法：** 每周给 3–5 AP，行动耗 AP，周末统一结算年龄+1 周。  
- **优点：** 一周内多决策，节奏感强。  
- **缺点：** 双层资源（AP+属性）增加教学与 UI；与「行动即耗寿命」的黑色喜剧不如直接 `timeCostWeeks` 直观；实现多一状态机。  
- **结论：** **否决 MVP**；采用纯「行动.weeks → advanceTime」单层模型（K3）。

#### 方案 F：好感达标即胜利（无求婚 RNG）  
- **优点：** 与早期 Overview 话术一致。  
- **缺点：** 缺少终局张力与黑色喜剧「彩礼砸了还被拒」。  
- **结论：** 否决；保留检定 + 失败经济保底（K5）。

#### 方案 G：多存档槽  
- **优点：** 重玩友好。  
- **缺点：** UI 与迁移成本。  
- **结论：** MVP 单槽 + 导出 JSON；v1.1 可加。

### 17. 风险与缓解

| 风险 | 严重度 | 缓解 |
|------|--------|------|
| 数值不平衡 | 高 | §14 验收门槛 + balance.json |
| 搬砖过强 | 中 | 折寿+health≥40+伤病事件 |
| **特殊兼职过强** | 高 | 薪 1.2 万/2 周、暴露↑、体面门槛、验收脚本 |
| **礼物零时间刷好感** | 高 | 1 周+软顶+约会前置 |
| 求婚失败软锁 | 高 | 50% 退款+怜悯+第 3 次必成 |
| 事件重复 | 中 | 20 周 eventCooldowns |
| 存档损坏 | 低 | bak + schema |
| AVG 范围蔓延 | 高 | 正文≤120 字 |
| 移动端误触 | 中 | 44px 按钮 |

### 18. Open Questions

1. ~~特殊兼职对外固定显示名？~~ **RESOLVED（用户决议）：** 玩家/UI/README 显示名 = **「夜班礼仪顾问」**；id 仍为 `side_hustle`；见 K17。  
2. 第二恋爱对象？**首版不做。**  
3. ~~立绘：CSS 占位 vs 委托？~~ **RESOLVED（用户决议）：** MVP = **CSS 几何占位**（色块/剪影 + emoji 表情），可替换为 PNG；见 K18。  
4. ~~求婚失败退款？~~ **已关闭：** 失败退 50% 入池 + 第 3 次必成。  
5. 父母催婚压力条？**v1.1。**

### 19. References

- 本地优先 Web 存档：localStorage + schemaVersion  
- 仓库：`/Users/icepoint1999/code/tli-alun-life`

---

## API / Interface Changes

从零定义：`ActionDef`、`ItemDef`、`EffectOp`、`ActionParams`、`ActionPreview`、`GameService`（见 §9–10）。

```ts
export interface ActionDef {
  id: string
  name: string // 显示名来自 copy.ts 亦可
  category: 'money' | 'life' | 'social' | 'story' | 'system'
  timeCostWeeks: number
  weeksBurn?: number
  risky: boolean
  skillCounter?: 'work' | 'labor' | 'invest' | 'social'
  counterDelta?: number
}

export interface ItemDef {
  id: string
  name: string // 中文显示
  slot?: 'watch' | 'clothes' | 'shoes' | 'accessory' | 'phone'
  price: number
  modifiers: Partial<{
    charm: number
    dignity: number
    /** 相对 1.0 的增量，如 0.05 → 聚合 workMul = 1.05 */
    workMul: number
    laborPayMul: number
    /** 绝对乘子，如 0.85；多件时对已定义值求积 */
    laborProtectMul: number
    dateAffFlat: number
    investSuccessBias: number
    /** 绝对乘子，如 0.9 */
    energyCostMul: number
    /** 礼物暴击率加成，如 0.05 = +5pp */
    giftCritBonus: number
  }>
}
```

---

## Data Model Changes

- schemaVersion = 1；字段含 `eventCooldowns`、`sideHustleHistoryWeeks`、礼物窗口 flags。  
- `migrate(raw): SaveGame`。

---

## PR Plan

增量、可独立 review。**并行轨道：** PR5 ∥ PR6 ∥ PR7 均可在 PR4 后开工（合并前需回归）。

### PR1：工程初始化与设计常量

- **标题：** `chore: scaffold Vite React TS project and game constants`
- **文件：** package/vite/tsconfig、`constants.ts`、`types.ts`、README（公开用语）
- **依赖：** 无

### PR2：RNG、时间与 Store

- **标题：** `feat: seeded RNG, advanceTime, Zustand store`
- **依赖：** PR1  
- **说明：** 含年龄边界语义；无被动精力回复

### PR3：本地存档

- **标题：** `feat: localStorage save/load + 256KB zod import`
- **依赖：** PR2  
- **说明：** 标题「继续」依赖本 PR；建议合入顺序 PR3→PR4 再给外部试玩

### PR4：打工/休息 + 主界面壳 + Toast

- **标题：** `feat: work/rest loop, main layout, toast log`
- **依赖：** PR2（存档可后补，但 Continue 需 PR3）  
- **说明：** TopBar 技能位可先占位

### PR5：搬砖与特殊兼职

- **标题：** `feat: labor burn + side hustle with history/expose`
- **依赖：** PR4  
- **并行：** 可与 PR6/PR7 并行

### PR6：投资、商店、装备、资产

- **标题：** `feat: invest, shop, equipment effective* mods`
- **依赖：** PR4  
- **并行：** 可与 PR5/PR7 并行

### PR7：邂逅 + 社交系统（meet 前置）

- **标题：** `feat: story_meet mini-pipeline, dating, gifts, stages`
- **依赖：** PR4  
- **说明：**  
  - 最小事件管道（forced/story only）+ `story_meet` + EventModal  
  - 全部社交 `canPerform` 门控 `metXiaomei`  
  - 礼物 1 周 + 软顶 + 约会前置  
  - **不得**把完整 15 随机留到本 PR  
- **并行：** 可与 PR5/PR6 并行

### PR8：彩礼池、求婚、结局判定树

- **标题：** `feat: bride fund, propose economy, ending resolver`
- **依赖：** **PR4 + PR7**（PR5 **非必须** — 纯打工可通关）  
- **说明：** 50% 退款、怜悯、第 3 次必成；`resolveEnding`；EndingScreen

### PR9a：事件引擎完备

- **标题：** `feat: full event pipeline + cooldowns + EffectOp resolver`
- **依赖：** PR7（已有最小管道则扩展）  
- **说明：** 四级优先级、eventCooldowns、无连锁

### PR9b：15 随机/条件事件内容包

- **标题：** `content: 15 random/conditional events + remaining story beats`
- **依赖：** PR9a  
- **说明：** 补齐 20 定义中除 meet 外的内容；story_chat…crisis

### PR10：平衡模拟、响应式、文案打磨

- **标题：** `chore: balance gates, responsive UI, copy polish`
- **依赖：** PR8 + PR9b +（建议）PR5/PR6  
- **说明：** §14 数值门槛断言；移动端装备 Tab；生产关闭 Debug

---

## 附录 A：初始状态速查

```ts
const INITIAL: SaveGame = {
  schemaVersion: 1,
  // ...
  globalWeek: 0,
  player: {
    name: '伦哥哥',
    health: 80, energy: 80, mood: 60,
    money: 3000, bridePriceFund: 0, affection: 0,
    charm: 25, dignity: 50,
    ageYears: 22, ageWeeksInYear: 0,
    skillWork: 0, skillLabor: 0, skillInvest: 0, skillSocial: 0,
    skillCounters: { work: 0, labor: 0, invest: 0, social: 0 },
  },
  xiaomei: {
    stage: 'stranger',
    lastSocialGlobalWeek: -999,
    knownPlayerSideHustle: false,
    exposeCount: 0,
    datesSucceeded: 0,
  },
  inventory: {
    equipment: { watch: null, clothes: null, shoes: null, accessory: null, phone: 'phone_old' },
    ownedItemIds: ['phone_old'],
    assets: { house: 'house_rent', car: 'car_none' },
  },
  flags: {
    introDone: false, metXiaomei: false,
    story_meet_done: false, story_chat_done: false, story_rain_done: false,
    story_family_done: false, story_crisis_done: false,
    wasExposed: false, wasExposedTwice: false, xiaomeiTrust: false,
    proposeFailedCount: 0, unlockedClinic: false, debtStress: false,
    giftWindowStartWeek: 0, giftAffGainedInWindow: 0,
    socialDignityLocked: false,
  },
  cooldowns: {},
  eventCooldowns: {},
  sideHustleHistoryWeeks: [],
  pendingEventId: null,
  endingId: null,
  // seed/rng/stats/phase/savedAt ...
}
// story_meet：第一次 advance 至 globalWeek >= 1 后强制触发
```

## 附录 B：通关经济粗算（Rev 2.1）

**生活费基准 ¥600/周。**

特殊兼职冷却：行动占用 **2 周** + 结束后 `cooldowns.side_hustle = globalWeek + 2` → 纯连点时序为 **每 4 个日历周至多 1 次**（2 工作 + 2 CD）。K16 / §14 的「期望 ≤ 搬砖」以**含冷却的日历周收益率**为准。

| 路线 | 工作周毛利率 | 日历周上限毛利率（含 CD） | 扣生活费后（日历） | 凑 20 万池粗算 | 备注 |
|------|--------------|---------------------------|--------------------|----------------|------|
| 搬砖 | 18000 / 4 老化周 ≈ **4500/周** | 同左（无额外 CD；受 health≥40 与伤病） | ~**3900/周** | ~52 日历周纯攒 | 折寿计入 4 周 |
| 特殊兼职 | 12000 / 2 工作周 = 6000/工作周 | 12000 / **4 日历周** = **3000/周** | ~**2400/周** | ~84 日历周纯攒（理想无暴露） | **低于搬砖**；CD 为有意反连点 |
| 纯打工 | 5500 / 4 ≈ 1375/周 | 同左 | ~**775/周** | ~258 周≈5 年只存钱 | 加社交后偏 30 岁+ |

**特殊兼职真实期望更低：** 体面 −8 / 次、暴露惩罚、社交锁、志愿/形象修复周均不进上表「理想」列；故 PR10 `side_hustle_greedy` 通关率门槛 ≤35%。  
**好感：** 约会主路径约 12–20 次约会 + 合规礼物；礼物 alone ≥40 周触顶；meet 后仅小礼物可先送。  
**理论速通混合：** 6–12 游戏年；墙钟 1.5–2h；行动 110–160。  
**求婚失败：** 净损 10 万/次，第 3 次必成 → 最坏再攒约 20–30 周。

## 附录 C：中文 UI 关键文案

- 搬砖确认：「能挣大钱，但会**伤身体**，并**折寿**（工作 2 周 + 额外老化 2 周）。」  
- 夜班礼仪顾问确认：「接一单『夜班礼仪顾问』？酬劳尚可，损耗体面，且可能传入她耳中。」  
- 可求婚提示：「彩礼与心意都够了——开口仍需要勇气（有可能被拒）。」  
- 求婚失败：「她说再等等。彩礼退回一半，别泄气。」  
- 第 3 次求婚：「这一次，她看着你点了点头。」（必成）  
- 年龄失败：「三十岁的风吹过出租屋……」

---

*Draft Rev 2.3：落地用户决议 — 灰色路径 UI 名「夜班礼仪顾问」（K17）、MVP 立绘 CSS 几何占位（K18）；Open Questions #1/#3 关闭。流程与数值字段相对 Rev 2.2 不变。*
