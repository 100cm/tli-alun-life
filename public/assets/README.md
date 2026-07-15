# 美术资源包 · 伦哥哥的追美之路

风格：暗色霓虹 + 半写实二次元手游立绘。路径由 `src/content/assets.ts` 统一引用。

## 目录

### characters/ 人物立绘
| 文件 | 用途 |
|------|------|
| `alun_default.jpg` | 伦哥哥默认（社死微笑） |
| `alun_happy.jpg` | 心情好 / 成功结局 |
| `alun_sick.jpg` | 生病 / 健康过低 |
| `xiaomei_default.jpg` | 小美默认 |
| `xiaomei_cold.jpg` | 好感低 / 曝光后 |

### backgrounds/ 事件与场景（竖屏 9:16）
| 文件 | 用途 |
|------|------|
| `bg_title.jpg` | 标题页 / 默认事件 |
| `bg_bus.jpg` | 初遇 |
| `bg_rain_night.jpg` | 雨中伞 / 信任危机 |
| `bg_cafe_date.jpg` | 约会 / 微信 |
| `bg_office_night.jpg` | 打工相关 |
| `bg_gaming_desk.jpg` | 火炬 / 群友 |
| `bg_hospital.jpg` | 医院 / 健康结局 |
| `bg_wedding.jpg` | 结婚结局 |

### ui/ 按钮与图标
| 文件 | 用途 |
|------|------|
| `btn_primary.jpg` | 主按钮底图（蓝紫） |
| `btn_pink.jpg` | 强调 / 求婚风 |
| `btn_gold.jpg` | 金币 / 存彩礼 |
| `icon_bride_coin.jpg` | 彩礼图标 |

### animations/ 短循环动画（mp4 · 6s）
| 文件 | 用途 |
|------|------|
| `alun_idle.mp4` | 伦哥哥 idle |
| `rain_night_loop.mp4` | 雨夜氛围 |
| `gaming_desk_loop.mp4` | 搬砖桌氛围 |

## 使用

```ts
import { CHAR, BG, ANIM, alunPortrait } from '../content/assets'
```

按钮图适合做 CSS `background-image` 底图，文字仍用 DOM 叠加（AI 图内文字不可靠）。
