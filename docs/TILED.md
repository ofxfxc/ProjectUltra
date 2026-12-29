# 导入 Tiled 地图

从 Tiled 的“文件 → 导出为”选择 JSON。创建**有限、正交**地图，图块层的格式选 CSV，使导出的 `data` 是未压缩数字数组。只放对象层也可以，背景和角色可完全由项目绘制。

## 建立房间

先在对象层添加一个点，把它的类型设置为 `spawn`。再按需要加入下面的对象。类型使用 Tiled 的 `type` 或旧版 `class` 字段，大小写均可。

| 类型 | 形状 | 用途 |
| --- | --- | --- |
| `spawn` | 点 | 唯一的默认出生位置 |
| `bounds` | 矩形 | 可选的脚底移动范围，未指定时覆盖整幅地图 |
| `solid` | 矩形 | 不可穿过的墙或障碍 |
| `npc` | 点 | 坐标在脚底中心，名称是稳定的角色 ID。未命名时使用 `npc-对象编号` |
| `exit` | 矩形 | 进入时切换到对象名指定的房间，也可用字符串属性 `to` 指定 |

属性在编辑器的“自定义属性”中添加，注意类型与大小写。

- NPC 的 `label` 是角色显示名，`script` 是交给脚本回调的键，默认使用对象名。若没有提供回调，可在 `text` 中写一句对白。用字符串 `hiddenBy` 让角色在取得指定标记后消失。数字 `touch` 是自动触发半径，布尔值 `passable` 控制是否可穿过。
- 出口的数字 `spawnX` 和 `spawnY` 成对填写，指向**目标房间**的像素坐标。省略时使用目标的 `spawn` 点。
- NPC 和出口都支持字符串 `requires`、`variable` 和数值 `min`、`max`。这些条件对应[连续剧情](CAMPAIGN.md)中的标记和变量。

## 接入项目

以下代码放在地图 JSON 同目录的 TypeScript 文件中。地图文件随构建打包，导入器不会发出网络请求。

```ts
import { Game, importTiled, type Line, type Project } from '../engine/index.ts'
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
  script: (name, properties) =>
    scripts[name] ?? [{ text: String(properties.text ?? '……') }],
})

export function startProject(project: Project) {
  const otherRooms = project.rooms.filter(room => room.id !== vault.room.id)
  return new Game({ ...project, rooms: [vault.room, ...otherRooms] })
}
```

这段代码使用 [vault.json](../src/example/vault.json) 的对象名。可在 [chapter.ts](../src/example/chapter.ts) 查看实际章节的分支剧情。房间数组第一项为起始位置。项目需包含出口引用的每个房间。导入器只把回调返回的台词交给引擎，不执行地图中提供的代码。地图坐标使用逻辑像素，图层组的偏移会累加到对象和图块位置上。

## 绘制可滚动图层

图集使用与地图相同的格子宽高。使用内嵌图集时，渲染层从 `map.tilesets` 读取 `firstgid`，用它对应项目已经加载的图片或离屏画布。使用外部 TSJ 时，还要把已解析的 TSJ 数据以 `tilesets: { 'tiles/forest.tsj': forestData }` 的形式传给 `importTiled`，键与地图中的 `source` 一致。

```ts
import { cameraFor, type World, type TileMap } from '../engine/index.ts'
import { drawTiles } from '../player/tiles.ts'

function drawMap(
  ctx: CanvasRenderingContext2D,
  map: TileMap,
  world: World,
  images: Record<number, CanvasImageSource>,
  drawActors: () => void,
) {
  const view = cameraFor(map, world.hero, ctx.canvas.width, ctx.canvas.height)
  drawTiles(ctx, map, view, images)
  ctx.save()
  ctx.translate(-view.x, -view.y)
  drawActors()
  ctx.restore()
  drawTiles(ctx, map, view, images, true)
}
```

`drawActors` 使用世界坐标。把树冠、屋檐等图层或图层组的布尔属性 `foreground` 设为真，最后一次绘制会将它们叠在角色前面。绘制器按画布可见区域裁剪格子，支持多张图集、边距、间隔、图层透明度以及正交地图的八种翻转组合。GID 为零、图集未就绪、隐藏的图层和隐藏的对象会跳过。

## 格式范围与验证

不支持无限地图、Base64 或压缩图块、图像集合图集、旋转碰撞体和多边形。图像层、视差、图块动画和自定义混合模式需自行绘制。地图逻辑与渲染可以分别使用。

运行 `node --test tests/tiled.test.mjs` 验证对象映射、房间跳转、摄像机、图层剔除和翻转。完整字段定义见 [Tiled JSON 文档](https://doc.mapeditor.org/en/stable/reference/json-map-format/)。
