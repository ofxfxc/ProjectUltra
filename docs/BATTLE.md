# 从敌人到一场完整的战斗

在工作台选「节拍长」，用 F3 把速度调低。先选一次全员防御，再观察发言、战斗框展开、灵魂操作和下一轮的菜单。换成「票钳仔」双敌战，可以看到每个敌人独立作出的选择。相关代码在 [strategies.ts](../src/example/strategies.ts) 和 [inspection.ts](../src/example/railway/inspection.ts)。

## 先做一个敌人

把下面的 `beacon` 注册到 `project.encounters`，再给地图选项加上 `encounter: 'beacon'`。本例故意只用一个阶段门槛，方便在两回合内看到首领改变出招。队员可以用「回信」累积饶恕，也可以把攻击打在光带中心。下列示例使用中文常量，发布多语言作品时请替换为[词典键](I18N.md)。

```ts
import { continuousGraze, sequence, spread, type EncounterSpec, type WaveFactory } from 'project-ultra'

const flash: WaveFactory = (round) => ({
  box: { left: 238, right: 530, top: 42, bottom: 224 },
  radius: 4,
  duration: 5.8,
  seed: 86 + round,
  grazeRules: continuousGraze,
  pattern: sequence(
    {
      at: 0.3,
      interval: 1.1,
      repeat: 4,
      fire(a, i) {
        spread(a, {
          x: i % 2 ? 245 : 523,
          y: 132,
          aim: { x: a.x, y: a.y },
          count: 7,
          speed: 99,
          arc: Math.PI / 2,
          gaps: [3],
          shot: { radius: 5, damage: 7, turn: i % 2 ? 0.08 : -0.08 },
        })
      },
    },
    { at: 2, fire: (a) => a.reshape({ left: 265, right: 503, rotation: 0.18 }, 0.8) },
    { at: 3.6, fire: (a) => a.reshape({ left: 238, right: 530, rotation: 0 }, 0.7) },
  ),
})

export const beacon: EncounterSpec = {
  enemies: [
    {
      name: '灯塔守信人',
      hp: 220,
      defense: 2,
      gates: [{ hp: 110, mercy: 50 }],
      acts: [
        { name: '回信', mercy: 50 },
        { name: '道晚安', mercy: 20, perform: () => ({ fatigue: 55 }) },
      ],
      react: ({ quality, plan }) =>
        plan.command.kind === 'attack' && quality < 0.45
          ? { dodge: true, message: '信封从剑下溜走了。' }
          : undefined,
    },
  ],
  waves: [flash],
  waveNames: ['回光'],
  rules: { transition: { enter: 0.5, exit: 0.28 }, attackTP: true },
  strategy: ({ enemy, previous }) => ({
    wave: 0,
    target: enemy.stage === 0 ? 'rotate' : 'strongest',
    lines: [{ text: previous?.counts.graze ? '你读懂闪光了！' : '别站在光束上。', voice: 4 }],
    respond: (_, contacts) => ({ fatigue: Math.min(25, contacts.graze * 2) }),
  }),
  menu: ({ time, stage, combat }) => {
    if (!combat.enemies[0].stage || stage !== 'command') return {}
    const cycle = time / 5
    return {
      order: ['act', 'spare'],
      hint: '注意横穿菜单的光点。',
      hazards: [
        {
          id: 'light-' + Math.floor(cycle),
          x: 780 * (cycle % 1),
          y: 317,
          warning: cycle % 1 < 0.12,
          radius: 9,
          damage: 2,
        },
      ],
    }
  },
}
```

[战斗布景](BACKDROP.md)演示怎样让背景跟随选敌、离场和剧情开关切换。

## 分清三层时钟

| 层       | 所有者                                  | 扩展点                                                                                                   |
| -------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 回合结算 | [Combat](../src/engine/combat.ts)       | `plan`、`undo`、`resolve` 管指令和资源。状态、阶段、伤害及行动结果都在这一层                             |
| 交互流程 | [Encounter](../src/engine/encounter.ts) | `command`、`target`、`detail`、`timing`、`log`、`speech`、`wave`、`won`、`lost`。只给当前阶段传输入      |
| 实时弹幕 | [Arena](../src/engine/arena.ts)         | 120 Hz 固定步，时间用秒，距离用逻辑像素，角度用弧度。`Arena.update` 接收模拟时间、按住的键和可选指针坐标 |

默认播放器每秒推进 60 个逻辑帧。自定义宿主每帧调用一次 `Game.step` 即可让剧情中的战斗前进。只测试战斗时可以创建独立的 `game.encounter(id)` 再驱动它。不要同时手动推进它内部的 `Arena`，否则一帧会算两次。框的展开和收回隔离了有效判定时间。

## 指令与状态

[队伍与魔法](CREW.md)演示如何把独立的技能表、擦弹加成和合作行动接入创作器与 TypeScript 工程。

- **合作行动**　`by` 限定发起人，`helpers: ['miru']` 预留指定队友，`helpers: 'all'` 需要全队存活且空闲。`perform` 读当前角色、目标和上下文，返回饶恕、疲劳、状态或消息。副作用应交给结果结算，避免撤销时意外改写存档。
- **资源预留**　默认防御提供 16 TP，后选的队员可以使用同一轮的防御和道具收益。`immediateTP: false` 可关闭预支。`availableTP`、`availableItem`、`preview` 和 `canPlan` 供自定义界面使用。取消会恢复之前的预留。`timing.spacing` 控制多人攻击条的间距，零间距允许同时判定。
- **受击与离场**　`react` 能闪避或改变威力。`playback` 按实际出手顺序提供受击、格挡、数值和退场姿态。`freeze` 需要致命一击。安抚技能 `pacify` 需要目标疲倦。敌人可以按血量或疲劳进入疲倦。
- **阶段**　每个 `gate` 限制当前生命下限与饶恕上限。达到任一门槛并满足 `rounds` 后，在这一波结束时最多前进一段。门槛解除前不会进入疲倦。`enemy.stage` 和 `stageTurns` 从 0 开始。
- **状态**　同一 `id` 的状态会刷新。`turns` 按敌方回合计数，`shield` 抵消伤害，`regen` 正数回复、负数持续扣血，`harmful` 允许净化。`downTurns` 大于零时倒地成员可在若干轮后重新起身。

### 在选敌和 TP 变化时触发演出

`targetReadout(battle)` 给出当前的行动、选令者、目标阵营、原始索引、实例 ID、HP、饶恕和疲惫。传入第二个参数 `battle.options[i]` 可以读取另一行。`menu:target` 在首次打开、换人、读数改变和退出时发出，离开时 `current` 为空，事件目标为刚离开的 ID。同名敌人可以独立响应。要拦截打开和确认，用 `menu:open` 与 `menu:before`。

`tensionReadout(battle)` 分开提供已结算量 `total`、逐条扣费和封顶后的可用量 `available`、当前光标预览 `cost` 和黑暗状态 `darkness`。`battle:tp` 报告初值和后续变化。判断某个数值是否跨过门槛时，比较前后值，防止预览变化重复触发。这里在第一次选中指定敌人时播放一次提示，在预算跨过 50 时通知其他组件。

```ts
import type { Encounter } from 'project-ultra'

export function react(b: Encounter) {
  const scope = b.scope
  scope.on('menu:target', ({ data: { current, previous } }) => {
    if (current?.side !== 'enemy' || current.id !== 'west') return
    if (previous?.side !== current.side || previous.id !== current.id)
      scope.emit('user:notice', { action: current.action }, current.id)
  })
  scope.on('battle:tp', ({ data: { current, previous } }) => {
    if (previous && previous.available < 50 && current.available >= 50)
      scope.emit('user:charged', { actor: b.combat.actor }, b.id)
  })
}
```

在 `battle:start` 或更早安装监听就能收到初始读数。晚安装可直接读取快照。逻辑读数跟随操作与模拟步提交。绘制和查询没有事件副作用。逐条演出中，画面可滞后于实际结算。[选敌与预算测试](../tests/readout.test.mjs)

### 选中目标后再看一页

在一幕剧场中打开「结算、TP 与分页」，启用「选目标时按 C 查看详情」。[裁缝战](STITCH.md)和[列车检票战](ONE_STOP.md)已启用。目标页按 C，或点「查看」。多页时用方向键或 Z 翻页。C、X 或点返回退出。查看不会提交选择、消耗 TP 或把帮手占住。

![详情页同时展示行动影响、总 TP 与封住饶恕的状态](images/stitch-detail.png)

`Encounter.inspect()` 发出 `menu:inspect`。在目标阶段，`targetGuide` 的监听器以 -100 优先级打开临时活动，普通监听器有机会先取消请求或接管显示。返回的函数能撤销该安装。若已有自己的输入界面，调用 `openTargetGuide` 只开启一次。手动画布要先画 `drawBattle` 再画 `drawActivity`。

```ts
import type { Encounter } from 'project-ultra'
import { targetGuide } from 'project-ultra/player'

export function nightGuide(battle: Encounter) {
  return targetGuide(battle, {
    size: 19,
    lineHeight: 38,
    describe(_view, card) {
      if (!card.rows.some(r => r.id.startsWith('lock/'))) return card
      return {
        ...card,
        rows: [...card.rows, {
          id: 'advice', label: '提示', value: '先设法解开封锁。', color: '#ffe27a',
        }],
      }
    },
  })
}
```

- **按最终画面给数据。** 详情从已完成排版和主题处理的目标行取得可见仪表、状态与预测。换过标签或隐藏读数后，默认详情沿用公开结果。`describe` 可以增删条目。需要保留谜题时，避免从底层属性重新读出隐藏数值。
- **试算有前提。** 斜线和「行动后」是预估。目标反应、打击时机和执行时的条件可能改变结果。`tpEstimate` 可缺省。不要为了绘制调用实际行动。
- **按组件替换。** `button: false` 只留按键。`plan` 接管按字形排版、页数和按钮命中区。`layers.guide` 可以包装或替换绘制。换语言会重新排版，目标变化或战斗结束时释放活动。见[实现](../src/player/guide/inspect.ts)和[回归测试](../tests/inspect.test.mjs)。

### 让地图条件改变行动，行动再影响敌人

行动的 `when` 与 `perform` 可以从上下文读取敌人的记忆。`ctx.readMemory?.('heard')` 默认读本次目标。第二个参数指定敌人的实例下标。条件判定和执行拿到的都是副本。下例里由安装在该场战斗的规则负责向目标的记忆写入 `heard`，不必改变行动本身。

```ts
import type { Act } from 'project-ultra'

const whisper: Act = {
  id: 'answer', name: '接下半句', mercy: 48,
  when: (_actor, _enemy, ctx) => ctx.readMemory?.('heard') === true,
  lockedHint: '还没有听过开头。',
}
```

一幕剧场用行动的条件读取剧情开关。人物状态、队友、可用 TP 和开关各自检查。选择后如果条件已变化，结算重新判定。只靠移动光标、撤销或跳过失效行动都不会发送成功消息。将「拉住线头」连到 H 的例子里，敌人能用同一轮刚执行的结果选择弹幕。胜利后再把变化送回剧情。见[行动解析](../src/maker/project/acts.ts)、[条件测试](../tests/act-flag.test.mjs)和[裁缝战的来回传递](../tests/stitch.test.mjs)。

### 避免伤害数字盖住敌人名字

![伤害数字落到左侧，右侧保留名字、生命和饶恕读数](images/duet-hit.png)

`layers.number` 在斩击和光效之后绘制。它从结算动画里的相邻 HP 值计算变化量，给同批次的其他读数、立绘与姓名留位置。`from` 和 `value` 保留实际数值，`message` 可单独换成另一种写法。要改变真实伤害请在行动层处理。

```ts
import type { Encounter } from 'project-ultra'
import { layers, paintHealthNumber } from 'project-ultra/player'

export function stageNumbers(battle: Encounter) {
  const life = battle.scope.fork()
  layers.number.wrap(life, (v, next) => {
    if (v.side !== 'enemy' || v.amount >= 0) return next()
    const color = v.amount <= -20 ? '#ffe777' : '#ffd1cb'
    paintHealthNumber({ ...v, color, y: v.y - 3 })
  })
  return () => life.dispose()
}
```

### 让队友先行动，再尝试饶恕

`BattleRules.defer` 按批次延迟结算。未列出的种类最先执行，随后从第一组依次处理。同一批按选令顺序。`pacify` 单独出现时从普通魔法中分出来。`combat.plans` 是玩家输入顺序，`combat.sequence` 是结算顺序。撤销退回最后一个输入。需要 TP 的指令在计划时就按实际结算次序检查预算。[顺序和回退测试](../tests/sequence.test.mjs)

```ts
import type { BattleRules, Enemy } from 'project-ultra'

export const timing: BattleRules = {
  defer: [['spare', 'pacify'], ['attack']],
  immediateTP: true,
  defendTP: 16,
}

export const usher: Enemy = {
  id: 'usher',
  name: '引座员',
  hp: 80,
  tiredAt: 0.4,
  spareGain: 10,
  acts: [{ name: '帮忙带路', mercy: 60 }],
}
```

没配置 `spareGain` 的老项目保持原来的失败结果。设了数值后，每次过早饶恕都会尝试增加相应的百分比，仍受阶段门槛限制。到达 100% 后等下一次饶恕。需要依据当事人或关系作答时，添加 `Enemy.onRefuse`，它使用行动回调的参数和返回值。[拒绝与反应测试](../tests/appeal.test.mjs)

### 给一名队员换生命条

![低血量只给当前值染色，双角色独立显示护盾与状态](images/party-card.png)

`Skin.cards` 是底稿，`styles.card` 可按实例、状态和当前阶段修改。`layers.card` 可换整张，`layers.life` 只换数字和血条。`pose` 来自该帧的演出，`trail` 对应伤害拖尾，`shield` 是该帧所有护盾之和。用下面的代码让一名队员在防御时改变读数，并标出护盾刚好能吸收多少伤害。

```ts
import type { Encounter } from 'project-ultra'
import { layers, styles } from 'project-ultra/player'

export function guardMeter(b: Encounter, id: string) {
  styles.card.patch(b.scope, (s, v) => {
    if (v.battle !== b || v.unit !== id || !v.pose.defending) return s
    return { ...s, numbers: 'percent', segments: 8, fill: '#56adaf' }
  })
  layers.life.wrap(b.scope, (v, paint) => {
    paint()
    if (v.battle !== b || v.unit !== id || !v.shield) return
    const { c, bar, shield, maxHp } = v
    const end = Math.min(bar.w - 2, Math.round(bar.w * shield / maxHp))
    c.fillStyle = '#fffff2'
    c.fillRect(bar.x + end, bar.y - 2, 2, bar.h + 2)
  })
}
```

`partyCards` 按上场顺序分页，`partyCardLayout` 计算头像、标题、数字与血条各自的占位。窄卡始终保留生命行。默认四人队仍显示各自头像。设 `portrait: 'always'` 会为五到六人队的窄卡保留头像，设 `'hidden'` 则把空间交给姓名与生命值。`lifeText` 对长数值先缩字号，再只显示当前值，最后用百分比表示。`paintPartyCard` 和 `paintPartyLife` 可以在自绘中复用。画笔只读事件结果，要改变规则请用逻辑事件。参见[面板布局测试](../tests/party-card.test.mjs)。

### 调整侧边 TP 条

明亮的战斗背景容易遮住数字。将 `Skin.gauge.labelBack` 设为 `'#080611'`，`labelOpacity` 设为 `90`，读数区域就有一层深色底。强度范围为 0 至 100，默认 0。横置后自动改用横排读数的占位，隐藏侧标时不绘制。创作页的「外观 → TP」和逐招外观也能修改这两项。

可在 `Skin.gauge` 放一个 `TensionStyle`。`x` 和 `y` 定位槽，`flow` 选择填充方向，默认 `up`，也可以设为 `down`、`right` 或 `left`。`width` 是厚度，`height` 是长度。把竖条改成横条时，数值和标题仍然正立。竖条的侧标预留 36 像素，横条的侧标至少留 88 像素。靠近画面边缘时，读数会自动移到有空位的一侧。`enter: 0` 立即出现。`dark`、`fill`、`full`、`cost`、`shortfall` 和 `reserved` 分别设置暗战、正常、满值、消耗预览、不足与预留的颜色。`meterOnly` 可隐藏数字。也可以在对局中替换。

```ts
import type { Encounter } from 'project-ultra'
import { styles, layers, paintTension } from 'project-ultra/player'

export function meter(b: Encounter) {
  const life = b.scope.fork()
  styles.gauge.patch(life, (s, { readout }) => ({
    ...s,
    title: readout.cost > readout.available ? '!' : 'TP',
    full: '#afffee',
  }))
  layers.gauge.wrap(life, (v, next) => {
    if (v.battle.stage === 'wave') {
      paintTension({ ...v, style: { ...v.style, meterOnly: true, x: 10 } })
    } else next()
  })
  return () => life.dispose()
}
```

`v.amount` 按日志回放，`v.front` 和 `v.trail` 是快慢两条动画进度。可直接用这三个数画自己的能量装置。存档和实际扣费只看战斗模型。

![向右充能的 TP 槽](images/tp-right.png)

下面把一个阈值记号放在 40 TP 处，并在本回合即将消耗的区间上方画一条白线。把 `right` 换成 `left`，试试消耗区间会怎么变。`tensionPoint` 返回前沿的中心，`tensionRange` 给出两个读数之间的矩形。它们也能用于入场中的槽体。

```ts
import type { Encounter } from 'project-ultra'
import { layers, styles, tensionPoint, tensionRange } from 'project-ultra/player'

export function ticketGauge(b: Encounter) {
  const life = b.scope.fork()
  styles.gauge.patch(life, s => ({ ...s, flow: 'right', x: 28, y: 10, height: 260 }))
  layers.gaugeFill.wrap(life, ({ c, layout, readout }, next) => {
    next()
    const p = tensionPoint(layout, 40)
    const end = readout.available
    const cost = tensionRange(layout, end - readout.cost, end)
    c.fillStyle = '#fff'
    c.fillRect(p.x - 1, p.y - 4, 2, 8)
    c.fillRect(cost.x, cost.y - 2, cost.w, 2)
  })
  return () => life.dispose()
}
```

### 看出下一项魔法差多少 TP

![初始 25 点，第一位队员预留 16 点，第二位只剩 9 点](images/tp-reserve.png)

`Skin.gauge.skills` 选 `team` 标出在场、有行动能力的队员全部魔法费用，`actor` 只跟随当前选令者，默认 `hidden`。亮色代表余额足够，灰色代表不足，紫色代表已预留，青色代表先前指令将提供的收入。费用满足时，目标、前置条件和顺序仍按实际行动判断。`marks` 还可加与魔法无关的自定义读数。

下面在 40 和 80 点各放一个刻度，并在越过时发消息。一次从 20 变到 95 会按 40、80 的顺序收到两次通知，降到 40 时只撤销 80 的状态。`crossedLevels` 对 HP、时间、进度都适用。

```ts
import { crossedLevels, type Encounter } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function thresholds(b: Encounter) {
  const marks = [{ id: 'flicker', at: 40 }, { id: 'flare', at: 80 }]
  styles.gauge.patch(b.scope, (s, v) =>
    v.battle === b ? { ...s, skills: 'team', marks } : s,
  )
  b.scope.on('battle:tp', ({ data: { battle, previous, current } }) => {
    if (battle !== b || !previous) return
    for (const mark of crossedLevels(previous.available, current.available, marks))
      b.scope.emit('user:light', { on: current.available >= mark.at }, mark.id)
  })
}
```

`tensionMarks` 保留同价的所有技能，`tensionMarkLayout` 合并同价的刻度。要改变刻度形状请用 `layers.gaugeMark`，它也收到组内每项技能的原下标。要只响应消费结算，比较 `total` 而非 `available`。见[四向布局与边界检查](../tests/tension-marks.test.mjs)和[快速涨落测试](../tests/retarget.test.mjs)。

### 改变 TP 又能让玩家反悔

假设一位收票员每次换阶段都要拿走 16 TP，但同伴在场时只收一半。把减免条件放在请求上。UI 动画读取 `battle:tpAdjusted.applied`，不必猜实际付了多少。

```ts
import type { Encounter } from 'project-ultra'

export function toll(b: Encounter, accompanied: () => boolean) {
  const life = b.scope.fork()
  life.on('battle:tpRequest', (e) => {
    if (e.target === 'ticket' && e.data.amount < 0 && accompanied()) {
      e.data.amount /= 2
    }
  })
  life.on('enemy:phase', ({ data }) => {
    if (data.agent.id === 'collector') b.adjustTP(-16, 'ticket')
  })
  return () => life.dispose()
}
```

`adjustTP` 返回实际盈亏。前一位队员预约了 40 TP 的协作行动时，余额 42 最多只能扣 2。防御带来的临时可用量也不能抵押给收票员，取消防御不会产生负余额。拦截器可以调用 `e.cancel()`。同一调整栈中的递归请求返回 0。换皮时可分别接管 `layers.gaugeFill` 和 `layers.gaugeLabel`，保留另一半原有动画。[边界测试](../tests/adjust-tp.test.mjs)

### 让每个敌人有自己的状态表

攻击、行动、魔法和饶恕共用 `target` 页面。默认脚本在目标超过三人时排成两列。`MenuFrame.columns` 选 1 时每页三行，选 2 时每页最多六人。一幕剧场默认给目标留整行，技能和道具可另选列数。默认阵型和队员卡也支持大编队。自制巨型立绘可以按人数单独调整站位、尺寸和气泡避让。`MenuButton.table` 标识目标行，`menuEffects` 中的 `boxes` 与 `offsets` 同时改变光标、触控和绘制位置。标题不参与点击。

下面的敌人隐藏了自己的生命值，把饶恕列换成另一种进度。当它离场时，临时排版随它一起释放。对话、状态、名称和标记可随剧情分别变化。

```ts
import type { EnemyLife } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function hidden(life: EnemyLife) {
  styles.target.patch(life.scope, (s, { target, battle }) => {
    if (target.side !== 'enemy' || target.id !== life.agent.id) return s
    const n = Math.min(4, battle.round)
    return {
      ...s,
      size: 22,
      badges: [...(s.badges ?? []), { id: 'mask', color: '#aedbff', text: '?' }],
      meters: [
        { id: 'hp', title: 'HP', text: '???', fraction: 0, fill: '#fff', empty: '#5c1b39' },
        {
          id: 'phase',
          title: '月相',
          text: n + '/4',
          fraction: n / 4,
          fill: '#817fe8',
          empty: '#391e69',
        },
      ],
    }
  })
}
```

- `Skin.targets` 提供基础样式，`styles.target.patch` 能按实例改写。数值条从右向左预留宽度，名称先缩小到字号下限，再按字素截短。疲惫和可饶恕的标记可以共存。状态不会仅靠颜色区分。
- `layers.target` 接管整行，`layers.stat` 接管单个属性，`layers.aim` 只改战场上指向目标的提示。`paintTarget` 和 `paintTargetStat` 可供画笔再次调用。`layers.button` 和 `layers.cursor` 依旧包裹整套菜单。
- 默认为 `Skin.labels: 'changes'`。角色旁边的额外读数只在结算变化时短暂出现。也可选 `'always'`、`'never'` 或用 `layers.label` 按对象接管显示。

[目标行与命中测试](../tests/targets.test.mjs) · [独立界面组件](../src/player/battle/targets.ts)

指针使用 `menuHit(battle, { x, y })`，可得到选项索引、`'previous'`、`'next'`、`'back'` 或 `undefined`。表头里的返回和翻页跟着表格移动。作者改过坐标的选项优先命中，点在状态条上也能选中同一行。

### 让立绘旁的标记回应玩家

![金色四角框贴着团团的图集留白，锵仔留在下一行。](images/aim.png)

切到「外观 → 瞄准」，试着给不同敌人设置不同标记。`aim` 随全局外观、角色或招式打包。要在玩家选中时播音效，订阅 `menu:target`，比较 `previous?.id` 和 `current?.id`。放在画笔里会每一帧都播一次。

```ts
import type { Encounter } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function mark(battle: Encounter, id: string) {
  return styles.aim.patch(battle.scope, (style, { target }) => {
    if (target.id !== id) return style
    return target.action === 'attack'
      ? { ...style, shape: 'brackets', color: '#ff7148', gap: 5, pulse: 2, others: 65 }
      : { ...style, shape: 'diamond', side: 'auto', color: '#6fffb0', size: 16 }
  })
}
```

- `Skin.aim` 提供基础样式。`side` 可选 `left`、`right`、`top`、`bottom` 或 `auto`。自动模式按整个摆动周期计算空位。固定方向会留在场内，要做从场外飞入的效果可以设 `contain: false`。
- 自绘立绘的作者可在 `styles.formation` 指定 `extent`，它是相对中心、缩放前的矩形。缺省时使用 `costumeBounds` 查询已安装图集的尺寸和偏移，再回退到阵型留白。动画换帧不会反复改变标记大小。
- `layers.aim` 收到本次的 `body`、`marker`、`bounds`、`side` 和 `target`。用 `paintAim(view)` 复用默认笔触，或用 `aimLayout(body, style, occupied, time)` 单独计算位置。外观层只影响显示，目标、预估和判定保持一致。

[定位与插件回退测试](../tests/aim.test.mjs) · [角色与招式外观的独立导出](../tests/maker-looks.test.mjs)

### 选敌时试算这一轮

![三行各自假设选中该敌人。斜线表示预计减少的部分，第三行显示 88 到 65](images/forecast.png)

在「外观 → 选敌」打开试算。`forecast: 'focused'` 只算光标所在行。`'candidates'` 把每一行分别当成这次的目标。图中三行都有斜线，选定后仍然只打一个。`'hidden'` 关闭自动试算，也是默认值。自定义 `gainColor`、`lossColor` 可以改变斜纹颜色。读数只显示色条时不生成数字说明，隐藏情报时移除 HP 与饶恕的预估、刻度和说明。

```ts
import type { Encounter } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function advise(b: Encounter) {
  return styles.target.patch(b.scope, (s, { target }) => ({
    ...s,
    forecast: target.side === 'enemy' ? 'candidates' : 'focused',
    lossColor: '#ff795d',
    gainColor: '#abffea',
  }))
}

export function currentChoice(b: Encounter) {
  const preview = b.previewTarget()
  return preview?.steps.map(step => step.action)
}
```

自己做 HUD 时，`Encounter.previewTarget()` 在选敌页读取当前项，也可以传入另一行的选项。直接操作指令时用 `Combat.previewTurn(command, quality)`。两者在阵容副本上结算已经选择的指令和这一项。默认假设全部攻击正中。尚未决定的队友指令和接下来的敌方攻击都不在估计范围内。

脚本决定的反应可能写入进度。遇到无法安全预演的指令时会返回 `undefined`。行动还没选定具体招式时也不猜结果。想自行演示盾值、引信或倒计时，可以给任意 `TargetMeter` 填 `next`（0 至 1）和 `previewNote`，它们优先于试算。[试算与实际结算的对照用例](../tests/forecast.test.mjs)

### 选中谁和翻到哪一页

`menu:focus` 追踪光标。`menu:target` 还会报告目标读数变化，包括聚焦时刚获得的状态。`menu:page` 只关心整页内容和路径，在同一页内移光标不会重播翻页动画。菜单暂停或离开时 `current` 为空。随时用 `menuPage(b)` 获取只读快照。

```ts
import type { Encounter } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function dossier(b: Encounter, turn: (page: number, count: number) => void) {
  const life = b.scope.fork()
  styles.target.patch(life, (s) => ({
    ...s, caption: 'always', statusInfo: 'effects', phaseInfo: 'clock',
    badgeSize: 14, captionSeconds: 2.5,
  }))
  styles.list.patch(life, (s) => ({
    ...s, helpers: 'faces', prices: 'hint', hintSize: 16,
  }))
  life.on('menu:page', ({ data: { current } }) => {
    if (current?.stage === 'target') turn(current.page + 1, current.total)
  })
  return () => life.dispose()
}
```

- `layers.targetCaption` 控制补充名牌。`captionX`、`captionY` 给出偏好位置，`captionPage` 从 0 起，可以固定一页供玩家慢慢读。`TargetBadge.detail` 和 `duration` 提供说明与持续时间。
- `layers.entry`、`layers.helper`、`layers.description` 分别控制条目、协作者和长说明。自定义画笔可调用 `paintEntry`、`paintHelper`、`paintDescription`。行动上可读 `option.owner` 区分两个名字一样的对手。
- `menu:blocked` 解释光标选中的灰色指令。`option.obstacle` 可给出尚未满足的前置、缺席或忙碌的队友与 TP 缺口。计划提交后若条件已变化，再看 `plan:rejected`。

### 低血量触发一次，回满再响应

`vitalsReadout(battle, 'enemy', i)` 查询逻辑层。`battle:vitals` 按单位比较两次提交之间的差异，光标不必选中他。开场先记基准，增援第一次加入时没有 `previous`。队员和敌人都用 `unit` 作为事件目标，可能有同名 ID，因此也要判断 `side`。例子在队员第一次降至四分之一时发出求援，治疗到阈值以上再受伤可以再次触发。

```ts
import type { Encounter } from 'project-ultra'

export function callForHelp(b: Encounter) {
  b.scope.on('battle:vitals', ({ data: { battle, previous, current } }) => {
    if (battle !== b || current.side !== 'party' || previous?.side !== 'party') return
    if (!current.present || !previous.present) return
    if (current.hp * 4 <= current.maxHp && previous.hp * 4 > previous.maxHp)
      b.scope.emit('user:help', { from: current.unit, shield: current.shield }, current.unit)
  })
}
```

`reserve` 表示候补，`present` 表示上场、未倒下且未退场。`shield` 是剩余总盾量。回调中再次改变单位读数，下一次提交才通知。只改临时效果的剩余回合数时，用下面的 `battle:status`。需要与每一击的动画同步时用 `action:cue`。

[读数、换阵和重入测试](../tests/vitals.test.mjs) · [逐击状态与复活测试](../tests/condition-playback.test.mjs)

### 追踪一个护盾

![三名敌人分别疲惫、可饶恕和同时处于两种状态](images/targets-dual.png)

`battle:status` 报告队员与敌人身上的临时效果。`target` 是效果 ID，`data.unit` 是单位实例 ID，`data.index` 是对应阵营的原下标。同名单位可以分别处理。读数比较的是**一次提交前后**，所以事务回滚、重复绘制、同一步内没有净变化的刷新都不会发出新通知。晚安装用 `statusReadout(b, 'enemy', 0)` 读取现状。`menu:target` 在当前行的临时状态变化时也会更新，`statuses` 为空时省略。

```ts
import type { Encounter } from 'project-ultra'
import { styles, layers } from 'project-ultra/player'

export function shell(b: Encounter) {
  b.scope.on('battle:status', ({ data: d }) => {
    if (d.battle !== b || d.id !== 'shell' || d.side !== 'enemy') return
    if (d.previous?.shield && !d.current?.shield)
      b.scope.emit('user:shellGone', { who: d.index }, d.unit)
  })
  styles.target.patch(b.scope, (s, { target }) => {
    const shield = target.statuses?.find((v) => v.id === 'shell')?.shield
    if (!shield) return s
    return {
      ...s,
      badges: s.badges?.map((v) => (v.id === 'shell' ? { ...v, text: String(shield), width: 38 } : v)),
    }
  })
  layers.badge.wrap(b.scope, ({ c, rect, badge }, paint) => {
    if (badge.id === 'shell') {
      c.fillStyle = '#315590'
      c.fillRect(rect.x, rect.y + 2, rect.w, rect.h - 4)
    }
    paint()
  })
  b.combat.affect('enemy', 0, { id: 'shell', name: '护盾', shield: 16, turns: 3 })
}
```

`accent` 是目标名下半部的颜色。设为 `false` 保持纯色。双状态默认用黄蓝两色和两个独立标记。标记超过可用宽度时，`layers.badge` 会收到一格 `overflow` 和 `hidden` 列表。自定义画笔可以调用 `paintTargetBadge`，也可以完全接管该格。

[状态提交测试](../tests/status-events.test.mjs) · [字体、标记与命中测试](../tests/targets.test.mjs)

### 改变站位时对齐气泡和攻击

`enemyPlacement(battle, index, shift, entrance)` 给出当前敌人的中心、缩放和气泡留白。`shift` 从站定时的 0 变到闪避期间的 1。`entrance` 从入场的 1 变到站稳时的 0。只给某个人加位移时，可以使用它自己的作用域。在下例中，部署的敌人每一轮交替前进、后退。进入闪避框时平滑回到预留位置。

```ts
import type { EnemyLife } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function deploy({ scope, agent }: EnemyLife) {
  styles.formation.patch(scope, (p, { battle, index, shift }) => {
    if (index !== agent.index) return p
    const dx = battle.round % 2 ? -35 : 0
    return { ...p, x: p.x + dx * (1 - shift), clearance: 84 }
  })
}
```

内置画笔把同一坐标传给敌人、准星、命中效果与气泡。自定义表演可参照[拦截轨迹](../src/example/relay/intercept.ts)。对白分页也会测量站位，建议让说话者在同一句期间保留足够的横向空间，或为气泡给定固定 `area`。

### 候场、暂离和中途入队

在遭遇的 `enemies` 里给角色填 `id`，用 `reserve: true` 让它暂时留在场外。也能在战斗中创建角色。下面在第一个对手退场时，让后备上场，同时增援一个临时队友。把函数赋给遭遇的 `setup`，敌人列表应有 `west` 和候场的 `east`。

```ts
import type { Encounter } from 'project-ultra'

export function changeWatch(b: Encounter) {
  b.scope.on('enemy:leave', (e) => {
    if (e.target !== 'west') return
    b.lineup.request({
      enemy: { enter: ['east'] },
      party: { add: [{ id: 'pilot', name: '引航员', hp: 60, attack: 9, skills: [] }] },
    })
  })
  b.scope.on('lineup:change', ({ data: { result } }) => {
    for (const i of result.enemy.entered)
      b.scope.emit('user:arrival', { index: i }, b.combat.agents[i].id)
  })
}
```

默认在下一个安全时机生效。`opening` 在初始敌人装配后，`menu` 在根指令页且还没有预订行动的模拟步，`opposition` 在我方行动演出后、胜负判断和敌方选招前，`round` 在本波结束、新一轮开始前。在 `lineup:change` 中再次请求会等到下一个时机。要在最后一名敌人退场时追加下一批，请在 `enemy:leave` 里使用默认时机，并让请求归战斗持有。退场者自己的作用域即将被释放。

- `request(changes, at, owner)` 返回带状态的单据。操作仍为 `pending` 时可以 `cancel()`。可选的 `owner` 被释放也会撤销待办。`lineup:before` 允许取消或改写整批变动，校验失败会记入诊断并发出 `lineup:reject`。战斗结束后未执行的请求为 `closed`。
- `enter` 和 `withdraw` 按稳定 ID 或原数组下标引用。两方一起校验、一起变更。`add` 须有唯一 ID。`combat.fielded` 含在场倒下的队员，`combat.living` 只含能存活的在场队员。临时队友随战斗结束离开。
- 暂离的敌人发出 `enemy:withdraw`，卸载当前的演出与监听。再次登场会重新运行 `setup`，保留之前的个体记忆和状态。暂离不计入战果。已经解决的敌人不能回场。
- 只用纯战斗模型的项目可以在无待结算行动时调用 `combat.deploy`。使用 `Encounter` 时请走 `lineup`，让表演、敌人作用域和战役记录同步更新。

[查看完整演练与失败用例](../tests/lineup.test.mjs)

### 自动排列与自定义队友站位

`partyAnchor` 给出基础队形。装载队员图集后，`partyPlacement` 按当前阵容每列最多三人读取画幅和偏移。顶部先给胜利跳跃留出 12 个逻辑像素，再按需要下移首行或缩小整列。计算采用整段动作共用的画幅，换动作不会导致站位忽大忽小。`styles.party` 接在自动布局后面，可以直接改写坐标与缩放。自绘图层和脚本临时换图可在这里指定自己的边界。[队员画幅测试](../tests/party-fit.test.mjs)

`enemySlots(b)` 会保留本段演出里的离场者。`enemyPlacement` 和 `partyPlacement` 都接收稳定下标，样式回调额外取得可见站位 `slot` 和阵型人数 `count`。首次登场或重新登场只重播本人的入场。默认队员分列，第四人起使用紧凑状态栏。指令页会给当前队员预留 256 像素，七人以上状态栏跟随选令者或我方目标翻页。要接管一块卡片，用 `layers.card` 给出的 `index`、`x`、`w` 和页首位置 `first`。`partyCards(b)` 也可独立查询。`Skin.colors` 给每名成员固定颜色，超出列表的队员可按 `extraColors` 循环取色。卡片、背包、攻击条和受击特效使用同一规则。换装时别忘了检查卡片内的头像裁切。

```ts
import type { Encounter } from 'project-ultra'
import { styles } from 'project-ultra/player'

export function moveCrew(b: Encounter) {
  return styles.party.patch(b.scope, (p, { slot, count }) =>
    count === 2 ? { ...p, x: p.x + (slot ? -24 : 14), y: p.y - 5 } : p,
  )
}
```

[对照可见顺序、点击和实际命中的测试](../tests/lineup-ui.test.mjs)

## 怪物如何一起行动

0.6 版让每名活跃敌人各自决定一次。先查敌人自身的 `brain`，然后是 `moves`，再到遭遇的 `strategy`。第一个已定义的来源负责决策，显式返回 `undefined` 表示休息，只给 `lines` 可以单独发言。都没有配置时按回合与原始敌人索引轮换 `waves`，同波重复的攻击每路错开 0.25 秒。旧项目若希望没有策略时只由一人发起攻击，设置 `wavePolicy: 'shared'`。

每个 `EnemyAgent` 有自己的状态、记忆与随机流。在 `Enemy.setup` 里给这一名角色安装效果。用 `agent.active` 和 `live` 判断同伴还在不在，用 `enemy:leave` 区分离场原因。对单人意图监听 `enemy:intent`。编队规则 `coordinate` 在所有活跃个体选招之后运行，可以把两个意图合为一招、调整延迟或替换目标。`team:intents` 可改写或否决整份计划。`team:ready` 公布校验后的动作。参看[双人夜班](NIGHTLINE.md)和[策略实现](../src/engine/encounter/strategy.ts)。

同一回合的波次共享战斗框与灵魂。第一层提供基础控制和场地，持续时间取最长的一层。请统一初始边界、旋转、模式、盾方向数和冲刺控制，避免两名敌人同时接管同一属性。退场的敌人下轮不会出手。子弹与分裂弹继承来源，`respond(report, contacts)` 的第一项是整波报告，第二项仅统计这个来源。`inflict` 只在实际伤害穿透护盾时附加状态。

敌方可以在 `menu` 内重排按钮、反转方向、移动选项、锁定指令和发射光标弹幕。保持这个函数纯净，同一时间绘制和指针命中都会查询它。连续运动用同一 `id`，瞬移或重新出现时换一个，避免把两次位置之间误算为运动路径。预警不扣血，原生 `locked` 不锁防御，菜单伤害至少留下 1 HP。自定义指令树可以自行安排防御。示例见[节拍长的菜单谱](../src/example/strategies.ts)。

### 让一位对手停手一回合

给这名对手施加带 `pause: true` 的 `BattleStatus`。轮到它时发生 `enemy:skip`，不会为它抽招，搭档仍然正常选招。解除状态不会补发错过的弹幕。场上已经飞出的弹体继续运行，作者可按来源另行回收。`awareness: 'tired'` 和 `'awake'` 控制清醒程度，`seal` 可单独限制饶恕、安抚或两者。`Combat.dispel` 可以提前解除。

多阶段对手在 `opening` 设起始 HP、仁慈、阶段、已过回合和疲惫。过关条件由 `PhaseGate` 组合，超时、生命或仁慈都能成为转场契机。用 `enemy:phase` 的 `crossing` 读取达标依据，直接改阶段时这个字段可能为空。过场可以先解除旧状态，再施加新状态。阶段编号从 0 开始。[转场测试](../tests/crossing.test.mjs)

### 给每个敌人一张可解释的招式表

假设两名守卫共用三种弹幕。平时按三比一抽选直线与弧线。只剩一人时，对手会举起最后一面盾。这次出手每名敌人至多有一次。把下面的 `moves` 放在各自的 `Enemy` 上，保留三项 `waves`，省略 `brain`。

```ts
import type { EnemyMove } from 'project-ultra'

const moves: EnemyMove[] = [
  { id: 'line', weight: 3, intent: { wave: 0 } },
  { id: 'arc', weight: 1, cooldown: 1, intent: { wave: 1 } },
  {
    id: 'shield',
    priority: 5,
    limit: 1,
    when: ({ live }) => live.length === 1,
    intent: { wave: 2, target: 'strongest' },
  },
]
```

每人先排除次数用尽、冷却中、条件未满足或权重为零的选项。最高优先级内按权重抽一次，默认为优先级 0、权重 1。没有符合项时休息，随机流停在原位。需要一个普通攻击兜底时，加一个没有条件且优先级低于其他招式的候选。每个实例的 `timesUsed(id)`、`cooldown(id)` 和随机流独立。一个敌人在本场战斗中暂离再返回时仍保留这些记录。

```ts
import type { EnemyLife } from 'project-ultra'

// 挂到敌人的 setup，若此前记录过一个约定，就尽量改用直线。
function setup({ scope, agent }: EnemyLife) {
  scope.on('enemy:select', (e) => {
    const { choices } = e.data.proposal
    if (agent.memory.has('promise') && choices.some((m) => m.id === 'line' && !m.blocked))
      e.data.move = 'line'
  }, { target: agent.id })
}
```

`enemy:select` 在抽签后、生成意图前触发。可以改为同级有效候选，或用 `e.cancel()` 取消并保留次数。无效重定向记录 `move-override` 并采用原抽选。意图函数没有返回值时也不扣次数。到 `enemy:intent` 时已经登记这次出招，仍可取消实际弹幕。复盘读取 `agent.lastDecision` 可看原抽选 `rolled`、重定向后的 `move` 和候选 `choices`，不重跑条件或推进随机数。候选的 `blocked` 可区分 `spent`、`cooldown`、`condition`、`weight` 和 `priority`。[测试覆盖四名敌人的重定向、取消和计数](../tests/move-selection.test.mjs)。

想让一招改变地图或下一轮菜单时，监听 `team:ready`，读取 `event.data.accepted`。每项包含来源 `source`、招式表里的 `move`、最终目标 `target` 与波次 `wave`。自定义的波次工厂记为 `'custom'`。纯发言也算一项行动，没有波次的 `wave` 为 `undefined`。编队时保留 `move` 即保留归属，合体后的新招式可以改用自己的名称。多层弹幕有可能产生多项，若效果每轮只触发一次，请按来源和招式去重。全部取消时得到空数组。这个通知在发言和组装战场之前发出，想等到真正射出第一发时请监听 `arena:volley`。

### 按钮被拿走时播放动画

`menu:open` 在打开上级选项之前触发，可用来改变接下来的分支。`menu:change` 在逻辑提交后对比可见指令的稳定键。下面只观察同一位队员停留在同一菜单时丢失的按钮。把 `lift` 换成你的夺取动画就能用在任意指令上。

```ts
import { menuReadout, type Encounter, type MenuEntryState } from 'project-ultra'

export function watchButtons(b: Encounter, lift: (old: MenuEntryState) => void) {
  const initial = menuReadout(b)
  const stop = b.scope.on('menu:change', ({ data }) => {
    const { previous: a, current: z } = data
    if (!a || !z || a.actor !== z.actor || a.stage !== z.stage || z.suspended) return
    if (a.path.length !== z.path.length || a.path.some((part, i) => part !== z.path[i])) return
    for (const change of data.changes) {
      if (change.before && !change.after) lift(change.before)
    }
  })
  return { initial, stop }
}
```

此信号需要直接订阅，供引擎在逻辑边界采样。首次通知建立基线，离开菜单后 `current` 为空。`entries` 也包含翻到下一页才可见的选项。只改顺序、文字、说明、锁定或 TP 费用时，用同一项的 `before` 与 `after` 比较。光标变化独立走 `menu:focus`，位置浮动由 `menuEffects` 和 `layers.button` 处理。如果要在第一次打开时抓走一个从未对玩家显示过的按钮，可在 `menu:after` 中先取 `battle.buttons` 的坐标，再移除按钮，参见[抢线](../src/example/relay/intercept.ts)。

### 提示玩家何时可以用一条指令

饶恕会检查是否有人已可饶恕。安眠提示会检查疲惫目标、当前角色的技能与预算。自定义树的 `CommandNode.highlight` 可以是布尔值或读取上下文的同步函数。用 `false` 关闭默认提示。被禁用的节点不亮。插件看 `menu:change` 里的 `highlight`，无需采样动画。

给一条入口写 `lockHint`，或在 `MenuFrame.lockHints` 里按指令给出理由。可以用词典键。移开光标不解除禁令，释放作用域才移除这段规则。

```ts
import type { Encounter } from 'project-ultra'

export function hush(battle: Encounter) {
  const life = battle.scope.fork()
  battle.menuEffects.patch((base, ctx) => ctx.stage === 'command' ? {
    ...base,
    locked: [...(base.locked ?? []), 'attack'],
    lockHints: { ...base.lockHints, attack: '请让最后一拍过去。' },
  } : base, life)
  return () => life.dispose()
}
```

[查看木偶的反应](APPLAUSE.md) · [菜单变化测试](../tests/menu-change.test.mjs)

### 暂时收起菜单

`locked` 的默认保留项是防御，兼容旧项目。指定 `protectedAction: 'act'` 可改为保留行动。指定 `protectedAction: false` 后连防御也能锁定。它只影响 `locked` 的过滤规则，不会凭空加回已从指令树删除的节点。使用后一种方式时要留出剧情解锁、独立活动或其他出路。

下面让按钮消失半秒。此时没有菜单命中区域，不能撤销上一步。菜单时钟照常推进，按键不会积压到恢复帧。子页面的路径与光标都会保留。可以用 `layers.commands` 自制这段过场。要拦截脚本直接提交的行动，另见 `plan:before`。

```ts
import type { Encounter } from 'project-ultra'

export function turnOutLights(battle: Encounter) {
  const restore = battle.menuEffects.patch(
    frame => ({ ...frame, suspend: true, hint: '……灯灭了。' }),
    battle.scope,
  )
  battle.scope.after(0.5, restore)
}
```

### 单独调整起手、出手和收势

给 `Intent.cast` 传一份 `CastTiming`，在 `enemy:intent` 或 `team:intents` 也可以替换。`prepare`、`release` 和 `recover` 分别控制三个阶段的秒数，省略时取 0.36、0.115、0.195。设成 0 能跳过一段。若希望起手动作完整播放，给这层弹幕留出对应的 `delay` 或进场时间。

```ts
import { sampleCast, type EnemyStrategy } from 'project-ultra'

const swing = { prepare: 0.48, release: 0.12, recover: 0.28 }
export const throwBell: EnemyStrategy = ({ round }) => ({
  wave: 0,
  delay: swing.prepare,
  cast: round > 2 ? { ...swing, recover: 0.11 } : swing,
})

// 图集和编辑器也能采样。负数表示起手，零是实发的那一刻。
export const frames = Array.from({ length: 20 }, (_, i) => sampleCast((i - 10) / 20, swing))
```

画笔从 `pose.cast` 取 `phase`、`progress`、`age` 和 `volley`。蓄力结束后若尚未射出弹体，姿势停在 `hold`。新的 `arena:volley` 只重启对应来源的出手动作。同一轮发射多颗弹体不会叠加一串后坐力，收框时姿势跟随框的收回进度。时长只影响演出。命中、伤害和回放仍按弹幕时钟结算。参见[角色节奏](../src/example/gestures.ts)和[零点的手臂动作](../src/example/tide/operators.ts)。

## 一招只改一次界面

假设对手在雨里施法，此后 TP 朝左填充。不要在每帧判断回合数，也无需在雨停时猜测原本的颜色。把行为交给这一次出手的作用域。

```ts
import type { Plugin } from 'project-ultra'
import { BattleLookStack } from 'project-ultra/player'

export const rain: Plugin = {
  id: 'harbour/rain',
  api: 1,
  setup(api) {
    const stack = BattleLookStack.forGame(api.game)
    api.forMoves(({ agent, intents, scope, battle }) => {
      if (agent.id !== 'enemy-0' || !intents.some(i => i.move === 'rule-1')) return
      stack.add(scope, {
        gauge: { flow: 'left', fill: '#64efff' },
        bubble: { background: '#d9fbff', size: 20 }
      }, {
        priority: 100,
        when: row => row.battle === battle && (
          row.part !== 'bubble' || row.line.source === agent.index
        )
      })
    })
  }
}
```

`battle.moves` 是这次编队里实际出手的列表。一个敌人可贡献多个意图，`forMoves` 只为它建立一个作用域。装入插件时已出手的敌人也会绑定。临时层在敌方台词、闪避和下一次选指令期间持续，下一次编队、本人退场、战斗结束或插件卸载会回收它。只想在弹幕阶段显示，额外判断 `row.battle.stage === 'wave'`。只想改某个队员的命令、发射器或粒子，也可以用同一个 `scope` 挂相应行为。

`BattleLookStack` 逐字段合并后才排版。高层可以重新打开底层隐藏的 HP 列。`add` 会复制并校验数据，返回提前撤下这一层的函数。`when` 在取组件时求值，适合读状态，避免在其中写进度。`priority` 越大越晚叠加。自建播放器可让不同模块共享一份栈，避免对已排完版的文本反复修改。更多示例见[插件手册](PLUGINS.md)。

## 从打开菜单到效果落地

`EncounterSpec.commands` 支持多级节点、原生命令、动态可见性、子页和自定义执行函数。用键名识别选项。打开子页的路径为 `menu:before`、`menu:open`、实际切页、`menu:after`。要在上级入口拦截，监听 `menu:open`。要知道新按钮的坐标，等 `menu:after` 再查 `battle.buttons`。用 `commands.patch` 改树，用 `menuEffects.patch` 改命中框、标记点、导航和危险物。

`plan:before` 可以取消提交或替换命令。临时互动结束后把结果放到 `Command.data`，通过 `battle.submit` 再次检查目标、队员、TP 和库存。重新提交时用数据标记区分两次请求，避免重复弹出互动。自制命令要明确自己是打开新流程、正式提交，还是调用 `battle.leave` 离开。[节奏接线示例](../src/example/relay/switchboard.ts) 使用 `present`，同时支持确认键、触屏和取消。只有栈顶活动消费输入。

结算和演出在不同时刻。修改逻辑状态请看 `action:result`、`action:change`。让粒子、声音与画面对齐请看 `action:cue` 的 `start`、`impact`、`end`、`skip`。失败的结算会发出 `action:reject`，检查 `issue` 和失败计划。战斗内部的计划与资源可以回退，插件写出的外部数据请由作者自行管理。

回合结算后，`playback(battle)` 逐击还原血量、护盾、倒地倒数、临时效果和防御姿态。自绘 HUD 取 `heroes[i]` 或 `foes[i]`，能避免下一招的治疗先于动画出现。同一回合先上盾再解盾，即使最后没有净变化，两次 `action:cue` 仍各有自己的 `result.conditions`。里面的 `previous`、`current` 是只读效果列表，`down` 只在倒计时变化时出现。试算不会发出这些事件。

## 给普攻换一张节拍表

一轮中先选完所有行动，再排攻击条。下面让最后选令的成员先出手，前两条同拍，第三条稍后从另一侧进入。每条轨道都从同一逻辑时钟求位置。按键重映射、暂停、同拍出手和低帧率补步不需要画笔自行计时。

```ts
import type { Encounter } from 'project-ultra'
import { styles, layers } from 'project-ultra/player'

export function crossfire(b: Encounter) {
  const scope = b.scope
  scope.on('timing:chart', ({ data }) => {
    if (data.battle !== b) return
    data.actors.reverse()
    data.pattern = { lead: 1, spacing: [0, 0.54], perfect: 0.05, early: 0.42, late: 0.2 }
  })
  styles.strike.patch(scope, (style, row) =>
    row.battle === b ? { ...style, reverse: row.index === 2, perfect: '#ffe070' } : style,
  )
  layers.strike.wrap(scope, ({ c, battle, ready, targetX, bounds }, paint) => {
    paint()
    if (battle === b && ready) {
      c.fillStyle = '#fff'
      c.fillRect(targetX - 5, bounds.y, 10, 3)
    }
  })
  scope.on('timing:judge', (e) => {
    if (e.data.battle === b && e.target === 'miru' && e.data.raw > 0.9) e.data.quality = 1
  })
}
```

| 环节            | 脚本可以做什么                                                                                      |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `timing:chart`  | 重排本轮已有攻击者，替换 `pattern`。不改变行动消耗与实际结算次序。取消或非法配置恢复遭遇原有规则。  |
| `timing:input`  | 修改 `dt` 或 `confirm`，取消可暂停本次判定步。单位都是秒。                                          |
| `timing:early`  | 第一次可按之前的每次输入都能给提示，`remaining` 是还要等多久。没有消耗这一击。                      |
| `timing:judge`  | 针对队员 ID 调整 `quality`，有效范围 0 到 1。`raw` 是原始成绩，`delta` 为负表示提前。取消保留原分。 |
| `timing:result` | 逐人读取最终分数、目标下标和时间，可触发独立的剧情或音效。错过也发出，原分为零。                    |

`Skin.strike` 改整组外观。`styles.strike` 用 `lane.actor` 区分队员，`index` 是时序顺序，`row` 是可见行号。`x`、`y` 定位整组的左上角，`height` 为单行高度。`reverse` 同时翻转游标和靶心。`layers.strike` 可以不调用 `paint`，用 `cursorX`、`targetX` 和单侧宽度 `perfectWidth` 自己画，或用 `paintStrike` 复用默认组件。每次重画都只采样，计数与结算应写在上面的事件里。

[判定测试](../tests/strike-hooks.test.mjs) · [对齐与装饰器测试](../tests/strike-ui.test.mjs)

## 七种灵魂和特殊弹体

| 模式      | 控制                                                                                                         | 源码示例                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `free`    | 自由移动，`a.reshape` 平移、伸缩或旋转框。弹体逻辑使用旋转前的局部坐标                                       | [休止与间奏](../src/example/studies.ts)                                                       |
| `gravity` | `pull` 指定四向重力，`redirect` 改向。`platforms`、`jumpWindow`、`shortHop` 控制落脚、起跳宽容时间与松键收跳 | [升降台](../src/example/railway/platforms.ts)                                                 |
| `guard`   | `guardSides` 选 4 或 8 个方向，`blocks` 设格挡次数或禁止格挡                                                 | [对位](../src/example/studies.ts)                                                             |
| `shot`    | 可以蓄力，`durability` 指定耐久。普通弹削 1，蓄力弹削 4                                                      | [打孔](../src/example/railway/inspection.ts)                                                  |
| `dash`    | 按下或松键冲刺，`break`、`parry`、`bounce` 分别击碎、反击或踏跳，`altitude` 可限制有效高度                   | [佯攻](../src/example/railway/syncopation.ts) · [连续踏跳](../src/example/railway/springs.ts) |
| `rail`    | `lanes` 指定横轨数量，`rails` 可以定义分叉节点与边                                                           | [五线谱和岔路](../src/example/studies.ts)                                                     |
| `light`   | `exposure` 指定净化所需照射时间，配合拾取事件构成资源循环                                                    | [暗战](../src/example/angler/waves.ts)                                                        |

追查某颗弹来自哪个机关时，在 `a.emit` 传入 `trace: 'bridge/left'`。该字段会从 `Shot` 传给 `Bullet`、`Contact` 和弹体脚本发射的子弹。子弹也可以主动换一条标记。使用 `reviewWave` 的 [onContact](DEVELOPMENT.md#复查受击帧) 能把受击时刻对应回发射机关。标记不影响由 `source` 决定的所属敌人、`target` 决定的目标或 `kind` 指定的画法。

`a.setMode` 可以在同一波里切换形态。`sequence` 按时间调度，`repeat` 包含第一次。`ring`、`spread`、`beam`、`drop` 可生成圆环、扇形、预警光束与拾取物。`warning` 期间弹体仍在运动，`lifetime` 从生成时开始计时。`rule: 'moving'` 只伤害移动者，`'still'` 只伤害静止者。`tick` 在运动前执行，`onEvent` 可处理接触并发射下一步才开始移动的子弹。

内置模式可以再叠加控制规则。`ArenaOptions.controls` 和 `arena.controls.patch` 接收屏幕输入。`ArenaOptions.motion` 和 `arena.motion.patch` 在每个物理步修改局部坐标，之后仍会限制边界并做连续碰撞。见[风场例子](PLUGINS.md)。要处理每个物体，按需订阅 `bullet:before`、`bullet:spawn`、`bullet:tick`、`bullet:overlap`、`bullet:contact` 与 `bullet:remove`。只有全场风力或统计需求时，按场遍历通常更快。[性能数据](PERFORMANCE.md)

### 会变形的战斗框

`ArenaOptions.outline` 接受沿边排列的 3 至 64 个顶点，范围为左上角 `(0, 0)` 到右下角 `(1, 1)`。首尾不用重复，正反时针均可。默认矩形无需传参。下面用同一套坐标制作一只信封。它打开后变成钟面，随后转动，再折回矩形。

```ts
import { regularOutline, sequence, type WaveFactory } from 'project-ultra'

export const fold: WaveFactory = () => ({
  box: { left: 294, top: 34, right: 474, bottom: 214 },
  duration: 5,
  outline: [
    { x: 0, y: 0.32 },
    { x: 0.5, y: 0 },
    { x: 1, y: 0.32 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ],
  pattern: sequence(
    { at: 0.8, fire: (a) => a.morph(regularOutline(32), 0.6) },
    { at: 1.6, fire: (a) => a.reshape({ rotation: Math.PI / 4 }, 0.5) },
    { at: 2.2, fire: (a) => a.morph(regularOutline(4), 0.5) },
    { at: 3.6, fire: (a) => a.morph(undefined, 0.5) },
  ),
})
```

- `morph` 改轮廓，`reshape` 改外框尺寸、位置和旋转。两者可以同时进行，也可打断。变形使用凸多边形的加权闵可夫斯基和，两个形状不需要相同顶点数。过渡中若持续打断，边数会增长。超过 256 条过渡边时，先让当前变形结束。
- 请用**严格凸**的轮廓，不要提供重复点、共线点或自交边。战斗框的中心需要能容纳灵魂的碰撞圆。位于顶点外侧的内容会被裁剪，弹体仍可在外部运动后进入。重力模式按当前受力方向寻找落脚边，支持斜面起跳。
- `arena:morph` 在提交前可拦截，传入的是归一化顶点。`arena:morphed` 只报告确实完成的变形，`outline` 与 `board.outline` 都是未旋转的本地**像素**坐标。普通矩形为 `undefined`。测试一个屏幕上的圆是否在框内可用 `a.board.contains(a.board.local(pointer), radius)`。
- 默认播放器的 `layers.border` 可以替换外框和时间条。`traceBoundary(c, a.board)` 只创建路径，描边和裁剪交给作者。`layers.field` 内已经应用旋转和裁剪。合击各方须使用相同初始轮廓。

[几何、重力、打断与合击测试](../tests/outline.test.mjs)

## 擦弹与暗战

普通画面显示短暂的空心心形，先画余辉再画弹体和灵魂。精确半径只在调试显示。可以通过 `layers.graze` 包装或替换，效果层不会改变近擦判定。

`radius` 控制受击核心，`grazeRadius` 默认在它外面再扩 10 像素。使用 `continuousGraze` 后，第一次近擦默认得到 2 TP、缩短 1/30 秒，持续贴边每秒继续累计同样的量。小数保存在波次内，只有整点进入战斗 TP。前者点亮轮廓并触发音效，持续贴边维持较暗的轮廓。无敌时不刷分，最后 1/3 秒受到保护。单发可设 `graze: false` 禁用，或用 `graze` 与 `bonus` 改写点数和时间。

全队装备、角色与本波的 `grazeBonus` 按 `reach`、`tp`、`time` 分开相加，再将各自最终倍率限制到 0–3 倍。加大近擦范围不扩大受击核心。`rules.darkness` 会关闭默认近擦收益，默认防御只给 2 TP。可以让玩家通过照亮、净化、拾取和格挡获得资源。

## 在练习场复现一次合击

单波工厂适合调弹速。调试两名敌人轮流出招，或首领进入残血阶段时，把前置回合写在 `EncounterSpec.scenarios`。例如下列情境让全队防御两轮，取得第二轮的实际选招。

```ts
import { Game, practiceArena, practiceCount, practiceName, type Project } from 'project-ultra'

export function secondTurn(project: Project, id: string) {
  const { spec, combat } = new Game(project).encounter(id)
  const rehearsal = {
    ...spec,
    scenarios: [{ name: '第二轮合击', turns: [{}, {}] }],
  }
  const index = practiceCount(rehearsal) - 1
  const label = practiceName(rehearsal, index)
  const arena = practiceArena(rehearsal, combat, index)
  return { label, arena }
}
```

- `practiceCount` 按 `waves` 在前、`scenarios` 在后计数。接口从 0 编号，工作台从 1 显示。`practiceName` 保留翻译键，未命名单波可能返回 `undefined`。
- 每次使用新建的战斗。`turns` 中的 `commands` 按选令顺序提交，未安排的队员自动防御。攻击默认满分，`quality` 可传统一的分数或按队员原始下标提供数组。无法提交的指令、提前结束战斗或没有出招都会报错。
- 系统结算前几轮的指令，跳过前几轮的弹幕、受击和波后反应，只在最后一轮运行敌方策略。依赖上一波接触统计的选招可提供 `previous`。想测试完整的状态变化，请在 [Encounter 连战测试](../tests/live-waves.test.mjs) 中推进所有回合。
- [双敌检票](../src/example/railway/inspection.ts) 使用相同的两套波次，按回合交换发射者。[守夜人](../src/example/chapter.ts) 前两轮全员攻击，随后防御，进入第 5 回合时剩 72/286 HP，再次使出的钟摆会加速。两者都沿用正式战斗的工厂。

### 复现由事件触发的增援

纯模型的 `practiceArena(spec, combat, index)` 适合只依赖数值的波次。每个 `PracticeTurn` 可以在 `lineup` 声明这一轮下令前的换人。若增援来自行动结果、退场、阶段变化或前一轮的选招，请在情境上开启 `reactive: true`，在**独立**遭遇上调用 `battle.rehearse(index)`。工作台、回放、播放器和预检已经采用这个入口。

```ts
import { Game, type Project } from 'project-ultra'

export function exercise(source: Project, id: string, index: number) {
  const game = new Game(source, undefined, undefined, { role: 'practice' })
  try {
    const battle = game.encounter(id)
    const arena = battle.rehearse(index)
    arena.update(1 / 60, new Set(['left']))
    return battle.combat.agents.filter((a) => a.active).map((a) => a.id)
  } finally {
    game.dispose()
  }
}
```

跳过的回合会派发行动结果、调用每名敌人的决策、执行状态结算和换人，只有最后一轮实际生成弹幕。选令小游戏的结果要填入 `commands` 里的 `data`，依赖前一波命中情况的分支要提供 `previous`。这条路径不模拟被跳过的弹幕接触，也不会替玩家操作菜单。[换阵练习测试](../tests/rehearse.test.mjs)

## 录制与验证

训练、录制和定位都会加载项目内置插件。工作台开始录制时还会锁定已安装的扩展。文件中只保留按键、指针和结果摘要。要在别的设备复现自定义运动，先在宿主安装同版本扩展。新录制以 60 Hz 采集输入，活动中的确认键也会保留按下边沿。回放定位会重建整段进度，程序化创建的 `WaveRun` 用完后调用 `dispose()`。

```ts
import { WaveRun, type Project } from 'project-ultra'

export function verifyWave(project: Project, encounter: string, wave: number) {
  const run = new WaveRun(project, encounter, wave)
  while (!run.done) run.step(new Set(['left']))
  const replay = WaveRun.replay(project, run.tape())
  while (!replay.done) replay.step()
  return replay.verified
}
```

练习录制使用 60 Hz 的按键和指针输入，最长 5 分钟。文件保存项目 ID、遭遇、波次和结束摘要。`verified` 对比摘要，不能证明所有中间帧完全相同。[回归测试](../tests/replay.test.mjs) 还会逐一比较接触事件。在脚本中使用 `a.random()` 和固定 `seed`，避免系统时间与 `Math.random()` 改变回放。

### 从失误前一帧接手

```ts
import { WaveRun, type Project } from 'project-ultra'
import { reviewWave } from 'project-ultra/author'

export function redo(project: Project, data: unknown, frame: number) {
  const run = WaveRun.replay(project, data, frame)
  if (!run.takeOver()) return
  run.step(new Set(['up']))
  return run.tape()
}

export function noHit(project: Project, data: unknown) {
  const check = reviewWave(project, data)
  return check.verified && check.complete && check.actual.hits === 0
}
```

第三个参数是已执行的帧数。传 0 停在最初，`lastInput` 此时为空。接手后此前的按键、指针和战场状态保留，从下一帧改用调用方输入。片段结束时若波次还在继续，也可接手。`reviewWave` 会同步复演并给出接触计数，`verified` 只表示与文件摘要相符，检查完整示范时还要检查 `complete`。交互式工具处理长片段时可参考[分帧定位](../src/workshop/scrub.ts)。

[战斗测试](../tests/combat.test.mjs) · [菜单测试](../tests/menu.test.mjs) · [敌方策略](../tests/strategy.test.mjs) · [擦弹加成](../tests/graze-bonus.test.mjs) · [性能实测](PERFORMANCE.md) · [API](API.md)
