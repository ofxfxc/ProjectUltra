# 事件索引

[主页](../README.md) · [调用与因果](EVENTS.md) · [插件](PLUGINS.md) · [类型手册](API.md)

当前有 171 个具名事件，其中 59 个可以通过 `event.cancel()` 拦截。只想停止后续普通监听器时用 `event.stop()`。取消只能影响尚未发生的默认动作，无法撤回已经执行的脚本。

点击事件名查看声明。`target` 用于精确过滤，可能是字符串、编号或对象本身。`data` 是监听器读写的参数。部分目标依赖上下文，可能为空。标有「直订」的事件只有在显式注册该事件时才会采样，打开全局跟踪不能替代订阅。

工作台按 F3 打开「事件索引」。可以用三种语言查找，也能从跟踪记录定位到某个事件。另见 [脚本自定义通道](../src/engine/events/game-events.ts) 和 [Topic](API.md#engine-Topic)。

## 用法

```ts
import type { Plugin } from 'project-ultra'

export const inspect: Plugin = {
  id: 'tutorial/inspect', api: 1,
  setup(api) {
    api.on('menu:open', ({ data, target }) => {
      console.log(target, data.path)
    })
  },
}
```

[`action`](#signal-action) · [`activity`](#signal-activity) · [`ai`](#signal-ai) · [`animation`](#signal-animation) · [`arena`](#signal-arena) · [`battle`](#signal-battle) · [`bullet`](#signal-bullet) · [`camera`](#signal-camera) · [`campaign`](#signal-campaign) · [`checkpoint`](#signal-checkpoint) · [`dialogue`](#signal-dialogue) · [`drop`](#signal-drop) · [`enemy`](#signal-enemy) · [`follower`](#signal-follower) · [`game`](#signal-game) · [`lineup`](#signal-lineup) · [`locale`](#signal-locale) · [`memory`](#signal-memory) · [`menu`](#signal-menu) · [`npc`](#signal-npc) · [`object`](#signal-object) · [`panel`](#signal-panel) · [`particle`](#signal-particle) · [`pickup`](#signal-pickup) · [`plan`](#signal-plan) · [`platform`](#signal-platform) · [`plugin`](#signal-plugin) · [`room`](#signal-room) · [`scene`](#signal-scene) · [`script`](#signal-script) · [`sense`](#signal-sense) · [`shop`](#signal-shop) · [`simulation`](#signal-simulation) · [`state`](#signal-state) · [`storage`](#signal-storage) · [`store`](#signal-store) · [`team`](#signal-team) · [`tile`](#signal-tile) · [`timing`](#signal-timing) · [`trigger`](#signal-trigger) · [`wave`](#signal-wave) · [`world`](#signal-world)

<a id="signal-action"></a>

## action

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-action-blocked"></a>[`action:blocked`](../src/engine/encounter/events.ts#L147) | 一项已确认的行动在实际结算时失效，资源未扣除。reason 给出原因，原行动仍有战报。 | — | `result.blocked` | `{ battle: Encounter result: ActionResult index: number reason: NonNullable<ActionResult['blocked']> }` |
| <a id="signal-action-change"></a>[`action:change`](../src/engine/encounter/events.ts#L154) | 生命、状态或其他战斗值发生变化。敌我用不同目标标识。 | — | `actor / agent.id` | `{ battle: Encounter; change: BattleChange; result?: ActionResult }` |
| <a id="signal-action-cue"></a>[`action:cue`](../src/engine/encounter/events.ts#L143) | 演出经过开始、命中、结束或跳过时标。 | — | `command.kind` | `ActionCue` |
| <a id="signal-action-reject"></a>[`action:reject`](../src/engine/encounter/events.ts#L141) | 结算出错并撤回本轮计划。issue 包含故障位置。 | — | `command.kind` | `{ battle: Encounter; issue: Incident; plan?: Plan }` |
| <a id="signal-action-result"></a>[`action:result`](../src/engine/encounter/events.ts#L145) | 一个队员的行动已结算，接下来逐条发送变化。 | — | `result.plan.actor` | `{ battle: Encounter; result: ActionResult; index: number }` |

<a id="signal-activity"></a>

## activity

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-activity-before"></a>[`activity:before`](../src/engine/events/activity.ts#L38) | 临时活动压入栈前，可阻止它接管输入。 | 是 | `options.id` | `{ options: Readonly<ActivityOptions> }` |
| <a id="signal-activity-enter"></a>[`activity:enter`](../src/engine/events/activity.ts#L40) | 活动已压入栈，启动函数即将执行。 | — | `activity.id` | `{ activity: Activity }` |
| <a id="signal-activity-input"></a>[`activity:input`](../src/engine/events/activity.ts#L42) | 独占按键的活动即将处理输入。可修改或跳过本步操作。 | 是 | `activity.id` | `ActivityInput` |
| <a id="signal-activity-leave"></a>[`activity:leave`](../src/engine/events/activity.ts#L44) | 活动退出。检查原因和完成时的返回值。 | — | `activity.id` | `ActivityEnd` |

<a id="signal-ai"></a>

## ai

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-ai-before"></a>[`ai:before`](../src/engine/logic/utility.ts#L42) | 改变提议或阻止行动切换。取消会保留原动作。 | 是 | `agent.id` | `Decision` |
| <a id="signal-ai-change"></a>[`ai:change`](../src/engine/logic/utility.ts#L44) | 已提交本次选择，旧动作进入冷却。 | — | `agent.id` | `Readonly<Decision>` |

<a id="signal-animation"></a>

## animation

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-animation-before"></a>[`animation:before`](../src/engine/motion/model.ts#L47) | 显式切换片段前可修改目标、过渡时间或取消。 | 是 | `track.id` | `PlayRequest` |
| <a id="signal-animation-cue"></a>[`animation:cue`](../src/engine/motion/model.ts#L51) | 到达关键帧。at 为在这次 step 中经过的实际秒数。 | — | `track.id` | `Marker & { track: PoseView }` |
| <a id="signal-animation-end"></a>[`animation:end`](../src/engine/motion/model.ts#L53) | 播放完最后一帧并停住。 | — | `track.id` | `{ track: PoseView; clip: string }` |
| <a id="signal-animation-play"></a>[`animation:play`](../src/engine/motion/model.ts#L49) | 显式切换或自动衔接到下一段动画。 | — | `track.id` | `{ track: PoseView; from: string; to: string }` |

<a id="signal-arena"></a>

## arena

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-arena-create"></a>[`arena:create`](../src/engine/arena/events.ts#L25) | 弹幕场已创建。可安装本场的控制和运动规则。 | — | `arena` | `{ arena: Arena }` |
| <a id="signal-arena-dispose"></a>[`arena:dispose`](../src/engine/arena/events.ts#L27) | 场地正在清理。应集中释放本场数据。 | — | `arena` | `{ arena: Arena }` |
| <a id="signal-arena-mode"></a>[`arena:mode`](../src/engine/arena/events.ts#L33) | 切换心的控制模式之前。可替换 mode。 | 是 | `arena` | `{ arena: Arena; previous: SoulMode; mode: SoulMode }` |
| <a id="signal-arena-morph"></a>[`arena:morph`](../src/engine/arena/events.ts#L37) | 变换凸轮廓之前。可改写归一化顶点、持续时间或取消。 | 是 | `arena` | `{ arena: Arena; outline?: Outline; seconds: number }` |
| <a id="signal-arena-morphed"></a>[`arena:morphed`](../src/engine/arena/events.ts#L39) | 轮廓已到达目标且灵魂已进入边界。被替换的轮廓不会发出此事件。 | — | `arena` | `{ arena: Arena; outline?: Outline }` |
| <a id="signal-arena-reshape"></a>[`arena:reshape`](../src/engine/arena/events.ts#L35) | 战斗框准备变形。可改位置、尺寸、角度和过渡时长。 | 是 | `arena` | `{ arena: Arena; pose: Partial<BoardPose>; seconds: number }` |
| <a id="signal-arena-step"></a>[`arena:step`](../src/engine/arena/events.ts#L31) | 每个物理步运行弹幕脚本之前。适合批量处理。 | — | `arena` | `{ arena: Arena; dt: number; held: ReadonlySet<string> }` |
| <a id="signal-arena-volley"></a>[`arena:volley`](../src/engine/arena/events.ts#L29) | 同一来源的一组发射刚开始。可用来触发敌人抬手和后坐。 | — | `volley.source` | `ProjectileEvent & { volley: Readonly<Volley> }` |

<a id="signal-battle"></a>

## battle

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-battle-beforeExit"></a>[`battle:beforeExit`](../src/engine/encounter/events.ts#L174) | 准备撤离。可改写 exit 保存策略或拒绝撤离。 | 是 | `exit.id` | `{ battle: Encounter; exit: Departure }` |
| <a id="signal-battle-closed"></a>[`battle:closed`](../src/engine/events/game-events.ts#L86) | 旧战斗已释放，地图对白或探索已恢复。 | — | `battle.id` | `{ game: Game; battle: Encounter; result: 'won' \| 'lost' \| 'escaped' }` |
| <a id="signal-battle-damage"></a>[`battle:damage`](../src/engine/encounter/events.ts#L162) | 对一名队员算伤害之前。可改 damage 或免除本次伤害。 | 是 | `index` | `{ battle: Encounter; index: number; damage: number; source?: number }` |
| <a id="signal-battle-dispose"></a>[`battle:dispose`](../src/engine/events/game-events.ts#L88) | 战斗即将释放。独立练习和重试替换也会触发。 | — | `battle.id` | `{ battle: Encounter }` |
| <a id="signal-battle-exit"></a>[`battle:exit`](../src/engine/encounter/events.ts#L176) | 撤离已获准。剧情战斗仍需确认结果才返回地图。 | — | `exit.id` | `{ battle: Encounter; exit: Departure }` |
| <a id="signal-battle-hurt"></a>[`battle:hurt`](../src/engine/encounter/events.ts#L164) | 队员实际扣血，数值已经过防御和吸收。 | — | `index` | `{ battle: Encounter; index: number; damage: number; source?: number }` |
| <a id="signal-battle-input"></a>[`battle:input`](../src/engine/encounter/events.ts#L168) | 战斗逻辑步之前。可改按键、指针或步长。 | 是 | `battle.id` | `BattleInput` |
| <a id="signal-battle-result"></a>[`battle:result`](../src/engine/events/game-events.ts#L84) | 剧情战斗结果已确认。此时仍可写入待提交的战斗记忆。 | — | `battle.id` | `{ battle: Encounter; result: 'won' \| 'lost' \| 'escaped' }` |
| <a id="signal-battle-retry"></a>[`battle:retry`](../src/engine/events/game-events.ts#L82) | 即将以当前检查点重试，可拦截本次重开。 | 是 | `battle.id` | `{ battle: Encounter; attempt: number; assisted: boolean }` |
| <a id="signal-battle-round"></a>[`battle:round`](../src/engine/encounter/events.ts#L166) | 战斗进入新的选令轮次。 | — | `battle.id` | `{ battle: Encounter; round: number }` |
| <a id="signal-battle-stage"></a>[`battle:stage`](../src/engine/encounter/events.ts#L172) | 战斗界面进入新阶段。轮到下一位队员也会重新进入指令页。 | — | `stage` | `{ battle: Encounter; from: Stage; stage: Stage }` |
| <a id="signal-battle-start"></a>[`battle:start`](../src/engine/events/game-events.ts#L80) | 战斗配置就绪，各敌人即将入场。 | — | `battle.id` | `{ battle: Encounter }` |
| <a id="signal-battle-status"></a>[`battle:status`](../src/engine/encounter/events.ts#L88) | 操作或逻辑步提交后，报告队员和敌人临时效果的新增、更新或移除。目标是效果 ID。 | — | `status.id` | `BattleStatusDelta` |
| <a id="signal-battle-step"></a>[`battle:step`](../src/engine/encounter/events.ts#L170) | 这一帧的战斗逻辑已处理。 | — | `battle.id` | `BattleInput` |
| <a id="signal-battle-tp"></a>[`battle:tp`](../src/engine/encounter/events.ts#L110) | 进入战斗或已结算 TP、预留余额、消耗预览、黑暗状态变化。重绘不触发。 | — | `battle.id` | `{ battle: Encounter; previous?: TensionReadout; current: TensionReadout }` |
| <a id="signal-battle-tpAdjusted"></a>[`battle:tpAdjusted`](../src/engine/encounter/events.ts#L114) | 脚本请求已处理。报告实际变化，包含触顶和被预留挡住的零变化。 | — | `source` | `{ battle: Encounter source: string amount: number applied: number previous: number current: number }` |
| <a id="signal-battle-tpRequest"></a>[`battle:tpRequest`](../src/engine/encounter/events.ts#L112) | 脚本申请增加或抽走已到账 TP。可以取消或重写 amount。 | 是 | `source` | `{ battle: Encounter; source: string; amount: number }` |
| <a id="signal-battle-vitals"></a>[`battle:vitals`](../src/engine/encounter/events.ts#L90) | 操作或逻辑步提交后，生命、护盾、倒地、防御、饶恕、疲惫、阶段或在场情况改变。目标是单位实例 ID。 | — | `current.unit` | `VitalsChange` |

<a id="signal-bullet"></a>

## bullet

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-bullet-before"></a>[`bullet:before`](../src/engine/arena/events.ts#L41) | 创建弹体之前。修改 shot 影响本次发射。 | 是 | `shot.source / arena.source` | `{ arena: Arena; shot: Shot }` |
| <a id="signal-bullet-contact"></a>[`bullet:contact`](../src/engine/arena/events.ts#L49) | 物理接触已确认。检查命中、擦弹、格挡或拾取等种类。 | — | `bullet` | `ProjectileEvent & { contact: Contact }` |
| <a id="signal-bullet-overlap"></a>[`bullet:overlap`](../src/engine/arena/events.ts#L47) 直订 | 预判进入判定区域。可略过本次接触检查，不代表已经命中。 | 是 | `bullet` | `ProjectileEvent & { dt: number; moving: boolean; distanceSquared: number }` |
| <a id="signal-bullet-remove"></a>[`bullet:remove`](../src/engine/arena/events.ts#L51) | 单发弹体即将移除。整场释放时请使用场地作用域。 | — | `bullet` | `ProjectileEvent & { reason: Removal }` |
| <a id="signal-bullet-spawn"></a>[`bullet:spawn`](../src/engine/arena/events.ts#L43) | 弹体实例已创建。可为单发安装独立行为。 | — | `bullet` | `ProjectileEvent` |
| <a id="signal-bullet-tick"></a>[`bullet:tick`](../src/engine/arena/events.ts#L45) 直订 | 显式监听后，每个活动弹体自身更新之前触发。 | — | `bullet` | `ProjectileEvent & { dt: number }` |

<a id="signal-camera"></a>

## camera

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-camera-aim"></a>[`camera:aim`](../src/engine/view/events.ts#L32) | 跟随器取样前可改写目标的三维坐标，取消则这一次保持焦点。 | 是 | `camera.id` | `{ camera: CameraRig; subject: string; point: Point3 }` |
| <a id="signal-camera-before"></a>[`camera:before`](../src/engine/view/events.ts#L34) | 转场开始前。可改写目标、时长或缓动，也可取消并保留已有过渡。 | 是 | `camera.id` | `CameraMove` |
| <a id="signal-camera-bind"></a>[`camera:bind`](../src/engine/view/events.ts#L28) | 当前房间已注册一台可访问的镜头。房间退出或镜头释放时撤销。 | — | `view.id` | `{ world: World; view: WorldCamera }` |
| <a id="signal-camera-end"></a>[`camera:end`](../src/engine/view/events.ts#L40) | 镜头到位、被新请求接替或主动停止。reason 区分三种结果。 | — | `camera.id` | `CameraFrame & { reason: 'complete' \| 'replaced' \| 'cancelled' }` |
| <a id="signal-camera-input"></a>[`camera:input`](../src/engine/view/events.ts#L30) | 手动切换视角之前，可改写方向或取消。 | 是 | `view.id` | `CameraInput` |
| <a id="signal-camera-start"></a>[`camera:start`](../src/engine/view/events.ts#L36) | 已接收一次新的相机动作。 | — | `camera.id` | `CameraFrame` |
| <a id="signal-camera-step"></a>[`camera:step`](../src/engine/view/events.ts#L38) | 镜头经过一个实际模拟步。投影和屏幕拾取不会推进进度。 | — | `camera.id` | `CameraFrame` |

<a id="signal-campaign"></a>

## campaign

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-campaign-after"></a>[`campaign:after`](../src/engine/transactions.ts#L40) | 交易已提交并解锁。此时可以安全发起下一笔。 | — | `action.kind` | `{ campaign: Campaign; action: Transaction }` |
| <a id="signal-campaign-before"></a>[`campaign:before`](../src/engine/transactions.ts#L38) | 准备结算交易、奖励、道具或装备。可拒绝整笔操作。 | 是 | `action.kind` | `{ campaign: Campaign; action: Transaction }` |

<a id="signal-checkpoint"></a>

## checkpoint

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-checkpoint-before"></a>[`checkpoint:before`](../src/engine/archive.ts#L42) | 建立快照之前可修改槽位或取消。 | 是 | `point` | `CheckpointRequest` |
| <a id="signal-checkpoint-result"></a>[`checkpoint:result`](../src/engine/archive.ts#L50) | 一次写入的结果。记录结果时不附带整份玩家进度。 | — | `point` | `{ game: Game; point: string; slot: number; result: CheckpointResult }` |
| <a id="signal-checkpoint-transfer"></a>[`checkpoint:transfer`](../src/engine/archive.ts#L44) | 按 export 或 import 取消存档文件操作。导入在确认后派发，事件不携带文件内容。 | 是 | `action` | `{ readonly game: Game readonly action: 'export' \| 'import' readonly slot?: number }` |

<a id="signal-dialogue"></a>

## dialogue

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-dialogue-before"></a>[`dialogue:before`](../src/engine/world/events.ts#L144) | 提交台词或分支之前。改 index 可选择其他可见选项。 | 是 | `npc` | `DialogueDecision` |
| <a id="signal-dialogue-commit"></a>[`dialogue:commit`](../src/engine/world/events.ts#L146) | 当前选择已接受。剧情可能正在等待战斗或商店返回。 | — | `npc` | `DialogueDecision` |
| <a id="signal-dialogue-end"></a>[`dialogue:end`](../src/engine/world/events.ts#L148) | 本次剧本已结束。可以交给下一个对象继续发言。 | — | `npc` | `{ world: World; npc: string }` |
| <a id="signal-dialogue-focus"></a>[`dialogue:focus`](../src/engine/world/events.ts#L142) | 对话光标换到了另一个可见选项。 | — | `npc` | `{ world: World; npc: string; index: number }` |
| <a id="signal-dialogue-line"></a>[`dialogue:line`](../src/engine/world/events.ts#L140) | 当前可见台词和分支就绪。 | — | `npc` | `{ world: World; npc: string; line: Dialogue }` |

<a id="signal-drop"></a>

## drop

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-drop-before"></a>[`drop:before`](../src/engine/world/drops.ts#L33) | 按剧情条件过滤并抽样之前。取消不消耗随机数。 | 是 | `id` | `DropRequest` |
| <a id="signal-drop-result"></a>[`drop:result`](../src/engine/world/drops.ts#L35) | 报告抽取和放置结果。物件仍存在时附带实例描述。 | — | `id` | `{ game: Game; id: string; room: string; result: DropResult; instance?: Entity }` |

<a id="signal-enemy"></a>

## enemy

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-enemy-enter"></a>[`enemy:enter`](../src/engine/encounter/events.ts#L125) | 敌人实例已完成初始化。可挂载当前个体的行为。 | — | `agent.id` | `EnemyLife` |
| <a id="signal-enemy-intent"></a>[`enemy:intent`](../src/engine/encounter/events.ts#L135) | 个体给出了本轮意图。可以改写 intent 或取消出手。 | 是 | `agent.id` | `EnemyLife & { intent?: Intent }` |
| <a id="signal-enemy-leave"></a>[`enemy:leave`](../src/engine/encounter/events.ts#L127) | 敌人离场，个体作用域即将清理。可读取离场原因。 | — | `agent.id` | `EnemyLife & { reason: Resolution }` |
| <a id="signal-enemy-phase"></a>[`enemy:phase`](../src/engine/encounter/events.ts#L129) | 敌人切换阶段。包含从 0 计的前后编号，规则触发时附达标原因、用时与双方路线进度。 | — | `agent.id` | `EnemyLife & { previous: number; phase: number; crossing?: PhaseCrossing }` |
| <a id="signal-enemy-select"></a>[`enemy:select`](../src/engine/encounter/events.ts#L133) | 招式抽签后、执行前。可将 move 改为同层有效候选或取消，不扣次数。 | 是 | `agent.id` | `EnemyLife & { proposal: MoveDecision; move?: string }` |
| <a id="signal-enemy-skip"></a>[`enemy:skip`](../src/engine/encounter/events.ts#L131) | 因状态跳过本次出手。状态为快照。此时解除只影响后续机会，不补抽招式。 | — | `agent.id` | `EnemyLife & { status: Readonly<BattleStatus> }` |
| <a id="signal-enemy-withdraw"></a>[`enemy:withdraw`](../src/engine/encounter/events.ts#L108) | 敌人暂时离开，随即清理本次上场的作用域。不会结算招募或胜负。 | — | `agent.id` | `EnemyLife` |

<a id="signal-follower"></a>

## follower

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-follower-motion"></a>[`follower:motion`](../src/engine/world/events.ts#L114) | 正在独立行走的队员本子步的真实位移，含受阻与抵达。 | — | `$allyN` | `FollowerMove` |
| <a id="signal-follower-order"></a>[`follower:order`](../src/engine/world/events.ts#L110) | 离队、停步或归队前改写或取消指令。 | 是 | `$allyN` | `FollowerRequest` |
| <a id="signal-follower-state"></a>[`follower:state`](../src/engine/world/events.ts#L112) | 接受新指令、受阻、重新起步、抵达或归队时通知。 | — | `$allyN` | `FollowerChange` |

<a id="signal-game"></a>

## game

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-game-dispose"></a>[`game:dispose`](../src/engine/events/game-events.ts#L72) | 活动战斗已释放，即将清理游戏作用域。 | — | `game.project.id` | `{ game: Game }` |
| <a id="signal-game-restore"></a>[`game:restore`](../src/engine/events/game-events.ts#L70) | 存档数据已切换，房间和待恢复的战斗即将激活。 | — | `game.project.id` | `{ game: Game }` |
| <a id="signal-game-start"></a>[`game:start`](../src/engine/events/game-events.ts#L66) | 内容和启动插件就绪，即将激活初始房间。 | — | `game.project.id` | `{ game: Game }` |

<a id="signal-lineup"></a>

## lineup

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-lineup-before"></a>[`lineup:before`](../src/engine/encounter/events.ts#L102) | 换阵提交前可修改 changes 或取消整批调动。 | 是 | `battle.id` | `LineupRequest` |
| <a id="signal-lineup-change"></a>[`lineup:change`](../src/engine/encounter/events.ts#L104) | 双方阵容已变，临时离场作用域已释放，新上场个体已装配。 | — | `battle.id` | `LineupRequest & { result: DeploymentResult }` |
| <a id="signal-lineup-reject"></a>[`lineup:reject`](../src/engine/encounter/events.ts#L106) | 换阵校验失败，整批未提交。 | — | `battle.id` | `LineupRequest & { issue: Incident }` |

<a id="signal-locale"></a>

## locale

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-locale-change"></a>[`locale:change`](../src/engine/events/game-events.ts#L68) | 语言已切换。可刷新缓存的排版和文案。 | — | `locale` | `{ game: Game; locale: string; previous: string }` |

<a id="signal-memory"></a>

## memory

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-memory-change"></a>[`memory:change`](../src/engine/events/game-events.ts#L78) | 命名空间内的值已改变。battle 存在时来自战斗草稿。 | — | `space` | `Change & { battle?: Encounter }` |

<a id="signal-menu"></a>

## menu

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-menu-after"></a>[`menu:after`](../src/engine/encounter/events.ts#L191) | 按钮逻辑已处理。行动是否提交请看 plan:after。 | — | `key` | `MenuSelection` |
| <a id="signal-menu-back"></a>[`menu:back`](../src/engine/encounter/events.ts#L201) | 返回上级或撤销上一名队员的行动之前。 | 是 | `path[-1] / stage` | `CommandContext & { stage: Stage }` |
| <a id="signal-menu-before"></a>[`menu:before`](../src/engine/encounter/events.ts#L182) | 尝试确认战斗选项，锁定状态尚未检查。 | 是 | `key` | `MenuSelection` |
| <a id="signal-menu-blocked"></a>[`menu:blocked`](../src/engine/encounter/events.ts#L184) | 前置拦截后仍不可用的选项。option.obstacle 可进一步定位队员或所缺 TP，不会发送 menu:after。 | — | `key` | `MenuSelection & { reason: NonNullable<Option['obstacle']>['reason'] \| 'locked' message: string }` |
| <a id="signal-menu-change"></a>[`menu:change`](../src/engine/encounter/events.ts#L193) 直订 | 指令树或明细的增删、换序、锁定与恢复。按稳定键比较，重绘不派发。 | — | `battle.id` | `MenuChange` |
| <a id="signal-menu-contact"></a>[`menu:contact`](../src/engine/encounter/events.ts#L178) | 菜单危险物碰到光标。可以调整伤害和保护时间。 | 是 | `hazard.id` | `MenuContact` |
| <a id="signal-menu-focus"></a>[`menu:focus`](../src/engine/encounter/events.ts#L197) | 战斗光标移动到了另一个选项。 | — | `key` | `MenuSelection` |
| <a id="signal-menu-hurt"></a>[`menu:hurt`](../src/engine/encounter/events.ts#L180) | 菜单接触已结算。damage 为实际数值。 | — | `hazard.id` | `MenuContact` |
| <a id="signal-menu-inspect"></a>[`menu:inspect`](../src/engine/encounter/events.ts#L199) | 按下菜单键查看光标当前选项。不会预留资源或提交指令。 | 是 | `key` | `MenuSelection` |
| <a id="signal-menu-open"></a>[`menu:open`](../src/engine/encounter/events.ts#L189) | 即将从父命令打开下级列表。可拦截、换页或改写子项。 | 是 | `key` | `MenuSelection` |
| <a id="signal-menu-page"></a>[`menu:page`](../src/engine/encounter/events.ts#L195) 直订 | 菜单可见页、容量或页内入口切换。仅移动同页光标不触发，离开或暂停时 current 为空。 | — | `battle.id` | `{ battle: Encounter; previous?: MenuPage; current?: MenuPage }` |
| <a id="signal-menu-target"></a>[`menu:target`](../src/engine/encounter/events.ts#L123) | 打开目标页、移动至另一目标、目标读数变化或退出选取。离开时 current 为空。 | — | `actor / agent.id` | `{ battle: Encounter; previous?: TargetReadout; current?: TargetReadout }` |

<a id="signal-npc"></a>

## npc

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-npc-before"></a>[`npc:before`](../src/engine/world/events.ts#L134) | 按键、接触或脚本发起互动，尚未打开剧本。 | 是 | `npc.id` | `{ world: World; npc: NPC; source: 'key' \| 'contact' \| 'script' }` |
| <a id="signal-npc-drive"></a>[`npc:drive`](../src/engine/world/events.ts#L78) 直订 | 逐个可见移动角色设定临时目标或暂停本步。 | 是 | `npc.id` | `NpcDrive` |
| <a id="signal-npc-interact"></a>[`npc:interact`](../src/engine/world/events.ts#L138) | 互动已接受。首句和自动事件即将执行。 | — | `npc.id` | `{ world: World; npc: NPC; source: 'key' \| 'contact' \| 'script' }` |
| <a id="signal-npc-motion"></a>[`npc:motion`](../src/engine/world/events.ts#L80) 直订 | 移动角色完成子步。可以检查抵达、受阻与接触。 | — | `npc.id` | `NpcMotion` |
| <a id="signal-npc-order"></a>[`npc:order`](../src/engine/world/events.ts#L82) | 一段新路线或控制命令生效前，允许重写或取消。 | 是 | `npc.id` | `NpcRequest` |
| <a id="signal-npc-signal"></a>[`npc:signal`](../src/engine/world/events.ts#L136) | 巡逻对象发来状态变化或追逐信号。 | — | `npc.id` | `{ world: World; npc: NPC; signal: FieldSignal }` |
| <a id="signal-npc-state"></a>[`npc:state`](../src/engine/world/events.ts#L84) | 临时路线的接受、状态变化与到点通知。point 与 cue 对应刚刚抵达的点。 | — | `npc.id` | `NpcChange` |

<a id="signal-object"></a>

## object

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-object-before"></a>[`object:before`](../src/engine/world/events.ts#L102) | 放置、移除或还原对象之前。放置时可修改 instance，保留原目标。 | 是 | `id` | `ObjectRequest` |
| <a id="signal-object-change"></a>[`object:change`](../src/engine/world/events.ts#L104) | 地图对象变更已生效。before 和 after 给出变更前后的定义。 | — | `id` | `ObjectRequest & { before?: NPC; after?: NPC }` |

<a id="signal-panel"></a>

## panel

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-panel-after"></a>[`panel:after`](../src/engine/panels.ts#L127) | 所选面板动作已经执行。 | — | `entry.key` | `PanelSelection` |
| <a id="signal-panel-before"></a>[`panel:before`](../src/engine/panels.ts#L125) | 选项执行前。可拦截本次按键，修改列表后按键名复查。 | 是 | `entry.key` | `PanelSelection` |
| <a id="signal-panel-close"></a>[`panel:close`](../src/engine/panels.ts#L121) | 离开当前面板，可能即将进入其他页面。 | — | `page` | `PanelContext` |
| <a id="signal-panel-focus"></a>[`panel:focus`](../src/engine/panels.ts#L123) | 探索菜单光标选中一行。 | — | `entry.key` | `PanelSelection` |
| <a id="signal-panel-open"></a>[`panel:open`](../src/engine/panels.ts#L119) | 探索面板或子页已打开。 | — | `page` | `PanelContext` |
| <a id="signal-panel-tab"></a>[`panel:tab`](../src/engine/panels.ts#L117) | 装备、背包和招募页签切换前。可取消或重定向到另一队员。 | 是 | `to` | `PanelTab` |

<a id="signal-particle"></a>

## particle

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-particle-before"></a>[`particle:before`](../src/engine/particles.ts#L44) | 生成粒子之前。可改种子参数或取消发射。 | 是 | `group` | `{ group: string; seed: ParticleSeed }` |
| <a id="signal-particle-born"></a>[`particle:born`](../src/engine/particles.ts#L46) | 粒子已进入对象池。 | — | `particle` | `{ particle: Particle }` |
| <a id="signal-particle-end"></a>[`particle:end`](../src/engine/particles.ts#L50) | 粒子寿命结束、被移除或发生异常。 | — | `particle` | `{ particle: Particle; reason: 'expired' \| 'removed' \| 'fault' }` |
| <a id="signal-particle-tick"></a>[`particle:tick`](../src/engine/particles.ts#L48) 直订 | 当前粒子执行自定义更新和运动之前。 | — | `particle` | `{ particle: Particle; dt: number }` |

<a id="signal-pickup"></a>

## pickup

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-pickup-before"></a>[`pickup:before`](../src/engine/world/loot.ts#L23) | 物件仍可见时调整奖励和上限，或取消本次领取。 | 是 | `npc.id` | `PickupRequest` |
| <a id="signal-pickup-result"></a>[`pickup:result`](../src/engine/world/loot.ts#L25) | 领取结果。成功时库存与场景已经同时生效。 | — | `npc.id` | `PickupRequest & { result: PickupResult }` |

<a id="signal-plan"></a>

## plan

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-plan-after"></a>[`plan:after`](../src/engine/encounter/events.ts#L207) | 队员行动已成功预留资源并排入队列。 | — | `command.kind` | `PlanRequest` |
| <a id="signal-plan-before"></a>[`plan:before`](../src/engine/encounter/events.ts#L203) | 行动排入队列前。改写 command 后仍需通过目标和资源检查。 | 是 | `command.kind` | `PlanRequest` |
| <a id="signal-plan-rejected"></a>[`plan:rejected`](../src/engine/encounter/events.ts#L205) | 修改后的计划仍未通过预留检查。主动取消的请求不属于拒绝。 | — | `request.command.kind` | `PlanRequest` |

<a id="signal-platform"></a>

## platform

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-platform-contact"></a>[`platform:contact`](../src/engine/world/events.ts#L100) | 立足或离开平台、实体地形和边界。 | — | `surface / controller.id` | `PlatformContact` |
| <a id="signal-platform-jump"></a>[`platform:jump`](../src/engine/world/events.ts#L98) | 可修改横版起跳力度或取消跳跃。 | 是 | `controller.id` | `PlatformJump` |

<a id="signal-plugin"></a>

## plugin

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-plugin-load"></a>[`plugin:load`](../src/engine/events/game-events.ts#L74) | 插件安装完成。 | — | `id` | `{ id: string }` |
| <a id="signal-plugin-unload"></a>[`plugin:unload`](../src/engine/events/game-events.ts#L76) | 插件即将卸载。此次回调结束后清理插件资源。 | — | `id` | `{ id: string }` |

<a id="signal-room"></a>

## room

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-room-before"></a>[`room:before`](../src/engine/world/events.ts#L128) | 换房前。可改目的地、落脚点和朝向，或保留原场景。 | 是 | `from` | `Travel` |
| <a id="signal-room-enter"></a>[`room:enter`](../src/engine/world/events.ts#L132) | 初次入场、换房或读档后，当前房间已激活。 | — | `room.id` | `RoomVisit & { reason: 'start' \| 'travel' \| 'restore' }` |
| <a id="signal-room-leave"></a>[`room:leave`](../src/engine/world/events.ts#L130) | 目的地已通过校验，旧房间的作用域尚未释放。 | — | `from` | `Travel` |

<a id="signal-scene"></a>

## scene

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-scene-cue"></a>[`scene:cue`](../src/engine/world/events.ts#L160) | 时间轴走到轨道起点。可取消该提示音。重绘、定位和跳过不会补发。 | 是 | `cue` | `{ world: World; id: string; index: number; cue: string; at: number; sound?: string }` |
| <a id="signal-scene-end"></a>[`scene:end`](../src/engine/world/events.ts#L162) | 过场结束或跳过。可检查 skipped。 | — | `id` | `{ world: World; id: string; skipped: boolean }` |
| <a id="signal-scene-start"></a>[`scene:start`](../src/engine/world/events.ts#L158) | 播放器准备启动过场。可拦截本次演出。 | 是 | `id` | `{ world: World; id: string }` |

<a id="signal-script"></a>

## script

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-script-after"></a>[`script:after`](../src/engine/world/events.ts#L152) | 剧情动作、信号和自定函数已处理。 | — | `npc?` | `StoryAction` |
| <a id="signal-script-before"></a>[`script:before`](../src/engine/world/events.ts#L150) | 剧情效果落地前，允许替换或撤销单个 event。 | 是 | `npc?` | `StoryAction` |

<a id="signal-sense"></a>

## sense

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-sense-enter"></a>[`sense:enter`](../src/engine/world/events.ts#L118) | 持续感知达到指定时长。scope 随本次相遇结束。 | — | `sensor` | `Detection` |
| <a id="signal-sense-leave"></a>[`sense:leave`](../src/engine/world/events.ts#L122) | 观察者失去目标或目标实例更换。通知后释放本次相遇的作用域。 | — | `sensor` | `Detection` |
| <a id="signal-sense-stay"></a>[`sense:stay`](../src/engine/world/events.ts#L120) | 目标仍在感知范围内。派发间隔由观察规则指定。 | — | `sensor` | `Detection` |

<a id="signal-shop"></a>

## shop

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-shop-close"></a>[`shop:close`](../src/engine/world/events.ts#L156) | 商店已关闭，即将显示后续剧情。 | — | `id` | `{ world: World; id: string }` |
| <a id="signal-shop-open"></a>[`shop:open`](../src/engine/world/events.ts#L154) | 剧本进入商店，等待购物结束。 | — | `id` | `{ world: World; id: string }` |

<a id="signal-simulation"></a>

## simulation

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-simulation-step"></a>[`simulation:step`](../src/engine/events/game-events.ts#L64) 直订 | 共享时钟已前进。监听后每个活动模拟步派发一次。 | — | `phase` | `{ dt: number; phase: SimulationPhase; time: number }` |

<a id="signal-state"></a>

## state

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-state-before"></a>[`state:before`](../src/engine/logic/model.ts#L67) | 退出旧状态前。可修改目标或取消，原计时与监听保持不变。 | 是 | `machine.id` | `StateChange` |
| <a id="signal-state-change"></a>[`state:change`](../src/engine/logic/model.ts#L69) | 新状态路径和行为已经生效。 | — | `machine.id` | `Readonly<StateChange>` |

<a id="signal-storage"></a>

## storage

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-storage-before"></a>[`storage:before`](../src/engine/panels.ts#L112) | 玩家要求存取或补领，允许取消或更改件数。最终交易仍经 campaign:before。 | 是 | `item` | `StorageSelection & { amount: number }` |
| <a id="signal-storage-focus"></a>[`storage:focus`](../src/engine/panels.ts#L110) | 光标换到新的物品或来源栏。target 为物品下标的十进制文本。 | — | `item` | `StorageSelection` |
| <a id="signal-storage-result"></a>[`storage:result`](../src/engine/panels.ts#L114) | 一次界面操作已结束，success 表示交易已入账。 | — | `item` | `StorageSelection & { amount: number; success: boolean }` |

<a id="signal-store"></a>

## store

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-store-before"></a>[`store:before`](../src/engine/panels.ts#L99) | 点选、打开确认框或正式执行之前。可取消，执行时复查行键与成交条件。 | 是 | `key` | `StoreSelection & { readonly stage: 'choose' \| 'ask' \| 'commit' }` |
| <a id="signal-store-focus"></a>[`store:focus`](../src/engine/panels.ts#L97) | 店主选单的焦点变化。target 为行键。 | — | `key` | `StoreSelection` |
| <a id="signal-store-heard"></a>[`store:heard`](../src/engine/panels.ts#L108) | 最后一句话读完。中途退出不触发。 | — | `key` | `StoreSelection` |
| <a id="signal-store-line"></a>[`store:line`](../src/engine/panels.ts#L106) | 显示店主的下一句台词前，允许改写文本、速度和声线。 | — | `key` | `StoreSelection & { readonly index: number; text: Text; voice: number; speed: number }` |
| <a id="signal-store-result"></a>[`store:result`](../src/engine/panels.ts#L101) | 菜单动作完成或被拒绝。stage 为 ask 时只代表确认框是否打开。 | — | `key` | `StoreSelection & { readonly stage: 'choose' \| 'ask' \| 'commit' readonly success: boolean }` |

<a id="signal-team"></a>

## team

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-team-intents"></a>[`team:intents`](../src/engine/encounter/events.ts#L137) | 队伍合成攻击之前。可以替换整个意图列表。 | 是 | `battle.id` | `{ battle: Encounter; team: TeamTurn; intents: readonly AttackIntent[] }` |
| <a id="signal-team-ready"></a>[`team:ready`](../src/engine/encounter/events.ts#L139) | 编队、拦截与校验都完成后，公布本轮实际采用的行动快照。全被拦截时列表为空。 | — | `battle.id` | `{ battle: Encounter; round: number; accepted: readonly ReadyIntent[] }` |

<a id="signal-tile"></a>

## tile

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-tile-before"></a>[`tile:before`](../src/engine/world/events.ts#L86) | 整批改格前可重写 edits 或取消。目标为房间。 | 是 | `board.room` | `TileRequest` |
| <a id="signal-tile-change"></a>[`tile:change`](../src/engine/world/events.ts#L88) | 格子、地形与巡逻路径已同步更新。目标为房间。 | — | `board.room` | `{ world: World; board: TileBoard; changes: readonly TileChange[] }` |
| <a id="signal-tile-enter"></a>[`tile:enter`](../src/engine/world/events.ts#L90) 直订 | 主角移动进入格子。目标为图层。 | — | `cell.layer` | `TileCrossing` |
| <a id="signal-tile-leave"></a>[`tile:leave`](../src/engine/world/events.ts#L92) 直订 | 主角移动离开格子。目标为图层。 | — | `cell.layer` | `TileCrossing` |

<a id="signal-timing"></a>

## timing

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-timing-chart"></a>[`timing:chart`](../src/engine/encounter/events.ts#L92) | 计划收齐后、本轮计时前，改变队员顺序或间隔。取消时使用原始配置。 | 是 | `battle.id` | `TimingChart` |
| <a id="signal-timing-early"></a>[`timing:early`](../src/engine/encounter/events.ts#L96) | 过早按下未消耗当前行。remaining 为距开始接受输入的秒数。 | — | `hero.id` | `{ battle: Encounter; actor: number; remaining: number }` |
| <a id="signal-timing-input"></a>[`timing:input`](../src/engine/encounter/events.ts#L94) | 调整本步判定时间 dt 或确认标志 confirm。取消会暂停本步判定条。 | 是 | `battle.id` | `BattleInput & { confirm: boolean }` |
| <a id="signal-timing-judge"></a>[`timing:judge`](../src/engine/encounter/events.ts#L98) | 以 0 到 1 覆盖本次判定的 quality。取消使用原始成绩。 | 是 | `hero.id` | `StrikeGrade` |
| <a id="signal-timing-result"></a>[`timing:result`](../src/engine/encounter/events.ts#L100) | 当前队员的判定已生效，伤害尚未结算。 | — | `hero.id` | `Readonly<StrikeGrade>` |

<a id="signal-trigger"></a>

## trigger

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-trigger-after"></a>[`trigger:after`](../src/engine/logic/triggers.ts#L34) | 本次回调已正常完成。可按触发器 id 监听，group 标记所属规则组。 | — | `edge.id` | `TriggerEdge` |
| <a id="signal-trigger-before"></a>[`trigger:before`](../src/engine/logic/triggers.ts#L32) | 拦截一次进入、周期或离开。取消时保留计时和边沿，不会在下一帧重新进入。 | 是 | `edge.id` | `TriggerEdge` |

<a id="signal-wave"></a>

## wave

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-wave-contact"></a>[`wave:contact`](../src/engine/encounter/events.ts#L160) | 战斗处理弹体接触前。可改 contact，已发生的物理效果不会回滚。 | 是 | `agent.id?` | `{ battle: Encounter; contact: Contact; agent?: EnemyAgent }` |
| <a id="signal-wave-end"></a>[`wave:end`](../src/engine/encounter/events.ts#L158) | 波次报告已生成，尚未清理本波作用域。 | — | `battle.id` | `{ battle: Encounter; arena?: Arena; report: WaveReport }` |
| <a id="signal-wave-start"></a>[`wave:start`](../src/engine/encounter/events.ts#L156) | 战斗波次和独立作用域就绪。 | — | `battle.id` | `{ battle: Encounter; arena: Arena; scope: GameScope }` |

<a id="signal-world"></a>

## world

| 事件 | 触发时机和可改参数 | 可取消 | target | data |
| --- | --- | --- | --- | --- |
| <a id="signal-world-drive"></a>[`world:drive`](../src/engine/world/events.ts#L106) 直订 | 直接订阅后，在地图碰撞前替换本子步的速度和朝向。取消则停留原地，巡逻仍进行。 | 是 | `world.room.id` | `Drive` |
| <a id="signal-world-input"></a>[`world:input`](../src/engine/world/events.ts#L124) | 地图处理按键前。可替换按键集合和步长或跳过本步。 | 是 | `world.room.id` | `WorldInput` |
| <a id="signal-world-motion"></a>[`world:motion`](../src/engine/world/events.ts#L108) 直订 | 显式监听后，在每个移动子步采样队伍、实际位移和巡逻者。 | — | `world.room.id` | `Movement` |
| <a id="signal-world-pick"></a>[`world:pick`](../src/engine/world/events.ts#L96) | 已算出点击的可见物体与地面坐标。可重定向 object 或取消后续响应。 | 是 | `world.room.id` | `WorldPick` |
| <a id="signal-world-pressure"></a>[`world:pressure`](../src/engine/world/events.ts#L116) 直订 | 显式订阅后，在主角向障碍施压、持续推压和停止时按轴通知。目标是障碍物 ID。 | — | `obstacle.id` | `Pressure` |
| <a id="signal-world-step"></a>[`world:step`](../src/engine/world/events.ts#L126) | 地图输入处理和场地刷新完成。 | — | `world.room.id` | `WorldInput` |
| <a id="signal-world-tap"></a>[`world:tap`](../src/engine/world/events.ts#L94) | 空闲地图上的点击。point 为逻辑屏幕像素。取消后不再补发确认键。 | 是 | `world.room.id` | `{ world: World; point: Point }` |
