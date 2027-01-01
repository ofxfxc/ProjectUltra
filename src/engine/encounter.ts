export { menuPage, type MenuPage } from './encounter/menu-page.ts'
import { Readouts } from './encounter/readout.ts'
export {
  menuReadout,
  type MenuReadout,
  type MenuChange,
  type MenuEntryState,
  type MenuEntryChange,
} from './encounter/menu-change.ts'
export { type VitalsChange, type VitalsReadout, vitalsReadout } from './encounter/vitals.ts'
export { type BattleStatusDelta, statusReadout } from './encounter/status.ts'
export {
  targetReadout,
  tensionReadout,
  type TensionReadout,
  type TargetReadout,
} from './encounter/readout.ts'
import { Exclusive } from './events/exclusive.ts'
import { Lifecycle } from './encounter/lifecycle.ts'
import { CommandTree, type Row } from './encounter/tree.ts'
import type { BattleInput, Departure, MenuSelection, PlanRequest } from './encounter/events.ts'
import { synchronous } from './events/diagnostics.ts'
import {
  routeActivity,
  topActivity,
  advanceTime,
  EventBus,
  EventScope,
  Memory,
  type GameBus,
  type GameScope,
} from './events/index.ts'
import { WaveClock } from './encounter/transition.ts'
export type { WaveTransition, WaveFrame } from './encounter/transition.ts'
import { prepareBattle, type Retry } from './encounter/retry.ts'
export type { Retry, RetryAid } from './encounter/retry.ts'
import { prepareStrikes, stepStrikes } from './encounter/strikes.ts'
export type { TimingChart, StrikeGrade } from './encounter/strikes.ts'
import { type AttackTrack, attackPattern } from './encounter/timing.ts'
export { AttackTrack, type StrikeLane, type AttackPattern } from './encounter/timing.ts'
export { castPose, sampleCast, type CastTiming, type CastPose } from './encounter/cast.ts'
import { beat, cues, cuePoints } from './encounter/playback.ts'
export { beat, impactTime, playback, type EnemyPose, type HeroPose } from './encounter/playback.ts'
import { I18n, type Text } from './i18n.ts'
import { MenuTrack, rearrange, layout, capacity } from './encounter/menu.ts'
export {
  layout,
  partyBand,
  cursorPoint,
  type MenuButton,
  type ButtonBox,
  type MenuMove,
  type MenuPlacement,
  type MenuFrame,
  type MenuScript,
  type MenuContext,
  type MenuHazard,
} from './encounter/menu.ts'
import { BattleLineup, type Lineup } from './encounter/lineup.ts'
export type { Lineup, LineupPoint, LineupTicket, LineupRequest } from './encounter/lineup.ts'
import { Opposition } from './encounter/opposition.ts'
import { buildPractice } from './encounter/practice.ts'
export { practiceArena, practiceCount, practiceName, practiceTop } from './encounter/practice.ts'
export { composeWaves, createArena } from './encounter/strategy.ts'
export type { SpeechFrame } from './encounter/speech.ts'
import type { Point } from './arena.ts'
import { allyEffect, type Combat, type Command, type Hero, type Item, type Plan } from './combat.ts'
import { actions, options, type Stage } from './encounter/options.ts'
import type { EncounterSpec, Option, FeedbackSink } from './encounter/model.ts'
export type * from './encounter/model.ts'
export type { Stage } from './encounter/options.ts'

type Page = { stage: Stage; cursor: number; path: readonly string[] }

/** @brief 将一场战斗绑定到游戏实例。默认新建独立的事件、作用域和记忆。 */
export interface EncounterContext {
  id?: string
  story?: boolean
  events?: GameBus
  memory?: Memory
  deferStart?: boolean
  /** @brief 宿主额外检查剧情名册、资源或 DLC 条件，失败时抛错以拒绝换阵。 */
  validateDeployment?: (changes: import('./combat.ts').Deployment) => void
}

/**
 * @brief 串联多人指令、攻击判定、行动日志和弹幕的无界面控制器。
 * @details 每个实例只拥有一场遭遇的状态。可自定义界面或直接使用底层 Combat。
 */
export class Encounter {
  private readonly stepping = new Exclusive()
  private readonly readouts = new Readouts()
  private adjustingTP = false
  readonly combat: Combat
  readonly events: GameBus
  readonly scope: GameScope
  readonly memory: Memory
  readonly id: string
  readonly story: boolean
  private started = false
  private disposing = false
  readonly spec: EncounterSpec
  /** @brief 当前是本次遭遇的第几次尝试，从一开始。 */
  readonly attempt: number
  /** @brief 本次尝试是否启用了重试援助。 */
  readonly assisted: boolean
  /** @brief 战败后可选择的援助，尚未解锁时返回 undefined。 */
  get aid() {
    const aid = this.spec.retryAid
    return this.stage === 'lost' && aid && this.attempt >= aid.after ? aid : undefined
  }
  stage: Stage = 'command'
  cursor = 0
  /** @brief 从 0 开始的回合序号。 */
  get round() {
    return this.combat.round
  }
  /** @brief 正在进行的弹幕模拟。 */
  get arena() {
    return this.opposition.arena
  }
  /** @brief 弹幕进出场的进度。活动阶段时钟只由物理更新推进。 */
  get waveFrame() {
    return this.stage === 'wave' && this.arena
      ? this.waveClock.frame(this.elapsed, this.arena)
      : undefined
  }
  /** @brief 当前正在发言的敌人和已显示的台词。 */
  get speech() {
    return this.opposition.speech?.frame
  }
  /** @brief 向打字机提交当前台词的页界。只影响翻页和等待，不重跑敌方策略。 */
  setSpeechPages(ends: readonly number[]) {
    if (this.stage === 'speech') this.opposition.speech?.setPages(ends)
  }
  /** @brief 敌方当前意图，包含攻击目标与来源。 */
  get intents() {
    return this.opposition.intents
  }
  /** @brief 已完成的最近一波统计。 */
  get lastWave() {
    return this.opposition.previous
  }
  readonly i18n: I18n
  private warning: Text = ''
  /** @brief 当前选令提示。 */
  get message() {
    return this.i18n.resolve(this.warning)
  }
  set message(value: string) {
    this.warning = value
  }
  /** @brief 使用当前语言渲染最后一轮战报。 */
  get log() {
    return this.combat.lastReport.map((line) => this.i18n.resolve(line))
  }
  elapsed = 0
  flash = 0
  injured = -1
  /** @brief 最近结算的行动快照，供演出使用。 */
  lastPlans: readonly Plan[] = []
  /** @brief 按角色下标索引的攻击判定成绩。 */
  lastQuality: readonly number[] = []
  private history: Page[] = []
  readonly commands: CommandTree
  private path: readonly string[] = []
  private leaving = false
  private exitData?: Departure
  /** @brief 当前作者菜单的路径，内置目标和明细页沿用所属分支。 */
  get menuPath() {
    return this.path
  }
  /** @brief 非胜败结束的原因及带回规则。 */
  get departure(): Readonly<Departure> | undefined {
    return this.exitData
  }
  /** @brief 已经进入结算界面。 */
  get finished() {
    return this.stage === 'won' || this.stage === 'lost' || this.stage === 'escaped'
  }
  private action: (typeof actions)[number] = 'attack'
  /** @brief 正在为哪项行动选人。离开选取页面时返回 undefined。 */
  get targetAction() {
    return this.stage === 'target' ? this.action : undefined
  }
  /**
   * @brief 在选敌或选队友时试算当前目标。传入已显示的选项可以省去重复查询。尚未选择具体行动时没有结果。
   * @param option 目标行，省略时读取光标所在项。
   * @param quality 普攻假设的准确度，默认正中。
   */
  previewTarget(option?: Option, quality: number | readonly number[] = 1) {
    const kind = this.targetAction
    if (!kind || kind === 'defend' || kind === 'act') return
    const row = option ?? this.options[this.cursor]
    if (!row?.side || row.disabled) return
    const party =
      kind === 'item' ||
      (kind === 'magic' &&
        allyEffect(this.combat.party[this.combat.actor]?.skills[this.detail]?.effect ?? {}))
    if ((row.side === 'party') !== party) return
    const target = row.id
    if (kind === 'item' || kind === 'magic')
      return this.combat.previewTurn({ kind, target, index: this.detail }, quality)
    return this.combat.previewTurn({ kind, target }, quality)
  }
  private detail = 0
  private target = 0
  /** @brief 当前攻击时序。保留到下一次结算，方便回看各队员成绩。 */
  timing?: AttackTrack
  private chartOrders: readonly Plan[] = []
  private readonly opposition: Opposition
  private readonly lifecycle: Lifecycle
  private readonly queue: BattleLineup
  /** @brief 脚本可在任意时间请求援军、临时退场或换人，演出与选令不会被截断。 */
  get lineup(): Lineup {
    return this.queue
  }
  /** @brief 所有实例的作用域，离场者保留可查询身份，临时行为自动结束。 */
  get enemies() {
    return this.lifecycle.members
  }
  /** @brief 当前轮已生效的各个出手者。离场者的作用域会提前释放。 */
  get moves() {
    return this.lifecycle.moves
  }
  /** @brief 波次本地的临时资源，结束时撤销。 */
  get waveScope() {
    return this.opposition.waveScope
  }
  private readonly disturbance: MenuTrack
  injuredParty: readonly number[] = []
  private notify: FeedbackSink
  private readonly waveClock: WaveClock

  /** @brief 配置战斗和可选的反馈接收器。 */
  constructor(
    spec: EncounterSpec,
    heroes: Hero[],
    items: Item[] = [],
    notify: FeedbackSink = () => {},
    i18n = new I18n(),
    retry: Retry = { losses: 0 },
    context: EncounterContext = {},
  ) {
    this.events = context.events ?? new EventBus()
    this.id = context.id ?? ''
    this.story = !!context.story
    this.scope = new EventScope(this.events, 'battle/' + this.id)
    this.memory = (context.memory ?? new Memory()).fork((change) => {
      this.events.emit('memory:change', { ...change, battle: this }, change.space)
    })
    this.waveClock = new WaveClock(spec.rules?.transition)
    if (!spec.waves.length) throw new Error('遭遇至少需要一个波次')
    if (spec.rules?.timing) attackPattern(spec.rules.timing)
    this.spec = spec
    this.commands = new CommandTree(this)
    this.i18n = i18n
    this.attempt = retry.losses + 1
    this.assisted = !!retry.assisted
    this.combat = prepareBattle(spec, heroes, items, i18n, retry, this.events.diagnostics)
    this.notify = notify
    this.lifecycle = new Lifecycle(this)
    this.queue = new BattleLineup(
      this,
      (delta) => this.lifecycle.change(delta),
      context.validateDeployment,
    )
    this.opposition = new Opposition(this, this.lifecycle, notify)
    this.disturbance = new MenuTrack(this)
    if (this.combat.phase === 'lost') this.stage = 'lost'
    if (!context.deferStart) this.start()
  }

  /** @brief 存档验证及宿主赋值之后才派发开始事件。重复调用无效。 */
  start() {
    if (this.started || this.scope.disposed) return
    this.started = true
    this.lifecycle.start(() => {
      this.queue.flush('opening')
      if (!this.scope.disposed && !this.finished)
        this.events.emit('battle:round', { battle: this, round: this.round }, this.id)
    })
    this.readouts.publish(this)
  }

  /** @brief 在一场全新且独立的遭遇上构造练习。支持需要个体行为、换阵和中间回合事件的情境。 */
  rehearse(index: number) {
    if (
      this.story ||
      this.finished ||
      this.scope.disposed ||
      this.stage !== 'command' ||
      this.combat.plans.length ||
      this.round
    )
      throw new Error('练习需要独立的新遭遇')
    this.start()
    return buildPractice(this.spec, this.combat, index, this.scope, {
      battle: this,
      lifecycle: this.lifecycle,
      queue: this.queue,
    })
  }

  /** @brief 释放此战斗注册的临时监听与计时器。 */
  dispose() {
    if (this.disposing || this.scope.disposed) return
    this.disposing = true
    this.events.emit('battle:dispose', { battle: this }, this.id)
    this.scope.dispose()
  }

  /** @brief 当前等待攻击判定的队员索引。 */
  get attacker() {
    return this.timing?.next?.actor ?? -1
  }

  /** @brief 0 到 1 的判定条位置，目标为 0.75。 */
  get meter() {
    return this.timing?.meter ?? 0
  }

  private get tree(): Row[] | undefined {
    if (this.stage !== 'command' && this.stage !== 'branch') return
    const frame = this.menu
    if (frame.suspend) return []
    const defaults = options(this.combat, 'command', this.action, this.detail, this.target)
    return this.commands.sample(rearrange(defaults, frame), this.path)
  }
  /** @brief 当前阶段的选项。自定义菜单节点有稳定的 key，原生选项保留数字 id。 */
  get options(): Option[] {
    if ((this.stage === 'detail' || this.stage === 'target') && this.menu.suspend) return []
    return (
      this.tree?.map((row) => row.option) ??
      options(this.combat, this.stage, this.action, this.detail, this.target)
    )
  }

  /** @brief 当前菜单脚本的采样值。 */
  get menu() {
    return this.disturbance.sample(this.stage, this.combat, this.lastWave)
  }

  /** @brief 可随场景、插件或敌人一同撤销的菜单变换。先计算模板，再按层叠加。 */
  get menuEffects() {
    return this.disturbance.layers
  }

  /** @brief 当前页可见按钮及其逻辑坐标。 */
  get buttons() {
    const slots = this.combat.fielded
    return layout(this.options, this.cursor, this.menu, {
      actor: Math.max(0, slots.indexOf(this.combat.actor)),
      members: Math.max(1, slots.length),
      list: this.stage !== 'command',
    })
  }

  /** @brief 每页可见项数。根命令六项，列表按当前菜单变换显示三项或六项。 */
  get pageSize() {
    return this.stage === 'command' ? 6 : capacity(this.menu, true)
  }

  /** @brief 子菜单页码，编号从零开始。 */
  get page() {
    return Math.floor(this.cursor / this.pageSize)
  }

  /** @brief 子菜单切页，保留行列位置，末页不够时选末项。 */
  turnPage(dir: -1 | 1) {
    const n = this.options.length
    const size = this.pageSize
    const pages = Math.ceil(n / size)
    if (pages < 2) return false
    const page = Math.floor(this.cursor / size)
    if (!this.focus(Math.min(n - 1, ((page + dir + pages) % pages) * size + (this.cursor % size))))
      return false
    this.warning = ''
    this.notify('move')
    return true
  }

  /** @brief 返回点击命中的显示索引。 */
  pick(x: number, y: number) {
    return this.buttons.reverse().find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)
      ?.index
  }

  private enter(stage: Stage, cursor = 0, path: readonly string[] = []) {
    if (this.exitData && stage !== 'escaped') return
    const from = this.stage
    this.stage = stage
    if (this.finished) this.queue.close()
    this.elapsed = 0
    this.path = path
    this.cursor = cursor
    this.warning = ''
    if (from !== stage || stage === 'command')
      this.events.emit('battle:stage', { battle: this, from, stage }, stage)
  }

  private next(stage: Stage, path = this.path) {
    const previous = { stage: this.stage, cursor: this.cursor, path: this.path }
    this.enter(stage, 0, path)
    if (this.finished) return
    if (!this.options.length && !this.menu.suspend) {
      this.enter(previous.stage, previous.cursor, previous.path)
      this.warning = '@error.options'
    } else this.history.push(previous)
  }

  /** @brief 以作者自定原因离场，不提交胜利分支。默认保留战斗中实际消耗的 HP、道具与记忆。 */
  leave(exit: Departure = { id: 'flee' }): boolean {
    if (this.finished || this.leaving || this.scope.disposed || !exit.id) return false
    this.leaving = true
    try {
      return (
        this.events.request(
          'battle:beforeExit',
          { battle: this, exit: { ...exit } },
          ({ exit }) => {
            if (!exit?.id || this.scope.disposed || this.finished) return false
            this.exitData = exit
            this.enter('escaped')
            this.events.emit('battle:exit', { battle: this, exit }, exit.id)
            return true
          },
          exit.id,
        ) ?? false
      )
    } finally {
      this.leaving = false
      this.readouts.publish(this)
    }
  }

  /**
   * @brief 按来源调整 TP，适合菜单事件、关卡机关和临时奖励。不会伪造擦弹、伤害或防御。
   * @param amount 正数为获得，负数为消耗或抽走。只接受安全整数。
   * @param source 事件目标，供同场不同来源过滤。
   * @return 实际变化。取消、递归、战斗结束或无可用资源时为 0。
   */
  adjustTP(amount: number, source = 'script'): number {
    if (
      this.adjustingTP ||
      this.finished ||
      this.scope.disposed ||
      !Number.isSafeInteger(amount) ||
      !amount
    )
      return 0
    this.adjustingTP = true
    try {
      return (
        this.events.request(
          'battle:tpRequest',
          { battle: this, source, amount },
          (request) => {
            if (this.finished || this.scope.disposed || !Number.isSafeInteger(request.amount)) return 0
            const previous = this.combat.tp
            const applied = this.combat.adjustTP(request.amount)
            this.events.emit(
              'battle:tpAdjusted',
              {
                battle: this,
                source,
                amount: request.amount,
                applied,
                previous,
                current: this.combat.tp,
              },
              source,
            )
            this.readouts.publish(this)
            return applied
          },
          source,
        ) ?? 0
      )
    } finally {
      this.adjustingTP = false
    }
  }

  /** @brief 通过与原生按钮相同的预算、目标和队员占用检查提交行动。 */
  submit(command: Command): boolean {
    if (this.scope.disposed || !['command', 'branch', 'detail', 'target'].includes(this.stage))
      return false
    const actor = this.combat.actor
    const accepted =
      this.events.request(
        'plan:before',
        { battle: this, actor, command: { ...command } },
        (request) => {
          if (this.finished || this.scope.disposed || this.combat.actor !== actor) return false
          return this.acceptPlan(request)
        },
        command.kind,
      ) ?? false
    this.readouts.publish(this)
    return accepted
  }

  private acceptPlan(request: PlanRequest) {
    if (!this.combat.plan(request.command)) {
      this.warning = '@error.plan'
      this.notify('error')
      this.events.emit('plan:rejected', request, request.command.kind)
      return false
    }
    this.history = []
    const accepted = this.combat.plans.at(-1)
    this.events.emit('plan:after', request, request.command.kind)
    // 插件可以在确认后接管后续队员。最内层操作若已进入下一阶段，外层不重复结算。
    if (
      this.finished ||
      this.scope.disposed ||
      this.combat.plans.at(-1) !== accepted ||
      this.combat.phase !== 'plan'
    )
      return true
    if (this.combat.actor >= 0) {
      this.enter('command')
      return true
    }
    const actors = this.combat.plans.filter((p) => p.command.kind === 'attack').map((p) => p.actor)
    const track = actors.length ? prepareStrikes(this, actors) : undefined
    if (
      this.finished ||
      this.scope.disposed ||
      this.combat.plans.at(-1) !== accepted ||
      this.combat.phase !== 'plan'
    )
      return true
    this.chartOrders = track ? [...this.combat.plans] : []
    this.timing = track
    if (!this.timing) return this.resolve()
    this.enter('timing')
    return true
  }

  private resolve() {
    this.lastPlans = [...this.combat.plans]
    this.lastQuality = [...(this.timing?.scores ?? [])]
    try {
      this.combat.resolve(this.lastQuality)
    } catch (error) {
      const plan = this.combat.rejected
      const key = plan?.command.kind ?? 'resolve'
      const issue = this.events.diagnostics.fault('action', key, error, this.id, this.events.current)
      while (this.combat.undo()) {
        /* 整轮在草稿上失败，一并释放道具、协作和资源预留。 */
      }
      this.timing = undefined
      this.lastPlans = []
      this.lastQuality = []
      this.enter('command')
      this.warning = '@error.action'
      this.notify('error')
      this.events.emit('action:reject', { battle: this, issue, plan }, key)
      return false
    }
    this.lifecycle.results()
    this.enter('log')
    cuePoints(this, -1, 0)
    if (!this.finished && !this.scope.disposed && this.combat.results[0]?.plan.command.kind === 'magic')
      this.notify('magic')
    return true
  }

  private afterLog() {
    this.queue.flush('opposition')
    if (this.scope.disposed || this.finished) return
    if (this.combat.phase === 'won') {
      this.enter('won')
      this.notify('win')
      return
    }
    const speak = this.opposition.decide()
    if (this.finished) return
    if (speak) this.enter('speech')
    else this.beginWave()
  }

  private beginWave() {
    if (this.opposition.start()) {
      const scope = (this.opposition.waveScope = this.arena!.scope)
      this.enter('wave')
      this.events.emit('wave:start', { battle: this, scope, arena: this.arena! }, this.id)
      if (this.waveClock.start()) this.notify('spinIn')
    } else this.endTurn()
  }

  private endTurn() {
    this.opposition.finish()
    this.queue.flush('round')
    if (this.scope.disposed || this.finished) return
    const state = this.combat.phase
    if (state === 'won' || state === 'lost') {
      this.enter(state)
      this.notify(state === 'won' ? 'win' : 'lose')
    } else if (!this.finished) {
      this.enter('command')
      this.events.emit('battle:round', { battle: this, round: this.round }, this.id)
    }
  }

  /** @brief 入口的作者键，内置目标与明细回退到阵营或指令加原始下标。 */
  optionKey(option: Option) {
    return option.key ?? (option.side ?? this.action) + ':' + option.id
  }

  private selection(index: number, option: Option): MenuSelection {
    const key = this.optionKey(option)
    return {
      battle: this,
      key,
      actor: this.combat.actor,
      path: this.path,
      index,
      stage: this.stage,
      option,
    }
  }

  /** @brief 移动到有效的显示编号，不执行指令。 */
  focus(index: number): boolean {
    const option = this.options[index]
    if (!option) return false
    if (index !== this.cursor) {
      this.warning = ''
      this.cursor = index
      const event = this.selection(index, option)
      this.events.emit('menu:focus', event, event.key)
      this.readouts.publish(this)
    }
    return true
  }

  /**
   * @brief 查看当前指令、分支、目标或明细，包括禁用的选项。活动占用输入或菜单暂时消失时无效。
   * @return 已派发且没有被取消。默认不改变光标和计划。
   */
  inspect() {
    if (
      this.scope.disposed ||
      topActivity(this.events) ||
      !['command', 'branch', 'target', 'detail'].includes(this.stage) ||
      this.menu.suspend
    )
      return false
    const option = this.options[this.cursor]
    if (!option) return false
    const selection = this.selection(this.cursor, option)
    return !this.events.emit('menu:inspect', selection, selection.key).cancelled
  }

  /** @brief 按显示顺序选择，键盘、指针、脚本共用一条事件路径。 */
  choose(index: number) {
    if (this.scope.disposed) return
    const option = this.options[index]
    if (!option) return
    const event = this.selection(index, option)
    const { key, stage, path, actor } = event
    // 前置事件可能使入口移位或失效，原本的编号不能用于提交另一条命令。
    const current = () => {
      if (
        this.scope.disposed ||
        this.stage !== stage ||
        this.path !== path ||
        actor !== this.combat.actor
      )
        return
      const row = this.tree?.[index]
      const opt = row?.option ?? this.options[index]
      if (!opt || this.selection(index, opt).key !== key) return
      return { row, opt }
    }
    this.events.request(
      'menu:before',
      event,
      (_, before) => {
        const candidate = current()
        if (!candidate) return
        const { row, opt } = candidate
        if (opt.disabled) {
          this.warning =
            opt.lockHint ?? (stage === 'command' || stage === 'branch' ? '@error.locked' : '@error.team')
          this.notify('error')
          this.events.emit(
            'menu:blocked',
            { ...event, option: opt, reason: opt.obstacle?.reason ?? 'locked', message: this.message },
            key,
          )
          return
        }
        this.notify('ok')
        this.cursor = index
        const node = row?.node
        if (node && (node.children || (node.command && node.command !== 'defend'))) {
          this.events.request(
            'menu:open',
            event,
            (_, opening) => {
              const next = current()
              if (next?.row && !next.opt.disabled)
                this.applyChoice(event, next.opt, next.row, opening.id)
            },
            key,
          )
        } else this.applyChoice(event, opt, row, before.id)
      },
      key,
    )
  }

  private applyChoice(event: MenuSelection, opt: Option, row: Row | undefined, cause: number) {
    if (row) {
      const { node } = row
      if (node.run) {
        try {
          synchronous(node.run(event))
        } catch (error) {
          this.events.diagnostics.fault('command', node.key, error, this.id, cause)
          this.warning = '@error.plan'
          this.notify('error')
          return
        }
      }
      if (
        !this.scope.disposed &&
        this.stage === event.stage &&
        this.path === event.path &&
        event.actor === this.combat.actor
      ) {
        if (node.children) this.next('branch', [...this.path, node.key])
        else if (node.command) {
          this.action = node.command
          if (this.action === 'defend') this.submit({ kind: 'defend', target: 0 })
          else this.next(this.action === 'magic' || this.action === 'item' ? 'detail' : 'target')
        }
      }
    } else if (this.stage === 'detail') {
      this.detail = opt.id
      if (this.action === 'act') this.submit({ kind: 'act', target: this.target, index: this.detail })
      else this.next('target')
    } else if (this.stage === 'target') {
      this.target = opt.id
      if (this.action === 'act') this.next('detail')
      else if (this.action === 'item' || this.action === 'magic') {
        this.submit({ kind: this.action, target: this.target, index: this.detail })
      } else this.submit({ kind: this.action, target: this.target })
    }
    this.events.emit('menu:after', event, event.key)
    this.readouts.publish(this)
  }

  /** @brief 逐级后退，到达根菜单后尝试撤回上一位队员的计划。 */
  back() {
    if (this.scope.disposed || this.menu.suspend) return
    if (!['branch', 'command', 'detail', 'target'].includes(this.stage)) return
    const path = this.path
    const { stage } = this
    const actor = this.combat.actor
    this.events.request(
      'menu:back',
      { battle: this, path, stage, actor },
      () => {
        if (
          this.scope.disposed ||
          this.finished ||
          this.stage !== stage ||
          this.menu.suspend ||
          this.path !== path ||
          actor !== this.combat.actor
        )
          return
        const previous = this.history.pop()
        if (previous) this.enter(previous.stage, previous.cursor, previous.path)
        else if (this.combat.undo()) this.enter('command')
        this.notify('back')
      },
      path.at(-1) ?? stage,
    )
    this.readouts.publish(this)
  }

  private judge(input: BattleInput) {
    const timing = this.timing!
    // 撤回后重交同样数量的指令也会让旧成绩失效。失效时回到选令阶段并释放预算。
    const unchanged = () =>
      this.chartOrders.length === this.combat.plans.length &&
      this.chartOrders.every((p, i) => this.combat.plans[i] === p)
    const changes = unchanged() ? stepStrikes(input, unchanged) : undefined
    if (this.finished || this.scope.disposed || this.stage !== 'timing' || this.timing !== timing) return
    if (!unchanged()) {
      this.events.diagnostics.fault(
        'timing',
        'timing:orders',
        '判定途中行动已改变，请重新选令',
        this.id,
        this.events.current,
      )
      while (this.combat.undo()) {
        /* 清空过期的预留。 */
      }
      this.timing = undefined
      this.chartOrders = []
      this.enter('command')
      this.warning = '@error.plan'
      this.notify('error')
      return
    }
    if (!changes) return
    if (changes.length) {
      const score = changes.at(-1)!.quality!
      this.notify(!score ? 'error' : score > 0.94 ? 'critical' : 'attack')
    } else if (timing.premature) this.notify('move')
    if (!timing.next) this.resolve()
  }

  private dodge(dt: number, held: ReadonlySet<string>, pointer?: Point) {
    const done = this.waveClock.step(
      this.elapsed,
      dt,
      this.arena!,
      (active) => {
        const injured = this.opposition.step(active, held, pointer)
        if (injured.length) {
          this.injured = injured[0]
          this.injuredParty = injured
          this.flash = 0.25
        }
      },
      () => {
        if (this.combat.phase !== 'lost') this.notify('spinOut')
      },
    )
    if (!this.finished && !this.scope.disposed && (this.combat.phase === 'lost' || done)) this.endTurn()
  }

  /**
   * @brief 推进一次战斗。菜单支持方向键、确认、返回。
   * @param dt 秒数，建议固定步长 1/60。
   * @param held 按住的动作。
   * @param pressed 刚按下的动作。
   * @param pointer 可选的闪避目标，使用弹幕场坐标。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    return this.stepping.run(this.events, 'Encounter.step', undefined, () =>
      this.tick(dt, held, pressed, pointer),
    )
  }

  private tick(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的战斗步长')
    if (this.scope.disposed) return
    if (routeActivity(this.events, dt, held, pressed, pointer)) return
    if (this.stage === 'command' && !this.combat.plans.length && this.queue.flush('menu')) {
      if (this.finished || this.scope.disposed || topActivity(this.events)) return
      this.cursor = Math.min(this.cursor, Math.max(0, this.options.length - 1))
      this.readouts.publish(this)
    }
    const stage = this.stage,
      path = this.path,
      actor = this.combat.actor
    const interrupted = () =>
      this.scope.disposed ||
      !!topActivity(this.events) ||
      this.stage !== stage ||
      this.path !== path ||
      this.combat.actor !== actor
    const hiddenAtInput = this.disturbance.layers.size > 0 && !!this.menu.suspend
    advanceTime(this.events, dt, 'battle')
    if (interrupted()) return
    const input: BattleInput = { battle: this, dt, held, pressed, pointer }
    if (this.events.wants('battle:input') && this.events.emit('battle:input', input, this.id).cancelled)
      return
    if (!Number.isFinite(input.dt) || input.dt < 0 || interrupted()) return
    this.advance(input, hiddenAtInput)
    this.readouts.publish(this)
    if (this.events.wants('battle:step')) this.events.emit('battle:step', input, this.id)
  }

  private advance({ dt, held, pressed, pointer }: BattleInput, hiddenAtInput: boolean) {
    this.elapsed += dt
    this.flash = Math.max(0, this.flash - dt)
    if (this.stage === 'wave') this.dodge(dt, held, pointer)
    else if (this.stage === 'speech') {
      const track = this.opposition.speech!
      track.advance(dt, pressed, held, this.notify)
      if (!track.active) this.beginWave()
    } else if (this.stage === 'timing') {
      this.judge({ battle: this, dt, held, pressed, pointer })
    } else if (this.stage === 'log') {
      const rows = this.combat.results
      const skip = pressed.has('ok')
      const from = this.elapsed - dt
      cuePoints(this, from, this.elapsed, skip)
      if (this.stage !== 'log' || this.scope.disposed) return
      cues(rows, from, this.elapsed, this.notify)
      if (skip || this.elapsed >= Math.max(2.4, rows.length * beat + 0.5)) this.afterLog()
    } else if (!this.finished) {
      const dynamic = this.disturbance.layers.size > 0
      const suspended = hiddenAtInput || (dynamic && this.menu.suspend)
      if (!suspended && (this.stage === 'branch' || this.spec.commands || this.cursor)) {
        const options = this.options
        if (!options.length) {
          this.back()
          return
        }
        if (this.cursor >= options.length) this.focus(options.length - 1)
      }
      const damage = this.disturbance.step(
        dt,
        this.combat,
        this.stage,
        () => this.menu,
        () => (suspended ? undefined : this.buttons.find((btn) => btn.index === this.cursor)),
      )
      if (this.finished || this.scope.disposed || suspended || (dynamic && this.menu.suspend)) return
      if (damage) {
        this.flash = 0.25
        this.injured = this.combat.actor
        this.injuredParty = [this.injured]
        this.notify('hit')
      }
      if (pressed.has('back')) {
        this.back()
        return
      }
      if (pressed.has('menu') && this.events.wants('menu:inspect')) {
        this.inspect()
        return
      }
      const dir =
        Number(pressed.has('right') || pressed.has('down')) -
        Number(pressed.has('left') || pressed.has('up'))
      if (dir) {
        const count = this.options.length
        this.focus(
          this.disturbance.move(
            this.cursor,
            count,
            dir,
            this.stage !== 'command' && (pressed.has('left') || pressed.has('right')),
          ),
        )
        this.warning = ''
        this.notify('move')
      }
      if (pressed.has('ok')) this.choose(this.cursor)
    }
  }
}
