# 脚本、状态和决策

假设两位守夜人一起巡逻。其中一人听见水声，要先朝岸边走，随后观察两秒。如果这时同伴呼救，他马上放弃观察。如何接入游戏取决于你关心的时间范围。

| 需要记住的事 | 适合的接口 |
| --- | --- |
| 一个动作要不要发生 | [事件请求和条件](EVENTS.md) |
| 先响铃，再同时转身和开门 | `Flow` 的串行、并行、竞速和分支 |
| 角色在什么状态，谁能打断它 | `StateMachine` |
| 这一刻实际往哪里走 | [npc:drive 与 npc:motion](WORLD.md#临时接管-npc) |
| 换房后还留下什么东西 | [地图物件、格子、剧情变量](WORLD.md) |

## 按需求选择行动

用 `UtilityAI` 分别计算候选的分数。以下规则可以交给任何一个移动角色，每个角色拥有自己的选择、保持时间和冷却。用特定对象的作用域安装，以便在移除对象时自动解绑。

```ts
import { UtilityAI, type ObjectLife } from 'project-ultra'

interface Senses {
  distance: number
  storm: boolean
}

export function attachScout(life: ObjectLife) {
  const { scope, world } = life
  const brain = new UtilityAI<Senses>(scope, {
    id: 'scout/' + life.id,
    snapshots: world.snapshots,
    margin: 8,
    actions: {
      guard: { score: 40 },
      greet: {
        score: s => s.storm ? false : 120 - s.distance / 2,
        hold: 0.6,
        cooldown: 1.5,
      },
      shelter: { score: s => s.storm ? 150 : false },
    },
  })
  scope.on('npc:drive', ({data}) => {
    const { x, y } = data.actor
    const action = brain.decide({
      distance: Math.hypot(world.hero.x - x, world.hero.y - y),
      storm: world.has('storm'),
    }, data.dt)
    if (action === 'greet') data.order = { facing: x < world.hero.x ? 'right' : 'left' }
    if (action === 'shelter') data.order = { goal: { x: 460, y: 330 }, speed: 120 }
  }, { target: life.id })
  return brain
}
```

`decide(input, dt)` 中 `dt` 是距上次决策经过的时间。地图可以用秒，回合制可每回合传 1。`hold` 是最短持续时间，候选返回 `false` 会立即失效，允许紧急中断。`cooldown` 从离开动作开始，`margin` 用于防止相近分数来回切换。相同分数优先当前动作，其次按声明顺序。没有可用项时返回 `undefined`。

读取 `brain.scores` 可以区分正常、冷却、排除和评分错误。临时效果可用 `brain.scoring.patch` 叠加评分。在 `ai:before` 改选可用动作或取消切换，用 `ai:change` 监听真正改变的结果。评分函数只读取信息，副作用留给提交后的事件，动画就不会在每次评估时反复从第一帧开始。

## 把每段行为绑定到状态

给地图里的移动角色加上 `tags: ['watch']` 和 `patrol: {}`。站岗时往返两个动作。任何一个站岗动作都能响应火警，离岗时撤销站岗期间创建的所有监听。

```ts
import { StateMachine, type Plugin } from 'project-ultra'

type Duty = 'shift' | 'walk' | 'look' | 'alarm'

export const watch: Plugin = {
  id: 'harbour/watch', api: 1,
  setup(api) {
    api.forObjects(life => {
      if (!life.definition.tags?.includes('watch')) return
      const { world, id, scope } = life
      const channel = { target: id }
      const machine = new StateMachine<Duty>(scope, {
        id: 'duty/' + id,
        initial: 'shift',
        snapshots: world.snapshots,
        states: {
          shift: { initial: 'walk', rules: [{ on: 'fire', to: 'alarm' }] },
          walk: {
            parent: 'shift',
            bind(f) {
              f.scope.on('npc:drive', e => {
                e.data.order = { goal: { x: 280, y: 240 } }
              }, channel)
              f.scope.on('npc:motion', e => {
                if (e.data.result === 'arrived') f.machine.send('arrived')
              }, channel)
            },
            rules: [{ on: 'arrived', to: 'look' }],
          },
          look: {
            parent: 'shift',
            bind(f) {
              f.scope.on('npc:drive', e => {
                e.data.order = { facing: 'right' }
              }, channel)
            },
            rules: [{ after: 2, to: 'walk' }],
          },
          alarm: {
            enter({ memory }) { memory.set('heard', true) },
            bind(f) {
              f.scope.on('npc:drive', e => {
                e.data.order = { goal: world.hero, speed: 125, running: true }
              }, channel)
            },
            rules: [{ on: 'clear', to: 'shift' }],
          },
        },
      })
      scope.on('npc:drive', e => machine.step(e.data.dt), { target: id, priority: 50 })
      scope.on('user:fire', () => machine.send('fire'))
      scope.on('user:clear', () => machine.send('clear'))
    })
  },
}
```

`send(name, payload)` 从最深节点开始查找第一个匹配的规则。`rules` 按声明顺序选择，`when(context, payload)` 可读取邻居、血量、动作历史或玩家行为。层次结构让多个子状态共用中断条件。若需要多件事情同时运行，给身体、台词或关卡流程分别创建机器，用事件互相通知。

### 时钟与中断

- `step(dt)` 以秒推进。可改为传入 `phases: ['world']` 使用场景时钟。二者选一种，避免重复推进。`after` 按当前节点自己的时间计算。一步内跨过多个时限仍会保留余量。
- 状态切换前可以在 `state:before` 取消或改写 `to`。离开的分支从内向外执行 `exit` 并释放作用域。随后由外向内执行 `bind`、`enter`，最后通知 `state:change`。共同祖先的时间和订阅持续有效。
- `go('alarm')` 直接切换。`go('shift', undefined, true)` 从父节点重新入场。回调中的二次请求在本次切换完成后按顺序处理。事件总线派发时新增的监听从下一次派发开始生效。
- 不指定 `on` 的条件在每一步检查。无延迟的连续切换会在同一时刻求值至稳定。超过 128 次的连锁和失效的回调会留在诊断中，避免无条件循环锁住页面。

### 保存与恢复

`memory` 是每台机器独享的可存档数据，适合记录上一次目标或是否听过警报。指定 `snapshots` 会把当前状态路径、各层计时与本机记忆写入房间快照。键名默认是 `state/` 加机器 ID，接入多个插件时可给出 `snapshotKey`。也可以手工调用 `save()`、`restore(data)`。

读档重建期间只调用 `bind(context, true)` 绑定持续行为。一次性奖励、登场音效等放在 `enter`。需要跨房间保留的长期结果写入剧情进度或插件记忆。运行中的 JavaScript 闭包不会进入存档。

## 关键姿势、命中帧和动画中断

离散图集帧用 `Animator`。连续数值姿势用 `PoseTrack`。角色的手、脸、武器或一段镜头可以各用一条轨道。在动作切换时指定过渡时长，系统从当前混合结果继续，不会先弹回待机帧。

```ts
import { PoseTrack, type ObjectLife } from 'project-ultra'

export function attachArm(life: ObjectLife) {
  const id = 'arm/' + life.id
  const arm = new PoseTrack<'angle' | 'reach'>(life.scope, {
    id,
    initial: 'rest',
    phases: ['world'],
    snapshots: life.world.snapshots,
    angles: ['angle'],
    clips: {
      rest: { frames: [{ value: { angle: 0, reach: 4 }, duration: 1 }] },
      hit: { frames: [
        { value: { angle: -1, reach: 2 }, duration: 0.18, ease: 'in' },
        { value: { angle: 0.8, reach: 15 }, duration: 0.06, cue: 'contact', ease: 'hold' },
        { value: { angle: 0.6, reach: 12 }, duration: 0.22, ease: 'smooth' },
      ], next: 'rest' },
    },
  })
  life.scope.on('animation:cue', ({ data }) => {
    if (data.cue === 'contact') {
      life.scope.emit('user:impact', { x: life.npc.x, reach: arm.pose.reach }, life.id)
    }
  }, { target: id })
  life.scope.on('user:swing', () => {
    arm.play('hit', { duration: 0.1, restart: true })
  }, { target: life.id })
  return arm
}
```

- 画笔只读取 `arm.pose`。各片段使用同一组通道，角度单位为弧度。`effects.patch` 适合受击抖动或呼吸叠加，移除后不改变底层姿势。
- `animation:before` 可改写主动切换。`animation:play` 通知播放和自动衔接。`animation:cue` 在实际到达关键帧时触发。此时调用 `play` 可中断旧动作，剩余时间继续播放新动作。终帧保持时只发一次 `animation:end`。
- `speed` 可以变速或暂停。省略 `phases` 时手工调用 `step(dt)`。存档恢复帧内位置与混合进度，已消费的标记不会重放。
