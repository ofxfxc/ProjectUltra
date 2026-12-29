# ProjectUltra

[English quick start](docs/QUICKSTART.en.md) · [剧情与商店](docs/CAMPAIGN.md) · [Tiled 地图](docs/TILED.md) · [对白和过场](docs/SCENES.md) · [音频](docs/SOUND.md) · [API 手册](docs/API.md)

用 TypeScript 制作《三角符文》风格同人 RPG 的引擎和可修改的原创示例章节《借来的明天》。从码头出发，在夜市买装备，进入钟塔，决定守夜人的命运。画面、字库、音乐、音效和游戏内容都随 HTML 打包。运行时无需 npm、CDN 或后端。

## 先玩一遍

下载仓库，解压后用现代浏览器打开以下任一文件。分享给玩家时只需发一份 HTML。若浏览器限制本地网页，使用下方开发服务器。

| 入口 | 用途 |
| --- | --- |
| [adventure.html](adventure.html) | 玩家版。从标题开始游戏或继续存档。没有测试模式切换栏 |
| [index.html](index.html) | 创作测试版。底部选择守夜人、棱镜蝶或双敌战，上方切换战斗、剧情、弹幕练习。独立测试不消耗剧情资源 |

点击或按键后浏览器才开始播放声音。右上角设置可分别调整配乐和音效，选择三个剧情存档槽，导入或导出当前进度的 JSON。切换槽位后需手动按存档或读档。导入只替换运行中的进度。

| 操作 | 键盘和触控 |
| --- | --- |
| 移动、选令 | 方向键、WASD、触控方向键 |
| 确认、交互、攻击判定 | Z、回车、空格、点击选项 |
| 返回、撤销指令、加速对白 | X、退格、右键 |
| 跳过过场演出 | Z 或 X |
| 地图跑步、弹幕精细移动 | 按住 X |
| 背包、装备 | C 开关，左右切换队员，上下选物品，Z 使用或穿脱 |
| 存档、读档 | 1、2 或页面下方按钮 |
| 暂停、静音、全屏 | P、M、F |
| 弹幕练习 | X 换波次，结束后 Z 重试。重力模式用 ↑ 或 Z 起跳 |

存档默认保存在当前浏览器的 `localStorage`。换浏览器、域名或文件路径前先导出 JSON。剧情战斗中存档会回到该场战斗的开头，战败返回战前状态。

<details>
<summary>第一次试玩路线与两条结局提示</summary>

1. 码头按 Z 找向导切磋。前两人选「行动 → 棱镜蝶 → 模仿振翅」，第三人选「饶恕 → 棱镜蝶」。想练习躲弹，可以让三人都选防御。
2. 向右穿过夜市。在红帽摊主处购买潮汐披肩，右侧宝箱里有月牙剑，按 C 给队员穿戴。夜市的信标可触发双敌战。
3. 钟塔里从第一根柱子下方绕过，再从第二根柱子上方通过。靠近中间的钟按 Z 可恢复全队 HP。进入首领战后按 1 保存，方便体验另一条分支。
4. 走「晨潮」路线，第一轮三人依次选「行动 → 守夜人 → 倾听、回应、回应」，躲过弹幕。第二轮依次选「回应、饶恕、防御」。走「长夜」路线，选择攻击并在标线重合时逐人确认，耗尽守夜人的 HP。
5. 战后继续向右，靠近星光按 Z，看结局。见 [完整章节流程测试](tests/chapter.test.mjs)。

</details>

## 第一次改游戏

安装 Node.js 22.18 或更高版本，在解压后的项目根目录运行

```sh
npm ci
npm run dev
```

访问 [创作测试页](http://localhost:5173/) 或 [玩家版](http://localhost:5173/adventure.html)。默认端口为 5173，可设置环境变量 `PORT`。每次刷新会重新打包。

1. 改 [title.json](src/example/title.json) 的 `name` 和 `subtitle`。刷新玩家版查看新标题。
2. 改 [project.ts](src/example/project.ts) 的 `id`，给自己的存档独立命名。找到 `guide`，把第一句对白换成自己的。刷新后靠近向导按 Z。
3. 在同一文件中搜索「模仿振翅」，修改行动名和 `mercy`。创作测试页下方选「棱镜蝶」，直接验证新指令。复杂行动可参考「观察」的 `perform` 回调。
4. 用 Tiled 打开 [vault.json](src/example/vault.json)，移动 `bell` 点。对白通过对象名关联 [chapter.ts](src/example/chapter.ts)。示例钟塔背景由 [vault.ts](src/example/art/vault.ts) 绘制，移动静态建筑时也要同步调整美术位置。自绘图块地图请看 [Tiled 指南](docs/TILED.md)。
5. 执行 `npm run build`，分享更新后的 `adventure.html`。请修改 `src/` 中的源文件，生成页会在构建时覆盖。

## 引擎和内容如何分工

| 位置 | 职责 |
| --- | --- |
| [src/engine](src/engine) | `Game` 编排故事，`World` 处理房间、移动和对话，`Campaign` 处理物品与经济，`Encounter`、`Combat`、`Arena` 分别处理战斗流程、回合规则和弹幕 |
| [src/player](src/player) | Canvas 绘制、输入路由、逐字对白、分轨过场、战斗动画和 Web Audio 实时合成 |
| [src/example](src/example) | 角色、行动、波次、故事、地图、立绘。更换世界时主要修改这里 |
| [main.ts](src/main.ts)、[settings.ts](src/settings.ts)、[page.html](src/page.html) | 组装主题与项目、存档介质和网页控件 |
| [tests](tests) | 规则回归、关卡通关、音频渲染与离线浏览器测试 |

逻辑画布为 768 × 432。角色按脚底中心定位，坐标向右、向下递增，时间单位为秒。播放器逻辑频率为 60 Hz，弹幕碰撞为 120 Hz。默认战斗布局适合双方各 1 至 3 个角色。更大的队伍可以自定义界面。核心规则可独立在 Node.js 中使用。

### 设计新弹幕

在 [waves.ts](src/example/waves.ts) 末尾加一个工厂，在 [chapter.ts](src/example/chapter.ts) 的同名模块导入中添加 `drizzle`，再把它放到首领 `waves` 数组第一位。用「弹幕练习」直接测试。

```ts
export const drizzle: WaveFactory = () => ({
  box,
  duration: 5,
  pattern: sequence({
    at: 0, interval: 0.4, repeat: 10,
    fire(arena) {
      arena.emit({ x: arena.x, y: box.top, dx: 0, dy: 95, radius: 5, damage: 7 })
    },
  }),
})
```

`sequence` 可以叠加多组定时事件。`ring` 支持带缺口的环形弹。每颗弹只奖励一次擦弹 TP。将波次 `mode` 设为 `'gravity'` 可切换为重力移动。波次工厂能读取回合和敌方生命值，首领的 `pendulum` 演示了半血加速。

### 换上自己的 PNG 序列帧

把图片放入 `src/example/`，在 `src/main.ts` 中加载后把绘图函数传入 `Player` 主题的 `drawEnemy`。构建器会自动内联 PNG。以下函数需在异步初始化中调用。

```ts
import { Frames } from './player/index.ts'
import first from './example/idle_1.png'
import second from './example/idle_2.png'

async function loadEnemy() {
  const frames = await Frames.load([
    { name: 'idle_1.png', src: first },
    { name: 'idle_2.png', src: second },
  ], { fps: 6, anchor: { x: 0.5, y: 0.5 } })
  return (c: CanvasRenderingContext2D, _i: number, x: number, y: number, t: number) =>
    frames.draw(c, x, y, t, 2)
}
```

## 引擎包与验证

运行 `npm pack` 生成 `project-ultra-0.2.0.tgz`。在另一个 ESM 项目运行 `npm install /实际路径/project-ultra-0.2.0.tgz`。此包包含编译后的引擎、播放器和类型声明。示例工程、HTML 与字体随源码包提供。

```ts
import { Game, Encounter, Combat, Arena, Cutscene, importTiled } from 'project-ultra'
import { Player, Frames, drawTiles, music, sfx } from 'project-ultra/player'
```

可以只使用 `Game.step`、`Game.save`、`Game.restore` 来开发自己的界面。默认 `Player` 需要画布、至少一个房间、一个有效遭遇及绘图钩子。调用 `start()` 启动，卸载时调用 `dispose()`。若剧本结构变动导致旧存档位置失效，请更新 `Project.id`。

| 命令 | 检查内容 |
| --- | --- |
| `npm run validate` | 发布前检查地图出口、剧情分支、商店、遭遇和每个波次的初始配置 |
| `npm run build` | 严格 TypeScript 检查、内容检查、ESM 库、两个单页 |
| `npm test` | 规则、关卡、地图、存档、对白、演出、音频 |
| `npm run smoke` | 已生成页面的浏览器流程和触控。需安装 Chromium，可设置 `CHROME_PATH` |
| `npm run docs` | 从 TypeScript 声明和 Doxygen 风格注释生成 [API 手册](docs/API.md) |
| `npm run format` | 格式化源码、工具和测试 |

## 授权和边界

本项目是独立的同人开发工具，与原作团队无隶属关系。原创代码、示例美术、音效和配乐采用 [MIT](LICENSE)。[缝合像素字体](https://github.com/TakWolf/fusion-pixel-font) 使用 [SIL OFL 1.1](src/fonts/OFL.txt)，保留了[随附声明](src/fonts/LICENSES)。构建器将许可文字嵌入两个 HTML。分发自己的作品时请保留相应许可并核对新增资源的使用权。

当前示例是一章原创短篇，页面与默认菜单为简体中文。项目没有内置可视化剧情编辑器，不直接运行 Lua 或 GML 脚本，也不读取原作存档。
