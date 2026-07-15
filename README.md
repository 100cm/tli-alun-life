# 伦哥哥的追美之路

单机人生模拟：在 30 岁前攒够彩礼、拉满小美好感，再求婚通关。

## 在线试玩（GitHub Pages）

发布成功后访问：

**https://100cm.github.io/tli-alun-life/**

> 首次部署：仓库 → **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**，然后等 `Deploy GitHub Pages` workflow 跑完。

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开终端提示的本地地址（默认 http://localhost:5173）。  
生产构建：`npm run build`（`base` 为 `/tli-alun-life/`，与 Pages 子路径一致）。

## 玩法摘要

- **胜利**：彩礼池 ≥ ¥300,000 且好感 ≥ 100 → 解锁求婚 → 检定成功
- **失败**：健康归零，或 30 岁仍未通关
- **赚钱**：普通打工 / 加班 / 火炬搬砖 / 夜班礼仪顾问 / 理财 / 体彩等
- **本地存档**：自动写入浏览器 localStorage

设计规格见 `docs/game-design.md`。
