# Jethro’s Frontier: Wilds of Creation

![Game Status](https://img.shields.io/badge/Status-In%20Development-orange)
![Platform](https://img.shields.io/badge/Platform-Web%20(PC%2FMobile)-blue)

## 📖 项目简介
**Jethro’s Frontier** 是一款轻量化的网页沙盒生存游戏。在这个低多边形像素风格（Low-poly Pixel Art）的世界中，玩家将扮演年轻的冒险者 **Jethro**，在未知的荒野中求生、探索并建立自己的家园。

## 🌟 核心特色

### 🌲 生存挑战
玩家需要时刻关注四项核心属性，在严酷的环境中活下去：
- **生命值 (Health)**: 归零即死亡。
- **饥饿值 (Hunger)**: 随行动消耗，过低会减速并扣血。
- **口渴值 (Thirst)**: 在高温或剧烈运动下消耗加快。
- **体温值 (Temperature)**: 受昼夜温差和天气（雨/雪）影响。

### 🔨 自由建造与合成
- **体素建造**: 自由放置方块，搭建庇护所。
- **合成系统**: 
  - **背包合成 (2x2)**: 制作基础工具（如火把、简易斧）。
  - **工作台 (3x3)**: 制作高级装备和家具。
  - **熔炉**: 烧制矿石与烹饪食物。

### 🗺️ 广阔世界
探索多样的生物群落，包括森林、沙漠、雪山、洞穴和沼泽。应对动态的天气系统，从晴空万里到暴雨雪灾。

## 🎮 操作指南

### PC 端
| 动作 | 按键 |
| :--- | :--- |
| **移动** | `W`, `A`, `S`, `D` |
| **跳跃** | `Space` |
| **视角控制** | 鼠标移动 |
| **采集 / 攻击** | 鼠标左键 |
| **放置 / 使用** | 鼠标右键 |
| **切换物品** | 数字键 `1` - `9` |
| **背包 / 菜单** | `E` / `Esc` |

### 移动端
- **左侧**: 虚拟摇杆控制移动。
- **右侧**: 滑动控制视角，按钮进行跳跃和交互。

## 🚀 快速开始

### 在线游玩
本项目部署在 GitHub Pages 上。
[**点击这里开始游戏**](https://<你的GitHub用户名>.github.io/JethrosFrontier/) 
*(请将链接替换为你的实际 GitHub Pages 地址)*

### 本地运行
1. 克隆仓库:
   ```bash
   git clone https://github.com/<你的GitHub用户名>/JethrosFrontier.git
   ```
2. 进入目录:
   ```bash
   cd JethrosFrontier
   ```
3. 直接在浏览器中打开 `index.html` 文件即可运行。

## 📂 项目结构
```
JethrosFrontier/
├── assets/          # 游戏资源 (图片, 音频等)
├── docs/            # 设计文档
│   ├── GameDesign.md
│   ├── Resources_Creatures.md
│   └── UI_Design.md
├── src/             # 源代码
│   ├── css/         # 样式文件
│   └── js/          # 游戏逻辑 (game.js, player.js, world.js 等)
└── index.html       # 游戏入口
```

## 🤝 贡献
欢迎提交 Issue 或 Pull Request 来改进游戏！详细设计请参考 `docs/` 目录下的文档。
