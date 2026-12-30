# 导入 Tiled 地图

从 Tiled 的“文件 → 导出为”选择 JSON。创建**有限、正交**地图，图块层的格式选 CSV，使导出的 `data` 是未压缩数字数组。只放对象层也可以，背景和角色可完全由项目绘制。

## 建立房间

先在对象层添加一个点，把它的类型设置为 `spawn`。再按需要加入下面的对象。类型使用 Tiled 的 `type` 或旧版 `class` 字段，大小写均可。

| 类型      | 形状     | 用途                                                             |
| --------- | -------- | ---------------------------------------------------------------- |
| `spawn`   | 点       | 唯一的默认出生位置                                               |
| `bounds`  | 矩形     | 可选的脚底移动范围，未指定时覆盖整幅地图                         |
| `solid`   | 矩形     | 不可穿过的墙或障碍，名称传给 [推压事件](WORLD.md#碰到墙时识别阻挡物)                                               |
| `trigger` | 矩形     | 每次从外面进入时自动触发脚本。不会阻挡角色，也不会响应手动交互   |
| `npc`     | 点或折线 | 坐标在脚底中心，名称是稳定的角色 ID。未命名时使用 `npc-对象编号` |
| `exit`    | 矩形     | 进入时切换到对象名指定的房间，也可用字符串属性 `to` 指定         |

属性在编辑器的“自定义属性”中添加，注意类型与大小写。

- NPC 的 `label` 是角色显示名，`script` 是交给脚本回调的键，默认使用对象名。若没有提供回调，可在 `text` 中写一句对白。用字符串 `hiddenBy` 让角色在取得指定标记后消失。数字 `touch` 是自动触发半径，布尔值 `passable` 控制是否可穿过。
- NPC 可填写数字属性 `interactRange`、`interactPriority`、`promptX` 和 `promptY`，分别对应手动交互的距离上限、优先级和提示偏移。它们不改变追击半径或触发区大小。运行时还可用 `world.interactions.patch` 按进度调整。
- 数字属性 `bodyWidth` 和 `bodyHeight` 一起给出 NPC 的占地宽高，单位为像素，默认以脚底为中心。另填 `bodyX`、`bodyY` 可指定矩形左上角相对脚底的偏移。详见[占地与交互](WORLD.md#分开设置占地图像和交互)。
- 出口的数字 `spawnX` 和 `spawnY` 成对填写，指向**目标房间**的像素坐标。省略时使用目标的 `spawn` 点。
- NPC、出口、事件区和墙都支持字符串 `requires`、`unless`、`variable` 和数值 `min`、`max`。例如墙的 `unless` 设为 `doorOpen`，在按钮脚本中用 `set: 'doorOpen'` 开门。队员还站在门里时，引擎会等人离开后再关门。
- 把 NPC 画成折线就能指定巡逻路线，原点是出生点，最后一个节点自动连回起点。用 `speed` 指定每秒移动的像素数，用 `pause` 指定节点停留秒数。
- 追兵需要 `radius` 警戒半径。可选的 `facing` 为 `left`、`right`、`up`、`down` 之一。`fov` 为完整视角的度数，`chaseSpeed` 是冲刺速度，`acceleration` 是加速度。`alert`、`memory`、`grace` 分别控制发现目标时的停顿、丢失视线后的搜索时间和战后宽限时间，单位均为秒。可通过 `patrol(id, properties)` 在代码中覆盖配置。
- 追兵的第一行可设为 `{ text: '', auto: true, encounter: 'watch', set: 'passed' }`，再用 `hiddenBy` 绑定 `passed`。胜利后追兵消失，团灭后仍在。

## 接入项目

以下代码放在地图 JSON 同目录的 TypeScript 文件中。地图文件随构建打包，导入器不会发出网络请求。

```ts
import { Game, importTiled, type Line, type Project } from 'project-ultra'
import vaultData from './vault.json' with { type: 'json' }

const scripts: Record<string, Line[]> = {
  echo: [{ text: '钟声从远处传来。', set: 'heard' }],
  bell: [{ text: '请收好这把钥匙。', set: 'key' }],
  guardian: [
    { text: '请先找到钥匙。', unless: 'key' },
    { text: '请进。', requires: 'key', set: 'finale' },
  ],
  end: [{ text: '天亮了。', set: 'credits' }],
}
const vault = importTiled(vaultData, {
  id: 'vault',
  script: (name, properties) => scripts[name] ?? [{ text: String(properties.text ?? '……') }],
})

export function startProject(project: Project) {
  const otherRooms = project.rooms.filter((room) => room.id !== vault.room.id)
  return new Game({ ...project, rooms: [vault.room, ...otherRooms] })
}
```

这段代码使用 [vault.json](../src/example/vault.json) 的对象名。可在 [chapter.ts](../src/example/chapter.ts) 查看实际章节的分支剧情。房间数组第一项为起始位置。项目需包含出口引用的每个房间。导入器只把回调返回的台词交给引擎，不执行地图中提供的代码。地图坐标使用逻辑像素，图层组的偏移会累加到对象和图块位置上。

## 绘制可滚动图层

图集使用与地图相同的格子宽高。使用内嵌图集时，渲染层从 `map.tilesets` 读取 `firstgid`，用它对应项目已经加载的图片或离屏画布。使用外部 TSJ 时，还要把已解析的 TSJ 数据以 `tilesets: { 'tiles/forest.tsj': forestData }` 的形式传给 `importTiled`，键与地图中的 `source` 一致。

```ts
import { cameraFor, type World, type TileMap } from 'project-ultra'
import { drawTiles } from 'project-ultra/player'

function drawMap(
  ctx: CanvasRenderingContext2D,
  map: TileMap,
  world: World,
  images: Record<number, CanvasImageSource>,
  drawActors: () => void,
  seconds: number,
) {
  const view = cameraFor(map, world.hero, ctx.canvas.width, ctx.canvas.height)
  drawTiles(ctx, map, view, images, false, seconds, world.tiles)
  ctx.save()
  ctx.translate(-view.x, -view.y)
  drawActors()
  ctx.restore()
  drawTiles(ctx, map, view, images, true, seconds, world.tiles)
}
```

`drawActors` 使用世界坐标。把树冠、屋檐等图层或图层组的布尔属性 `foreground` 设为真，最后一次绘制会将它们叠在角色前面。绘制器按画布可见区域裁剪格子，支持多张图集、边距、间隔、图层透明度以及正交地图的八种翻转组合。GID 为零、图集未就绪、隐藏的图层和隐藏的对象会跳过。

## 改动原图里的格子

在 Tiled 里给可变的图块层取唯一的名字。以下示例假设 `Arch` 层宽至少 8 格、高至少 4 格，第 42 号全局图块是阻挡物。

```ts
import { importTiled, World } from 'project-ultra'

export function gateRoom(json: unknown) {
  const map = importTiled(json, {
    id: 'port',
    editable: { Arch: { solid: [42] } },
  })
  const world = new World([map.room])
  const open = () => world.tiles.paint([{layer: 'Arch', col: 7, row: 3, value: 0}])
  const reset = () => world.tiles.paint([{layer: 'Arch', col: 7, row: 3}])
  return { map, world, open, reset }
}
```

上面的 `drawMap` 在前后景都传入 `world.tiles`。省略最后一个参数可以绘制原图。组偏移仍然生效，写进格子里的 GID 可带翻转标志，动画帧由绘制时间选择。视差层与物理空间的相对位置会改变，因此只能作为可变装饰层。若墙原来用单独的 `solid` 对象阻挡，请移除重叠的实体或用条件关掉该实体。另见[按格触发事件并保存](WORLD.md#在脚下切换地板)。

## 格式范围与验证

## 动画与视差

在 [Tiled 图块动画编辑器](https://doc.mapeditor.org/en/stable/manual/editing-tilesets/)中为水面添加数帧并分别设置毫秒时长。调用 `drawTiles` 时给前后景传入同一个游戏时钟，单位为秒。图块动画会同步暂停和恢复，省略时间时只显示第一帧。自定义绘制可调用 `tileFrame(set, gid - set.firstgid, seconds)`，传入前要用 `gid & 0x0fffffff` 去掉翻转标志。

在 [图层属性](https://doc.mapeditor.org/en/stable/manual/layers/)里把远景的水平视差设为 0.7，镜头右移 10 像素，远景向左移 7 像素。每层以视口中心和地图的视差原点为基准，父子系数相乘。保持碰撞墙、NPC 和对应的地面在系数 1 的图层上，逻辑对象始终使用世界坐标。用 `drawFieldGeometry(ctx, world, view)` 检查判定区。

不支持无限地图、Base64 或压缩图块、图像集合图集、旋转碰撞体和多边形。图像层、色调叠加和自定义混合模式需自行绘制。

运行 `node --test tests/tiled.test.mjs` 验证对象映射、房间跳转、摄像机、图层剔除和翻转。完整字段定义见 [Tiled JSON 文档](https://doc.mapeditor.org/en/stable/reference/json-map-format/)。
