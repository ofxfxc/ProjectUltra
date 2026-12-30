# 让游戏里的对象彼此影响

[项目首页](../README.md) · [事件索引](SIGNALS.md) · [可加载插件](PLUGINS.md) · [战斗](BATTLE.md) · [夜间回线拆解](NIGHTLINE.md) · [API](API.md)

假设车站有一座钟。它每四拍报时，听见的人做出反应。有人拔掉电源，报时停止。重返房间，钟根据存档决定是否继续工作。这几件事可以由不同作者分别实现。

这种做法在玩法设计里常称作**系统驱动式设计**（systemic game design）。多个简单规则相遇时，可以产生作者没有逐条枚举的结果，称为**涌现式玩法**。实现时用事件通知变化，用函数计算规则，用有明确生存期的对象保存状态。读者可以从这三个问题开始。

| 想做什么 | 适合放在哪里 | 示例 |
| --- | --- | --- |
| 某件事发生后响应一次 | `scope.on` 或命令回调 | 敌人离开时换表情，信号灯闪一下 |
| 每次计算都要改变结果 | `.patch` 返回新值，或在对应的前置事件里改参数 | 强风改变位移，商人改报价，敌人把选项移开 |
| 在一个阶段接管输入与画面 | `Activity` 或 `present` | 玩家手动修复一条线路，结束时把结果交给战斗 |
| 想让改变一直存在 | `memory`、`timers`、`world.place` 与进度标记 | 门上的封条、战后残留物、将来抵达的邮包 |

## 一座会停的钟

把下面的 `stationClock` 加入 `Project.plugins`。把房间编号 `station` 换成自己的房间。导出同一个 `Topic` 给其他模块使用，同名的两个 `Topic` 彼此独立。需要让 JSON 剧本也能发送信号时，使用约定好的 `user:` 字符串，并检查传入的数据。

```ts
import { Topic, type Plugin } from 'project-ultra'

export const chime = new Topic<{ room: string, beat: number }>('clock.chime')

export const stationClock: Plugin = {
  id: 'station/clock',
  api: 1,
  setup(api) {
    api.forRooms(({ room }, visit) => {
      if (room.id !== 'station' || api.memory.get('silent') === true) return
      const winding = visit.fork()
      winding.rhythm({ bpm: 96, mask: [true, false, false, false] }, ({ index }) => {
        winding.emit(chime, { room: room.id, beat: index }, 'platform')
      })
      visit.on('user:unplug', () => {
        api.memory.set('silent', true)
        winding.dispose()
      }, { target: 'clock', once: true })
    })
    api.on(chime, ({ data }) => {
      api.memory.set('lastBeat', data.beat)
    }, { target: 'platform', chance: 0.5, cooldown: 3 })
  },
}
```

由场景或另一个插件调用 `game.scope.emit('user:unplug', null, 'clock')`。离开房间时 `visit` 也会释放 `winding`，再次进入会根据 `silent` 决定是否启动。只有第二个监听器会做概率判断，钟本身始终按同一节拍走。

- `priority` 越大越早执行，同优先级遵循注册顺序。`target` 按字符串、数字或对象身份精确匹配。`when` 通过后才检查 `chance`。`once` 和 `cooldown` 只在真正调用时消耗。
- `emit` 同步返回 `Signal`。`cancel(reason)` 声明否决，发送方需要检查 `cancelled`。后置通知不会自动撤销已完成的动作。`stop()` 只中止后续传播。用 `game.events.post` 把信号放在当前事件链末尾，避免在结算中再次结算。
- `scope.own(cleanup)` 绑定外部资源。`fork(other)` 的子作用域随任一父级结束。`.on`、`.after`、`.every` 和 `.rhythm` 都返回单独的取消函数。清理可以重复调用。
- 一个 `Game` 一条逻辑时钟。暂停、逐帧查看同一画面和重绘不会消耗冷却。普通训练每秒采样 60 帧，每帧包含两个 120 Hz 的物理步。只有独立创建且未传入父作用域的 `Arena` 才会自行推进事件时钟。

## 用一组函数定义出现、保持和结束

要判断「站在光里 0.4 秒，然后每半秒回复，离开后再给 0.1 秒宽限」，先选时钟，再提供本次采样的数据。可以在地图、敌人、菜单或自定义活动的作用域里使用同一套触发器。

```ts
import { TriggerSet, type GameScope } from 'project-ultra'

interface Sample {
  inside: boolean
  awake: boolean
  heal(points: number): void
  glow(on: boolean): void
}

export function light(scope: GameScope) {
  const rules = new TriggerSet<Sample>(scope, {
    id: 'station',
    rules: [{
      id: 'lamp',
      rise: 0.4,
      fall: 0.1,
      period: 0.5,
      test: frame => frame.inside && frame.awake,
      run(edge, frame) {
        if (edge.phase === 'pulse') frame.heal(2 * edge.count)
        else frame.glow(edge.phase === 'enter')
      }
    }]
  })
  return (frame: Sample, dt: number) => rules.step(frame, dt)
}
```

创建一次，之后在所选的逻辑时钟中调用返回的函数。这里 `dt`、延迟与周期用秒。房间编辑器使用毫秒。所有 `test` 先执行，再按声明顺序运行 `run`。判定函数应只读，回调必须同步。跨过多个节拍会合并成一次 `pulse`，`index` 是第一个脉冲序号，`count` 是总数。音效可只响一次，数值照总次数算。

在 `trigger:before` 中取消会跳过本次回调，保留已经确认的边沿。`trigger:after` 在回调正常结束后发出。用 `edge.group` 和目标规则编号区分同名条件。`rules.state(id)` 查看计时和进入次数。把 `snapshots: world.snapshots` 交给构造器可随当前房间保存和恢复计时。发光状态等游戏效果要由自己的组件保存，恢复不会重播一次进入。

[一幕剧场](MAKER.md)在这套机制上实现了区域、视线、同伴状态、镜头停稳、背包、按键等条件。带概率或只限一次的规则在进入时判定，再进入动作队列。用[插件](PLUGINS.md)可以只改一条命中的动作。

### 在两个采样点之间记住一声铃

一次输入、一次碰撞和一次剧情回调可能发生在不同的时钟上。`EventWindow` 只记每个条件最近一次发生的时间。下面允许任意两声不同的钟在三秒内重叠。用 `TriggerSet` 判定进入和离开，避免每步都重复执行开门。

```ts
import { EventWindow, TriggerSet, type GameScope } from 'project-ultra'

export function bells(scope: GameScope, ring: (open: boolean) => void) {
  const memory = new EventWindow([
    { id: 'left', topic: 'bell', target: 'west', duration: 3 },
    { id: 'right', topic: 'bell', target: 'east', duration: 3 },
  ])
  scope.on('user:bell', event => { memory.record('bell', event.target) })
  const rules = new TriggerSet<ReadonlyMap<string, number>>(scope, {
    id: 'bells',
    rules: [{
      id: 'bridge',
      test: step => step.has('left') && step.has('right'),
      run: edge => ring(edge.phase !== 'leave'),
    }],
  })
  return { memory, rules, step: (dt: number) => rules.step(memory.sample(dt), dt) }
}
```

在自己的逻辑步里调用返回的 `step(dt)`。`memory.sample(dt)` 会取得每个命中的编号及年龄，传给触发器。第一次读到时年龄为 0，之后按秒累加，达到时限立即失效。省略时限或填 0 表示只读一次。暂停期间不采样，时间也会暂停。未限定 `target` 的条件接受任何目标，传对象时按对象身份判断。

存档同时保存 `memory.save()` 和触发器状态。恢复前用相同编号建立订阅，`memory.restore(data)` 读到重复编号、未知编号或过期年龄会返回 `false`，不破坏当前状态。使用 `clear()` 能保留订阅并清空记忆。重复投递不会让队列膨胀。逐条保存的任务请用事件队列。

## 顺序、乱序、并行和竞速

这个例子等候一条回信，或让铃响六秒。等待结束时并行通知两个系统，再以带种子的随机顺序检查两条线。`race` 会释放未获胜分支注册的监听和计时器。`shuffle` 是随机次序的串行任务。需要每一项同时等待才用 `parallel`。

```ts
import { Flow, type GameScope } from 'project-ultra'

export function page(scope: GameScope) {
  const flow = new Flow(scope)
  const send = (name: string) => flow.act(s => {
    s.emit('user:line', name, 'exchange')
  })
  return flow.run(
    send('ring'),
    flow.race(flow.wait('user:answered'), flow.delay(6)),
    flow.parallel(send('lamp'), flow.series(flow.delay(0.2), send('receiver'))),
    flow.shuffle(send('check-west'), send('check-east')),
  )
}
```

自己写任务时，函数参数是 `(scope, next)`。完成时调用 `next()`，提前取消时释放作用域。任务结束后局部订阅也结束。跨越多个任务的效果挂在外层作用域。回调保持同步，异步加载图片、网络资源等请在宿主准备好以后再提交信号。逻辑用模拟秒数，声音的设备时钟与画面可能存在延迟。

## 跨房间、跨存档和战斗重试

```ts
import { watch, type Plugin } from 'project-ultra'

export const delivery: Plugin = {
  id: 'post/delivery', api: 1,
  setup(api) {
    api.on('user:post', () => {
      api.game.timers.set({
        id: 'post/delivery/letter', event: 'user:deliver', after: 12, target: 'pier',
      })
    })
    api.on('user:deliver', () => {
      api.game.world.place({
        room: 'pier', id: 'letter', prefab: 'delivery', x: 454, y: 291,
      })
    }, { target: 'pier' })
    api.forRooms(({ room, world }, scope) => {
      if (room.id !== 'pier') return
      watch(world, { id: 'read-letter', from: '$hero', to: 'letter', radius: 48 }, scope)
      scope.on('sense:enter', ({ data }) => {
        if (data.sensor === 'read-letter') api.memory.set('seen', true)
      })
    })
  },
}
```

例子使用示例工程里名为 `delivery` 的模板，先触发 `user:post`。在自己的工程中，需要注册对应的 `Project.prefabs` 并给地图画笔加上物件外观。`watch` 的两端可以是对象 ID 或谓词，可检查方向、墙体和距离。设置 `repeat` 才会定期发出 `sense:stay`。参看[邮差发现战后物件](../src/example/relay/connections.ts)。

| 生存期 | 使用的接口 | 重新读档时的行为 |
| --- | --- | --- |
| 当前房间或战斗 | `scope.after`、`Flow`、`present`、绘图包装 | 旧作用域销毁，函数和闭包不序列化。按需要在新的作用域内重建 |
| 距某件事还有几秒 | `game.timers.set` | 保存剩余模拟秒数和纯数据，重新注册同名监听即可。相同 id 替换，`cancel` 可取消 |
| 一名敌人的当前尝试 | `agent.memory` | 跟随敌人实例，不作为剧情存档 |
| 整场战斗的待提交变化 | `battle.memory.space(id)` | 胜利提交，逃离取决于 `keepMemory`，败北重试回到尝试前。独立测试使用自己的游戏实例 |
| 长期数据 | `game.memory.space(id)`、`api.memory` | 保存副本。`api.memory` 在剧情战斗时指向当前草稿，独立试战请显式使用 `battle.memory` |
| 已变化的地图对象 | `world.place`、`remove`、`resetObject` | 保存模板键、实例数据与坐标或移除标记。读档再由模板恢复行为 |

只保存有限数值、字符串、布尔、空值、数组和普通数据对象。拿到副本后需用 `set` 写回。不可逆的地图改动请等剧情结果确定后再做。直接修改外部对象、写入浏览器存储或发送网络请求不会被战斗重试撤销。改模板键时提供存档迁移，并测试旧版本存档。

## 条件持续多久，效果就持续多久

「敌人至少还有两名时，对手会拦截菜单」可以拆成两件事。条件成立期间，挂上临时行为。条件不再成立，回收它的计时器、绘图包装、菜单修改和监听。`bindWhen` 处理一个布尔条件，`bindQuery` 处理一组带标识的成员。这叫**响应式编程**。这里由作者明确列出哪些事件要求重算，隐藏的每帧轮询不会自动发生。

```ts
import { bindWhen, type Plugin } from 'project-ultra'

export const lookouts: Plugin = {
  id: 'sample/lookouts', api: 1,
  setup(api) {
    api.forBattles((battle, stage) => {
      bindWhen(stage, {
        name: 'two-lookouts',
        on: ['enemy:enter', 'enemy:leave'],
        when: () => battle.combat.agents.filter(a => a.active).length >= 2,
      }, pair => {
        pair.on('menu:open', e => {
          if (e.data.battle !== battle) return
          pair.emit('user:alarm', e.target, 'lookouts')
        })
      })
    })
  }
}
```

上面的信号可由另一个插件接手。也可以直接在 `pair` 上注册 `battle.commands.patch`，改变出现的选项。效果每次进入条件只装一次。要支持三人各自结对、独立计时，可把一段关系本身当作成员。

```ts
import { bindQuery, type GameScope } from 'project-ultra'

export function connect(stage: GameScope, roster: () => string[]) {
  return bindQuery(stage, {
    name: 'links',
    on: ['user:roster'],
    select() {
      const ids = [...new Set(roster())].sort()
      return ids.flatMap((a, i) => ids.slice(i + 1).map(b => ({ a, b })))
    },
    key: p => JSON.stringify([p.a, p.b]),
  }, (pair, effect) => {
    effect.every(2, () => {
      effect.emit('user:exchange', pair.current, pair.key)
    })
  })
}
```

调用 `connect(scope, readLiveIds)` 后，每次名单变化就发一次 `scope.emit('user:roster', null)`。也可以对返回的控制器调用 `refresh()`。如果 A、B、C 三人只剩 A 和 C，A 与 C 的时钟仍按原来的节奏走。配对示例枚举所有两人组合，适合小队。大场景可在 `select` 中自行做邻域查询，只产出附近的成员。

| 约定 | 行为 |
| --- | --- |
| 相同键返回新对象 | 下次读取 `pair.current` 得到新值。把它提前解构会只保留当时的数据 |
| 一个键离开又进入 | 先释放旧作用域，再以新时钟和空的局部状态开始。跨次保留的数据用 `memory` |
| 一次出现两个相同的键 | 拒绝该次快照，保留现有成员。`select` 和 `key` 必须同步、只读 |
| 安装期异常 | 首次调用整体回滚。运行中新增成员失败只隔离该键，离开后再次进入才重试 |
| 效果自己也触发刷新 | 当前批次处理完再重算。连续 64 批仍未稳定会释放这条查询并写入诊断 |
| 结束 | `dispose()` 回收整组。也可以交给父房间、战斗或插件自动回收。`size` 只统计生效中的成员 |

这些规则描述逻辑模拟中的可见成员。要让条件跨读档保持，就保存条件依赖的数据，进入房间或战斗时重新安装规则。不要把监听器、计时器回调或对象引用写进存档。

将订阅绑定到当前的行为分支，可以在角色转身、退场或读档时自动清理。[脚本、状态和决策](BEHAVIOUR.md) 提供可编译的完整示例。

## 找到扩展位置

| 环节 | 常用事件 | 类型与细节 |
| --- | --- | --- |
| 生命周期与资源 | `game:start`、`game:restore`、`simulation:step`、`memory:change`、`locale:change`、`plugin:load` | [通用事件](../src/engine/events/game-events.ts) |
| 地图、交互、对白和演出 | `room:before/leave/enter`、`world:input/drive/motion`、`npc:before/interact/signal`、`dialogue:line/before/commit/end`、`script:before/after`、`scene:start/end`、`object:change` | [地图事件](../src/engine/world/events.ts) |
| 购物、装备、背包 | `campaign:before/after`、`shop:open/close`、`panel:open/focus/before/after/close` | [资源结算](../src/engine/transactions.ts) · [自定义页面](../src/engine/panels.ts) |
| 命令与行动 | `menu:before/open/after/back`、`plan:before/after`、`action:result/change/cue/reject`、`battle:beforeExit/exit/result/closed` | [战斗事件](../src/engine/encounter/events.ts) |
| 个体与协作 | `enemy:enter/phase/select/intent/leave`、`team:intents/ready`、`wave:start/contact/end`、`battle:damage/hurt` | [选择与合成](../src/engine/encounter/strategy.ts) |
| 弹幕与灵魂 | `arena:create/step/reshape/mode/volley/dispose`、`bullet:before/spawn/tick/overlap/contact/remove` | [战场事件](../src/engine/arena/events.ts) |
| 互动与粒子 | `activity:before/enter/input/leave`、`particle:before/born/tick/end` | [临时活动](../src/engine/events/activity.ts) · [粒子](../src/engine/particles.ts) |

表中 `room:before/leave/enter` 表示三个独立的事件名，分别为 `room:before`、`room:leave` 和 `room:enter`。查看每个事件的载荷、目标和调用处，确认它是否支持取消。希望改变引擎尚未暴露的内部步骤时，可以在自己的模块使用 `Topic` 或扩展宿主。没有对每次属性赋值进行反射拦截。

## 战斗与地图如何交接

在 `battle:result` 中读取当前战斗并写入将要提交的草稿。`battle:closed` 在剧情资源已处理、旧战斗释放、地图对白恢复以后通知游戏级监听器。后者适合调用 `game.world.interact(id)`，有对白尚未结束时先等 `dialogue:end`。同一个实例的逻辑步不能嵌套，递归推进会产生 `reentry` 诊断。不同游戏的时钟仍可独立运行。[回归测试](../tests/reentry.test.mjs)

## 第一次给自定义动作加拦截

试想码头上有一台能寄出包裹的机器。物件脚本负责「打算寄出」，其他模块能临时关闭窗口、改写目的地，或者只在寄出成功后播放动画。动作的名字和数据都由作者定义。

```ts
import { Topic, type GameScope, type Plugin } from 'project-ultra'

interface Parcel { item: string, to: string }
export const posting = new Topic<Parcel>('mail:posting')
export const sent = new Topic<Readonly<Parcel>>('mail:sent')

export function post(scope: GameScope, item: string, to: string) {
  return scope.request(posting, { item, to }, draft => {
    scope.emit(sent, { ...draft }, draft.to)
    return draft.to
  }, item)
}

export const nightShift: Plugin = {
  id: 'post/night', api: 1,
  setup(api) {
    api.on(posting, event => {
      if (api.game.world.has('closed')) return event.cancel('closed')
      if (event.data.to === 'hall') event.data.to = 'locker'
    })
    api.on(sent, ({ data }) => {
      api.memory.set('last', { ...data })
    })
  },
}
```

把 `nightShift` 加入 `Project.plugins`，在互动回调调用 `post(world.scene, 'letter', 'hall')`。正常返回 `locker`。关门后返回 `undefined`，不写新记录。使用同一份 `Topic` 实例才能收到通知。独立加载的单文件插件可以约定 `user:` 通道传递数据，在接收方检验格式。

`scope.request` 先派发请求。监听器取消、插件卸载或作用域结束时跳过默认动作。放行时用最后的参数同步提交，并将动作内派发的事件连到请求编号。默认动作抛出的异常会传回调用者，已写入外部的内容不会自动撤回。需要原子提交时，先在副本里准备修改并校验，再一次性写入。只需通知某个事实时用 `emit`。

## 从工作台抓一次真实按键

1. 在工作台按 F3 打开「事件索引」，输入「父命令」。选中 `menu:open`，可以查看触发对象、参数类型和声明行号。点「跟踪此事件」。
2. 点「导出计数插件」，在「本地插件」中加载刚生成的 `counter-menu-open.mjs`。只有这个事件名被写进文件，搜索文字和游戏数据保留在本地。
3. 关闭面板，在战斗中按 Z 打开攻击目标。屏幕上方短暂显示 `menu:open  1`。返回后重复操作会递增。只重绘界面不会重复计数。
4. 再按 F3，在「事件与错误诊断」中选择这条记录。触发链会列出 `menu:before → menu:open`。清空筛选，查看相邻的 `battle:stage` 和 `menu:after`。点「查看所选事件的说明」可以回到定义。
5. 卸载插件会同时撤销监听和画笔。计数按游戏实例分开，随插件重载清零。此示例只观察安装之后的事件，已经过去的 `game:start` 不会补发。

| 查询与导出 | 实际打开攻击目标 |
| --- | --- |
| ![事件说明、参数、过滤与导出](images/signal.png) | ![画面上方的计数来自一次真实的打开操作](images/counter.png) |

[全部事件](SIGNALS.md)里标记「直订」的信号需要显式订阅。大量弹体建议用 `arena:step` 做批量更新。精确检查一颗子弹时，再给 `bullet:tick` 添加限定目标的监听器。高频记录会很快覆盖较早的触发链。切换跟踪范围将开启新一轮记录。

## 在正确的实例上查事件

播放器的剧情、地图试跑、独立试战和普通练习是四种不同的宿主。扩展会在每个宿主独立安装。工具只想看试战时，用 `player.extensions.forRole('trial', (game, scope) => …)`，重开战斗也会重新绑定。`forStory` 等价于只选 `story`。对话、信号、商店或存档监听不应因为调试而跑到另一个宿主。独立录制的 `WaveRun` 保持自己的输入和随机流，观察这一段请绑定 `run.arena.scope`。

## 追一次因果链

工作台按 F3，打开事件记录，先启用跟踪，再重现问题。按事件名、目标或扩展名筛选，导出 JSON。根据 `parent` 回查最初输入，`origin` 标明可追踪的来源。先看最早的报错与重复次数，再查后续缺失的动作。默认关闭高频采样，定位单弹时再打开。自制宿主可调用 `game.diagnostics.trace(512)` 开始记录，传入 0 停止。

检查用的测试包括[递归、重入与时序](../tests/events.test.mjs)、[对象持久化](../tests/objects.test.mjs)、[玩家输入接管](../tests/activity.test.mjs)和[录像接手](../tests/custom-soul.test.mjs)。
