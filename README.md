# ProjectUltra

用 TypeScript 制作《三角符文》风格同人 RPG 的引擎与模板。核心逻辑可在 Node.js 中独立运行，浏览器播放器使用 Canvas 2D。运行时不依赖第三方库、外部服务器或 CDN。

## 先运行，再改一个敌人

1. 下载项目并用浏览器打开根目录的 `index.html`。这是已打包的单文件，复制它就能分享。浏览器若限制本地文件，请用下方开发服务器。
2. 在「战斗测试」里让前两人分别选「行动 → 棱镜蝶 → 模仿振翅」，第三人选「饶恕 → 棱镜蝶」。本回合即可无伤结束。若三人都选「防御」，下一阶段可以体验弹幕。
3. 「地图探索」里按 Z 与向导交谈。一直向右走会进入第二张地图，靠近信标可触发双敌战。「弹幕练习」中按 X 切换波次，第三波用 ↑ 或 Z 跳跃。
4. 要改内容，安装 Node.js 22.18+ 和 npm。在项目目录运行以下命令。修改 [project.ts](src/example/project.ts) 的 `hp: 172`、技能或台词后刷新浏览器即可验证。

```sh
npm ci
npm run dev
```

默认端口为 5173，可用 `PORT` 指定。开发服务器只提供页面，每次刷新重新打包。完成后运行 `npm run build` 更新根目录的 `index.html` 和 `dist/` 引擎库。请在 `src/` 修改代码，生成的 HTML 会被覆盖。

| 操作 | 键盘或触控 |
| --- | --- |
| 移动、选令 | 方向键、WASD 或触控方向键 |
| 确认、交互、攻击判定 | Z、Enter、空格或点击选项 |
| 返回、撤销上一名队员的指令 | X、退格或右键 |
| 地图跑步、战斗精细移动 | 按住 X |
| 地图存档、读档 | 1、2 或页面下方按钮 |
| 暂停、音效、全屏 | P、M、F |

存档使用当前浏览器的 localStorage。不同浏览器、域名或本地文件路径之间不保证共享。剧情战斗中保存会记录战前检查点。独立战斗与练习不影响剧情进度。

## 从哪里开始改

| 文件或目录 | 用途 |
| --- | --- |
| [src/example/project.ts](src/example/project.ts) | 队员、技能、消耗品、敌人、行动回调、地图出口、NPC 与条件对话 |
| [src/example/waves.ts](src/example/waves.ts) | 弹雨、瞄准扇形弹、重力跳跃，按顺序循环 |
| [src/example/party.ts](src/example/party.ts)、[moth.ts](src/example/moth.ts)、[map.ts](src/example/map.ts) | 示例绘制函数。可以换成自己的 PNG 序列帧 |
| [src/engine](src/engine) | 运行规则、输入、碰撞、剧情与存档。无示例依赖 |
| [src/player](src/player) | 固定步长运行器、Canvas 绘图、动画、合成音效 |
| [src/main.ts](src/main.ts)、[src/page.html](src/page.html) | 页面控件、存档介质与三种模式。把 `change('battle')` 改为 `change('world')` 就能以地图开场 |

引擎的每次更新接收秒数、按住的动作集合和本步刚按下的动作集合。角色以脚底中心定位，坐标向右、向下递增。默认界面为 768 × 432，按 1 至 3 人队伍设计；弹幕以 120 Hz 更新，逻辑以 60 Hz 更新。更大队伍可在自定义界面复用 `Combat`。目前没有 Lua、GML 脚本兼容层、地图编辑器或原作存档转换器。

## 写一轮自己的弹幕

在 [waves.ts](src/example/waves.ts) 追加以下工厂，再在 `project.ts` 的导入和 `waves` 数组里加上 `drizzle`。每次进入波次会创建独立的计数器。

```ts
export const drizzle: WaveFactory = () => {
  let next = 0
  return {
    box,
    duration: 5,
    pattern(arena) {
      if (arena.time < next) return
      next += 0.4
      arena.emit({ x: arena.x, y: box.top, dx: 0, dy: 95, radius: 5, damage: 7 })
    },
  }
}
```

`damage` 与 `grazeTP` 为非负整数。每颗弹只奖励一次擦弹 TP。波次工厂还可读取回合编号和战场状态。将 `mode` 设为 `'gravity'` 可切换为重力移动。给敌人的 `acts` 项提供 `perform` 回调，可以根据当前状态产生伤害、饶恕值或自定义文本。

## 替换素材

把自己的素材放在 `src/example/`，直接导入 PNG。构建器会将图片内联。以下示例在异步初始化函数中加载图片，把得到的 `drawEnemy` 传给 `Player` 替换原绘制函数。

```ts
import { Frames } from './player/index.ts'
import first from './example/idle_1.png'
import second from './example/idle_2.png'

async function loadEnemy() {
  const frames = await Frames.load([
    {name: 'idle_1.png', src: first},
    {name: 'idle_2.png', src: second},
  ], {fps: 6, anchor: {x: 0.5, y: 0.5}})
  return (c: CanvasRenderingContext2D, _i: number, x: number, y: number, t: number) =>
    frames.draw(c, x, y, t, 2)
}
```

## 在别的项目使用

运行 `npm pack` 生成 `project-ultra-0.1.0.tgz`。在另一个支持 ESM 的项目中执行 `npm install /实际路径/project-ultra-0.1.0.tgz`。包中只含编译后的引擎、播放器、类型声明和说明文件。无需安装示例或导入整个页面。

```ts
import { Arena, Combat, Game } from 'project-ultra'
import { Player, Frames } from 'project-ultra/player'
```

- 自己做 UI 可使用 `Game.step`、`Game.save` 和 `Game.restore`。更换不兼容的剧情数据时请同时更改 `Project.id`。
- 只做战斗可实例化 `Encounter`，或直接操作 `Combat.plan → resolve → hit / graze → endWave`。底层 API 不会创建 DOM。
- 用默认播放器时，传入画布、项目、绘图钩子和测试遭遇 ID。调用 `start()`，卸载时调用 `dispose()`。当前播放器至少需要一张地图和一个有效遭遇。

## 验证

| 命令 | 检查内容 |
| --- | --- |
| `npm test` | 核心规则、地图分支、弹幕、完整遭遇流程与存档回归 |
| `npm run build` | 严格 TypeScript 检查、ESM 库和单文件打包 |
| `npm run smoke` | 在 Chromium 中测试已生成的页面及手机触控。非默认安装位置请设置 `CHROME_PATH` |
| `npm run docs` | 从 TypeScript 声明和 Doxygen 风格注释生成 [API 手册](docs/API.md) |
| `npm run format` | 格式化源码、工具和测试 |

## 授权与范围

本项目是独立编写的同人开发工具，与原作团队无隶属关系。原创代码和示例按 [MIT](LICENSE) 授权。此授权不涵盖第三方作品。项目不包含原作素材、参考仓库、原作代码或音乐。分发自己的同人项目时请另行核对所用素材的许可。
