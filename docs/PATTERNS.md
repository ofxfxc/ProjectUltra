# 从一盏灯开始编排弹幕

[制作第一场战斗](MAKER.md) · [敌人和回合](BATTLE.md) · [自定义插件](PLUGINS.md) · [原画与动画](SPRITES.md) · [事件追踪](EVENTS.md)

想先看整波示范，可以拿[《鲸灯夜市》的 11 份弹谱和无伤路线](WHALELIGHT.md#取出一波来改)。每份都能在空白剧本里单独试躲。

## 做一发会散成小鱼的灯

1. 打开一幕剧场，在「波次」选「编辑时间轴」。载入小谱里的「定时烟花」。原先的八拍格还在，取消编辑可以回到原稿。
2. 点第一行，在「造型」选纸灯。把预演停在 0.500 秒。灯从上方落下。抓住起点向右拖，末端仍会到达原来的位置。
3. 点第二行，给它选游鱼，让图像沿飞行方向转动。打开辅助线和判定，拖到 0.733 秒。第一颗母弹在 0.200 秒出生，存活 520 毫秒后消失。十颗子弹在它的位置向外散开，预警过后开始造成伤害。
4. 把同一行的触发方式从定时改成擦弹。试躲一次。离得太远不会出鱼，直接撞上也不会得到相同结果。第三行的铃声仍在原来的时刻响。要让它与鱼群同步，给标记也选上第一行的擦弹事件。
5. 应用到波次，再试战。返回编辑时可以从录像里的接触位置跳回发射轨。先改个颜色或换张图，原来的输入仍然可用。改掉速度后，重新录一次。

图像缩放不会改变碰撞。检查每一帧，尤其是轮廓细长的图。如果一帧完全透明，伤害弹会回退到原生图形。用原生轮廓打底也能避免透明边缘掩盖判定。

![发射与造型选项。左下黄色竖线是当前时间](images/chart-lantern.png)

### 造型如何对齐碰撞体

在「造型 → 图片适配」选择一项，先把缩放调到 100%，点「判定」看清边缘。

| 适配 | 适用情况 | `Picture.fit` |
| --- | --- | --- |
| 保留画格 | 老谱面默认。保留透明留白和画师设置的轴心 | `frame` 或省略 |
| 可见部分等比 | 圆形、角色或不希望变形的装饰，按最长的约束边缩放 | `contain` |
| 可见部分铺满 | 画在正方格里的长车票。只把可见区域拉到矩形的宽和高 | `stretch` |

后两种会还原裁切坐标，以整个动作的可见并集为准。飞鸟在三帧里上下摆翅，身体仍在同一条线上。缩放和朝向在适配后生效。要对齐长方形，朝向跟随弹体。使用「朝向飞行方向」时，贴图的转角可能和判定不同。对伤害弹使用替换图案时，整帧全透明会回退到默认形状。图像内的孔洞不会挖掉判定，请避免用空心的图案表示实心的伤害区域。

## 何时会触发

| 轨道 | 能排练的变化 |
| --- | --- |
| 发射 | 从框内坐标、心形或上次接触点出发。成组重复、移动起点、逐组转角、预警、寿命、加速、拐弯和自转各自独立 |
| 战斗框 | 随时间改变中心、宽高、旋转和凸多边形边数。设为 0 边可回到矩形 |
| 心形 | 在自由、重力、射击、冲刺、轨道、照明和格挡之间切换。重力还可以指定方向和冲量 |
| 标记 | 发出声音或改变开关，交给同伴的下一次选招、场景逻辑或插件使用 |

没有来源的轨道按本人的开火时刻计时。有来源的轨道从事件发生时计时。每个后继只响应同一颗母弹一次。可以让擦弹触发一次奖励，再让击破触发另一次攻击。两个后继同一时间到期时，允许一起使用当时的坐标。后继把母弹移除后，更晚的引信不会再点燃。

一名敌人可携带自己的时间轴。两人合奏时，由领奏控制公共的心形和战斗框。其他成员仍按各自的延迟、节奏、母弹和随机序列发射。每一条轨道的条件可以另外设置概率。上限计算的是抽取次数，落空不会无限重抽。

### 从录像回到轨道

给母弹加一个受击时触发的「标记」，应用后，在弹幕页的「事件追踪」选择「遇到弹幕标记暂停」。试躲时故意撞上它。引擎会先结算同一帧所有接触，再暂停。画面下面的帧号与录像一致。「查看记录」里同时保留轨道开火的时间和标记真正生效的时间。点选标记后可停止试玩，直接修改那条轨道。

拖动进度条会重建独立战场。追踪从新位置开始，不会回放此前的断点。要试另一条躲法，请从接触前接手录制。没有启用追踪时，常规录制和回放流程不变。

## 把一段弹幕送给另一位作者

在时间轴右上角打开「弹幕文件」，可填写作者与使用许可。默认导出的 `.chart.json` 只含这段时间轴和它实际引用的图集。每份被引用的图集仍保留全部动作和署名。文件中没有故事正文、其他人物贴图、脚本或玩家按键。如果要分享一套可直接试躲的弹幕，可以勾选「附带初始模式、弹速、威力、间隔、旋转和八拍格」。初始战斗框和敌人设定仍由接收方提供。

导入后先看时长、轨道数和列出的开关。默认断开外来标记的开关写入。勾选后按通道字母接线，接收方可以改名。JSON 不带运行代码，但接收方自己注册的事件监听器依然会收到相应标记。三种导入方式都能撤销。只有点击「应用到波次」才写入作品。

- 「整波替换」会同时替换所有轨道和上面六项设置。预演、按拍吸附和撤销也一起更新。只有文件带了初始设置才显示这个按钮。
- 「只换时间轴」读入文件里的时长和八拍叠加开关，沿用本地六项设置。
- 「从此刻合并」以当前播放头为零点。绝对轨道整体向后移，子轨的延迟不动。原轨道保留顺序，重名的新轨道和引用统一改名。原来的八拍叠加开关保持不变。

编辑器接受的独立文件最大 2 MiB。每份谱面长 0.5 至 60 秒，最多 48 条轨道。按所有条件都达到触发上限的情况估算，最多发出 2048 颗弹和 1024 组动作。程序编写的自定义 Pattern 仍可以使用内核的预算设置。超限时先查看「发射上限」和「动作上限」。降低每组数量或重复数，给后继设置实际需要的触发上限。只降低概率不会改变预算。
![核对纸鱼弹速、威力和通道 N。默认不允许改写当前剧本](images/chart-file.png)

### 附带一条试躲路线

试跑暂停或结束后，点「导出路线」生成 `.route.json`。对方先应用同一份弹谱的「整波替换」，再在试跑区「读取录像」。路线会核对模式、威力、弹速、间隔、旋转、八拍格、轨道和触发条件。不会要求对方接通剧情开关。署名、轨道标题、弹体图像可以不同。引擎在对方的练习场重算按键，每一次碰撞都在本地判定。改动路线里的受击计数不能获得无伤标记。

路线用 `ultra.route/1`，和「下载录像」的 `ultra.wave/1` 一样限制在 384 KiB 内。只有后者绑定原工程和波次，可直接交给 `reviewWave`。两种都只记录操作和验证所需的数据，不包含录屏或音频。

### 两支队伍用同一条路线

同样的按键可能得到不同的成绩。《多出来的一站》里，铃羽让擦弹判定范围增大 10%，微光让擦弹所得 TP 提高 15%。把第一张弹谱和配套路线导入空白工程，原队伍擦过五次，当前队伍只擦过四次。打开对应帧，光标落在本队实际擦过的位置。

跨作品路线带有 `bonus` 三元组，依次是擦弹范围、所得 TP 和缩短回合时间的增量。0.1 代表增加 10%。文件不带姓名和装备。旧版路线省略这个字段，按零加成校验。导入时先用原来的合计增量重放，核对帧数、接触和结果摘要。复核通过才在当前队伍重录。当前波次更短时提前截断，原录像是完整一波时可以松开按键等待新的尾声。若发生受击，导入结果也会标上受击。未跑完的片段保留原长度。

改队伍后找不到旧录像时，先检查擦弹加成。改回原来的合计值，同一窗口最近保留的录像就能再用。想把新结果发给别的作者，可以再次导出路线。

在 TypeScript 里可以直接使用 `transferWave`。以下示例把旧关卡第一波的操作用于新关卡第二波。源记录校验失败时不会加载接收场。

```ts
import type { Project } from 'project-ultra'
import { reviewWave, transferWave } from 'project-ultra/author'

export function testChanges(before: Project, after: Project, data: unknown) {
  const trial = transferWave(before, data, after, {
    encounter: 'dusk',
    wave: 1,
    idleFrames: 180,
  })
  if (!trial.tape) return
  const result = reviewWave(after, trial.tape)
  return {
    before: trial.source.actual.hits,
    after: result.actual.hits,
    cleared: result.complete && result.verified && result.actual.hits === 0,
  }
}
```

## 从 TypeScript 生成同一份文件

[独立工程](AUTHORING.md)安装了 `project-ultra`。下面生成一段会分裂的攻击。保存 `JSON.stringify(file)` 的内容为 `burst.chart.json`，就能在时间轴中继续改。所有例子都接受编译检查。

```ts
import { Arena } from 'project-ultra'
import { newCue, createChart, shareChart, chartPattern, onCue } from 'project-ultra/chart'

const chart = createChart(3600)
chart.grid = false
const seed = newCue('fire', chart.cues, 300)
seed.count = 1
seed.repeat = 2
seed.interval = 1350
seed.warning = 0
chart.cues.push(seed)

const ring = newCue('fire', chart.cues)
ring.when = { from: seed.id, on: 'age', age: 560, limit: 2, consume: true }
ring.anchor = 'contact'
ring.x = ring.y = 50
ring.count = 8
ring.repeat = 1
ring.spread = 360
ring.turn = 30
chart.cues.push(ring)

export const file = shareChart(chart)
// 如需包含初始设置，把 WaveBacking 作为第三个参数传入。
// const full = shareChart(chart, art, { mode, speed, beat, damage, tilt, columns })
export const arena = new Arena({
  box: { left: 276, top: 44, right: 492, bottom: 228 },
  duration: chart.duration / 1000,
  pattern: chartPattern(chart, { damage: 6, round: 1, actor: 'ticket' }),
})

onCue(arena.scope, 'before', ({ data }) => {
  if (data.cue.kind === 'fire') data.cue.count = 4
}, { target: ring.id, once: true, when: e => e.data.actor === 'ticket' })
```

每个 `Pattern` 在创建时先校验并复制编排。接下来改原稿不影响当前战斗。引擎中的时间用秒，编排的时长和偏移用毫秒。`fire.x`、`fire.y` 用战斗框的百分比，0、50、100 分别是起边、中心、末边。相对心形或母弹时，50 表示无偏移。发射角用顺时针度数，正右是 0。`turn` 让路径拐弯，`spin` 改变形状的朝向。

`onCue` 的 `before` 接收请求。调用 `event.cancel()` 会取消该组。可以更改当组的速度、角度、造型和发射数。为保证预算，数量只能减少，时间、重复和触发链仍按原计划走。非法的改写会定位到 `chart/轨道编号`。

`after` 接收实际进入执行阶段的结果。`applied` 表示完整执行，`partial` 表示只完成一部分，`blocked` 表示效果没有生效。取消请求时没有执行阶段。轨道 ID 在同一份谱里唯一。共用标识的多名攻击者还要按 `actor` 或 `source` 筛选。

## 在自己的项目里装入图集

```ts
import { readChartFile, inkForShots, chartPattern, budget } from 'project-ultra/chart'

export function loadShotFile(raw: string) {
  const { chart, sources } = readChartFile(JSON.parse(raw))
  return {
    plugin: inkForShots({ format: 'ultra.art/1', sources, bindings: {} }),
    duration: chart.duration / 1000,
    pattern: chartPattern(chart, { damage: 7, round: 1, actor: 'lamp' }),
    limits: budget(chart.cues),
  }
}
```

把 `plugin` 放进 `Project.plugins`，把时长和 `pattern` 用在波次里。加载多份作品时先把图集合到一份库中，再装一次画笔。`mergeCharts(a, b, 750)` 会在 0.750 秒插入第二份谱，调用方应先处理两边的图集编号。创作页自动处理编号冲突。

不用图集也能接管某一种弹体。生成 `Shot` 时设定 `brush: 'harbor/spark'`，然后用下面的包装函数。`next()` 仍然绘制基础形状和预警。

```ts
import type { GameScope } from 'project-ultra'
import { wrapProjectile } from 'project-ultra/player'

export function highlight(scope: GameScope) {
  return wrapProjectile(scope, 'harbor/spark', ({ c, bullet: b }, next) => {
    next()
    if (b.age < b.warning) return
    c.fillStyle = '#ffe19a'
    c.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3)
  })
}
```

[运行时测试](../tests/chart-runtime.test.mjs) · [跨项目导入](../tests/chart-file.test.mjs) · [画笔和批绘顺序](../tests/raster.test.mjs) · [编辑器实机验收](../tests/chart-browser.mjs)
