# 在同一场景里切换视角

[地图与平台移动](WORLD.md) · [事件索引](SIGNALS.md) · [相机测试](../tests/camera.test.mjs) · [投影测试](../tests/projection.test.mjs)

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
