import { I18n } from './i18n.ts'
import { Arena, type ArenaOptions, type Point } from './arena.ts'
import {
  Combat,
  allyEffect,
  type BattleRules,
  type Command,
  type Enemy,
  type Hero,
  type Item,
  type Plan,
} from './combat.ts'

/** @brief 每次进入敌方回合都创建新波次，以隔离发射计数器。 */
export type WaveFactory = (round: number, combat: Combat) => ArenaOptions

/** @brief 一次遭遇的数据。波次默认循环，也可以由工厂按敌人的状态选择。 */
export interface EncounterSpec {
  enemies: Enemy[]
  waves: WaveFactory[]
  tp?: number
  rules?: BattleRules
  /** @brief 选择指令时显示的场景文案。 */
  flavor?: string
  /** @brief 开启首领配乐。 */
  boss?: boolean
  /** @brief 可选的场景资源标识，供绘图钩子分派。 */
  art?: string
  /** @brief 返回受击成员的索引。默认依次轮换存活成员。 */
  hitTarget?: (battle: Combat, hits: number) => number
}

/** @brief 指令菜单项。id 表示原始数组索引，过滤掉退场目标后仍然有效。 */
export interface Option {
  id: number
  text: string
  hint: string
  disabled?: boolean
  helpers?: readonly number[]
}

/** @brief 一次战斗对宿主发出的音效或反馈事件。 */
export type Feedback =
  | 'move'
  | 'ok'
  | 'pulse'
  | 'hit'
  | 'win'
  | 'back'
  | 'error'
  | 'attack'
  | 'critical'
  | 'heal'
  | 'magic'
  | 'spare'
  | 'defend'
  | 'graze'
  | 'shoot'
  | 'jump'
  | 'lose'

const actions = ['attack', 'act', 'magic', 'item', 'spare', 'defend'] as const
type Stage = 'command' | 'target' | 'detail' | 'timing' | 'log' | 'wave' | 'won' | 'lost'
type Page = { stage: Stage; cursor: number }

/**
 * @brief 串联多人指令、攻击判定、行动日志和弹幕的无界面控制器。
 * @details 每个实例只拥有一场遭遇的状态。可自定义界面或直接使用底层 Combat。
 */
export class Encounter {
  readonly combat: Combat
  readonly spec: EncounterSpec
  stage: Stage = 'command'
  cursor = 0
  round = 0
  arena?: Arena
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
  private attacks: number[] = []
  private quality: number[] = []
  private hits = 0
  private notify: (event: Feedback) => void

  /** @brief 配置战斗和可选的反馈接收器。 */
  constructor(
    spec: EncounterSpec,
    heroes: Hero[],
    items: Item[] = [],
    notify: (event: Feedback) => void = () => {},
    i18n = new I18n(),
  ) {
    if (!spec.waves.length) throw new Error('遭遇至少需要一个波次')
    this.spec = spec
    this.i18n = i18n
    this.combat = new Combat(heroes, spec.enemies, items, spec.tp, i18n, spec.rules)
    this.notify = notify
    if (this.combat.phase === 'lost') this.stage = 'lost'
  }

  /** @brief 当前等待攻击判定的队员索引。 */
  get attacker() {
    return this.attacks[0]
  }

  /** @brief 0 到 1 的判定条位置，目标为 0.75。 */
  get meter() {
    return Math.min(1, this.elapsed / 1.3)
  }

  private get healing() {
    return (
      this.action === 'item' ||
      (this.action === 'magic' &&
        allyEffect(this.combat.party[this.combat.actor].skills[this.detail]?.effect ?? {}))
    )
  }

  /** @brief 当前可选项，界面可按任意样式排列。 */
  get options(): Option[] {
    const b = this.combat
    const tr = this.i18n
    if (this.stage === 'command')
      return actions.map((key, id) => ({ id, text: tr.t('cmd.' + key), hint: tr.t('hint.' + key) }))
    if (this.stage === 'target') {
      if (this.healing)
        return b.party.map((h, id) => ({
          id,
          text: tr.resolve(h.name),
          hint: 'HP ' + h.hp + '/' + h.maxHp,
        }))
      return b.enemies.flatMap((e, id) =>
        e.hp && !e.spared
          ? [
              {
                id,
                text: tr.resolve(e.name),
                hint:
                  tr.t('hint.enemy', { hp: e.hp, max: e.maxHp, mercy: e.mercy }) +
                  (e.tired ? ' · ' + tr.t('hint.tired') : ''),
              },
            ]
          : [],
      )
    }
    if (this.stage === 'detail') {
      if (this.action === 'act')
        return b.enemies[this.target].acts.flatMap((a, id) => {
          if (!b.offers(a)) return []
          const helpers = b.assistants(a)
          const names = helpers.map((i) => tr.resolve(b.party[i].name)).join(' + ')
          const hint = [
            a.cost ? a.cost + ' TP' : '',
            names ? tr.t('hint.team', { names }) : '',
            a.hint ? tr.resolve(a.hint) : tr.t('hint.mercy', { amount: a.mercy }),
          ]
            .filter(Boolean)
            .join(' · ')
          return [
            {
              id,
              text: tr.resolve(a.name),
              hint,
              helpers,
              disabled: !b.canPlan({ kind: 'act', target: this.target, index: id }),
            },
          ]
        })
      if (this.action === 'magic')
        return b.party[b.actor].skills.map((s, id) => ({
          id,
          text: tr.resolve(s.name),
          hint:
            s.cost +
            ' TP · ' +
            (s.hint
              ? tr.resolve(s.hint)
              : [
                  s.effect.all ? tr.t('hint.all') : '',
                  s.effect.heal ? tr.t('hint.heal', { amount: s.effect.heal }) : '',
                  s.effect.damage ? tr.t('hint.damage', { amount: s.effect.damage }) : '',
                  s.effect.mercy ? tr.t('hint.mercy', { amount: s.effect.mercy }) : '',
                  s.effect.fatigue ? tr.t('hint.fatigue', { amount: s.effect.fatigue }) : '',
                  s.effect.freeze ? tr.t('hint.freeze') : '',
                  s.effect.pacify ? tr.t('hint.pacify') : '',
                  s.effect.status ? tr.resolve(s.effect.status.name) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')),
        }))
      return b.items.map((s, id) => ({
        id,
        text: tr.resolve(s.name),
        hint: tr.t('hint.stock', { count: b.availableItem(id), heal: s.heal }),
      }))
    }
    return []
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
    this.attacks = this.combat.plans.filter((p) => p.command.kind === 'attack').map((p) => p.actor)
    this.quality = []
    if (this.attacks.length) this.enter('timing')
    else this.resolve()
  }

  private resolve() {
    this.lastPlans = [...this.combat.plans]
    this.lastQuality = [...this.quality]
    this.combat.resolve(this.quality)
    this.enter('log')
    const used = this.lastPlans.slice(0, this.log.length).map((p) => p.command.kind)
    if (used.includes('spare') && this.combat.enemies.some((e) => e.spared)) this.notify('spare')
    else if (used.includes('magic')) this.notify('magic')
    else if (used.includes('item')) this.notify('heal')
    else if (used.includes('defend')) this.notify('defend')
    else if (!used.includes('attack')) this.notify('pulse')
  }

  private afterLog() {
    if (this.combat.phase === 'won') {
      this.enter('won')
      this.notify('win')
      return
    }
    const create = this.spec.waves[this.round % this.spec.waves.length]
    this.arena = new Arena(create(this.round, this.combat))
    this.enter('wave')
  }

  /** @brief 按当前菜单的显示顺序确认选项，支持鼠标和脚本。 */
  choose(index: number) {
    const opt = this.options[index]
    if (!opt) return
    if (opt.disabled) {
      this.warning = '@error.team'
      this.notify('error')
      return
    }
    this.notify('ok')
    this.cursor = index
    if (this.stage === 'command') {
      this.action = actions[index]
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

  private judge(confirmed: boolean) {
    const actor = this.attacks.shift()!
    this.quality[actor] = confirmed ? Math.max(0.15, 1 - Math.abs(this.meter - 0.75) * 1.7) : 0
    this.notify(!confirmed ? 'error' : this.quality[actor] > 0.94 ? 'critical' : 'attack')
    this.elapsed = 0
    if (this.attacks.length === 0) this.resolve()
  }

  private dodge(dt: number, held: ReadonlySet<string>, pointer?: Point) {
    const a = this.arena!
    const previousShots = a.emitted
    const activations = a.soul.powers.activations
    const jump = a.jumps
    const { tp } = a.update(dt, held, pointer)
    const b = this.combat
    if (a.jumps !== jump) this.notify('jump')
    if (a.emitted !== previousShots) this.notify('shoot')
    if (activations !== a.soul.powers.activations)
      this.notify(a.mode === 'dash' ? 'attack' : a.mode === 'shot' ? 'shoot' : 'pulse')
    if (tp) b.graze(tp)
    for (const { kind, amount, target } of a.contacts) {
      if (b.phase === 'lost') break
      if (kind === 'graze') {
        this.notify('graze')
        continue
      }
      if (kind === 'heal') {
        const i =
          target ??
          b.party.reduce(
            (best, h, j) => (h.hp / h.maxHp < b.party[best].hp / b.party[best].maxHp ? j : best),
            0,
          )
        if (i === 'all') b.party.forEach((_, j) => b.recover(j, amount))
        else b.recover(i, amount)
        this.notify('heal')
        continue
      }
      if (kind !== 'hit') {
        this.notify(
          kind === 'perfect' || kind === 'parry' ? 'critical' : kind === 'guard' ? 'defend' : 'pulse',
        )
        continue
      }
      if (!amount) continue
      const living = b.party.flatMap((h, i) => (h.hp > 0 ? [i] : []))
      const choice = target ?? this.spec.hitTarget?.(b, this.hits)
      this.hits++
      const fallback = living[(this.hits - 1) % living.length]
      this.injured = typeof choice === 'number' && living.includes(choice) ? choice : fallback
      if (choice === 'all')
        for (const j of living) b.hit(j, amount, b.enemies.length === 1 ? 0 : undefined)
      else b.hit(this.injured, amount, b.enemies.length === 1 ? 0 : undefined)
      this.flash = 0.25
      this.notify('hit')
    }
    if (b.phase === 'lost') {
      this.enter('lost')
      this.notify('lose')
    } else if (a.remaining <= 0) {
      this.round++
      b.endWave()
      this.arena = undefined
      if (b.phase === 'won') {
        this.enter('won')
        this.notify('win')
      } else if (this.combat.phase === 'lost') {
        this.enter('lost')
        this.notify('lose')
      } else this.enter('command')
    }
  }

  /**
   * @brief 推进一次战斗。菜单支持方向键、确认、返回。
   * @param dt 秒数，建议固定步长 1/60。
   * @param held 按住的动作。
   * @param pressed 刚按下的动作。
   * @param pointer 可选的闪避目标，使用弹幕场坐标。
   */
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    this.elapsed += dt
    this.flash = Math.max(0, this.flash - dt)
    if (this.stage === 'wave') this.dodge(dt, held, pointer)
    else if (this.stage === 'timing') {
      if (pressed.has('ok') || this.meter >= 1) this.judge(pressed.has('ok'))
    } else if (this.stage === 'log') {
      if (pressed.has('ok') || this.elapsed >= 2.4) this.afterLog()
    } else if (this.stage !== 'won' && this.stage !== 'lost') {
      if (pressed.has('back')) {
        this.back()
        return
      }
      const dir =
        Number(pressed.has('right') || pressed.has('down')) -
        Number(pressed.has('left') || pressed.has('up'))
      if (dir) {
        const count = this.options.length
        this.cursor = (this.cursor + dir + count) % count
        this.warning = ''
        this.notify('move')
      }
      if (pressed.has('ok')) this.choose(this.cursor)
    }
  }
}
