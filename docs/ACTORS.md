# 从交班到追逐

排练一个小场面。甲跑到栈桥左端，乙看见信号才去放船梯。乙跳起时灯亮，镜头拉开。甲走得慢、追到半路遇到玩家、存档重读，都不会让第二个镜头提前出现。

[队伍与魔法](CREW.md)也能把动作分给任一同伴。可让同伴先到达一处，再切到正在赶来的 NPC。两人分别使用自己的动画与镜头引用。

## 在创作页搭一遍

从空白剧本开始。打开「地图」里的镜头面板，应用一次默认机位。再进入「路线与追击」。

1. 点「＋ 角色」，选好外观和声线。点「＋ 路线」，命名为「敲三下」，确认「进场路线」绑定了它。
2. 把路点拖到栈桥左端。可以试 `(96, 342)`，速度 `330`，停留 `125` 毫秒，跑步，抵达朝左。「到达标记」填「交班」，终点选「停在终点」。
3. 再加一位角色和一条「放下船梯」路线。落点试 `(625, 358)`，朝上。把乙的「进场路线」改成「等事件指令」，终点也选「停在终点」。
4. 用「单人试走」检查路线。地图上点空白处插入路点，拖动改位置，方向键微调，按住 Shift 每次移动 8 像素。空格开始或暂停。点「应用到房间」。
5. 打开「房间事件」，按下表添加三条事件。指定对象时选刚才那一个角色。第一次可以给第一条事件加上「每个存档只触发一次」。

| 事件名 | 条件 | 进入时的动作 |
| --- | --- | --- |
| 轮到你了 | 刚发生的事件 → 动画或路点标记，甲，交班 | 走指定路线，乙，放下船梯 |
| 船梯落地 | 行程状态，乙，已抵达终点 | 写入通道 O，接通。再让乙做「表情与动作」，跳起，灵感，740 毫秒，标记「亮灯」，位置 46% |
| 等灯亮再拉开视角 | 刚发生的事件 → 动画或路点标记，乙，亮灯 | 切换镜头，选择第三个机位 |

![在地图上排练两人依次到站](images/relay.png)

拖动动作时间轴到 46%，检查图标是否压到旁边的人。调「左右偏移」「离地高度」或「图形大小」。试演动作只取样，标记留到真正执行时才发出。「全场排练」会跑房间规则，可以用方向键带主角走进视野。要检查正式对白、遇敌和存档，请用「从头试玩」。

![用动作中途的亮灯标记决定切镜时间](images/gesture.png)

**为什么用两种条件？** 「到达标记」表示某个瞬间。角色可以在没停步的情况下经过它。「已抵达终点」是一段持续状态，要等最后的停留结束才成立。折返、循环和交回巡逻不会保持在这个状态。需要多次经过同一点时，用到达标记。

- **共享路线**　两人可以引用同一条路线，进度、朝向、速度和警戒各自保存。每段速度填 0 会用角色常速。改名不会使引用失效。删除时要先处理引用它的事件。
- **追击**　打开「视野与追击」，先用 90° 的视角和短距离测试，再调整冲刺速度、加速度和搜索时间。墙会挡视线。选择「允许追击打断」后，脱离时角色会接着走。追上是否触发事件取决于物件的交互方式。
- **移动的物件**　给物件启用移动也可以走路线。掉落物按交互时的位置生成。搬走柜台后要记得检查原地有没有独立的障碍块。
- **交谈**　可设看向玩家、保持原方向或固定朝向。说话时立绘和挂件一起转身，收句接回原来的步伐。检查警戒用的朝向请读角色自身的状态。
- **排查问题**　看不见乙时先看出现条件。走不动时检查路段受阻提示、脚底、机关和巡逻视野。到站没有后续时，对照标记名、发送人和「事件追踪」。需要交换地图时参见 [Tiled 的路线图层](TILED.md)。

## 在 TypeScript 里发指令

这段代码在进入房间时安装。`runner` 和 `keeper` 可以是任何两个已有 `patrol` 的实例。第一个人把信号交给第二个人，第二个人追上后留在旁边。目标暂时消失时，第二个人会等它回来。

```ts
import type { World } from 'project-ultra'

export function relay(w: World, runner: string, keeper: string) {
  w.scene.on('npc:state', ({ data }) => {
    if (data.id !== runner || data.cue !== '交班') return
    w.orderNpc(keeper, {
      mode: 'follow',
      target: runner,
      distance: 32,
      offset: { x: 28, y: 0 },
      watch: true,
      speed: 110,
    })
  })
  if (!w.agent(runner)?.journey) {
    w.orderNpc(runner, {
      mode: 'path',
      finish: 'stay',
      points: [
        { x: 96, y: 342, facing: 'left', speed: 330, running: true, wait: 0.125, cue: '交班' },
        { x: 225, y: 324, facing: 'up' },
      ],
    })
  }
}
```

引擎层 `wait` 用秒。`watch` 允许追击暂时接管。`contact: false` 关闭该行程的接触事件，手动交谈和碰撞仍由物件定义决定。`mode: 'pause'` 暂停后可用 `'resume'` 接回，`'stay'` 会换成待命，`'patrol'` 交还原巡逻。单独写 `patrol: {}` 就能让原地等候的角色接受命令。

| 取样位置 | 可做的事 |
| --- | --- |
| `npc:order` | 改写或取消新命令。命令通过前后都要校验，目标被换掉时旧指令不会落到新对象上 |
| `npc:drive` | 在物理步接管目标或取消该步。接管时原行程不会偷走一步 |
| `npc:state` | 查看 `from`、`status` 和当前 `index`。刚到的点用 `point` 和 `cue` 识别，索引从 0 开始 |
| `world.npcStatus(id)` | 查询行程。`blocked` 是路被挡住，`missing` 是跟随目标不在场，`near` 是已跟上 |
| `world.agent(id)` | 查看位置、警觉、眼下的动作和序列化进度。`world.npcFacing(npc)` 给出交谈时的表现朝向 |

## 把演出和移动分开

下面的信号灯可以独立替换。挂在角色上时，局部变换跟随立绘。脚底碰撞、视野和导航保持原坐标。平面和投影场景沿用同一套画笔。

```ts
import type { Game } from 'project-ultra'
import { styles, layers } from 'project-ultra/player'

export function waitingLamp(game: Game, id: string) {
  const scope = game.world.scene.fork()
  styles.depth.patch(scope, (s, a) => {
    if (a.kind !== 'npc' || a.npc.id !== id || game.world.npcStatus(id) !== 'waiting') return s
    return {
      ...s,
      pose: { ...s.pose, dy: -2 },
      marks: [...(s.marks ?? []), { id: 'signal', y: -82, width: 16, height: 16 }],
    }
  })
  layers.actorMark.wrap(scope, ({ c, mark, box }, next) => {
    if (mark.id !== 'signal') return next()
    c.fillStyle = '#103545'
    c.fillRect(box.x, box.y, box.w, box.h)
    c.fillStyle = '#85ffdd'
    c.fillRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6)
  })
  return () => scope.dispose()
}
```

`actorIcons` 列出内置标记。用 `progress` 控制弹出和收回，或像上面一样画自己的组件。自定义标记的画幅也决定投影场景的裁切范围。动画本身的中断、关键姿势、时钟和存档见[行为与动画](BEHAVIOUR.md)。

[地图交互](WORLD.md) · [条件和事件](EVENTS.md) · [接力工程的浏览器验收](../tests/motion-browser.mjs) · [手势中断和读档测试](../tests/gestures.test.mjs)
