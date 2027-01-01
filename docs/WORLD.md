# 房间、队伍与追逐

[雨线月台](../src/example/railway/station.json) 把出生点、巡逻和条件门放在 Tiled 图层中。[chapter.ts](../src/example/railway/chapter.ts) 提供对白与结果。[platform.ts](../src/example/railway/platform.ts) 负责场景画面。使用 TypeScript 创建房间也会进入同一个 `World`。

## 一个巡逻事件

以下房间使用独立模板中已经登记的 `dusk` 遭遇。将它加入 `project.rooms` 后，需要在相邻房间放一个通向 `quay` 的出口，并为 `watch` 指定画笔。

```ts
import type { Room } from 'project-ultra'

export const quay: Room = {
  id: 'quay',
  spawn: { x: 120, y: 324 },
  bounds: { x: 40, y: 220, w: 680, h: 180 },
  facing: 'right',
  follow: { formation: 'line', delay: 0.29 },
  solids: [
    { x: 318, y: 220, w: 64, h: 100 },
    { x: 628, y: 220, w: 20, h: 180, unless: 'passed' },
  ],
  npcs: [{
    id: 'watch', name: '巡夜员', x: 520, y: 278,
    hiddenBy: 'passed', touch: 28,
    patrol: {
      facing: 'left',
      waypoints: [{ x: 520, y: 355 }, { x: 425, y: 355 }],
      speed: 52, pause: 0.4,
      chase: { radius: 230, fov: 120, alert: 0.35, speed: 170,
        acceleration: 380, memory: 1.1, grace: 1.2 },
    },
    lines: [{ text: '', auto: true, encounter: 'dusk', set: 'passed' }],
  }],
  exits: [{ x: 40, y: 260, w: 24, h: 100, to: 'pier', facing: 'left' }],
}
```

- `bounds` 约束角色脚底位置。`solids` 是房间固体矩形。门打开后交互、视线、寻路和角色碰撞会共同使用新地形。出生点、巡逻点和出口落点都要落在可走区域。
- `touch` 是接触距离。`zone` 可设为矩形事件区。`passable` 允许走过该事件。想在再次战败后让人有机会绕路，需要留出撤离空间并给出 `grace`。
- `auto: true` 会立即执行无选项事件。剧情奖励和 `passed` 要等玩家确认胜利才提交。若想先讲一句话，去掉 `auto` 并填入对白。
- 没有 `waypoints` 时，角色在原地守望。路径会从最后一点返回出生点。`fov` 表示整个视角的度数。`alert` 给玩家反应时间。追击者丢失视线后会去最后看见玩家的位置搜索，超时返回巡逻。`world.agent('watch')` 可以读到 `patrol`、`alert`、`chase`、`search` 或 `return`，以及朝向、速度等运动数据。

## 按事件接管一段行程

用 `world.orderNpc` 给某位角色一串路点或一个跟随目标。到达、等待、失去目标和路被挡住时可以让别人接手。对话期间要看向玩家，可在 `patrol` 上加 `talk: 'hero'`，画笔读 `world.npcFacing(npc)`。完整示例见[从交班到追逐](ACTORS.md)。只接管一个物理步时用下面的 `npc:drive`。

## 预判一条路能不能走

`world.navigation` 和巡逻员共用当前房间的生效地形。用 `walkable(point)` 查落点，`clear(from, to)` 查两点之间能否直走，`reachable(from, to)` 只判断能否绕行，`route(from, to)` 返回从下一步到终点的折线。原地返回一个点，出界、起终点被挡或无路时返回空数组。数组和点可以交给自己的行为树修改，内部路网不会被改动。

```ts
import { Navigation, objectBody, type Point, type World } from 'project-ultra'

export function survey(world: World, goal: Point) {
  const now = world.navigation
  if (!now.reachable(world.hero, goal)) return []
  // 额外把眼前的静态实心物件算进去。换成召唤物或载具时可以改变脚印。
  const props = world.npcs.filter(n => !n.patrol && !n.passable && !n.zone)
  const map = new Navigation({
    bounds: world.room.bounds,
    solids: [...(world.room.solids ?? []), ...props.map(objectBody)],
  }, { x: -7, y: -3, w: 14, h: 6 })
  return map.route(world.hero, goal)
}
```

`bounds` 限制移动锚点，第二个参数是相对锚点的局部矩形。障碍按角色占地扩张，贴边可通行。世界自带导航只计算静态墙和当前已生效的门、格子。示例额外考虑物件。门被占用而延迟关闭时，以当前实际碰撞为准。跨房间、存读档、改格或角色替换后重新读取 `world.navigation`，自建的地图也要在输入变化后重建。导航只给出几何结果，途中踩踏板、遇敌或改变通行条件时，请在新的状态上再次查询。

直达的查询不建图。需要绕行时，导航将水平坐标相同的墙边归为一列，把可通行区间连成分量。墙角之间的可视边按需生成，A* 用堆维护候选代价。极端错列的长墙触及扫描上限后会改为直接检查可行角点，内存有界，查询可能更慢。[寻路测试](../tests/navigation.test.mjs) 用独立全图对照最短距离，`npm run bench:navigation` 可复测密集石柱场景。

## 跟随不能直接朝队长走

房间设置 `follow: { formation: 'line', delay: 0.29 }` 时，第一名队友在路线上落后 0.29 秒的移动时间，第二名落后 0.58 秒。跑步时自然拉开距离，停步后队形保留。若更希望保持固定距离，改为 `follow: { formation: 'line', spacing: 32 }`。同时指定时优先使用 `delay`。

[轨迹模块](../src/engine/world/trail.ts) 保留拐点、速度和朝向变化，合并同向的共线段。队员从队长走过的路径上采样，过拐角时仍会经过实际的拐点。`line` 让入场队伍从身后排开，遇墙尝试折返。`stack` 让队员从同一位置开始。

绘制队伍时读取 `world.hero` 和 `world.followers`。移动动画用各自的 `walk`、`running` 与 `dir`。画巡逻员要读 `world.npcs` 的实时坐标。按脚底 y 排序，头顶提示最后画。可将队员、地面物件放在同一次排序里，参考 [kit](../src/kit/index.ts)。

### 让同伴暂时离队

[天台上的踏板](DAY_OFF.md)由同伴独自走过去。`world.followers[0]` 是第一个同伴，在事件中它的目标名为 `$ally1`。下面这段代码在有同伴、地面可通行的房间运行。调用者可以在开门后再执行返回的函数。

```ts
import type { World } from 'project-ultra'

export function takePlate(world: World) {
  const companion = world.followers[0]
  const target = { x: 564, y: 266 }
  if (!companion || !world.followerPath(companion, target)) return
  if (!world.orderFollower(0, { mode: 'go', target, speed: 139, facing: 'left' })) return
  return () => world.orderFollower(0, { mode: 'return', speed: 225 })
}
```

- `followerPath` 预查地图和实体 NPC 的阻挡，返回的路径省略起点。`orderFollower` 返回是否接单。要确认抵达，读 `followerStatus(0)` 或监听 `follower:state`。无路时状态为 `blocked`，道路重开后继续。
- `{ mode: 'stay', facing: 'up' }` 在原地等候。`return` 追向移动中的队形位置，到达才恢复 `trail`。离队时其他成员继续使用足迹。
- `follower:order` 可以改写或取消指令。`follower:motion` 提供本次位移和用时，供脚步、粒子和动画使用。离队成员独立的位置、命令和到达状态保存在 `WorldSave.escorts` 中。换房会重新集合。
- `sceneSubjects(world)` 提供同一时刻的可观察对象。确认两个对象都在场再检查距离、朝向和视线。要让镜头跟随已离队的同伴，读取 `world.followers` 中的实时位置。

### 临时队形与重新列队

用 `world.formation.patch` 覆盖队友的位置、朝向和行走动画。比如在过场里让同伴排成一列。地图传感器、剧情和角色画笔都读 `world.followers`。人数和顺序沿用原队伍，覆盖不回写碰撞或旧的脚印。在回调里从 `team` 取得上一层队形，避免递归读取 `world.followers`。

```ts
import type { World } from 'project-ultra'

export function lineUp(world: World) {
  const stop = world.formation.patch((team, { hero }) =>
    team.map((a, i) => ({ ...a, x: hero.x, y: hero.y + 32 * (i + 1) })), world.scene)
  return () => {
    stop()
    world.regroup('right')
  }
}
```

`regroup` 从队长脚下重新按地形和房间跟随参数排队，保留对象引用。应该在动作切换或演出结束时调用，不需要每帧调用。

## 接管队伍速度

需要站在传送带上仍能走路时，在 `world:drive` 修正速度。用一次房间作用域覆盖即可，卸载后恢复正常输入。`walking(held)` 也能独立将四向输入换成每秒像素。

```ts
import type { GameScope } from 'project-ultra'

export function conveyor(room: GameScope) {
  room.on('world:drive', ({ data: { world, motion } }) => {
    const { x, y } = world.hero
    if (x > 60 && x < 430 && y > 170 && y < 205) motion.vx += 90
  })
}
```

`world:input` 负责整帧输入。`world:drive` 直接订阅后在每个移动子步开始时调用，最长 1/120 秒。复用方向等持续按键，`pressed` 仅在首个子步携带新按键。可替换 `motion`，其中 `vx`、`vy` 是速度，`facing` 和 `running` 可覆盖朝向与奔跑姿势。取消本次事件只停止队伍，巡逻仍进行。速度无效或单步超过 4096 像素时恢复默认输入并记录 `motion` 诊断。不要直接修改 `world.hero`。

碰撞后的 `world:motion` 提供出发位置 `from` 与实际位移 `dx`、`dy`。用它判断撞墙、累计移动距离或触发脚步音。若需要按每个子步处理，直接订阅指定事件，通配跟踪不会额外切分步长。地图仍然处理碰撞、出口、接触剧情和队列轨迹。[驱动测试](../tests/drive.test.mjs)

### 让自定义移动和步行图集同步

队长、跟随者、单独出发的队员和巡逻者都会记录连续移动中的 `walkPixels` 和 `runPixels`。走跑切换不重置。用 `walkingPoses` 提供给图集即可在[走跑周期](ART.md)中使用。如果自行创建角色，可在移动解算后更新时钟。不要给世界已经更新过的角色重复累积。

```ts
import { advanceGait, restGait, type Actor } from 'project-ultra'

const courier: Actor = { x: 100, y: 110, walk: -1, dir: 'right' }
export function moveCourier(dt: number, dx: number, dy: number, sprint: boolean) {
  courier.x += dx
  courier.y += dy
  advanceGait(courier, dt, Math.hypot(dx, dy), sprint)
}
export function stopCourier() {
  restGait(courier)
}
```

多段路径在每段上分别量距离。瞬移后调用 `restGait`，避免整段位移被当成一步。过场的 `ActorTrack` 直接按轨道位置重建里程，拖动时间轴不会累加上一次的位移。

## 一座房间切成横版

[镜头的过渡、坐标与拾取](CAMERA.md)

相机和玩法可以单独变化。让当前房间的地面是一块 `{ x: 0, y: 340, w: 768, h: 16 }` 的实体，在 y = 337 出生。这个插件收到 `user:side` 时挂接重力控制，收到 `user:walk` 就交还自由行走。场景内的对话、接触、视野、物品和队伍轨迹继续运行。

```ts
import { PlatformMotion, type Plugin } from 'project-ultra'

export const crossing: Plugin = {
  id: 'harbour/crossing', api: 1,
  setup(api) {
    api.forRooms(({ world }, room) => {
      let motor: PlatformMotion | undefined
      room.on('user:side', () => {
        if (motor) return
        motor = new PlatformMotion(world, {
          height: 34, gravity: 920, jumpSpeed: 380, jumpWindow: 0.10,
          platforms: [{
            id: 'lift', x: 290, y: 290, length: 110,
            offset: seconds => ({ x: 55 * Math.sin(seconds), y: 0 }),
          }],
        }, room)
        motor.scope.on('platform:contact', ({ data }) => {
          if (data.kind === 'land' && data.surface === 'lift')
            room.emit('user:bell', null, 'lift')
        })
      })
      room.on('user:walk', () => {
        motor?.dispose()
        motor = undefined
      })
    })
  },
}
```

- 横版默认左右移动，按上或 `jump` 起跳，松手提早下落，向下穿过单向平台。`drop: false` 防止下穿。`jumpWindow` 同时定义提前输入和离开平台后的补跳时间。用 `platform:jump` 改起跳速度或取消，`motor.redirect('down', -440)` 实现向上的弹射。
- 画移动平台时读 `motor.gravity.surfaces` 的 `active`、`x`、`y` 和 `length`。平台中心指表面中心。`offset` 是相对初始位置的位移，返回 `undefined` 就暂时隐藏。重力向下时脚底中心距离落脚面 3 像素，沿水平方向的脚底半宽为 7 像素。实体地形还检查 `height` 对应的头部空间。
- 用 `motor.controls.patch` 改切向速度、跳跃按下沿、长按和穿透。`motor.redirect` 支持四个方向的重力。`world.interactions` 可暂停某类物件的常规交互。切换按键、物理、对话、镜头各自有独立作用域，避免一段小游戏结束后留下旧控制。
- 同一时间只给队长装一个主动控制器。离开或重新读取房间会释放旧控制。默认保存平台时间、速度、重力方向、落脚面和跳跃缓冲。通过 `snapshot: 'harbour/lift'` 指定稳定的组件名。动态安装时可在 `api.forRooms` 中检查 `world.snapshots.waiting('harbour/lift')`，读档时重新安装同名控制器，自动接回空中的那一帧。`snapshot: false` 可关闭保存。跨房间保存哪些玩法由作者决定。参见[横版测试](../tests/sideview.test.mjs)和[弹幕平台测试](../tests/platforms.test.mjs)。

### 同伴怎么跟着跳

```ts
import { PlatformMotion, PlatformParty, type World } from 'project-ultra'

export function crossingWithFriends(world: World) {
  const motor = new PlatformMotion(world, {
    id: 'steps', platforms: [{ id: 'ledge', x: 286, y: 278, length: 140 }],
  })
  new PlatformParty(motor, { delay: .12, spacing: 32, speed: 320 })
  return () => {
    motor.dispose()
    world.regroup()
  }
}
```

`PlatformParty` 保存最近一段跳跃轨迹。同伴每隔 `delay` 秒重放队长在重力轴上的动作，停步后也会依次落地。它会根据身后墙体、支撑面宽度和移动平台的位移调整队形。`spacing` 是期望站距，`speed` 是横向跟进速度。总延迟最多四秒。队友按队长的路线跟随，共用一条物理路线，触碰剧情和拾取仍由队长执行。要让每个同伴独立行动或自己寻路，可以改用带代理的 NPC。

控制器被撤下时，队形跟着释放。默认以 `companions/` 加运动控制器 ID 保存同伴和待播放的动作，可用 `snapshot` 改名或以 `false` 关闭。读档时先安装运动控制器，再安装同伴。详见[队伍测试](../tests/companions.test.mjs)。

## 让地图在剧情中变化

`world.focus` 同时提供当前的 NPC、命中规则和距离。默认交互距离为 68，优先级为 0。可在 `NPC.interaction` 修改 `reach`、`priority`、`promptX` 与 `promptY`，或注册 `world.interactions.patch` 查询当前进度后返回新规则。主动触发使用 `world.interact(id)`。进行中的对白不会被覆盖。

`drawPrompt` 用 768 × 432 逻辑像素显示焦点位置的按键和名称。它先量取本地化字宽，再避开队伍、附近的 NPC 和你指定的区域。位置实在放不下时会优先保护角色。手填的 `promptX` 或 `promptY` 改用固定锚点，只做屏幕边界约束。把下面的函数接在自己的地图绘制末尾，可给目标栏留出空间。

```ts
import type { Game } from 'project-ultra'
import { drawPrompt, type Ink } from 'project-ultra/kit'

export function mapHint(c: Ink, game: Game) {
  drawPrompt(c, game, {
    key: 'Z',
    maxWidth: 190,
    avoid: [{ x: 10, y: 10, w: 184, h: 52 }],
  })
}
```

使用 `applyArt` 安装的目标会自动预留图集范围，包括位置偏移、缩放和镜像。斜视、透视场景还可以传 `visible: (npc) => field.visibleBounds(npc.id)`。`ProjectedField` 与 `PixelStage` 的 `visibleBounds(id)` 在当前帧的拾取缓冲上求出可见范围，完全被遮挡时返回 `undefined`。建议只在需要时查询选中对象。隐藏提示仍可用返回空值的 `project`。

使用同一个大画格绘制大小不同的物件时，在 `drawPrompt` 或 `layoutPrompt` 中选择 `fit: 'clip'`。提示会避开当前动作的非透明并集。`fit: 'visible'` 优先采用 `visible` 返回的实际投影，投影不可用时回到动作范围。默认值 `frame` 会把整张画格和投影一起预留。手动设置的 `interaction.promptX` 或 `promptY` 优先于自动测量。

制作页的地图已使用这两种适配。自定义地图可在 `costume` 回调中用 `npcCostume(game, npc, time)` 生成请求，追加物件开关对应的动作。第一个匹配的标签决定提示区域。需要自绘标记时，用 `spriteInkBounds(asset, sample.name, sample.options)` 取相对绘图锚点的矩形。

无按键的界面可传 `key: ''`。自绘时传 `draw(ctx, layout, game)`，其中 `layout` 带有已排好的文字、字体、框和 NPC。只需位置数据可用 `layoutPrompt`，或在其他 768 × 432 场景用 `placePrompt` 并自行提供脚底坐标与避让区。自定义画面应与实际绑定的交互按键一致。

用 `Project.prefabs` 声明模板，再以 `world.place` 创建实例。模板可以生成对白、标签、巡逻行为和接触规则。ID 在房间内唯一，允许替换原对象。`world.remove` 写入离场标记，`world.resetObject` 恢复原配置。自定义地图要为新物件提供绘图逻辑。

场景变化先发出 `room:before`。离开和进入分别使用 `room:leave` 与 `room:enter`。局部监听和动效挂在 `world.scene` 或 `api.forRooms` 传给你的作用域上。路人的视线、范围、持续停留和离开用 `watch` 描述。[可跨存档的投递例子](EVENTS.md) · [真实地图中的接线台](../src/example/relay/station.ts)。

## 在脚下切换地板

每个房间有独立的格子板。下面的开关把第二行第六到第八格之间的墙撤掉。走到开关时同步修改地形。机关、渲染和读档都可以查询 `world.tiles`。

```ts
import { World, type Room } from 'project-ultra'

const room: Room = {
  id: 'lock',
  spawn: { x: 16, y: 48 },
  tiles: [
    { id: 'wall', cols: 24, rows: 12, tileWidth: 32, tileHeight: 32, solid: [8] },
    { id: 'switch', cols: 24, rows: 12, tileWidth: 32, tileHeight: 32 },
  ],
}
const world = new World([room])
const gate = { x: 5, y: 1, w: 3, h: 1 }
world.tiles.fill('wall', gate, 8)
world.tiles.paint([{ layer: 'switch', col: 2, row: 1, value: 3 }])
world.scene.on('tile:enter', ({ data: { board, cell } }) => {
  if (cell.gid === 3) board.fill('wall', gate, 0)
}, { target: 'switch' })
```

- `at(layer, world.hero)` 用脚底世界坐标取格子。`bounds(layer, col, row)` 反查绘制矩形。普通图层的格号从零开始。[分块地图](TILED.md#无限地图与分块)保留原图的有符号格号。每层可以有不同原点和尺寸。`get`、`at`、`bounds` 对越界查询返回 `undefined`。
- `value` 保留翻转标记，`gid` 只含图块编号。写入 0 清空，省略值还原原图。`solid` 中的编号阻挡脚底和视线，`requires`、`unless` 和 `when` 只控制阻挡。动态关闭会避开队员、队列轨迹和移动 NPC。
- `tile:before` 以房间为目标，可以调整或取消整批。越界、重复和无效编号不会留下半批结果。`tile:change` 在碰撞更新后报告实际差异。一次矩形填充最多 1,048,576 格。避免在同一批的回调内再改同一块板，可改写请求或安排到下一步。
- `tile:leave` 与 `tile:enter` 按图层声明顺序在移动中触发，目标为图层名。进入房间、读档和在原地改格不重放踩踏。出生点逻辑请用 `room:enter`。只在直接订阅移动事件时开启逐步取样。
- 用 `world.grid('lock')` 修改其他房间。存档保留所有房间相对原始图层的差异。读档后重新查询格子板，旧引用不会再接受写入。

### 用几条规则控制同一块地

比如先拉杆开桥，涨水时冲毁一节。把下面的插件装到含 `bridge` 图层的项目，原图在第 2 行、第 4 和第 5 列是深水，图块 3 是木板，8 是深水。用 `solid: [8]` 阻挡通行。

```ts
import { bindTiles, type Plugin } from 'project-ultra'

export const tide: Plugin = {
  id: 'sample/bridge', api: 1,
  setup(api) {
    api.forRooms(({ room, world }, scope) => {
      if (room.id !== 'pier') return
      const plank = (col: number, value: number) => ({ layer: 'bridge', col, row: 2, value })
      const bridge = bindTiles(scope, world, [
        { requires: 'cross', edits: [plank(4, 3), plank(5, 3)] },
        { when: { variable: 'water', min: 4 }, edits: [plank(5, 8)] },
      ])
      scope.on('user:repair', () => bridge.refresh(true))
    })
  },
}
```

`world.record({ set: 'cross' })` 会同时铺两格木板。水位升到 4 时后一条规则覆盖第 5 列，水退后重新露出木板。所有规则失效就恢复原图。规则按当前剧情进度重新计算，只提交目标改变的格子，沿用 `tile:before` 与 `tile:change`。如果插件否决整批，`pending` 会变为真，下一次刷新时再试。运行中可以手动改格，`refresh(true)` 会把规则重新应用到所有受管格。

可以给 `bindTiles` 的第 4 个参数传 `{ on: ['user:tide'] }` 改成自己发信号。一次绑定同时属于传入的作用域和当前房间。卸载只停止下一次更新，已写入的进度还在。[覆盖顺序、取消与读档测试](../tests/terrain-rules.test.mjs)

## 碰到墙时识别阻挡物

地板能走进去，用 `tile:enter`。整块墙挡住脚底，要用 `world:pressure`。下例给 `wall` 图层中编号为 7 的图块装上机关。玩家压住同一格 0.3 秒就能把它推开。图块有翻转标志也能命中，拆开的缺口跟随存档。

```ts
import type { World } from 'project-ultra'

export function loosen(w: World) {
  return w.scene.on('world:pressure', ({ data: d }) => {
    if (d.phase === 'end' || d.duration < 0.3 || d.duration - d.dt >= 0.3) return
    if (d.obstacle.kind !== 'tile' || d.obstacle.cell.gid !== 7) return
    const { layer, row, col } = d.obstacle.cell
    if (w.tiles.paint([{ layer, row, col, value: 0 }]))
      w.scene.emit('user:chips', { at: d.at, direction: d.direction }, layer)
  }, { target: 'wall' })
}
```

- `begin`、`hold`、`end` 对应开始推压、保持和松开。斜向顶住墙角时，两轴分别计时。`duration` 包含本次移动子步，`end` 的 `dt` 是 0。停留不动不会持续加压。换房和读档时丢弃旧计时。
- `obstacle.kind` 为 `npc` 时，`id` 是当前实例名。`wall` 是静态矩形，使用 `id` 或矩形坐标。`edge` 使用出界方向。`tile` 的 `id` 是图层名，`rect` 只覆盖离脚底最近的那一格。`at` 是被挡时的位置，`attempt` 是想走到的位置。
- `world.obstacle(p)` 用主角脚底盒检查会挡住该点的第一个障碍物。第二个参数可传起点，允许角色走出已经重叠的物件。查询不会推进剧情或发出推压事件。自定义大物件的完整占地可以通过 `objectBody` 取得。
- 移动约束在子步内生效。处理回调时可以使用 `world.place` 替换物件或用 `tiles.paint` 改地形。要取代整次行动，可以在 `world:drive` 调整速度。请在房间作用域里直接监听推压事件，只有全局跟踪时不会额外采样。

[推压、读档、换房和细墙测试](../tests/pressure.test.mjs) · [地形与占用](../src/engine/world/field.ts)

## 让每个物件拥有自己的行为

`api.forObjects` 按可见实例安装行为。手工放置的角色、触发区、动态生成的物品都用同一入口。给两盏灯都打上 `beacon` 标签，下面的插件会给它们各自一座钟。拿走其中一盏，另一盏的节奏不变。

```ts
import type { Plugin } from 'project-ultra'

export const beacons: Plugin = {
  id: 'harbour/beacons', api: 1,
  setup(api) {
    api.forObjects(life => {
      if (!life.definition.tags?.includes('beacon')) return
      life.scope.every(1.5, () => {
        const { x, y } = life.npc
        life.scope.emit('user:flash', { room: life.room, x, y }, life.id)
      })
      life.scope.on('npc:interact', () => {
        api.memory.set(JSON.stringify([life.room, life.id]), true)
      }, { target: life.id })
    })
  },
}
```

- `life.definition` 是当前房间中这一份定义。移动或旁边出现新物件都不会换身份。`world.place` 覆盖同一 ID 是一次替换。隐藏、撤下、替换、离开房间、读档和卸载插件都会释放相应行为。
- 要跟踪巡逻位置，在触发的那一刻读 `life.npc`。不要在安装时把坐标复制到一个永远不变的常量里。`world.selectObjects((npc, definition) => …)` 可获得同样的实时对象和定义。
- 默认在实例变化、剧情提交、记忆变化和战斗结束时重新检查可见性。条件还依赖自定义系统时，给 `api.forObjects` 的第二个参数传 `{ on: ['user:power'] }`，让开关变化主动发出信号。默认优先级 100，早于普通房间入场脚本。
- 相同 ID 的不同摆放也可以共享记录。这里的记忆键使用房间与 ID。想让两个实例分别记忆，给实例数据分配自己的持久标识。需要跨物件共同生效时，用[条件与查询](EVENTS.md)。

## 领取物品

给房间物件或模板配置 `tags: ['parcel']`、`passable: true`、`lines: []` 和 `interaction: { enabled: true }`。手动确认、进入 `touch` 半径或脚本调用 `world.interact(id)` 都会经过 `npc:before`。以下插件只处理标有 `parcel` 的实例。

```ts
import type { Plugin } from 'project-ultra'

export const deliveries: Plugin = {
  id: 'harbour/parcels', api: 1,
  setup(api) {
    api.forObjects(life => {
      if (!life.definition.tags?.includes('parcel')) return
      life.scope.on('npc:before', e => {
        if (e.cancelled) return
        e.cancel()
        api.game.loot.take(life.id, { item: 0, count: 2 }, 9)
      }, { target: life.id, priority: -10 })
    })
    api.on('pickup:result', ({ data }) => {
      if (data.result === 'full') api.emit('user:bag-full', { name: data.npc.name })
    })
  },
}
```

`game.loot.take` 自身接受远程脚本调用。上例由地图交互控制距离和视线。返回 `'taken'` 才代表成功。最后一个参数限制单种道具和备用装备的堆叠数量，传 `9` 表示最多九件。背包总量、剧情要求等规则可以在 `pickup:before` 取消，或重写 `reward` 与 `limit`。

[创作页](MAKER.md)的持有上限按物件生效。直接拾取在领取时读配置，宝箱掉出的物件会把数量和上限保存到地上物的数据里。编辑器中的 0 代表省略上限。用代码调用 `take` 时数值 0 表示真的不能持有，要省略请传 `undefined`。

`campaign:before` 和 `object:before` 均放行后才同时入账并移除物件。取消、满栈、换场景或同名替换都不会自动发奖。`object:change`、`campaign:after` 和 `pickup:result` 依次收到提交结果。没有可见物件或忙碌时直接返回 `'missing'` 或 `'busy'`。监听成功事件请使用父作用域，物件本身的作用域会在移除时释放。

`world.spawn` 只在指定 ID 空闲时放置，避免意外盖掉剧情角色或已经消失的原始物件。需要主动覆盖时使用 `world.place`。

### 分开设置占地、图像和交互

角色的坐标取脚底中心。`NPC.body` 给出相对这个原点的矩形，宽高均须为正数。下例把柜台大部分放在老板左侧。`objectBody` 返回世界坐标中的矩形副本，适合调试绘制。

```ts
import { objectBody, interactionPoint, type NPC } from 'project-ultra'

const stall: NPC = {
  id: 'baker', name: '面包店', x: 220, y: 154,
  body: { x: -67, y: -12, w: 86, h: 24 },
  useOffset: { x: -24, y: 18 },
  interaction: { reach: 84, promptY: -100 },
  lines: [{ text: '最后一炉，还剩两袋。' }],
}
const rect = objectBody(stall) // x = 153，y = 142
const enter = interactionPoint(stall) // x = 196，y = 172
```

`useOffset` 从脚底量到互动中心，单位是世界像素。柜台挡住老板时把这个点放在顾客那边。按键、指针和自动接触使用偏移后的点，移动时检查整个掠过区间。墙仍会挡住交互。改变它不会平移立绘、碰撞或巡逻路径。提示文字位置由 `interaction` 另设。见[移动、遮挡与高速接触测试](../tests/use-offset.test.mjs)。

默认占地为 `{x:-9,y:-6,w:18,h:12}`。队员脚底宽 14、高 6，贴着边缘可以走。移动、生成初始队形和 `openGround` 搜索落点都使用这个边界。`passable` 与 `zone` 对象仍允许穿行。脚下刚出现实体时允许走出，离开后再次走近就会受阻。`body` 只调整队伍的阻挡判定，巡逻寻路与视线继续以房间地形为准。

在游戏运行时可通过 `world.bodies` 叠加局部规则。返回矩形将替换占地，返回 `null` 只允许穿过，保留接触与对话。横版重力也使用这些实体作为支撑和头顶障碍。以下规则让角色在铃响之后能穿过栅栏。

```ts
import type { GameScope, World } from 'project-ultra'

export function gate(w: World, life: GameScope) {
  w.bodies.patch((body, { npc, world }) =>
    npc.id === 'fence' && world.has('bell') ? null : body,
    life)
}
```

只返回新值，不修改输入。规则可能因物件枚举、渲染、移动而多次采样。不要在规则中递归查询 `w.npcs`。绑定到 `w.scene` 或状态作用域时，离开地图或状态会自动恢复。失败的规则仅记录诊断，沿用上一层的有效值。

## 按条件投放战利品

在 `project.prefabs` 登记 `parcel`，可以沿用上面的领取插件。此例在获胜并返回世界后抽一次。允许放空的概率为四分之一。点亮信标后额外加入一个有特殊标记的候选项。脚本可按敌人、胜利方式或剧情进度自由生成表。

```ts
import type { Plugin } from 'project-ultra'

export const salvage: Plugin = {
  id: 'harbour/salvage', api: 1,
  setup(api) {
    api.on('battle:closed', ({ data: { game, battle, result } }) => {
      if (result !== 'won') return
      game.loot.drop('parcel/' + battle.id, game.world.hero, [
        { prefab: 'parcel', weight: 3 },
        { weight: 1 },
        { requires: 'beacon', prefab: 'parcel', weight: 2, data: { rare: true } },
      ])
    })
  },
}
```

默认在中心 48 像素内寻找最近的可站立点，传 0 表示原地。想让奖励和玩家在同一侧，可以用 `from` 指定出发点，另给道具的展示位置留白。半径限制落点到目标的直线距离，允许玩家绕路。禁区只排除落点中心，沿边和穿过禁区都可以走。

```ts
import { openGround, type Game, type GroundSearch } from 'project-ultra'

export function leaveParcel(game: Game) {
  const w = game.world
  const point = { x: 264, y: 326 }
  const search: GroundSearch = {
    radius: 72,
    from: w.hero,
    avoid: [{ x: 240, y: 300, w: 52, h: 36 }],
  }
  const preview = openGround(w.room, point, search, w.npcs)
  if (preview) return game.loot.drop('parcel-2', point, [{ prefab: 'parcel' }], search)
}
```

`openGround` 只查询，不改地图，不抽随机数。直接调用时默认半径为 0。传入实时 NPC 后，以此刻不能穿过的物件作为障碍。留空 `from` 则只按几何距离选择。多个点等距时先取上面、再取左边。`drop:before` 可改写 `entries`、`at`、`radius`、`from` 或 `avoid`，所以实际位置以结算为准。

`drop:result` 会报告 `spawned`、`empty`、`blocked`、`cancelled` 或 `invalid`。战斗未结束或重复调用时直接返回 `busy`。不同模板可代表包裹、会移动的对象、临时机关等。相同 ID 已占用时不会覆盖。需要限制整个章节只抽一次时，在自己的剧情标记里记录机会已用，连同空抽结果一并保存。

## 留在视野内才触发

给布告牌加上 `notice` 标签。下例让玩家朝向布告牌连续看够 0.3 秒后，在附近反复发出提示。两块布告牌可以分别亮起。转身、远离、视线被墙挡住或牌子被替换时，各自的提示停止。可以在绘图层接收 `user:glow`，也可把它接到音效或剧情上。

```ts
import { watch, type Plugin } from 'project-ultra'

export const notices: Plugin = {
  id: 'harbour/notices', api: 1,
  setup(api) {
    api.forRooms(({ world }, room) => {
      watch(world, {
        id: 'read', from: '$hero', to: s => !!s.npc?.tags?.includes('notice'),
        radius: 80, fov: 100, delay: 0.3,
      }, room)
      room.on('sense:enter', ({ data }) => {
        const look = room.fork(data.scope)
        const glow = () => look.emit('user:glow', null, data.to.id)
        glow()
        look.every(0.5, glow)
      }, { target: 'read' })
    })
  },
}
```

`delay` 和 `repeat` 使用地图移动模拟的秒数。路过太快的对象不会产生进出事件。要在地图恢复移动后才继续计时，可以直接用 `repeat` 和 `sense:stay`。上例则使用插件的时钟。`data.scope` 代表这一对观察者与对象的连续相遇。`room.fork(data.scope)` 同时受插件与相遇时长约束。离开事件在清理之前发出，房间或插件卸载会直接释放资源。定义变更通常会重新确认目标。若换装时希望延续计时，将 `identity` 设为 `s => s.id`。

[感知与清理测试](../tests/sensor-life.test.mjs)

## 保存正在执行的组件

跨房间的结果放在 `memory`、剧情变量或地图对象里。只需在当前位置续接的动态行为可用 `world.snapshots.bind`。它在实际存档时才调用 `save`。下例在恢复同一场景后继续灯塔转动的相位。

```ts
import type { World, GameScope } from 'project-ultra'

export function beacon(world: World, life: GameScope) {
  let angle = 0
  world.snapshots.bind('harbour/lamp', {
    save: () => angle,
    restore(v) {
      if (typeof v !== 'number' || v < 0 || v >= 2 * Math.PI) return false
      angle = v
      return true
    },
  }, life)
  life.on('world:motion', ({ data }) => {
    angle = (angle + data.dt) % (2 * Math.PI)
  })
  return () => angle
}
```

读档前会检查 `world.components` 的 JSON 结构，旧档可省略此字段。组件绑定时只接收同名数据的独立副本。`restore` 先检查全部字段和格式版本再修改本地变量。返回 `false` 或抛错会产生 `snapshot-read` 诊断，保留旧数据以便兼容版本接手。`world.snapshots.waiting(id)` 查询尚无接收者的记录，`forget(id)` 仅丢弃这种未认领记录。

- 回调都是同步的。写出期间请勿调用另一次存档。组件写出失败会中止本次保存，宿主应保留上次成功的存档。旧房间卸载时，绑定与未认领数据都会结束。
- 标识在同一房间内唯一。通过 `api.forRooms` 在读档后挂回同一行为。加载插件只认代码里注册的 ID，存档内不包含可执行函数。

[快照异常与兼容测试](../tests/scene-save.test.mjs)

## 临时接管 NPC

给角色添加 `patrol: {}` 就能启用移动代理。这个例子让标有 `guide` 的角色借用现有导航走向灯塔。玩家熄灯后，原本的巡逻或追击继续执行。

```ts
import type { Plugin } from 'project-ultra'

export const guide: Plugin = {
  id: 'harbour/guide', api: 1,
  setup(api) {
    api.forObjects(life => {
      if (!life.definition.tags?.includes('guide')) return
      const target = life.id
      life.scope.on('npc:drive', ({ data }) => {
        if (!life.world.has('lit')) return
        data.order = { goal: { x: 344, y: 288 }, speed: 92, running: true }
      }, { target })
      life.scope.on('npc:motion', ({ data }) => {
        if (data.result === 'arrived' && !life.world.has('moored')) {
          life.world.record({ set: 'moored' })
        }
      }, { target })
    })
  },
}
```

`order = {}` 表示待命，`facing` 可覆盖朝向，`contact: false` 可忽略这一步的接触触发。取消 `npc:drive` 会同时暂停移动和接触。移动反馈的 `result` 包含 `moving`、`arrived`、`blocked`、`holding`、`paused` 或 `default`。这里的抵达是当前状态，持续要求角色停在目的地时仍会报告抵达。需要只触发一次时记录前一状态或移除目标。巡逻者路径按当前地形重算，不在存档中保存过期路径。

## 用存档点写入进度

`game.save()` 只拍摄快照。`game.checkpoints.save(point, slot, overwrite)` 把快照交给宿主写入，`point` 是这次动作的来源。槽位从零开始。默认只写空位。覆盖必须由作者选择，作品或版本不匹配时仍然拒绝。

```ts
import type { Game, CheckpointStore } from 'project-ultra'

export function connectLocal(game: Game, prefix: string) {
  const key = (slot: number) => prefix + '/' + game.project.id + '/' + slot
  const store: CheckpointStore = {
    slots: 3,
    read: slot => localStorage.getItem(key(slot)),
    write: (slot, json) => localStorage.setItem(key(slot), json),
  }
  return game.checkpoints.connect(store)
}
```

宿主可以在创建 `Game` 时传 `{ storage: store }`，或之后调用 `connect`。适配器须同步读写，写失败抛出异常并保留旧文件。没有连接、选择器出错、写入被拒或空间不足时都不会报告 `saved`。其他平台可以在游戏启动前加载存储，使用本地事务同步保存，再由宿主异步同步到云端。

`checkpoint:before` 可修改 `slot` 和 `overwrite` 或取消，`checkpoint:result` 报告结果，两者都能按存档点 ID 过滤。`inspect(slot)` 只读基本信息，真正载入时由 `Game.restore` 全面校验。自定义播放器使用 `player.restore(game.checkpoints.read(slot))`。只用逻辑引擎时，可在两个模拟步之间调用 `game.checkpoints.load(slot)`。战斗中保存的是战前检查点。

### 把浏览器存储绑定到正式剧情

自带的页面和独立创作模板已经接好。自己写外壳时，可像下面这样为当前和重开后的剧情安装本地存储。`forStory` 的作用域随每次重开释放，地图试跑和练习实例保持隔离。

```ts
import { localSlots, type Player } from 'project-ultra/player'

export function host(player: Player) {
  return player.extensions.forStory((game, scope) => {
    game.checkpoints.connect(localSlots(player.project.id, 3), scope)
  })
}
```

浏览器是否允许本地文件使用持久化存储取决于环境。移动文件、换浏览器或清理站点数据前，请导出 JSON 备份。

### 让存档点打开选槽界面

在存档点物件上配置 `tags: ['safe']` 和 `interaction: { enabled: true }`。用同一个生命周期管理提示和存档窗。

```ts
import type { Plugin } from 'project-ultra'
import { savePoint } from 'project-ultra/player'

export const rest: Plugin = {
  id: 'harbour/rest', api: 1,
  setup(api) {
    api.forObjects(life => {
      if (!life.npc.tags?.includes('safe')) return
      life.scope.on('npc:before', e => {
        if (e.cancelled) return
        e.cancel()
        savePoint(api.game, {
          id: life.id,
          title: life.npc.name,
          start() { api.game.award({ heal: true }) },
        }, life.scope)
      }, { target: life.id, priority: -10 })
    })
  },
}
```

这里体力在窗口成功打开时恢复，取消存档也保留。移除 `start` 即可关闭这项规则。上下选槽，左右翻页，Z 提交，X 退回。触屏可点行、翻页和返回。已有存档需要再次确认。读取、改槽与提交只在逻辑步进行，重绘不会重复存盘。

用 `layout(view, base)` 移动按钮时，默认画笔和点击自动对齐。`draw(c, view, boxes, next)` 可以在 `next()` 前后增加演出，或完全接管绘制。用 `activity:input` 调整按键。若需完全不同的交互流程，直接用 `present` 和 `game.checkpoints` 组合。

## 复现与检查

按 F3 选择月台，显示巡逻视野和队伍轨迹。观察玩家躲到障碍后追击者的行为，在转弯前后分别保存和读取。`world.travel(id, spawn?, facing?)` 可在无事件时移动整队。它不自动授予目标章节的标记。想验证分支前提，使用独立测试进度或完整通关。

[Tiled 图层](TILED.md) · [事件与存档](CAMPAIGN.md) · [队伍测试](../tests/trail.test.mjs) · [追逐测试](../tests/pursuit.test.mjs)

## 让雨和随身物跟着队伍

在[海底气象台](WEATHER.md)中，雨、回程配乐与小红伞共用故事状态。下面是一段可以单独放进工程的插件。开启 `rain` 后开始下雨，同伴头顶多出一盏跟随走动的灯。退出房间时绘制回调、模拟监听和粒子池会一起清理。读档或进新房间时只读取故事进度，粒子无需写进存档。

```ts
import type { Plugin } from 'project-ultra'
import { bindAttachment, layers } from 'project-ultra/player'
import { WeatherField } from 'project-ultra/kit'

export const rainLight: Plugin = {
  id: 'example.rain-light',
  api: 1,
  setup(api) {
    api.forRooms(({ room, world }, scope) => {
      const sky = new WeatherField(scope, {
        id: 'rain/' + room.id,
        active: (phase) => phase === 'world' || phase === 'dialogue',
      })
      let last: boolean | undefined
      function update() {
        const rain = world.has('rain')
        if (last === rain) return
        const duration = last === undefined ? 0 : 1.2
        last = rain
        sky.change(rain
          ? { kind: 'rain', density: 42, wind: -48, tint: '#364584', wash: 15 }
          : { kind: 'clear' }, duration)
      }
      update()
      scope.on('simulation:step', update)
      scope.on('game:restore', update)
      layers.map.wrap(scope, ({ c }, next) => {
        next()
        sky.draw(c)
      })
      bindAttachment(scope, 'walker', {
        locate: ({ index, actor, time }) =>
          index === 1 && sky.target.kind === 'rain'
            ? { dx: actor.dir === 'left' ? -14 : 14, dy: -48 + 2 * Math.sin(time * 4) }
            : undefined,
        draw: ({ c }) => {
          c.fillStyle = '#ffd974'
          c.fillRect(-3, -4, 6, 8)
          c.fillStyle = '#fffbd9'
          c.fillRect(-1, -2, 2, 4)
        },
      })
    })
  },
}
```

把 `rainLight` 注册到项目的插件列表，在地图交互中切换 `rain`。`WeatherField.change` 的时长单位为秒。用 `user:weather:before` 修改或取消即将发生的变化，`user:weather:change` 只在提交后发出。需要单独干预一滴雨时，使用粒子的出生、移动与结束事件。`draw` 不推进逻辑，重绘同一帧不会额外发射。

挂件的 `angle` 是弧度，创作页用度数显示。角色层可选 `walker`、`npc`、`party` 和 `enemy`。通过 `locate` 选定目标和位置，返回 `undefined` 会跳过当前帧。`behind` 改变前后顺序。带碰撞或交互选项的物件请使用独立的地图对象。详见[挂件绘制](../src/player/attachment.ts)和[环境调度](../src/maker/project/weather.ts)。
