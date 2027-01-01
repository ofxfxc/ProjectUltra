# 编写、试装和卸载插件

[项目首页](../README.md) · [事件、时钟与存档](EVENTS.md) · [气泡和字体](BUBBLES.md) · [构建选项](BUILD.md) · [API](API.md)

## 先试三个单文件插件

下载同版本工作台与所需的 `.mjs`，打开工作台，按 F3 展开「本地插件」。选择文件安装。可以在战斗中打开，安装完成后不用重开。卸载后再试同一操作。内置插件由工程管理，工作台只列出自己加载的模块。

| 文件 | 试用路径 | 适合研究 |
| --- | --- | --- |
| [intercom.mjs](../addons/intercom.mjs) | 进入战斗，防御至敌人开口 | 重新绘制气泡、尾尖与说话时的音量条，保留逐字效果 |
| [afterglow.mjs](../addons/afterglow.mjs) | 攻击一次，留意击中瞬间 | 动作时标、粒子和图层。卸载后不会继续产生粒子 |
| [field-notes.mjs](../addons/field-notes.mjs) | 切到探索，打开菜单里的行旅手记 | 插入子页、房间记录、键盘和触控，以及三语词典 |

![行旅手记在探索菜单内打开独立页面](images/notes-index.png)

**只加载自己检查过的代码。** 插件和游戏脚本在同一个页面执行，具备页面脚本权限，能访问本地存储和浏览器提供的网络接口。错误隔离无法阻止恶意代码或死循环。录像、翻译包、地图和存档都不具备安装插件的权限。工作台不跨刷新保存脚本，插件写入的存档数据会保留。分享作品时将必需的插件随工程构建。

自定义特效时可以[读取玩家的动效和闪烁偏好](OPENING.md#控制动效和闪烁)。外部弹窗、重连和异步检查可用[宿主暂停与会话](HOSTED.md)，每个来源单独解除自己的暂停。

## 在游戏里加一间可卸载的练习室

[练习室脚本](../addons/rehearsal.mjs)给标题和背包增加入口，动态发现项目的弹谱。它用普通页面和只在本次训练存在的活动，保留最近十二段不同练习的录像。看[安装和操作](OPENING.md)，或对照[半速短按、回放接手和卸载测试](../tests/rehearsal.test.mjs)。游戏剧情存档和练习用的独立战斗分别创建。

## 复用作者已经画好的角色

[问候插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.0/ProjectUltra-v0.20.0-salute.mjs)适用于画册里有 `greet` 标签或同名别名的 NPC。[《寄给长大的我》](RETURN_POST.md)的地图信使已设置好。点一幕剧场的「导出」，从插件区加入文件。真正打开导出的 HTML 时才会执行这份代码。带插件的游戏用项目 ID 和排序后的插件 ID 清单确定存档地址。

[读源码](../addons/salute.mjs)可以看到，`engine.watch` 负责感知和视线，`lookupArt` 复用已安装的图集，`bindSpriteTrack` 临时接管这一位 NPC 的动作。作用域跟随本次相遇，离开或被同名新对象替换时结束。下面的脚本可作为另一个插件，控制这条新规则。每次相遇都重新判断当前进度。

```ts
import type { Plugin } from 'project-ultra'

export const quietHours: Plugin = {
  id: 'town/night',
  api: 1,
  setup(api) {
    api.on('user:salute', event => {
      if (api.game.world.has('curfew')) event.cancel()
    })
  },
}
```

创作页提供的事件词表详见[角色与事件](ART.md)。没有这些角色的作品照常工作。

## 把试装成功的组合发给玩家

工作台开发版和 v0.7 起支持直接导出带插件的成品。只加载已检查、且有权再分发的脚本，保留相应署名和许可。网页中的插件代码可以被读者提取，请不要在文件里放密钥、私有数据或未公开剧本。

![在 F3 中同时试装四个插件并选择短篇作为发行入口](images/publish.png)

1. 打开工作台，按 F3 展开「本地插件」。先试选 `Plugins/intercom.mjs`，看敌人说话时的气泡和音量条，再试 `Plugins/field-notes.mjs`，到地图上打开手记。可以一次选择多个文件。
2. 卸载不准备发布的扩展。单个模块可返回一组插件，若组内只剩一部分，先卸掉余下的成员，再按需要重装完整的模块。这样分发的代码与正在试装的组合一致。
3. 选择「游戏入口」，点「导出含插件的游戏单页」。得到了 `Adventure-mod.html` 或 `Nightline-mod.html`。断网打开成品，从存档、重新开始、敌人登场分别检查一次。工作台允许中途加载，成品会在第一次 `game:start` 之前安装。
4. 分享 HTML 和插件要求随附的许可。脚本包含全部注释。成品使用干净的玩家模板，不含检查器、当前进度、诊断或临时载入的译文。想附上自定义气泡，先将气泡导出为插件，再从「本地插件」装入。

配套示例 `Play/Nightline-plugins.html` 由验收程序点击同一个按钮导出。可以和 `Play/Nightline.html` 对照试玩。攻击时有额外粒子，擦弹后按 Z 可沿轨迹返回，敌人使用对讲机，地图菜单有手记。

| 情况 | 处理办法 |
| --- | --- |
| 新增、移除或更改插件 ID | 成品为项目和插件 ID 的组合分配独立存档。文件名和选择次序不会改变这个组合。浏览器也可能按文件路径隔离本地存储 |
| 工厂返回的成员与 F3 试装不同 | 页面指出文件与预期 ID。请让同一模块的公开 ID 稳定，在 `setup` 内按场景决定规则 |
| 页面显示 `plugin-dependency`、`plugin-api` 或 `plugin-setup` | 核对依赖、协议和安装代码，修改后重新打包。失败页面不会继续打开存档 |
| 给自己写的短篇打包 | 在[一幕剧场](MAKER.md)的导出窗口明确选择文件。新的源工程将模块依次放入 `plugins/`，`plugins.json` 指定文件加载次序 |
| 需要原生 TypeScript 开发 | 在 `Project.plugins` 注册模块。独立工程还可在根目录新建 `plugins.json`，例如 `["intercom.mjs"]`。文件直接放在 `plugins/`，运行 `npm run build` 编译 |

模块加载器支持异步默认工厂，`setup` 和模拟事件仍为同步。构建器会检查显式清单、语法和默认导出，独立文件的依赖关系要在启动成品时验证。上面使用的示例模块都可以离线运行。第三方代码是否发出网络请求需要另行检查。

## 从 TypeScript 项目开始

下载[可直接加载的回潮插件](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.0/ProjectUltra-v0.20.0-recall.mjs)和[完整的独立工程](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.20.0/ProjectUltra-v0.20.0-plugin-starter.zip)。使用离线创作套件时，分别位于 `Plugins/recall.mjs` 和 `MyPlugin/`。

也可以在仓库运行 `npm ci` 和 `npm run plugin`。打开 `dist/plugins`，先把 `-recall.mjs` 载入工作台，再将 `-plugin-starter.zip` 解压到仓库外。切到第一波普通练习，擦弹后走远一点，三秒内按 Z。青色菱形表示回去的位置，返程仍会受伤。

- [入口与画笔](../addons/recall/src/main.ts) 通过类型导入获得补全，调用方提供正在使用的引擎和图层。
- [运动与触发](../addons/recall/src/recall.ts) 每场各存一份标记。改变移动结果仍会经过真实碰撞和边界约束。
- [外部测试](../addons/recall/recall.test.mjs) 加载打包后的成品。用不同频率、多个并存战场、标记失效和长按检验规则。
- [重建说明](../addons/recall/README.md) 包含第一次修改、打包和安装。修改后先卸载旧版，再选中新的单文件。

## 做一个改变操作的插件

下例令风每两秒换向。判定仍使用真实移动轨迹。复制为 `wind.mjs` 即可在工作台试装。风只在战场活动时生效，不改变地图输入。

```js
export default {
  id: 'weather/wind',
  api: 1,
  setup(api) {
    api.forArenas((arena, scope) => {
      arena.motion.patch((next, { dt }) => ({
        ...next, x: next.x + 38 * dt * Math.sin(Math.PI * arena.globalTime / 2),
      }), scope)
    })
  },
}
```

需要键位映射时在 `arena.controls` 上增加变换。它接收按键与屏幕指针，先于内置能力的边沿检查。`arena.motion` 每秒最多按 120 个常规步计算，接收内置移动后的坐标、上一步的 `from`、旋转框内的 `target`、当前边界与 `dt`。最后统一夹到边界，再执行连续碰撞。只改灵魂的画法请使用 `layers.soul`。

## 在工程里使用 TypeScript

可把插件加入 `Project.plugins`。也可以由自制播放器显式加载文件。外部插件支持三种默认导出形式，即一个插件、插件数组，或接收 `PluginKit` 的工厂。工厂允许异步准备资源，`setup` 与逻辑回调保持同步。`readPlugin` 使用临时 Blob URL，离线单文件请先把依赖打包进去。

```ts
import type { Plugin } from 'project-ultra'
import { readPlugin, type Player } from 'project-ultra/player'

export const priceTag: Plugin = {
  id: 'example/discount',
  api: 1,
  setup(api) {
    api.game.prices.patch((base, ctx) =>
      ctx.kind === 'buy' && api.memory.get('member') === true
        ? Math.floor(base * 0.8) : base, api)
    api.on('user:membership', () => api.memory.set('member', true))
  },
}

export async function loadTrusted(player: Player, file: File) {
  const group = await readPlugin(file)
  return player.extensions.install(...group)
}
```

`player.extensions.uninstall(id)` 会检查依赖，显式传入第二个参数 `true` 才会连同依赖它的扩展卸载。只运行内核时使用 `game.plugins.install` 与 `uninstall`，检查返回的已安装 ID 以及 `game.diagnostics.issues`。播放器装入一批插件时，一个实例安装失败会撤销这一批在其他实例里的注册，并恢复受管理的记忆、延迟信号和随机序列。外部副作用需用 `api.own` 主动清理。

## 在一幕剧场里只改一次动作

下面的插件让[小墨](DAY_OFF.md)去踩月亮时跑快一点。它只匹配房间 `pier` 的 `walk` 事件。按下方说明转换成 `pace.mjs`，在装有该剧本的创作页试装，先看实际效果，再决定是否随游戏导出。

```ts
import type { Plugin } from 'project-ultra'

const pace: Plugin = {
  id: 'rooftop/pace',
  api: 1,
  setup(api) {
    api.on('user:pier.order', ({ target, data }) => {
      if (target !== 'walk' || typeof data !== 'object' || !data) return
      if (!('room' in data) || data.room !== 'pier' || !('action' in data)) return
      const a = data.action
      if (!a || typeof a !== 'object' || !('type' in a) || a.type !== 'depart') return
      if ('speed' in a) a.speed = 210
    })
  },
}
export default pace
```

单文件 JavaScript 版本请删掉 `import type` 那一行和变量名后的 `: Plugin`。要响应房间内所有实际移动命令，包括直接由程序发出的命令，可用核心事件 `follower:order`。下表是剧本层自己的约定，独立于引擎的[具名事件表](SIGNALS.md)。

| 事件 | 何时读取或干预 |
| --- | --- |
| `user:pier.message` | 发出一次消息。`data` 是消息名，`target` 是来源编号。例如 `api.emit('user:pier.message', '开场', '$hero')`。在房间条件选择「自定义消息」，名称填「开场」，来源选队长 |
| `user:pier.stride` | 距离驱动的走跑片段跨过带标记的帧。`target` 是地图对象，`slot, clip, frame, cue, turn, count` 表示图集位置、片段、帧、标记、首次到达的圈数及合并次数。事件反应中的标记则用核心的 `animation:cue` |
| `user:pier.heard` | 有直接订阅者时逐项通知。`rule, index, actor, topic, within` 分别表示接收规则、从 0 开始的条件序号、实际来源、主题和有效毫秒数。自定义主题带 `msg.` 前缀。这个通知只说明消息已抵达，不能用来取消前面的记录 |
| `user:pier.rule` | 看一次规则的 `room, rule, edge, result`。采纳、概率未中、已经用过、一次性记账被拒分别对应 `accepted, miss, spent, denied` |
| `user:pier.order` | 按 `target` 过滤规则编号，按 `data.index` 区分同一规则中的动作。可以改写 `data.action` 或取消这一项。改写只对本次有效，不能把已入队的动作移到另一相位 |
| `user:pier.ordered` | `applied` 已执行，`blocked` 被目标拒绝，`cancelled` 被拦截，`fault` 出错。错误的动作参数会记入 `room-action` 诊断 |
| `user:pier.stage` | 以敌人编号或动画槽位为目标，根据信号来源和招式改写 `channel`、`write`，或取消本次战斗暂存 |
| `user:pier.look` | 招式获选并且有外观设置时，按 `target` 过滤出手者。改写 `data.look` 或取消这次安装，`battle, actor, move, round` 表明来源 |
| `user:pier.lookApplied` | 读取生效的外观快照。`round` 从 0 开始。一次选招只发一次，重绘不重发 |
| `user:pier.lookBlocked` | `reason` 为 `blocked` 表示取消、没有可用字段或拥有者已退出。`fault` 表示字段非法，详见诊断 `move-look` |
| `user:pier.lookEnded` | 本场还在运行时，该层已移除。整场资源的清理仍然交给作用域 |
| `user:pier.staged` | 读取 `battle, source, move, channel, write, before, after`。写入地图要等剧情战斗胜利，地图依然可以借助 `script:before` 拒绝修改 |

需要给自己的编辑器做断点时，在命中事件时调用 `player.pauseAfterFrame()`，再用 `stepFrame()` 单步。引擎会先完成当前逻辑帧，即使渲染落后，也不会多跑下一帧。

## 设置模块边界

一个好用的插件只管理自己拥有的资源。播放器会给剧情、地图试跑、战斗测试和普通训练分别建立 `Game`。模块最外层可以存常量。把可变状态放进 `setup` 或下一级安装函数，防止一场试战影响另一份剧情存档。

| 入口 | 安装时间与范围 |
| --- | --- |
| `api.forRooms((visit, scope) => …)` | 当前和未来的房间。`visit.reason` 区分首次进入、传送、读档或中途安装 |
| `api.forObjects(life => …)` | 每个有效的 NPC、区域或物件一份行为。隐藏、替换或离场时释放，[示例](WORLD.md) |
| `api.forBattles((battle, scope) => …)` | 每场遭遇一次，结束时清理。使用 `battle.story`、`battle.id` 限定剧情内容 |
| `api.forEnemies(({ agent, battle, scope }) => …)` | 每个活跃敌人一份。把临时封锁挂到具体敌人上，离场时自动解除 |
| `api.forMoves(({ battle, agent, intents, round, scope }) => …)` | 每位实际出手者每轮一份。多路弹幕放进同一组 `intents`。下一次编队、出手者离场、战斗结束或卸载都会释放 |
| `api.forWaves(({ arena, battle, scope }) => …)` | 正式遭遇正在运行的敌方波次，可访问完整战斗上下文 |
| `api.forArenas((arena, scope) => …)` | 游戏作用域拥有的战场，含训练。独立创建 `new Arena(options)` 时传入游戏作用域作为第二个参数才会加入 |
| `api.translations(pack, priority)` | 挂载翻译覆盖层，可新增语言。卸载时恢复其他词典 |
| `api.provide(name, service)` 与 `api.use<T>(name)` | 在当前实例共享服务。插件的 `requires` 列依赖插件 ID，安装器先检查缺失和循环依赖 |

`api: 1` 是协议版本。`id` 使用长期稳定的唯一名称，同时作为 `api.memory` 的命名空间。另可声明 `version` 描述插件版本。保存数据结构有变化时，读取旧值并提供升级路径。回放在开始时锁定本次扩展列表。`WaveRun.replay(project, tape, frame, extensions)` 的最后一个参数由宿主提供，文件本身不携带插件。定位或回放结束后由创建者调用 `run.dispose()`。

## 让多个插件同时生效

- 普通监听器优先级高的先处理。规则管线从低到高逐层变换，最后一层看到前面各层的结果。使用展开语法保留自己无意改动的字段。
- `battle.commands.patch(fn, scope)` 改命令树。`battle.menuEffects.patch(fn, scope)` 改菜单的几何位置、导航、危险物和提示。`game.panels.patch(fn, scope)` 改探索菜单。定位用稳定键，避免依赖翻译后的文字。
- `styles.bubble.patch(scope, fn)` 和 `styles.dialogue.patch(scope, fn)` 在排版之前修改样式。`layers.enemy.wrap(scope, (view, next) => …)` 可在调用 `next()` 前后叠加绘制，不调用就接管这一层。绘制可能因暂停、窗口缩放被重复调用。出招、加钱和计时放在逻辑事件中。
- `PluginKit` 提供与播放器共享的 `engine`、`paint`、`styles`、`layers`、`present`、`sfx`、`playEffect`、`voiceBank` 和工具函数。详见[模块加载器](../src/player/plugin-file.ts)。打包外部插件时，通过工厂取得运行时对象，避免各打包一份独立的图层注册表。

## 自测建议

1. 先开战再安装，确认旧敌人和下一波敌人都能生效。
2. 触发一次效果后离开房间、重试、撤销或卸载。再做一次相同操作，核对次数与资源。
3. 在自定义子页内切换语言并卸载，确认键盘、指针与触摸仍能找到有效入口。
4. 导出一段输入，定位到活动中间接手，再保存回放。自定义随机分支应使用实例随机流。
5. 在 F3 的诊断面板检查首个异常与父事件。导出的 JSON 包含异常消息与调用栈，分享前核对是否包含本机路径或其他不应公开的信息。

仓库的 `npm run test:addons` 会在真实浏览器里断网加载、导出、重装和卸载扩展。另有[插件协议测试](../tests/plugins.test.mjs)和[第三方插件示例测试](../tests/third-party.test.mjs)。
