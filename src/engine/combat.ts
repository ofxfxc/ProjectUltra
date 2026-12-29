/** @file 不依赖图形、时钟或输入设备的多角色回合战斗核心。 */

import { I18n, type Text } from './i18n.ts'

/** @brief 单体魔法效果。治疗指向队友，伤害和饶恕值可同时作用于同一名敌人。 */
export type Effect = { damage?: number; heal?: number; mercy?: number }

/** @brief 角色的魔法配置，cost 表示所需 TP。 */
export type Skill = { name: string; cost: number; effect: Readonly<Effect> }

/** @brief 队员配置。hp 为当前生命，省略 maxHp 时视为满血。 */
export type Hero = {
  name: string
  hp: number
  maxHp?: number
  attack: number
  defense?: number
  skills: readonly Skill[]
}

/** @brief 可编程行动。默认使用固定饶恕值，执行时可按当前角色和目标状态返回修正值。 */
export interface Act {
  name: string
  mercy: number
  hint?: string
  perform?: (
    actor: Readonly<HeroState>,
    target: Readonly<EnemyState>,
  ) => { mercy?: number; damage?: number; message?: Text }
}

/** @brief 敌人配置。每名敌人拥有独立的交互列表及饶恕增量。 */
export type Enemy = { name: string; hp: number; acts: readonly Act[] }

/** @brief 可消耗的单体恢复道具。 */
export type Item = { name: string; count: number; heal: number }

/** @brief 战斗中的队员，生命为零时跳过选令，可由治疗复活。 */
export type HeroState = Hero & { maxHp: number; defending: boolean }

/** @brief 战斗中的敌人，生命归零或被饶恕后离场。 */
export type EnemyState = Enemy & { maxHp: number; mercy: number; spared: boolean }

/**
 * @brief 所有索引从零开始。治疗目标为队员，其余目标为敌人，防御忽略目标。
 * @details index 分别指对应敌人的交互、当前角色的魔法或背包道具。
 */
export type Command =
  | { kind: 'attack' | 'spare' | 'defend'; target: number }
  | { kind: 'act' | 'magic' | 'item'; target: number; index: number }

/** @brief 已选但尚未执行的行动，actor 是队员的固定位置。 */
export type Plan = { readonly actor: number; readonly command: Readonly<Command> }

/** @brief 选令、敌方弹幕、胜利或失败。 */
export type CombatPhase = 'plan' | 'wave' | 'won' | 'lost'

function integer(n: number, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}

function requireStat(valid: boolean, field: string) {
  if (!valid) throw new RangeError('无效战斗配置：' + field)
}

function present(enemy: EnemyState) {
  return enemy.hp > 0 && !enemy.spared
}

function createHero(hero: Hero): HeroState {
  const maxHp = hero.maxHp ?? hero.hp
  requireStat(
    integer(maxHp, 1) &&
      integer(hero.hp, 0, maxHp) &&
      integer(hero.attack) &&
      integer(hero.defense ?? 0),
    hero.name,
  )
  const skills = hero.skills.map((skill) => {
    const { damage, heal, mercy } = skill.effect
    const validTarget =
      heal !== undefined
        ? damage === undefined && mercy === undefined && integer(heal, 1)
        : integer(damage ?? 0) && integer(mercy ?? 0) && !!(damage || mercy)
    requireStat(integer(skill.cost, 0, 100) && validTarget, skill.name)
    return { ...skill, effect: { ...skill.effect } }
  })
  return { ...hero, skills, maxHp, defending: false }
}

/**
 * @brief 先依次为存活队员选令，统一结算后由宿主驱动敌方弹幕。
 * @details 战斗持续保留队员、敌人和背包的原始索引。外部应通过方法变更状态。
 */
export class Combat {
  private readonly heroes: HeroState[]
  private readonly foes: EnemyState[]
  private readonly bag: Item[]
  private readonly queue: Plan[] = []
  private state: CombatPhase = 'plan'
  private points: number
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
    requireStat(party.length > 0 && enemies.length > 0, '双方都必须有成员')
    requireStat(integer(tp, 0, 100), 'TP')
    this.points = tp
    this.heroes = party.map(createHero)
    this.foes = enemies.map((enemy) => {
      requireStat(integer(enemy.hp, 1), enemy.name)
      const acts = enemy.acts.map((act) => {
        requireStat(integer(act.mercy), act.name)
        return { ...act }
      })
      return { ...enemy, acts, maxHp: enemy.hp, mercy: 0, spared: false }
    })
    this.bag = items.map((item) => {
      requireStat(integer(item.count) && integer(item.heal, 1), item.name)
      return { ...item }
    })
    if (this.heroes.every((hero) => !hero.hp)) this.state = 'lost'
  }

  /** @brief 当前战斗阶段。 */
  get phase(): CombatPhase {
    return this.state
  }

  /** @brief 所有队员，含已倒下的成员。 */
  get party(): readonly Readonly<HeroState>[] {
    return this.heroes
  }

  /** @brief 所有敌人，含已离场的敌人。 */
  get enemies(): readonly Readonly<EnemyState>[] {
    return this.foes
  }

  /** @brief 背包总数量，包含已预定但还未消耗的道具。 */
  get items(): readonly Readonly<Item>[] {
    return this.bag
  }

  /** @brief 本轮已选指令，按执行顺序排列。 */
  get plans(): readonly Plan[] {
    return this.queue
  }

  /** @brief 当前需要选令的队员索引，无人待选时为 -1。 */
  get actor(): number {
    if (this.state !== 'plan') return -1
    const last = this.queue.at(-1)?.actor ?? -1
    return this.heroes.findIndex((hero, i) => i > last && hero.hp > 0)
  }

  /** @brief 结算前的 TP 总量。 */
  get tp(): number {
    return this.points
  }

  /** @brief 扣除魔法预留后可继续使用的 TP。防御收益在本轮结算后入账。 */
  get availableTP(): number {
    let tp = this.points
    for (const { actor, command } of this.queue) {
      if (command.kind === 'magic') tp -= this.heroes[actor].skills[command.index].cost
    }
    return tp
  }

  /**
   * @brief 查询未被预定的道具数量。
   * @param index 道具索引，越界时返回零。
   */
  availableItem(index: number): number {
    if (!integer(index, 0, this.bag.length - 1)) return 0
    let count = this.bag[index].count
    for (const { command } of this.queue) {
      if (command.kind === 'item' && command.index === index) count--
    }
    return count
  }

  private canHeal(target: number) {
    return (
      integer(target, 0, this.heroes.length - 1) && this.heroes[target].hp < this.heroes[target].maxHp
    )
  }

  /**
   * @brief 检查当前队员能否选取指令，不改变状态。
   * @param command 预选指令。饶恕允许提前选择，在实际执行时判断是否达到 100%。
   */
  canPlan(command: Command): boolean {
    const actor = this.actor
    if (actor < 0 || !command) return false
    const { target } = command
    if (command.kind === 'defend') return true
    if (!integer(target)) return false
    const enemy = this.foes[target]
    const validEnemy = !!enemy && present(enemy)
    switch (command.kind) {
      case 'attack':
      case 'spare':
        return validEnemy
      case 'act':
        return validEnemy && integer(command.index, 0, enemy.acts.length - 1)
      case 'item':
        return this.canHeal(target) && this.availableItem(command.index) > 0
      case 'magic': {
        if (!integer(command.index)) return false
        const skill = this.heroes[actor].skills[command.index]
        return (
          !!skill &&
          skill.cost <= this.availableTP &&
          (skill.effect.heal ? this.canHeal(target) : validEnemy)
        )
      }
      default:
        return false
    }
  }

  /**
   * @brief 为当前队员选令并预留资源，成功后自动移至下一位存活成员。
   * @param command 需要复制并加入队列的指令。
   * @return 指令无效或资源不足时返回 false。
   */
  plan(command: Command): boolean {
    if (!this.canPlan(command)) return false
    this.queue.push({ actor: this.actor, command: { ...command } })
    return true
  }

  /** @brief 撤销最近一次选令并释放预留资源，无可撤销指令时返回 false。 */
  undo(): boolean {
    return this.state === 'plan' && !!this.queue.pop()
  }

  private heal(target: number, amount: number) {
    const hero = this.heroes[target]
    const gain = Math.min(amount, hero.maxHp - hero.hp)
    hero.hp += gain
    return { key: 'log.recover', values: { hero: hero.name, hp: gain } }
  }

  private execute({ actor, command }: Plan, timing: number): Text {
    const hero = this.heroes[actor]
    const target = command.target
    if (command.kind === 'defend') {
      hero.defending = true
      return { key: 'log.defend', values: { hero: hero.name } }
    }
    const skill = command.kind === 'magic' ? hero.skills[command.index] : undefined
    if (command.kind === 'item' || skill?.effect.heal) {
      if (!this.canHeal(target)) return { key: 'log.full', values: { hero: this.heroes[target].name } }
      if (command.kind === 'item') {
        const item = this.bag[command.index]
        item.count--
        return { key: 'log.heal', values: { name: item.name, result: this.heal(target, item.heal) } }
      }
      if (skill?.effect.heal) {
        this.points -= skill.cost
        return {
          key: 'log.heal',
          values: { name: skill.name, result: this.heal(target, skill.effect.heal) },
        }
      }
    }

    const enemy = this.foes[target]
    if (!present(enemy)) return { key: 'log.gone', values: { enemy: enemy.name } }
    if (command.kind === 'spare') {
      if (enemy.mercy < 100) return { key: 'log.refuse', values: { enemy: enemy.name } }
      enemy.spared = true
      return { key: 'log.spare', values: { enemy: enemy.name, hero: hero.name } }
    }
    let name: Text = { key: 'log.attack', values: { hero: hero.name } }
    let damage = 0
    let mercy = 0
    let message: Text | undefined
    if (command.kind === 'act') {
      const act = enemy.acts[command.index]
      name = act.name
      const effect = act.perform?.(hero, enemy)
      mercy = effect?.mercy ?? act.mercy
      damage = effect?.damage ?? 0
      message = effect?.message
      requireStat(integer(mercy) && integer(damage), act.name)
    } else if (skill) {
      this.points -= skill.cost
      name = skill.name
      damage = skill.effect.damage ?? 0
      mercy = skill.effect.mercy ?? 0
    } else {
      const quality = Number.isFinite(timing) ? Math.max(0, Math.min(1, timing)) : 0
      damage = Math.round(hero.attack * quality)
    }
    const dealt = Math.min(enemy.hp, damage)
    enemy.hp -= dealt
    enemy.mercy = Math.min(100, enemy.mercy + mercy)
    if (message) return message
    return {
      key: 'log.outcome',
      values: {
        name,
        enemy: enemy.name,
        damage: damage || !mercy ? ' -' + dealt + ' HP' : '',
        mercy: mercy ? { key: 'log.mercy', values: { amount: enemy.mercy } } : '',
      },
    }
  }

  /**
   * @brief 队员依次行动，直至敌方全部离场或进入弹幕阶段。目标失效时跳过并保留资源。
   * @param quality 普攻时机系数，限制在 0 到 1 之间，可传统一值或按队员索引提供。
   * @return 行动日志。非选令阶段或尚未选完时返回空数组，保留已有计划。
   */
  resolve(quality: number | readonly number[] = 1): string[] {
    if (this.state !== 'plan' || this.actor !== -1) return []
    const log: Text[] = []
    for (const plan of this.queue) {
      const timing = typeof quality === 'number' ? quality : (quality[plan.actor] ?? 0)
      log.push(this.execute(plan, timing))
      if (!this.foes.some(present)) break
    }
    this.queue.length = 0
    const defenders = this.heroes.filter((hero) => hero.defending).length
    this.points = Math.min(100, this.points + defenders * 16)
    this.state = this.foes.some(present) ? 'wave' : 'won'
    this.lastReport = log
    return log.map((line) => this.i18n.resolve(line))
  }

  /**
   * @brief 弹幕期间擦弹增加 TP，总量上限为 100。
   * @param amount 增益点数，须为非负整数。
   */
  graze(amount = 1): void {
    if (this.state === 'wave' && integer(amount)) this.points = Math.min(100, this.points + amount)
  }

  /**
   * @brief 弹幕期间命中队员。防御减半向上取整，命中获得 2 TP，全员倒下则失败。
   * @param index 队员索引。
   * @param damage 正整数原始伤害。无敌时间和命中频率由弹幕系统管理。
   * @return 实际扣除的生命，越界、已倒下或阶段无效时为零。
   */
  hit(index: number, damage: number): number {
    if (this.state !== 'wave' || !integer(index, 0, this.heroes.length - 1) || !integer(damage, 1))
      return 0
    const hero = this.heroes[index]
    if (!hero.hp) return 0
    const incoming = Math.max(1, damage - (hero.defense ?? 0))
    const dealt = Math.min(hero.hp, hero.defending ? Math.ceil(incoming / 2) : incoming)
    hero.hp -= dealt
    this.graze(2)
    if (this.heroes.every((member) => !member.hp)) this.state = 'lost'
    return dealt
  }

  /** @brief 接触回复弹时按目标人数恢复，可救起倒下的队员。 */
  recover(index: number, amount: number): number {
    if (this.state !== 'wave' || !integer(index, 0, this.heroes.length - 1) || !integer(amount, 1))
      return 0
    const hero = this.heroes[index]
    const gain = Math.min(amount, hero.maxHp - hero.hp)
    hero.hp += gain
    return gain
  }

  /** @brief 结束弹幕并取消防御状态，胜负已定时不会开启新回合。 */
  endWave(): void {
    if (this.state !== 'wave') return
    for (const hero of this.heroes) hero.defending = false
    this.state = 'plan'
  }
}
