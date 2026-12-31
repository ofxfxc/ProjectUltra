# 从一句对白到多人过场

先在 [project.ts](../src/example/project.ts) 找到 `guide`，把下列 `line` 放到它的 `lines` 第一项。进剧情后按 Z 即可测试。要在独立模板里使用，给主题注册下一节的 `scene`。加入完整示例时，在现有 [scene(id, g)](../src/example/scenes.ts) 中分发新的场景 ID，保留已有分支。

```ts
import type { Line } from 'project-ultra'

const line: Line = {
  speaker: '米露', portrait: '2', voice: 2, speed: 24,
  scene: 'lantern',
  text: '听。{wait:0.45}是{color:#ffee77}明天{reset}的钟声。\n{face:shock}{shake:2}{voice:3}{speed:10}咚，咚。',
  choices: [{ text: '再听一会', set: 'listened' }, { text: '走吧' }],
}
```

`speaker` 默认取 NPC 名字。示例主题里的[肖像画笔](../src/example/map.ts) 识别 `0`、`1`、`2`、`guide`、`vendor`、`warden`、`sniplet`、`angler`、`maestro`。自定义主题按 `portrait` 的键选择表情图。默认声线编号 0–7，可在[声音库](SOUND.md)注册更多音色或自己的录音。语速单位为每秒字素数。

| 标记 | 效果 |
| --- | --- |
| `{wait:0.45}` | 下一个字出现前等待 0.45 秒 |
| `{speed:10}` | 调整语速，范围为 1–240 |
| `{color:#ffee77}` | 切换为六位 RGB 颜色 |
| `{voice:3}`、`{voice:off}` | 切换声线或让一段文字静默 |
| `{face:smile}` | 将当前表情键传给头像或敌人画笔 |
| `{wave:2}`、`{shake:2}` | 以逻辑像素指定波浪或抖动的振幅，最多 10 |
| `{reset}` | 恢复白色、本句初始语速和声线，移除临时表情及文字特效 |

打字机按 `Intl.Segmenter` 字素分段，不支持时按 Unicode 码点切分。空格、标点、表情符号和静默段不会发声。同一帧跨过多个字时只播最后一个有声字。系统按实际字宽分页，选项在最后一页出现。Z 显示本页余下文字，再按一次翻页或确认。X 快速显示文字。未知标记按原样显示。敌方发言也能使用相同的标记。

### 临时打断与样式

敌人的发言用 `Speech.bubble` 选择组件，场景对白可用 `Skin.dialogue` 改窗口、字号与头像比例。F3 可调试气泡尺寸并导出单文件组件。[对白和气泡手册](BUBBLES.md)

要在演出、战斗或地图中插入一段玩家可操作的内容，使用 `present(owner, options)`。栈顶的活动具有独立时钟，默认暂停下层，设置 `sharedTime` 可以同时推进公共计时器。在 `step` 处理逻辑，`draw` 只画当前进度，`end` 按完成、取消、故障或所有者离开分别收尾。角色离场和插件卸载时，作用域会释放关联活动。参考[接线演出](../src/example/relay/switchboard.ts)。

### 让头像和选项分开

在创作页选中一句对白或回答，打开这句的排版设置。把头像放在右列，把按钮每行数量改成 1，再切到英文和日文检查文本和按钮占用的空间。正文、名字、选择项各有字号，名字和头像设为 0 可以隐藏。宽高和颜色只覆盖改过的字段，清除覆盖后继续沿用主题。剧本里的字段为 `Speech.panel`。

TypeScript 项目可给某一句 `Line` 设置 `layout: 'intercom'`。在 `Skin.dialogue` 的函数中读取 `line.layout`，返回 `{ dock: 'bottom', portraitSide: 'right', size: 20, choicesPerRow: 1 }`。自动停靠会优先避开 `focus` 里的屏幕区域，再比较 `avoid`。明确设置 `bounds.y` 时使用给定的位置。自绘按钮请使用同一个 `DialoguePanel.buttons`，这样触摸和显示能对齐。敌方头顶的发言由[气泡组件](BUBBLES.md)处理。

## 不暂停地图的演出

用[路线、手势和头顶标记](ACTORS.md)让角色一边赶路一边招手。`styles.depth` 可按实例修改局部姿势，`layers.actorMark` 单独画头顶组件。需要完整接管一场戏时，可以组合下面的时间轨道。

## 给角色一条动作轨道

这个场景在码头上让一名队员跑近、跳起、落地转身，并在起跳时发出提示音。`ActorTrack` 的第二段在 0.6 秒开始。`Cutscene` 的音效轨与动作轨共享同一个起点。演出用到的几何和时间都在引擎侧，`drawWalker` 可以换成你的绘图函数。

```ts
import { ActorTrack, Cutscene, curve } from 'project-ultra'
import { sfx, type Theme } from 'project-ultra/player'
import { createTheme, drawHarbor, drawWalker, text, type Ink } from 'project-ultra/kit'

export const scene: NonNullable<Theme['scene']> = (id) => {
  if (id !== 'lantern') return
  const actor = new ActorTrack(
    { x: 216, y: 330, dir: 'right' },
    { duration: 0.6, to: { x: 330, y: 330 }, pace: 'run' },
    { duration: 0.4, to: { x: 370, y: 330 }, jump: 32, emote: '!', pace: 'slide' },
    { duration: 0.9, dir: 'up' },
  )
  const lamp = curve([0, 0.1, 'smooth'], [0.8, 1], [actor.duration, 1])
  return new Cutscene<Ink>(
    {
      at: 0, duration: actor.duration,
      draw(c, progress, seconds) {
        drawHarbor(c, seconds, lamp(seconds))
        const a = actor.sample(seconds)
        drawWalker(c, 2, a, seconds, false, a.elevation)
        if (a.emote) text(c, a.emote, a.x, a.y - a.elevation - 76, 24, '#ffed72')
      },
    },
    { at: 0.6, duration: 0.4, enter: () => sfx('jump') },
  )
}
export const theme = createTheme({ scene })
```

每次播放都新建 `Cutscene`，让音效和时钟彼此独立。`at` 是相对演出起点的秒数。`draw` 收到的 `seconds` 是相对该轨开始的秒数，`progress` 从 0 走到接近 1。重叠轨道按声明顺序绘制。每条轨道修改画笔前后分别调用 `save` 和 `restore`，避免影响下一条轨道。

多人同框时给每个人一条轨道，按脚底 y 排序。跳跃时只把角色向上抬 `elevation`，影子和遮挡依旧按地面坐标计算。用 `pose` 指定动作名，让自己的画笔选择图集。月台的[列车进站](../src/example/railway/scenes.ts) 用了三条不同起跳时间的轨道和一条列车位移曲线。

## 区分帧动画、战斗反应和剧情事件

| 需要 | 接口与用法 |
| --- | --- |
| 跑步、眨眼、待机循环 | `Animator` 接收带时长的帧。`play`、`queue`、`next` 控制衔接，`pingPong` 支持往返。`update(dt)` 返回经过的 `cue`，可用于脚步声 |
| 指定时间取样 | `Animator.sample(clip, seconds)` 和 `ActorTrack.sample(seconds)` 可用于多个实例、慢放和检查特定帧。帧动画进度可用 `save`、`restore` 单独保存 |
| 受伤、闪避、疲倦、施法、说话或离场 | `Skin.drawEnemy` 的 `pose` 含状态、经过时间、生命值、饶恕、表情与正在发声的标志。战报通过 `playback` 恢复每一击的可见时机。详见[图集接入](SPRITES.md) |
| 跳播、定位、暂停 | `Cutscene.update(dt)` 推进，`draw` 只采样，`seek` 定位时不会重放前面的音效。按 Z 或 X 跳过，尚未开始的提示音不补播 |

播放器在台词出现前播放演出。期间暂停探索、背包和对话。故事存档记录当前台词位置，重读时从该句的过场开头播放。把金币、道具、开门和剧情标记放在 `Line` 或 `Choice` 的事件字段里，这样跳过动画仍会获得同样的结果。

[逐帧动画测试](../tests/animation.test.mjs) · [动作轨测试](../tests/choreography.test.mjs) · [语言与字素](I18N.md)
