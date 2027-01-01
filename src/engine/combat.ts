/** @file 不依赖图形、时钟或输入设备的多角色回合战斗核心。 */

import { Diagnostics } from './events/diagnostics.ts'
import { I18n, type Text } from './i18n.ts'
import type {
  Hero,
  Enemy,
  Item,
  Plan,
  Command,
  CombatPhase,
  HeroState,
  EnemyState,
  Act,
  ActEffect,
  BattleRules,
  ActionResult,
  BattleChange,
  BattleStatus,
} from './combat/model.ts'
import { EnemyAgent } from './combat/agent.ts'
export { EnemyAgent, type EnemyMove } from './combat/agent.ts'
export type { MoveRating, MoveDecision, MoveObservation, MoveProbe } from './combat/moves.ts'
import { Roster } from './combat/roster.ts'
import { rearrange, type Deployment, type DeploymentResult } from './combat/deployment.ts'
export type { Rotation, Deployment, DeploymentResult, RosterDelta } from './combat/deployment.ts'
import { integer, present, validateAct } from './combat/rules.ts'
import {
  modifier,
  addStatus,
  removeStatus,
  absorb,
  hurtHero,
  healHero,
  finishTurn,
  checkTired,
  refreshTired,
} from './combat/status.ts'
export { departureSeal } from './combat/status.ts'
export { battleItem, fieldHealing, allyEffect } from './combat/rules.ts'
import { Orders } from './combat/orders.ts'
import { orderedPlans } from './combat/sequence.ts'
import { protectedTP } from './combat/tension.ts'
export type { TurnForecast, ForecastStep } from './combat/forecast.ts'
import { forecast } from './combat/forecast.ts'
import { resolveQueue } from './combat/resolve.ts'
export type * from './combat/model.ts'

/**
 * @brief 先依次为存活队员选令，统一结算后由宿主驱动敌方弹幕。
 * @details 战斗持续保留队员、敌人和背包的原始索引。外部应通过方法变更状态。
 */
export class Combat {
  private readonly roster: Roster
  private readonly orders: Orders
  private state: CombatPhase = 'plan'
  readonly i18n: I18n
  /** @brief 当前战斗的脚本诊断。Encounter 创建的战斗与其事件总线共享记录。 */
  readonly diagnostics: Diagnostics
  private readonly instances: EnemyAgent[]
  private deploying = false
  private resolving = false
  /** @brief 原始索引不变的敌方实例，增援只在末尾追加。 */
  get agents(): readonly EnemyAgent[] {
    return this.instances
  }
  /** @brief 运行时解析的上轮消息，切换语言无需重新结算。 */
  lastReport: readonly Text[] = []
  /** @brief 每条指令的实际结果，供演出和脚本读取。 */
  results: readonly ActionResult[] = []
  /** @brief 最近一次失败的行动位置，新的成功结算会清空。 */
  rejected?: Plan
  /** @brief 上一波结束时的阶段、复苏和持续效果。 */
  aftermath: readonly BattleChange[] = []

  /**
   * @brief 复制配置并建立独立战斗实例。
   * @param party 按行动顺序排列的队员。
   * @param enemies 初始敌人，生命必须大于零。
   * @param items 初始道具列表。
   * @param tp 初始 TP，取值为 0 至 100 的整数。
   * @param diagnostics 选令时的脚本错误接收器。遭遇默认传入事件总线的诊断记录。
   * @throws RangeError 任一阵营为空、数值越界或魔法混用了双方目标。
   */
  constructor(
    party: readonly Hero[],
    enemies: readonly Enemy[],
    items: readonly Item[] = [],
    tp = 0,
    i18n = new I18n(),
    rules: BattleRules = {},
    diagnostics = new Diagnostics(),
  ) {
    this.i18n = i18n
    this.diagnostics = diagnostics
    this.roster = new Roster(party, enemies, items, tp, rules)
    this.orders = new Orders(this.roster, diagnostics)
    const used = new Set<string>()
    this.instances = this.enemies.map((enemy, index) => {
      let id = enemy.id || 'enemy-' + index
      while (used.has(id)) id += '-' + index
      used.add(id)
      return new EnemyAgent(this, index, id)
    })
    this.roster.readEnemy = (enemy, key) =>
      Number.isSafeInteger(enemy) && enemy >= 0 ? this.instances[enemy]?.memory.get(key) : undefined
    if (!this.living.length) this.state = 'lost'
  }

  /** @brief 上场队员的稳定索引，包括可复苏的倒下者。 */
  get fielded() {
    return this.roster.heroes.flatMap((h, i) => (h.reserve ? [] : [i]))
  }
  /** @brief 能行动和受击的在场队员索引。 */
  get living() {
    return this.roster.heroes.flatMap((h, i) => (!h.reserve && h.hp ? [i] : []))
  }

  /**
   * @brief 纯结算模式下调整阵容。运行中的 Encounter 应使用 battle.lineup.request 协调事件与演出。
   * @param resume 最后一名敌人刚离场时，可显式指定接替后的回合位置。
   * @return 有计划未结算、已经战败或已落幕时返回 undefined。无效请求抛错，原阵容不变。
   */
  deploy(changes: Deployment, resume?: 'wave' | 'plan'): DeploymentResult | undefined {
    if (
      this.deploying ||
      this.orders.queue.length ||
      this.state === 'lost' ||
      (this.state === 'won' && resume !== 'wave' && resume !== 'plan')
    )
      return
    this.deploying = true
    try {
      const delta = rearrange(this, this.roster, this.instances, changes)
      if (this.state === 'won' && resume) this.state = resume
      return delta
    } finally {
      this.deploying = false
    }
  }

  /** @brief 当前战斗阶段。 */
  get phase(): CombatPhase {
    return this.state
  }

  /** @brief 所有队员，含已倒下的成员。 */
  get party(): readonly Readonly<HeroState>[] {
    return this.roster.heroes
  }

  /** @brief 所有敌人，含已离场的敌人。 */
  get enemies(): readonly Readonly<EnemyState>[] {
    return this.roster.foes
  }

  /** @brief 背包总数量，包含已预定但还未消耗的道具。 */
  get items(): readonly Readonly<Item>[] {
    return this.roster.bag
  }

  /** @brief 本轮已选指令，按玩家选择顺序排列。撤销始终从末尾移除。 */
  get plans(): readonly Plan[] {
    return this.orders.queue
  }

  /** @brief 按实际结算顺序查看本轮计划。若战斗提前结束，末尾行动不一定执行。 */
  get sequence(): readonly Plan[] {
    return orderedPlans(this.roster, this.orders.queue)
  }

  /** @brief 当前需要选令的队员索引，无人待选时为 -1。 */
  get actor(): number {
    return this.state === 'plan' ? this.orders.actor : -1
  }

  /** @brief 当前回合，从零开始。 */
  get round() {
    return this.roster.round
  }

  /** @brief 结算前的 TP 总量。 */
  get tp(): number {
    return this.roster.points
  }

  /** @brief 已预留而不可抽走的 TP。可用余额包含预计收入，不等于当前总量减去这一数值。 */
  get reservedTP() {
    return protectedTP(this.roster, this.orders.queue)
  }

  /** @brief 调整已到账的 TP。返回实际有符号变化量。保护所有计划和撤销路径，结算回调内部及战斗结束时不修改。 */
  adjustTP(amount: number) {
    if (
      !Number.isSafeInteger(amount) ||
      !amount ||
      this.resolving ||
      this.state === 'won' ||
      this.state === 'lost'
    )
      return 0
    const applied =
      amount > 0
        ? Math.min(amount, 100 - this.tp)
        : Math.max(amount, Math.min(0, this.reservedTP - this.tp))
    this.roster.points += applied
    return applied
  }

  /** @brief 黑暗战会减少常规 TP 来源。供弹幕、训练器和界面共用。 */
  get darkness() {
    return !!this.roster.rules.darkness
  }

  /** @brief 当前遭遇中一次防御能提供的 TP，未扣除溢出。 */
  get defendTP() {
    return this.roster.rules.defendTP
  }

  /** @brief 按顺序扣除已选行动的预留，计入防御和固定补给。可直接用于后一名队员的选令。 */
  get availableTP(): number {
    return this.orders.availableTP
  }

  /**
   * @brief 查询未被预定的道具数量。
   * @param index 道具索引，越界时返回零。
   */
  availableItem(index: number): number {
    return this.orders.availableItem(index)
  }

  /** @brief 判断当前队员是否拥有这项行动，尚未考虑资源或队友能否配合。 */
  offers(act: Act) {
    return this.actor >= 0 && this.orders.accepts(act, this.actor)
  }

  /** @brief 按固定索引读取一项行动。隐藏项返回 undefined，locked 指条件未满足，disabled 还包括资源和队友不足。 */
  actOption(target: number, index: number) {
    if (this.state !== 'plan') return
    const pick = this.orders.actPick(target, index)
    if (!pick) return
    return {
      act: pick.act,
      locked: pick.locked,
      disabled: !pick.plan,
      ...(pick.obstacle && { obstacle: pick.obstacle }),
    }
  }

  /** @brief 解析需要配合的队友列表，未加入队伍的引用不会指向其他角色。 */
  assistants(act: Act) {
    const refs =
      act.helpers === 'all' ? this.fielded : (act.helpers ?? []).map((ref) => this.roster.member(ref))
    return [...new Set(refs)].filter((i) => i >= 0 && i !== this.actor && !this.party[i].reserve)
  }

  /** @brief 不消耗资源地获取计划，包括需要的队友和 TP。 */
  preview(command: Command) {
    return this.state === 'plan' ? this.orders.preview(command) : undefined
  }

  /**
   * @brief 在副本上试算已选队列，按需追加当前队员的一个候选指令。未调用行动条件、行动、拒绝或受击脚本。
   * @param command 省略时只计算已有队列。无效指令、非选令状态或结果取决于脚本时返回 undefined。
   * @param quality 本次试算假设的攻击精度。可以传全队单值或按固定队员下标的列表，默认全部正中。
   */
  previewTurn(command?: Command, quality: number | readonly number[] = 1) {
    if (this.state !== 'plan' || this.resolving || this.deploying) return
    return forecast(this.roster, this.orders, command, quality)
  }

  /**
   * @brief 检查当前队员能否选取指令，不改变状态。
   * @param command 预选指令。饶恕允许提前选择，在实际执行时判断是否达到 100%。
   */
  canPlan(command: Command): boolean {
    return !!this.preview(command)
  }

  /**
   * @brief 为当前队员选令并预留资源，成功后自动移至下一位存活成员。
   * @param command 需要复制并加入队列的指令。
   * @return 指令无效或资源不足时返回 false。
   */
  plan(command: Command): boolean {
    const plan = this.preview(command)
    if (!plan) return false
    this.orders.queue.push(plan)
    return true
  }

  /** @brief 撤销最近一次选令并释放预留资源，无可撤销指令时返回 false。 */
  undo(): boolean {
    return this.state === 'plan' && !!this.orders.queue.pop()
  }

  /**
   * @brief 队员依次行动，直至敌方全部离场或进入弹幕阶段。目标失效时跳过并保留资源。
   * @param quality 普攻时机系数，限制在 0 到 1 之间，可传统一值或按队员索引提供。
   * @return 行动日志。非选令阶段或尚未选完时返回空数组，保留已有计划。
   */
  resolve(quality: number | readonly number[] = 1): string[] {
    if (this.resolving || this.state !== 'plan' || this.actor !== -1) return []
    const lines: string[] = []
    this.resolving = true
    try {
      this.results = this.roster.transact((draft) =>
        resolveQueue(draft, this.orders.queue, quality, {
          history: true,
          before: (plan) => {
            this.rejected = plan
          },
          after: (row) => lines.push(this.i18n.resolve(row.message)),
        }),
      )
    } finally {
      this.resolving = false
    }
    this.rejected = undefined
    this.orders.queue.length = 0
    this.state = this.roster.foes.some(present) ? 'wave' : 'won'
    this.lastReport = this.results.map((row) => row.message)
    return lines
  }

  /** @brief 弹幕后果，如诅咒、屏障或下一轮的虚弱。战斗结束或目标离场时返回 false。 */
  affect(side: 'party' | 'enemy', target: number, status: BattleStatus) {
    const unit = this.statusTarget(side, target)
    if (!unit) return false
    addStatus(unit, status)
    if (side === 'enemy') refreshTired(this.roster.foes[target])
    return true
  }

  /** @brief 由解谜、场景事件或插件移除单项状态。与 affect 共用单位索引，结束或离场后返回 false。 */
  dispel(side: 'party' | 'enemy', target: number, id: string) {
    const unit = this.statusTarget(side, target)
    if (!unit || !removeStatus(unit, id)) return false
    if (side === 'enemy') refreshTired(this.roster.foes[target])
    return true
  }
  private statusTarget(side: 'party' | 'enemy', target: number) {
    if (!integer(target) || this.state === 'won' || this.state === 'lost') return
    const unit = side === 'party' ? this.roster.heroes[target] : this.roster.foes[target]
    if (unit?.hp && !unit.reserve && !('spared' in unit && unit.spared)) return unit
  }

  /** @brief 弹反或解谜成功时将伤害、疲劳或饶恕反馈给发射者，同样受阶段锁约束。 */
  respond(index: number, effect: Pick<ActEffect, 'damage' | 'mercy' | 'fatigue' | 'status' | 'dispel'>) {
    const e = this.roster.foes[index]
    if (this.state !== 'wave' || !integer(index) || !e || !present(e)) return false
    validateAct(effect, e.name)
    const gate = e.gates?.[e.stage]
    e.hp = Math.max(gate?.hp ?? 0, e.hp - absorb(e, effect.damage ?? 0))
    if (!e.hp) e.outcome = 'defeated'
    e.mercy = Math.min(gate?.mercy ?? 100, e.mercy + (effect.mercy ?? 0))
    e.fatigue = Math.min(e.fatigueLimit ?? 100, e.fatigue + (effect.fatigue ?? 0))
    removeStatus(e, effect.dispel)
    if (effect.status) addStatus(e, effect.status)
    checkTired(e, index, [])
    return true
  }

  /** @brief 供敌人干扰选令时使用。只有选令期有效，不会让队员倒下。 */
  pressure(index: number, amount: number) {
    if (this.state !== 'plan' || !integer(index) || !integer(amount, 1)) return 0
    const hero = this.roster.heroes[index]
    if (!hero?.hp || hero.reserve) return 0
    return hurtHero(hero, Math.min(hero.hp - 1, absorb(hero, amount)))
  }

  /**
   * @brief 弹幕期间擦弹增加 TP，总量上限为 100。
   * @param amount 增益点数，须为非负整数。
   */
  graze(amount = 1): void {
    if (this.state === 'wave' && integer(amount))
      this.roster.points = Math.min(100, this.roster.points + amount)
  }

  /**
   * @brief 弹幕期间命中队员。防御减半向上取整，实际受伤默认获得 2 TP，全员倒下则失败。
   * @param index 队员索引。
   * @param damage 正整数原始伤害。无敌时间和命中频率由弹幕系统管理。
   * @return 实际扣除的生命，越界、已倒下或阶段无效时为零。
   */
  hit(index: number, damage: number, source?: number): number {
    if (
      this.state !== 'wave' ||
      !integer(index, 0, this.roster.heroes.length - 1) ||
      !integer(damage, 1)
    )
      return 0
    const hero = this.roster.heroes[index]
    if (!hero.hp || hero.reserve) return 0
    const owner = source === undefined ? undefined : this.roster.foes[source]
    const power = damage + (owner ? modifier(owner, 'attack') : 0)
    const incoming = Math.max(1, power - (hero.defense ?? 0) - modifier(hero, 'defense'))
    const dealt = hurtHero(
      hero,
      absorb(hero, hero.defending ? Math.ceil(incoming / 2) : incoming),
      this.roster.rules.downTurns,
    )
    if (dealt) this.graze(this.roster.rules.hitTP)
    if (!this.living.length) this.state = 'lost'
    return dealt
  }

  /** @brief 接触回复弹时按目标人数恢复，可救起倒下的队员。 */
  recover(index: number, amount: number): number {
    if (
      this.state !== 'wave' ||
      !integer(index, 0, this.roster.heroes.length - 1) ||
      !integer(amount, 1)
    )
      return 0
    const hero = this.roster.heroes[index]
    return hero.reserve ? 0 : healHero(hero, amount)
  }

  /** @brief 结束弹幕并取消防御状态，胜负已定时不会开启新回合。 */
  endWave(): void {
    if (this.state !== 'wave') return
    this.aftermath = finishTurn(this.roster)
    this.roster.round++
    this.state = !this.living.length ? 'lost' : this.roster.foes.some(present) ? 'plan' : 'won'
  }
}
