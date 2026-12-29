import { EventBus, EventScope, Memory, type GameBus, type GameScope } from './events/index.ts'
import { WaveClock } from './encounter/transition.ts'
export type { WaveTransition, WaveFrame } from './encounter/transition.ts'
import { prepareBattle, type Retry } from './encounter/retry.ts'
export type { Retry, RetryAid } from './encounter/retry.ts'
import { AttackTrack, attackPattern } from './encounter/timing.ts'
export { AttackTrack, type StrikeLane, type AttackPattern } from './encounter/timing.ts'
import { beat, cues } from './encounter/playback.ts'
export { beat, impactTime, playback, type EnemyPose } from './encounter/playback.ts'
import { I18n } from './i18n.ts'
import { MenuTrack, rearrange, layout, navigate } from './encounter/menu.ts'
export {
  layout,
  cursorPoint,
  type MenuButton,
  type MenuPlacement,
  type MenuFrame,
  type MenuScript,
  type MenuContext,
  type MenuHazard,
} from './encounter/menu.ts'
import { Opposition } from './encounter/opposition.ts'
export { practiceArena, practiceCount, practiceName } from './encounter/practice.ts'
export { composeWaves, createArena } from './encounter/strategy.ts'
export type { SpeechFrame } from './encounter/speech.ts'
import type { Point } from './arena.ts'
import { type Combat, type Command, type Hero, type Item, type Plan } from './combat.ts'
import { actions, options, type Stage } from './encounter/options.ts'
import type { EncounterSpec, Option, FeedbackSink } from './encounter/model.ts'
export type * from './encounter/model.ts'
export type { Stage } from './encounter/options.ts'

type Page = { stage: Stage; cursor: number }

/** @brief 将一场战斗绑定到游戏实例。默认新建独立的事件、作用域和记忆。 */
export interface EncounterContext {
  id?: string
  story?: boolean
  events?: GameBus
  memory?: Memory
  deferStart?: boolean
}

/**
 * @brief 串联多人指令、攻击判定、行动日志和弹幕的无界面控制器。
 * @details 每个实例只拥有一场遭遇的状态。可自定义界面或直接使用底层 Combat。
 */
export class Encounter {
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
  private warning = ''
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
  private action: (typeof actions)[number] = 'attack'
  private detail = 0
  private target = 0
  /** @brief 当前攻击时序。保留到下一次结算，方便回看各队员成绩。 */
  timing?: AttackTrack
  private readonly opposition: Opposition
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
    this.i18n = i18n
    this.attempt = retry.losses + 1
    this.assisted = !!retry.assisted
    this.combat = prepareBattle(spec, heroes, items, i18n, retry)
    this.notify = notify
    this.opposition = new Opposition(spec, this.combat, notify)
    this.disturbance = new MenuTrack(spec.menu)
    if (this.combat.phase === 'lost') this.stage = 'lost'
    if (!context.deferStart) this.start()
  }

  /** @brief 存档验证及宿主赋值之后才派发开始事件。重复调用无效。 */
  start() {
    if (this.started || this.scope.disposed) return
    this.started = true
    this.events.emit('battle:start', { battle: this }, this.id)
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

  /** @brief 当前阶段的选项。 */
  get options(): Option[] {
    const raw = options(this.combat, this.stage, this.action, this.detail, this.target)
    return this.stage === 'command' ? rearrange(raw, this.menu) : raw
  }

  /** @brief 当前菜单脚本的采样值。 */
  get menu() {
    return this.disturbance.sample(this.stage, this.combat, this.lastWave)
  }

  /** @brief 当前页可见按钮及其逻辑坐标。 */
  get buttons() {
    return layout(this.options, this.cursor, this.menu, {
      actor: this.combat.actor,
      members: this.combat.party.length,
      list: this.stage !== 'command',
    })
  }

  /** @brief 子菜单页码，编号从零开始。 */
  get page() {
    return Math.floor(this.cursor / 6)
  }

  /** @brief 子菜单切页，保留行列位置，末页不够时选末项。 */
  turnPage(dir: -1 | 1) {
    const n = this.options.length
    const pages = Math.ceil(n / 6)
    if (pages < 2) return false
    this.cursor = Math.min(n - 1, ((this.page + dir + pages) % pages) * 6 + (this.cursor % 6))
    this.warning = ''
    this.notify('move')
    return true
  }

  /** @brief 返回点击命中的显示索引。 */
  pick(x: number, y: number) {
    return this.buttons.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h)?.index
  }

  private enter(stage: Stage, cursor = 0) {
    this.stage = stage
    this.elapsed = 0
    this.cursor = cursor
    this.warning = ''
  }

  private next(stage: Stage) {
    const previous = { stage: this.stage, cursor: this.cursor }
    this.enter(stage)
    if (!this.options.length) {
      this.enter(previous.stage, previous.cursor)
      this.warning = '@error.options'
    } else this.history.push(previous)
  }

  private submit(command: Command) {
    if (!this.combat.plan(command)) {
      this.warning = '@error.plan'
      this.notify('error')
      return
    }
    this.history = []
    if (this.combat.actor >= 0) {
      this.enter('command')
      return
    }
    const actors = this.combat.plans.filter((p) => p.command.kind === 'attack').map((p) => p.actor)
    this.timing = actors.length ? new AttackTrack(actors, this.spec.rules?.timing) : undefined
    if (this.timing) this.enter('timing')
    else this.resolve()
  }

  private resolve() {
    this.lastPlans = [...this.combat.plans]
    this.lastQuality = [...(this.timing?.scores ?? [])]
    this.combat.resolve(this.lastQuality)
    this.enter('log')
    if (this.combat.results[0]?.plan.command.kind === 'magic') this.notify('magic')
  }

  private afterLog() {
    if (this.combat.phase === 'won') {
      this.enter('won')
      this.notify('win')
      return
    }
    if (this.opposition.decide()) this.enter('speech')
    else this.beginWave()
  }

  private beginWave() {
    if (this.opposition.start()) {
      this.enter('wave')
      if (this.waveClock.start()) this.notify('spinIn')
    } else this.endTurn()
  }

  private endTurn() {
    const state = this.opposition.finish()
    if (state === 'won' || state === 'lost') {
      this.enter(state)
      this.notify(state === 'won' ? 'win' : 'lose')
    } else this.enter('command')
  }

  /** @brief 按当前菜单的显示顺序确认选项，支持鼠标和脚本。 */
  choose(index: number) {
    const opt = this.options[index]
    if (!opt) return
    if (opt.disabled) {
      this.warning = this.stage === 'command' ? '@error.locked' : '@error.team'
      this.notify('error')
      return
    }
    this.notify('ok')
    this.cursor = index
    if (this.stage === 'command') {
      this.action = actions[opt.id]
      if (this.action === 'defend') this.submit({ kind: 'defend', target: 0 })
      else this.next(this.action === 'magic' || this.action === 'item' ? 'detail' : 'target')
    } else if (this.stage === 'detail') {
      this.detail = opt.id
      if (this.action === 'act') this.submit({ kind: 'act', target: this.target, index: this.detail })
      else this.next('target')
    } else {
      this.target = opt.id
      if (this.action === 'act') this.next('detail')
      else if (this.action === 'item' || this.action === 'magic') {
        this.submit({ kind: this.action, target: this.target, index: this.detail })
      } else this.submit({ kind: this.action, target: this.target })
    }
  }

  private back() {
    const previous = this.history.pop()
    if (previous) this.enter(previous.stage, previous.cursor)
    else if (this.combat.undo()) this.enter('command')
    this.notify('back')
  }

  private judge(dt: number, confirmed: boolean) {
    const timing = this.timing!
    const changes = timing.advance(dt, confirmed)
    if (changes.length) {
      const score = changes.at(-1)!.quality!
      this.notify(!score ? 'error' : score > 0.94 ? 'critical' : 'attack')
    }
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
    if (this.combat.phase === 'lost' || done) this.endTurn()
  }

  /**
   * @brief 推进一次战斗。菜单支持方向键、确认、返回。
   * @param dt 秒数，建议固定步长 1/60。
   * @param held 按住的动作。
   * @param pressed 刚按下的动作。
   * @param pointer 可选的闪避目标，使用弹幕场坐标。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的战斗步长')
    if (this.scope.disposed) return
    this.events.clock.advance(dt)
    if (this.scope.disposed) return
    this.elapsed += dt
    this.flash = Math.max(0, this.flash - dt)
    if (this.stage === 'wave') this.dodge(dt, held, pointer)
    else if (this.stage === 'speech') {
      const track = this.opposition.speech!
      track.advance(dt, pressed, held, this.notify)
      if (!track.active) this.beginWave()
    } else if (this.stage === 'timing') {
      this.judge(dt, pressed.has('ok'))
    } else if (this.stage === 'log') {
      const rows = this.combat.results
      cues(rows, this.elapsed - dt, this.elapsed, this.notify)
      if (pressed.has('ok') || this.elapsed >= Math.max(2.4, rows.length * beat + 0.5)) this.afterLog()
    } else if (this.stage !== 'won' && this.stage !== 'lost') {
      const damage = this.disturbance.step(
        dt,
        this.combat,
        this.stage,
        () => this.menu,
        () => this.buttons.find((btn) => btn.index === this.cursor),
      )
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
      const dir =
        Number(pressed.has('right') || pressed.has('down')) -
        Number(pressed.has('left') || pressed.has('up'))
      if (dir) {
        const count = this.options.length
        this.cursor = navigate(
          this.cursor,
          count,
          this.menu.reverse ? -dir : dir,
          this.stage !== 'command' && (pressed.has('left') || pressed.has('right')),
        )
        this.warning = ''
        this.notify('move')
      }
      if (pressed.has('ok')) this.choose(this.cursor)
    }
  }
}
