# 先做一场能走完的冒险

想先在浏览器里做一段可以玩的剧情，可以从[一幕剧场](MAKER.md)开始。下文使用[独立 TypeScript 模板](../starter/README.md)。两名角色在渡口碰到了一只抢走航灯的蝴蝶。玩家能和它交朋友，也能击败它。两种结果会改变场景亮度和向导接下来的话。这条路线经过了从安装到浏览器通关的[独立验收](../tests/starter.mjs)。

要调整玩家第一次打开游戏时的画面，或把自制命令放到设置页，请看[标题页和文件迁移](OPENING.md)。

## 选择维护边界

需要查某项机制的参考、实现和测试，可以从[玩法与设计笔记](RESEARCH.md)开始。

用数据表达房间、台词、物件模板和条件。共享行为放在 TypeScript 模块，通过 `Project.plugins` 装配。可以独立发给其他创作者的扩展用[单文件插件](PLUGINS.md)。[事件手册](EVENTS.md)介绍触发、时序和存档，[夜间回线](NIGHTLINE.md)把这些接口组成一场完整的遭遇和后续故事。发布方式可参考[构建选项](BUILD.md)。

## 改掉第一个房间

```sh
npm ci
npm run create -- "../Lighthouse"
cd "../Lighthouse"
npm ci
npm run dev
```

在浏览器打开 [http://127.0.0.1:5174/](http://127.0.0.1:5174/)。从发行版解压模板时，直接在解压后的目录执行最后两条命令。

1. 改 `src/messages.ts` 三份词典的 `hello`。保留 `{face:smile}` 和 `{wait:0.2}`，刷新并按 Z 试听。把 `src/project.ts` 里向导的 `voice` 从 4 换成 1，听两种音色的差别。
2. 在 `headwind` 里把 `dx: -148` 改为 `dx: -110`，每行风会从右往左慢一些。`gap` 数组是每一列的安全行，修改时要给玩家留下从上一个缺口到下一个缺口的时间。
3. 向导的选项使用 `encounter: 'dusk'` 指向遭遇，胜利后设 `done`。`onSpare` 与 `onDefeat` 分别设置 `safe` 和 `quiet`。在 `src/map.ts` 查找这两个键，调整天色。这样可以在两种结局下复用同一张地图。
4. 给下个 NPC 添加 `requires: 'safe'`，让它只在玩家放过蝴蝶后出现。`drawCast` 默认给普通 NPC 绘制向导形象。自定义画笔时按 `npc.id` 选择外观。用[追逐示例](WORLD.md)把它改成巡逻员。
5. 运行 `npm run build`。把输出的 `index.html` 单独拷到空目录，断网重新打开。写下一条含操作步骤的回归测试，再开始扩写下一张地图。

## 在已有网站里嵌入

把发布包 `project-ultra-0.19.0.tgz` 放在自己项目里，运行 `npm install ./project-ultra-0.19.0.tgz`。需要支持 ESM 与 JSON 模块的构建工具。页面放一个 `<canvas>`，构建入口调用下列 `mount`。返回的清理函数用于路由切换或页面组件卸载。

```ts
import { type Project } from 'project-ultra'
import { Player } from 'project-ultra/player'
import { createTheme } from 'project-ultra/kit'

export function mount(canvas: HTMLCanvasElement, project: Project) {
  const player = new Player(canvas, project, createTheme())
  player.start()
  return () => player.dispose()
}
```

默认画布为 768 × 432。用 CSS 保持 16:9，设置 `image-rendering: pixelated`。游戏内坐标使用逻辑像素，输入绑定会处理缩放。自定义宿主需自行提供字体、页面控件和持久化。模板包含这些配置，独立库包提供核心、播放器、像素绘制、创作校验和弹幕时间轴五个入口及类型声明。时间轴可从 `project-ultra/chart` 导入，在 Node 中也可以校验和模拟一波弹幕。多实例的进度和语言彼此独立，页面级音频设备与音量设置共享。

## 在内容构建前检查引用

```ts
import { type Project } from 'project-ultra'
import { validateProject } from 'project-ultra/author'
import { voiceBank } from 'project-ultra/player'

export function checkStory(project: Project, scenes: ReadonlySet<string>) {
  const result = validateProject(project, {
    player: true,
    languages: Object.keys(project.locales ?? {}),
    hasScene: id => scenes.has(id),
    hasVoice: id => voiceBank.has(id),
    simulate: 30,
  })
  if (!result.valid) throw new Error(result.issues.join('\n'))
  return result
}
```

`player: true` 要求训练入口有可用遭遇。四名以上的队伍会用紧凑卡片，更多目标和道具自动翻页。请用[站位](BATTLE.md#自动排列与自定义队友站位)预览自制大尺寸立绘，并用[背包](CAMPAIGN.md#让背包识别一支更大的队伍)检查目标切换。`hasVoice` 用来检查静态行、行内声线和译文，脚本临时拼出的发言还需要实际试跑。`simulate` 选择每个波次用静止输入运行的最长秒数。它会执行实际 TypeScript 波次函数，适合检查可信项目。要验证追击、弹反、条件开关和失败重试，仍需要对应的输入测试。可以从 [journey.test.mjs](../tests/journey.test.mjs) 的 `walk`、`press` 和 `round` 开始。

## 让一个房间长成一章

| 模块 | 建议放的内容 | 在完整示例里参考 |
| --- | --- | --- |
| 项目注册 | 稳定 ID、词典、角色、物品、商店、图鉴与迁移步骤 | [project.ts](../src/example/project.ts) |
| 单章数据 | 房间、出生点、出口、动态固体、巡逻和事件名 | [station.json](../src/example/railway/station.json) |
| 章内事件 | 条件、嵌套选择、战斗结果、奖励与过场 ID | [chapter.ts](../src/example/railway/chapter.ts) |
| 敌人与攻击 | 敌人行为、状态、阶段门槛、波次工厂 | [夜钓灯](../src/example/angler) |
| 画面与动作 | 画笔、图集、脚底遮挡、受击、表情和过场 | [theme.ts](../src/example/theme.ts) · [scenes.ts](../src/example/railway/scenes.ts) |
| 验收 | 从地图进入战斗、确认结果、保存、跨语言读取 | [railway.test.mjs](../tests/railway.test.mjs) |

稳定 ID 贯穿剧情、存档和回放。给作品取一个独立的 `Project.id`，不要用可翻译的显示名做标识。保留已发布物品与装备的索引，或随新版本增加[存档迁移](CAMPAIGN.md)。引擎以接口接收项目数据、皮肤和音效回调。新增章节一般只需修改自己的内容目录与注册表。

## 从这里继续

- [地图、跟随和追逐](WORLD.md) · [Tiled 文件](TILED.md) · [剧情与经济](CAMPAIGN.md)
- [战斗、菜单、擦弹与回放](BATTLE.md) · [性能实测](PERFORMANCE.md)
- [打字机与多轨动画](SCENES.md) · [PNG 和 Aseprite](SPRITES.md) · [配乐与声线](SOUND.md) · [翻译](I18N.md)
- [原创素材与接入示例](RESOURCES.md) · [F3 工作台与发行](DEVELOPMENT.md) · [全部 API](API.md) · [返回首页](../README.md)
