# 在同一场景里切换视角

[地图与平台移动](WORLD.md) · [事件索引](SIGNALS.md) · [相机测试](../tests/camera.test.mjs) · [投影测试](../tests/projection.test.mjs)

## 在创作页试镜

先从[第八课](DAY_OFF.md)的「地图 → 地图册 → 房间镜头」试起。把同一张图摆成三个机位。俯角 0°、透视距离 0 是平面正交。把俯角调到 35°，屋顶露出厚度，角色仍然站在自己的脚底坐标上。再给透视距离填 860，近端就比远端大。按 V 或点画面右上方切换。每间房独立设置，关闭玩家控制后也能用事件换机位。

| 面板 | 关心的参数 |
| --- | --- |
| 取景 | 焦点 `x, y` 落在屏幕 `cx, cy`。拖动画面转动，滚轮调远近，Shift 拖动改变屏幕落点。预演可拖时间轴 |
| 跟拍 | `follow` 为目标的权重百分比。横纵余量静止时能吸收小步移动。`lead` 按朝向留白，`halfLife` 表示追近一半所需毫秒。0 表示立即跟上 |
| 触发 | 同时限定一个区域和一个开关时两者都必须满足。保留第一个无条件机位。锁定镜头接管期间可让剧情带玩家看别处。用事件的「机位停稳」等转场结束 |
| 场景 | 地面厚度、墙体高度和挖空只改变绘制。是否能走要在地面层另设。桥的显隐和碰撞可以由同一条信号改变 |

跟拍可选 `$hero`、`$party`、`$ally1`、向导、巡逻员、物件和掉落物。目标离场后可停在原地、跟随队长或退回固定构图。用稳定编号设置目标，别依赖列表行号。房间数据以角度、毫秒、逻辑像素为单位，内核相机用弧度和秒。

## 远景、前景和立起来的物件

在天台范例里查看天空、云带、楼群和缆车。每层的 `scroll.x/y` 是跟随比例，`driftX/Y` 是每秒自动移动的像素，`width/height` 是循环间距，填 0 关闭对应方向的循环。`turn` 和 `tilt` 分别控制转一周和俯仰 90° 时的位移。云带每秒向左移动 9 像素，缆车每秒向右 36 像素。重复贴图的左右边缘要接得上。

独立视差只给无交互、不挡路、未绑在角色身上的物件使用。改成路障、掉落或挂件后，配置保留，画面回到物件坐标。会被拾取的东西应和投影下的落点一致。用 `fold` 调整立面，`lift` 抬高绘图。2D、斜视和透视可以共用地图、人物和拾取逻辑。多层立体通行或自制几何体应另外定义运动和遮挡，见下方的软件栅格器示例。

## 一个可打断的转场

`CameraRig` 负责模拟和插值，`Projection` 负责坐标变换。把同一份状态交给地图绘制和点击逻辑。菜单、对白和战斗 HUD 可以保持屏幕坐标。下例给房间安装一个镜头，收到 `user:turn` 后在 0.7 秒内进入透视视角。转场期间再次收到指令会从当前角度接上。

```ts
import { CameraRig, flatView, type GameScope, type World } from 'project-ultra'

export function lookout(world: World, room: GameScope) {
  const camera = new CameraRig(room, { id: 'pier' })
  world.snapshots.bind('pier/camera', camera, room)
  room.on('user:turn', () => {
    camera.move('overlook', { tilt: Math.PI / 4, yaw: -0.25, perspective: 1/900 }, 0.7)
  })
  room.on('user:flat', () => camera.move('flat', flatView, 0.5))
  camera.effects.patch((p, rig) => ({
    ...p, x: world.hero.x, y: world.hero.y,
    cy: p.cy + (rig.moving ? 6 * Math.sin(rig.progress * Math.PI) : 0),
  }))
  return camera
}
```

`camera:before` 可改写目的地、缓动、时长或取消。`camera:start`、`camera:step`、`camera:end` 通知开始、模拟进度和结束。事件目标是相机标识，`data.id` 是作者指定的动作名。检查 `data.reason === 'complete'` 后再触发依赖镜头到位的剧情。新镜头接替时旧动作以 `replaced` 结束，`stop()` 主动停止会得到 `cancelled`，`stop(true)` 直接到位。整个作用域释放时一起撤下。

- 默认只随 `world` 时钟推进。要让同一镜头跨过场或弹幕推进，设置 `phases: ['world', 'scene', 'battle']`。需要自己推进时传 `phases: false` 后调用 `step(dt)`。不要在绘图函数中推进时间。
- `camera.pose` 是基准位姿。`effects.patch` 每次从它重新求值，适合临时跟随、震动和角色技能。撤下变换不会积累漂移。一个房间可以同时有多台镜头。
- 快照保留过渡两端、缓动和时间。读档后重新安装插件的变换函数。快照不带可执行脚本。

## 地面、侧墙与指针

坐标使用逻辑像素，画面向右是 x 正方向，向下是 y 正方向。地图为 z = 0，z 正方向从地面向上。`flatView` 让 768 × 432 画面与地图一一对应。通过 `cx`、`cy` 设置屏幕上的投影中心，`x`、`y`、`z` 为该中心对应的世界坐标。

| 目标 | 参数 |
| --- | --- |
| 普通地图 | `tilt: 0, perspective: 0` |
| 斜视正交 | `yaw: Math.PI / 4, tilt: Math.acos(1 / Math.sqrt(3)), perspective: 0` |
| 有近大远小的空间 | `tilt: 0.78, perspective: 1 / 900` |
| 沿深度轴看侧墙 | `tilt: Math.PI / 2, yaw: 0`，用 `unproject(p, 'y', wallY)` |
| 将房间 x、y 当作横版的水平和垂直坐标 | 回到 `flatView`，同时安装 [PlatformMotion](WORLD.md) |

`yaw` 在地面转向，`tilt` 从俯视抬高到平视，`roll` 绕屏幕中心转动。角度单位为弧度，按给出的数值插值。`perspective` 是焦点到观察者距离的倒数。设为 0 可连续过渡到正交相机。`zoom` 独立决定焦平面的倍率。

```ts
import type { CameraRig, Point } from 'project-ultra'

export function locate(camera: CameraRig, tap: Point) {
  const lens = camera.projection()
  const sign = lens.project({ x: 310, y: 250, z: 64 })
  const ground = lens.unproject(tap)
  const wall = lens.unproject(tap, 'y', 250)
  return { sign, ground, wall }
}
```

`project` 的 `scale` 用于面朝屏幕的角色，`depth` 越大越靠近观察者。不可见时返回 `undefined`。`unproject` 默认落在地面，射线与目标面平行时也返回 `undefined`。`ray` 适合自定义相交测试。跨过镜头的三维面需调用 `polygon` 整体裁剪，不能分别移除几个顶点。

## 给像素角色和几何物体做遮挡

`PixelStage` 是一个可选的软件绘制器。它在同一块缓冲里绘制凸面、长方体、像素角色，并记录每个像素的深度与物件。它可以装在 `layers.map`、活动、过场、战斗背景或者自定义菜单中。没有使用它的场景无需分配缓冲。

```ts
import { Projection } from 'project-ultra'
import { PixelStage, pixelTexture } from 'project-ultra/player'

const stage = new PixelStage(768, 432, 2)
const lamp = pixelTexture(['.A.', 'ABA', '.B.', '.B.'], { A: 0xffefa2, B: 0xb05645 })

export function paint(c: CanvasRenderingContext2D) {
  const view = new Projection({ tilt: 0.68, yaw: 0.25, perspective: 1/750 })
  stage.begin(view, 0x160e26)
  stage.box(
    { x: 270, y: 98, z: -24 }, { x: 216, y: 230, z: 24 },
    { top: 0x564780, front: 0x312152, right: 0x754169 }, 'dock',
  )
  stage.sprite({ x: 380, y: 180, z: 0 }, lamp, 'lamp', { scale: 10 })
  stage.present(c)
}
```

`stage.begin` 每帧调用一次，不给底色可以保留原有天空。`face` 的顶点要沿轮廓绕行，凹面先拆成凸面。颜色使用 `0xRRGGBB`。`sprite` 的纹理可由 `pixelTexture` 或 `bakePixels` 生成。后者只在第一次需要某个角色帧时读回 Canvas，建议由项目按服装和帧号缓存。透明度低于 `cutoff` 的像素不会挡住后面的物体。

`stage.pick(x, y)` 返回该位置可见像素的 ID、深度和交点。传入相对于场景左上角的逻辑像素，第二次绘制前始终使用最后一帧的相机。没有命名的遮挡物也会挡住后面的可点击物。文字和对白可以在 `present` 之后用原分辨率绘制。默认每个场景像素覆盖 2 × 2 个逻辑像素。想提高精度可设为 1。深度、颜色和拾取缓冲占用也会增加到四倍。

### 裁掉透明边缘后保持原来的脚底点

同一段动画里，收手和伸手占用的像素宽度不同。给 `stage.sprite`、`stage.surface` 或模型材质传入 `source` 时可以使用和二维造型相同的 `SpriteFrame`。例如原帧有 48 × 64 像素，裁去左侧 10、顶部 6，剩下 26 × 58 的裁片贴在图集的 (80, 0)。以下函数使用图集的实际纹理，锚点、镜像和重复周期都按原帧计算。

```ts
import type { PixelStage, PixelTexture } from 'project-ultra/player'

export function drawActor(stage: PixelStage, atlas: PixelTexture, left: boolean) {
  const source = { x: 80, y: 0, w: 26, h: 58, trim: { x: 10, y: 6, w: 48, h: 64 } }
  stage.sprite({ x: 380, y: 280, z: 0 }, atlas, 'actor', {
    source, flip: left, anchorX: 0.5, anchorY: 1, cutoff: 1,
  })
}
```

`source.x` 和 `source.y` 是图集坐标。`trim.x` 和 `trim.y` 是这块裁片原来放在完整帧里的位置。透明留白不占深度，也不会截获拾取。原帧宽高须为正整数，总像素数不超过 4,194,304。省略 `trim` 时以裁片为整帧。以前已手动校正锚点的代码，请保留原来的四个裁片字段，避免重复补偿。

### 让门、把手和灯一起转

用 `PixelModel` 记录一次模型，可以在同一帧绘制多个实例。下面门板从左边门轴起算。把局部把手装在门上，打开时跟着门走。摄像机在世界中，门和把手各自拥有拾取名。

```ts
import { Transform3 } from 'project-ultra'
import { PixelModel, type PixelStage } from 'project-ultra/player'

const door = new PixelModel((m) => {
  m.box({ x: 0, y: -2, z: 0 }, { x: 48, y: 4, z: 92 }, { top: 0x925753, front: 0x744269 }, 'panel')
})
const knob = new PixelModel((m) => {
  m.box({ x: -3, y: 0, z: -3 }, { x: 6, y: 4, z: 6 }, 0xffc13e)
})

export function drawDoor(stage: PixelStage, angle: number, lit: boolean) {
  const hinge = new Transform3({ x: 410, y: 256, z: 0, rotation: { z: angle } })
  const handle = hinge.child({ x: 41, y: 2, z: 44 })
  door.draw(stage, { transform: hinge })
  knob.draw(stage, {
    id: 'handle',
    transform: handle,
    color: (rgb) => (lit ? 0xfff2a0 : rgb),
  })
  return (x: number, y: number) => {
    const hit = stage.pick(x, y)
    if (hit?.id === 'handle') return handle.inverse(hit.world)
  }
}
```

先 `stage.begin(camera)`，再画场景，在绘制完所有遮挡物之后调用返回的拾取函数。`angle` 可以接[姿势轨道](BEHAVIOUR.md#关键姿势命中帧和动画中断)。`pivot` 允许把轴放在模型任意一点，`scale` 使用统一正缩放。`rotation` 依次绕 x、y、z 转动，单位是弧度。`apply` 把挂点转到世界空间，`rotate` 只改变方向。`color` 可按部件名重着色，返回 `null` 跳过当前面。已有造型函数只依赖 `PixelGeometry` 时，可以直接画到舞台，也可以作为模型构造回调。

在[折潮岬](../src/example/tide/landscape.ts)中，码头模型在进入房间时建立，点灯后只重建塔楼模型。镜头变化时会重新投影，镜头静止时还可以复用深度缓冲。[塔楼的两根指针](../src/example/tide/lighthouse.ts)共用一个局部旋转中心，前后保留半个单位的间距。要给这座塔加飞行物的发射口，可以用 §axle.child(...).apply(...)§ 得到任意挂点的世界位置。

[章节几何测试](../tests/tide-geometry.test.mjs) · [变换测试](../tests/transform3.test.mjs) · [模型与展开面逐像素比对](../tests/model.test.mjs)

### 缓存行走与动作帧

频繁生成纹理时，`new PixelFrames(80,80,48)` 让所有帧复用同一张临时画布，并最多保留最近访问的 48 帧。`frames.draw(key, paint)` 返回可交给 `stage.sprite` 的像素纹理。可以用 `walkerFrame(i, actor, time)` 得到的原始画布本身作键。左右方向复用一张纹理，绘制时传 `flip`。装备、服装变化时将不同造型纳入键或调用 `invalidate(key)`。逐帧改变的插件特效可以传 `undefined` 作键跳过缓存。

### 缓存固定镜头

同一台相机下，墙面和地板往往长时间不动。用一个独立的 `PixelStage` 画好静物，每帧在同尺寸的另一块舞台上调用 `stage.beginFrom(background)`，再画移动角色。它复制的是颜色、深度和物件编号，所以人可以走到墙后，也能透过窗洞点击墙后的道具。对前景的修改不会写回底图。相机、地图或光照变化时，由持有底图的场景重画它。镜头始终在动时直接用 `begin` 即可。

创作器的投影地图从有序的布景中选取第一个动态面之前的部分，与地面同步缓存。第一位说话的角色之前若有不动的栏杆，栏杆可以留在底图中。角色之后的薄雾仍按原顺序混合，镜头移动时整批绘制。没有声明版本的地表或造型按动态处理。

投影地图按画幅版本复用物件。缓存只保存包住非零像素的最小矩形，预算按实际保留的面积计算，最多 192 项、4 MiB 像素。空帧留一个透明像素。原来的脚底点、镜像轴和墙面平铺间距都保持不变。未给出稳定版本的画笔仍会每帧执行。

创作器里沿路线行走的 NPC 也能复用实际采样的图集帧，移动和镜像不会改变脚底点。警觉符号、对话、演出轨、临时表情或额外画笔参与时回到逐帧绘制。给 NPC 新增头顶标志时，同时更新 `agentMarker` 的判定，让缓存知道何时必须重新合成。[巡逻与对话用例](../tests/lens-costumes.test.mjs)覆盖了活动范围和恢复条件。

### 让地板上的动画循环

桥面的齿轮每隔几帧换一次图案，地板和静物保持不动。使用 `ProjectedField.draw` 时，可以在 `FieldPaint` 上设 `cacheGroundFrames: true`。把地面本身的版本填入 `terrainKey`，给每个贴地物件的 `stampKey` 返回能区分实际画面的版本。光照、配色、装备或图案发生变化时更新相应的键。`build` 要保持传入的像素只读。

同一组里再次出现的画面才参与缓存。首个重复帧作为基准，其他帧只记录每行变化的区间。每个场景最多记住 24 个版本，基准与差异合计上限 2 MiB。超过预算的帧正常绘制。无版本的画笔、中途报错或更换地表会使旧组失效。创作器默认在有版本的投影地面使用这项优化，插件接管地面或立体地形时停用。

[贴地动画与拾取校验](../tests/field-cycle.test.mjs) · [透明边与缓存上限测试](../tests/field-stamps.test.mjs) · [图集裁边、平铺与命中测试](../tests/space-trim.test.mjs) · [布景缓存校验](../tests/backdrop.test.mjs) · [三维交叉、透明轮廓与视口测试](../tests/pixels.test.mjs)

## 在游戏里点选物体

空闲地图的鼠标和触控先经过 `world:tap`。`point` 是相对于 768 × 432 画面的坐标。地图物件的命中方式由项目选择，三维场景可读取 `stage.pick`，平面地图可先用 `unproject` 再查格子。若点击已被处理，请调用 `event.cancel()`，防止同一次点击再产生确认键。对话和背包打开时优先处理自己的输入。

```ts
import type { GameScope } from 'project-ultra'
import type { PixelStage } from 'project-ultra/player'

export function clickLamp(life: GameScope, stage: PixelStage) {
  life.on('world:tap', event => {
    const { world, point } = event.data
    if (stage.pick(point.x, point.y)?.id !== 'lamp') return
    event.cancel()
    if (world.nearby?.id === 'lamp') world.interact('lamp')
  })
}
```

`world.interact(id)` 是脚本入口，能远距离触发。上例用 `world.nearby` 保留原来的距离和遮挡要求。自制宿主可直接调用 `world.tap(point)`，返回值为真表示点击已经处理。
