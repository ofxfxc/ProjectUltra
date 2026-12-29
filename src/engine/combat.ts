/** @file 不依赖图形、时钟或输入设备的多角色回合战斗核心。 */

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
} from './combat/model.ts'
import { integer, present, Roster } from './combat/roster.ts'
import { Orders } from './combat/orders.ts'
import { execute } from './combat/execute.ts'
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
  /** @brief 运行时解析的上轮消息，切换语言无需重新结算。 */
  lastReport: readonly Text[] = []

  /**
   * @brief 复制配置并建立独立战斗实例。
   * @param party 按行动顺序排列的队员。
   * @param enemies 初始敌人，生命必须大于零。
   * @param items 初始道具列表。
   * @param tp 初始 TP，取值为 0 至 100 的整数。
   * @throws RangeError 任一阵营为空、数值越界或魔法混用了双方目标。
   */
  constructor(
    party: readonly Hero[],
    enemies: readonly Enemy[],
    items: readonly Item[] = [],
    tp = 0,
    i18n = new I18n(),
  ) {
    this.i18n = i18n
    this.roster = new Roster(party, enemies, items, tp)
    this.orders = new Orders(this.roster)
    if (this.roster.heroes.every((hero) => !hero.hp)) this.state = 'lost'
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

  /** @brief 本轮已选指令，按执行顺序排列。 */
  get plans(): readonly Plan[] {
    return this.orders.queue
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

  /** @brief 扣除魔法预留后可继续使用的 TP。防御收益在本轮结算后入账。 */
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

  /** @brief 解析需要配合的队友列表，未加入队伍的引用不会指向其他角色。 */
  assistants(act: Act) {
    const refs =
      act.helpers === 'all'
        ? this.party.map((_, i) => i)
        : (act.helpers ?? []).map((ref) => this.roster.member(ref))
    return [...new Set(refs)].filter((i) => i >= 0 && i !== this.actor)
  }

  /** @brief 不消耗资源地获取计划，包括需要的队友和 TP。 */
  preview(command: Command) {
    return this.state === 'plan' ? this.orders.preview(command) : undefined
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
    if (this.state !== 'plan' || this.actor !== -1) return []
    const log: Text[] = []
    for (const plan of this.orders.queue) {
      const timing = typeof quality === 'number' ? quality : (quality[plan.actor] ?? 0)
      log.push(execute(this.roster, plan, timing))
      if (!this.roster.foes.some(present)) break
    }
    this.orders.queue.length = 0
    const defenders = this.roster.heroes.filter((hero) => hero.defending).length
    this.roster.points = Math.min(100, this.roster.points + defenders * 16)
    this.state = this.roster.foes.some(present) ? 'wave' : 'won'
    this.lastReport = log
    return log.map((line) => this.i18n.resolve(line))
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
   * @brief 弹幕期间命中队员。防御减半向上取整，命中获得 2 TP，全员倒下则失败。
   * @param index 队员索引。
   * @param damage 正整数原始伤害。无敌时间和命中频率由弹幕系统管理。
   * @return 实际扣除的生命，越界、已倒下或阶段无效时为零。
   */
  hit(index: number, damage: number): number {
    if (
      this.state !== 'wave' ||
      !integer(index, 0, this.roster.heroes.length - 1) ||
      !integer(damage, 1)
    )
      return 0
    const hero = this.roster.heroes[index]
    if (!hero.hp) return 0
    const incoming = Math.max(1, damage - (hero.defense ?? 0))
    const dealt = Math.min(hero.hp, hero.defending ? Math.ceil(incoming / 2) : incoming)
    hero.hp -= dealt
    this.graze(2)
    if (this.roster.heroes.every((member) => !member.hp)) this.state = 'lost'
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
    const gain = Math.min(amount, hero.maxHp - hero.hp)
    hero.hp += gain
    return gain
  }

  /** @brief 结束弹幕并取消防御状态，胜负已定时不会开启新回合。 */
  endWave(): void {
    if (this.state !== 'wave') return
    for (const hero of this.roster.heroes) hero.defending = false
    this.roster.round++
    this.state = 'plan'
  }
}
