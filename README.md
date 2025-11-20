# Jethro’s Frontier: Wilds of Creation

![Game Status](https://img.shields.io/badge/Status-In%20Development-orange)
![Platform](https://img.shields.io/badge/Platform-Web%20(PC%2FMobile)-blue)

## 📖 项目简介
**Jethro’s Frontier** 是一款基于 WebGL (Three.js) 的轻量化网页沙盒生存游戏。在这个低多边形像素风格（Low-poly Pixel Art）的世界中，玩家将扮演年轻的冒险者 **Jethro**，在程序生成的无限世界中探索、建造并生存。

## 🌟 核心特色

### 🌲 沉浸式生存体验
- **第一人称视角**: 沉浸式的 3D 探索体验。
- **动态环境**: 
  - **昼夜循环**: 完整的 24 小时时间系统，从清晨的迷雾到深夜的星空。
  - **程序生成地形**: 基于 Perlin Noise 生成的无限地形，包含平原、山脉等多种地貌。

### 🔨 创造与建造
- **体素建造系统**: 类似 Minecraft 的方块放置与破坏机制。
- **丰富的方块类型**: 
  - 基础建材：木板 (Plank)、砖块 (Brick)、圆石 (Cobblestone)、石砖 (Stone Brick)
  - 装饰材料：玻璃 (Glass)、树叶 (Leaves)
  - 自然资源：原木 (Log)、沙砾 (Gravel)
- **快捷栏系统**: 9 格快捷栏，支持键盘数字键快速切换。

### 🎮 游戏模式
- **生存模式 (Survival)**: 探索世界，收集资源（目前开发中）。
- **创造模式 (Creative)**: 自由飞行，无限资源，尽情挥洒创意。

## 🎮 操作指南

### PC 端控制
| 动作 | 按键 | 说明 |
| :--- | :--- | :--- |
| **移动** | `W`, `A`, `S`, `D` | 标准 FPS 移动 |
| **跳跃** | `Space` | |
| **下蹲** | `Ctrl` 或 `C` | |
| **视角控制** | 鼠标移动 | 需点击屏幕锁定鼠标 |
| **破坏方块** | 鼠标左键 | |
| **放置方块** | 鼠标右键 | |
| **切换物品** | 数字键 `1` - `9` | 切换快捷栏物品 |
| **菜单/释放鼠标** | `Esc` | |

### 存档系统
- **本地存档**: 支持保存当前游戏进度到浏览器本地存储 (LocalStorage)。
- **读取存档**: 随时恢复之前的游戏进度。

## 🚀 快速开始

### 在线游玩
本项目部署在 GitHub Pages 上。
[**点击这里开始游戏**](https://pear56.github.io/JethrosFrontier/) 

### 本地运行
1. 克隆仓库:
   ```bash
   git clone https://github.com/Pear56/JethrosFrontier.git
   ```
2. 进入目录:
   ```bash
   cd JethrosFrontier
   ```
3. 启动服务:
   由于使用了 ES6 模块，直接打开 `index.html` 可能会遇到 CORS 问题。建议使用 VS Code 的 **Live Server** 插件，或者使用 Python 快速启动一个本地服务器：
   ```bash
   # Python 3
   python -m http.server 8000
   ```
4. 访问游戏:
   打开浏览器访问 `http://localhost:8000`

## 📂 技术栈
- **引擎**: [Three.js](https://threejs.org/) - 强大的 WebGL 3D 库
- **语言**:原生 JavaScript (ES6+)
- **架构**: 模块化设计 (World, Player, UI, Game Loop 分离)
- **性能优化**: 使用 `InstancedMesh` 渲染大量方块，确保流畅体验。

## 🤝 贡献
欢迎提交 Issue 或 Pull Request 来改进游戏！详细设计请参考 `docs/` 目录下的文档。
