# 用自己的图集制作动作

不写画笔也能在[角色与图集](ART.md)里分配原画、剪动作、设置帧标记。想自己控制纹理加载和每一笔的绘制时机，继续读本页。

把 PNG 或 WebP 和对应的 JSON 放进游戏工程的 `src` 目录。编译时图片会转成数据 URL。只使用自己绘制或取得使用许可的素材。

## 让受击动画对准命中帧

在 [Aseprite](https://www.aseprite.org/docs/sprite-sheet/) 中创建 `idle` 和 `hurt` 两个标签，给 `hurt` 设置一次播放。导出一张未旋转的精灵表和一份 JSON Array。下面的例子将它们命名为 `beetle.png` 和 `beetle.json`。JSON Hash 也能导入，但文件名为纯数字时 JS 会按整数键重排，建议用 Array。

在模板中新建 `src/beetle.ts`。

```ts
import { Animator } from 'project-ultra'
import { importAseprite } from 'project-ultra/author'
import { drawSprite, loadSprite, type Skin } from 'project-ultra/player'
import url from './beetle.png'
import data from './beetle.json' with { type: 'json' }

const motion = new Animator(importAseprite(data), 'idle')
const texture = loadSprite(url)
let image: HTMLImageElement | undefined
texture.then((decoded) => {
  image = decoded
})

export const beetle: Skin['drawEnemy'] = (c, i, x, y, time, mercy, battle, pose) => {
  if (!image) return
  const hit = pose.state === 'hurt'
  const frame = motion.sample(hit ? 'hurt' : 'idle', hit ? pose.age : time)
  drawSprite(c, image, frame, x, y, { scale: 3, anchor: { x: 0.5, y: 0.5 } })
}
```

在 `src/main.ts` 导入 `beetle`，给 `createTheme` 增加 `drawEnemy: beetle`。每次命中时 `pose.age` 重新从零计时，多段连击和同屏多只甲虫可以各播各的。翻页和暂停时重复绘制不会重复发声。要确保第一帧就有图像，可以在异步入口里等待 `loadSprite` 完成后再启动播放器。

- 对话表情从 `pose.expression` 读取，开口帧使用 `pose.talking`。疲倦时检查 `pose.tired`。画生命条和饶恕条请使用 `pose.hp`、`pose.mercy`，它们跟随演出顺序。
- `drawSprite` 默认锚点在原始帧底边中央，适合地图脚底坐标。战斗敌人以中心定位，可使用上例的锚点。`flipX` 和 `flipY` 围绕锚点镜像。透明边缘被裁去后仍按原始尺寸定位。
- JSON 中的 `meta.image` 不会被加载。`frameTags` 支持正播、倒播、往返和反向往返。没有标签时生成 `default` 循环。导入器保留每一帧的毫秒时长。它只支持单张图集，不能直接解析 `.aseprite` 二进制文件。

### 角色、NPC 与粒子分层

通过 `layers.party`、`layers.enemy`、`layers.walker` 或 `layers.npc` 为角色添加动效。每次安装传入自己的作用域，用 `next()` 绘制下一层。通过 `action:cue` 对准实际出手时刻，敌方发射用 `arena:volley` 和 `EnemyPose.cast`。动画和受击反应只消费状态。需要按秒运行的火花用 `Particles`，通过 `drawParticles` 或自定义画笔输出。可直接参考[敌人姿势](../src/example/relay/pose.ts)和[场景粒子](../src/example/relay/night-stage.ts)。

## 普通网格图

```ts
import { Animator, spriteGrid } from 'project-ultra'

const grid = { w: 24, h: 32, columns: 4 }
const actor = new Animator(
  {
    walk: spriteGrid(grid, [0, 1, 2, 1], 8),
    jump: { ...spriteGrid(grid, [4, 5, 6], 12), repeat: 1, next: 'walk' },
  },
  'walk',
)
actor.play('jump')
actor.update(1 / 60)
```

`spriteGrid` 从第 0 格开始，按行计数，支持 `spacing` 和 `margin`。已有独立 PNG 序列时，也可用 `Frames.load`，文件名按数字顺序排列。

## 行走、脚步与过场

在逻辑更新中每个角色各用一个 `Animator`。导入时传 `importAseprite(data, { 2: 'step', 6: 'step' })` 给原图第 2 和 6 号帧加标记。用 `for (const mark of actor.update(dt))` 逐个处理 `mark.cue`。遇到卡顿时跨越的标记也会按顺序发出。绘制时只读取 `actor.value`。`play` 立即切换，`queue` 等本轮结束，`save` 和 `restore` 保存与恢复游标。

只想把已有姿势映射到图片时，可直接在画笔里调用 `sample(name, seconds)`，这种采样只读取单个片段，不跟随 `next`，也不发送标记。地图行走动作可以根据 `actor.dir`、`actor.running` 和 `actor.walk` 取帧。`walk` 为负时角色静止。过场里的走位、跳跃和镜头见[对白与过场](SCENES.md)。

[图集导入与逐像素测试](../tests/atlas.test.mjs) · [动作时钟测试](../tests/animation.test.mjs) · [图块动画](TILED.md)
