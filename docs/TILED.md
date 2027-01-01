# 导入 Tiled 地图

在 Tiled 新建正交地图，从「文件 → 导出为」选择 JSON（`.tmj`）。可用固定尺寸，也可用无限地图。初学时图块层选 CSV，便于在文本编辑器里直接看到数字。只放对象层也可以，背景和角色可完全由项目绘制。

## 在一幕剧场来回编辑地面

已经有剧本时，打开 `maker.html`，到「地图 → 地面」选「月池庭院」或「空白石地」。展开「用 Tiled 编辑」，导出 ZIP，解压后让 `garden.png` 与 `ground.tmj` 放在一起。用 Tiled 打开 `ground.tmj`。这张地图只交换地面、碰撞和踏板，人物与剧情保存在剧本里。请同时备份剧本。

1. 在 `base` 上铺满 32 × 18 格，每格 24 像素。图集上两排可以走，下两排的红色短线表示阻挡。游戏会按编号重新绘制水岸、花草和灯光。红线不会出现在成品里。
2. 显示 `H` 层并在原来有水的地方铺桥。条件层的空格沿用下一层。`A` 至 `H`、战后 `done`、和平 `safe`、击败 `quiet` 依次覆盖。图层的眼睛只控制 Tiled 里的显示。
3. 在 `plates` 对象层中复制一个点，移到岸上，名字填 `H`，给两个字符串属性 `edge` 和 `write` 分别填 `enter` 和 `on`。每格最多一个点。也可用 `leave` 在离开时触发，用 `off` 关闭或 `toggle` 翻转。
4. 保留地图的 `format` 属性、内嵌图集、图层名和尺寸。保存 TMJ，回创作页读入这**一个**文件。勾选「检查路线」，切换基础层和 H 层对比。按「试玩」，从岸上走过踏板。若改错了，撤销一次即可恢复整次导入前的地面。

文件须小于 512 KiB。可用 CSV、Base64、gzip 或 zlib。这里不接收翻转图块、外部 TSX、偏移、分组和无限地图。任意一层盖住出生点或向导时会拒绝导入。加载器只读 JSON，不会请求图片、加载脚本或覆盖物件。地图交换已用 Tiled 1.12.2 的 TMJ → TMX → TMJ 导出验证。

## 整本地图册

打开[海底气象台](WEATHER.md)或自己制作两间带地面的房间。在「地图 → 地面 → 用 Tiled 编辑」里选「导出 WORLD」。解压到同一目录，打开 `atlas.world`，就能一起查看和编辑各张地图。已绘制地面的房间各占一个 TMJ，共用 `garden.png`。原始码头没有图块层，不参与这项交换。

**改动位置**　`anchors` 是点对象层。按各点的 `key` 属性识别出发点 `spawn`、向导 `post`、巡逻者 `rover`、折返点 `turn` 和 `prop-` 开头的物件。只需保留已经导出的点。移动会按像素四舍五入。名字、编号和顺序不参与识别。随身物件要回到创作页调整相对偏移。

**移动路线**　有房间路线时，`paths` 层把每条路线画成折线。用选择工具移动整条线，用多边形编辑工具拖拐点。单站路线显示为点。保留地图的 `paths` 属性、每条线的 `key` 和顶点顺序。需要增删路点、改朝向、标记或速度时，请回创作页操作。导入时将原点和相对坐标相加再取整，哪个房间的哪一站越界会显示在提示里。旧地图没有这层时保留草稿中的路线。

**保存与读回**　保存所有改过的地图。回到「批量读入」选择一至十六个不同房间的 TMJ，每份须小于 1 MiB。保留地图上的 `world`、`room` 和 `format`。门、剧情、画像、动作与天气仍从当前草稿读取。程序不访问地图指向的外部文件。任一张图不合格会保留整份原稿。坐标或碰撞冲突时可以点击「在原稿中定位」。全部成功后只需撤销一次。

**布局范围**　总览根据门的连接方向，从起点向外排版。已占位置会被跳过，未连接的房间另起一行。`.world` 里的地图排列只用于浏览。调整排列不会创建传送门，切换地图仍由草稿里的门和条件决定。需要新建、复制、移除房间或物件时，先在创作页操作，再导出新包。

## 建立房间

使用 TypeScript 项目时可以跳过一幕剧场的交换格式。下文导入整个房间，支持自定义图集、任意尺寸和多个房间间的出口。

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
- 数字属性 `interactX` 与 `interactY` 以脚底为原点偏移交互中心，未填的分量为零。不要再加对象组偏移。自动接触也会跟随这个中心。属性接入见[导入器](../src/engine/tiled.ts)。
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

## 无限地图与分块

一盏灯在 Tiled 的第 −3 列、第 2 行。后来作者在左边又画了半个城镇，这盏灯仍在 (−3, 2)。原图、脚下触发、改格和存档都用同一套有符号格号。图层的 `x` 和 `y` 是第 (0, 0) 格左上角的世界像素，已经含有父组的平移。无需再加 `startx` 或 `starty`。

- `map.origin` 表示整张地图的左上角。有限地图省略，默认为 (0, 0)。`cameraFor` 会考虑它。
- `tileAt(layer, col, row)` 读取原图，`world.tiles.get` 读取可变层。缺块和空格为 0，越界为 `undefined`。无限层由 `layer.chunks` 保存，`layer.data` 为空数组。
- 读入的是[无限地图](https://doc.mapeditor.org/en/stable/manual/using-infinite-maps/)在导出时的范围。每层可以在最小包围矩形内修改，包括两块之间的空区。空层沿用整张地图的范围。整个地图都没有块时，需放置一个 `bounds` 矩形。运行中不会自动扩容或向服务器索取数据。
- 缩小地图前请先迁移超出新范围的存档差异。无效改动会使读档整批失败。扩图不改变原有格号，移动整层的像素偏移会带着存档格一起移动。

也可以直接在 TypeScript 中创建分块墙。只有原图中给出的两块占用存储。中间画出的细桥保存在玩家进度中。

```ts
import { TileChunks, World } from 'project-ultra'

const chunks = new TileChunks([
  { x: -6, y: -1, width: 2, height: 1, data: [8, 8] },
  { x: 4, y: -1, width: 2, height: 1, data: [8, 8] },
])
const world = new World([{
  id: 'garden',
  spawn: { x: 0, y: 32 },
  bounds: { x: -180, y: -60, w: 360, h: 180 },
  tiles: [{
    id: 'edge', cols: chunks.bounds.w, rows: chunks.bounds.h,
    tileWidth: 24, tileHeight: 24, chunks, solid: [8],
  }],
}])
world.tiles.fill('edge', { x: -4, y: -1, w: 8, h: 1 }, 3)
```

## 用指针修改一层

这里的 `point` 是相对于游戏画布左上角的逻辑像素。网页客户端坐标需要按显示尺寸换算。用与 `drawTiles` 相同的视口和相机，选择结果会包含各层的透明空格、视差和当前改写。默认只取非空格，从最上方的前景往下找。取样粒度是格子，透明像素不会被自动排除。

```ts
import { pickTiles, type Point, type TileMap, type World } from 'project-ultra'

export function plant(map: TileMap, world: World, camera: Point, point: Point) {
  const hit = pickTiles(map, camera, point, {
    board: world.tiles, includeEmpty: true, width: 768, height: 432,
  }).find(({ layer }) => layer.name === 'garden' && layer.editable)
  if (!hit) return false
  const { layer, col, row, value } = hit
  return world.tiles.paint([{ layer: layer.name, col, row, value: value ? 0 : 5 }])
}
```

`hit.screen` 可直接用于选中描边。只要裁剪范围时用 `tileWindow`，不含 `right` 和 `bottom` 两条边。另见[多层取样与绘制逐像素对照](../tests/tiled-chunks.test.mjs)。

## 格式范围与验证

| Tiled 导出设置 | 读取方式 |
| --- | --- |
| CSV 数组、Base64 无压缩 | `importTiled(data, options)` 或 `await loadTiled(data, options)` |
| Base64 + gzip、zlib | `await loadTiled`，使用原生 `DecompressionStream` |
| Base64 + zstd 等 | 给 `loadTiled` 提供可信的 `decompress(codec, input, expected)`，同步或异步返回等长的 `Uint8Array` |

```ts
import { loadTiled } from 'project-ultra'

export async function loadGarden(data: unknown) {
  return loadTiled(data, {
    id: 'garden', maxCells: 1_000_000,
    editable: { garden: { solid: [8] } },
  })
}
```

原始值为[小端无符号 32 位 GID](https://doc.mapeditor.org/en/stable/reference/tmx-map-format/#data)。`maxCells` 默认按所有可见图层合计 4,194,304 个源格，空白间隔不占额度。自定义解码器接管所有压缩格式，需自行限制输出内存。引擎随后复核长度。解码错误会附上图层名和块坐标。[读取与坏文件测试](../tests/tiled-data.test.mjs)包含 Node.js 使用 zstd 的例子。

这几种格式用 Tiled 1.12.2 实际导出的 TMJ 验证过。两块 16 × 16 的地形分居原点两侧，带一层空图层和一层出生点。五种格式都保留了负格号、组偏移、翻转标志与改动后的碰撞。参考 [JSON 格式](https://doc.mapeditor.org/en/stable/reference/json-map-format/)与[全局编号](https://doc.mapeditor.org/en/stable/reference/global-tile-ids/)。

## 动画与视差

在 [Tiled 图块动画编辑器](https://doc.mapeditor.org/en/stable/manual/editing-tilesets/)中为水面添加数帧并分别设置毫秒时长。调用 `drawTiles` 时给前后景传入同一个游戏时钟，单位为秒。图块动画会同步暂停和恢复，省略时间时只显示第一帧。自定义绘制可调用 `tileFrame(set, gid - set.firstgid, seconds)`，传入前要用 `gid & 0x0fffffff` 去掉翻转标志。

在 [图层属性](https://doc.mapeditor.org/en/stable/manual/layers/)里把远景的水平视差设为 0.7，镜头右移 10 像素，远景向左移 7 像素。每层以视口中心和地图的视差原点为基准，父子系数相乘。保持碰撞墙、NPC 和对应的地面在系数 1 的图层上，逻辑对象始终使用世界坐标。用 `drawFieldGeometry(ctx, world, view)` 检查判定区。

暂不直接导入 TMX、图像集合图集、旋转碰撞体和多边形。图像层、色调叠加和自定义混合模式需自行绘制。

运行 `node --test tests/tiled.test.mjs` 验证对象映射、房间跳转、摄像机、图层剔除和翻转。完整字段定义见 [Tiled JSON 文档](https://doc.mapeditor.org/en/stable/reference/json-map-format/)。
