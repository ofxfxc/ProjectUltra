import { checkAct } from './condition.ts'
import type { Diagnostics } from '../events/diagnostics.ts'
import { copyValue } from '../events/memory.ts'
import { budget } from './tension.ts'
import type { Act, ActObstacle, Command, Plan } from './model.ts'
import type { Roster } from './roster.ts'
import { battleItem, integer, present, canSupport, allyEffect } from './rules.ts'

/** @brief 唯一的选令校验入口。只通过已接受的订单计算可用资源，撤销时不必逆推角色状态。 */
export class Orders {
  readonly queue: Plan[] = []
  private readonly roster: Roster
  private readonly diagnostics: Diagnostics
  constructor(roster: Roster, diagnostics: Diagnostics) {
    this.roster = roster
    this.diagnostics = diagnostics
  }

  private busy(i: number) {
    return this.queue.some((p) => p.actor === i || p.helpers.includes(i))
  }
  get actor() {
    return this.roster.heroes.findIndex((h, i) => !h.reserve && h.hp > 0 && !this.busy(i))
  }
  get availableTP() {
    return budget(this.roster, this.queue)
  }
  availableItem(index: number) {
    if (!integer(index, 0, this.roster.bag.length - 1) || !battleItem(this.roster.bag[index])) return 0
    const reserved = this.queue.filter(({ command: c }) => c.kind === 'item' && c.index === index).length
    return this.roster.bag[index].count - reserved
  }
  accepts(act: Act, actor: number) {
    return act.by === undefined || this.roster.member(act.by) === actor
  }
  private assist(act: Act, actor: number): { helpers: number[] } | { obstacle: ActObstacle } {
    const r = this.roster
    const ids =
      act.helpers === 'all'
        ? r.heroes.flatMap((h, i) => (h.reserve ? [] : [i]))
        : (act.helpers ?? []).map((ref) => r.member(ref))
    const out = new Set<number>()
    for (const i of ids) {
      if (i === actor) continue
      const h = r.heroes[i]
      if (!h) return { obstacle: { reason: 'missing' } }
      if (h.reserve) return { obstacle: { reason: 'reserve', helper: i } }
      if (!h.hp) return { obstacle: { reason: 'down', helper: i } }
      if (this.busy(i)) return { obstacle: { reason: 'busy', helper: i } }
      out.add(i)
    }
    return { helpers: [...out] }
  }

  /** @brief 条件、助手、余额和延迟结算只检查一次。调用者可区分隐藏、提示和普通的资源不足。 */
  actPick(target: number, index: number, data?: Command['data']) {
    const actor = this.actor,
      r = this.roster
    if (actor < 0 || !integer(target) || !integer(index)) return
    const enemy = r.foes[target],
      act = enemy?.acts[index]
    if (!act || !present(enemy) || !this.accepts(act, actor)) return
    let locked: boolean
    try {
      locked = !checkAct(r, actor, target, act)
    } catch (error) {
      this.diagnostics.fault('act-condition', act.name, error, enemy.id ?? String(target))
      return
    }
    if (locked && !act.lockedHint) return
    const support = locked ? { obstacle: { reason: 'condition' } as const } : this.assist(act, actor)
    if ('obstacle' in support) return { act, locked, obstacle: Object.freeze(support.obstacle) }
    const plan = this.quote(
      { kind: 'act', target, index, ...(data === undefined ? {} : { data }) },
      actor,
      support.helpers,
      act.cost ?? 0,
    )
    if (plan) return { act, locked, plan }
    const needed = (act.cost ?? 0) - this.availableTP
    const obstacle: ActObstacle = needed > 0 ? { reason: 'tp', needed } : { reason: 'sequence' }
    return { act, locked, obstacle: Object.freeze(obstacle) }
  }

  /** @brief 预览成功会产生完整的订单，失败不会变更队列或消耗任何资源。 */
  preview(command: Command): Plan | undefined {
    const actor = this.actor
    if (actor < 0 || !command) return
    const r = this.roster
    const { target } = command
    if (command.kind !== 'defend' && !integer(target)) return
    const enemy = r.foes[target]
    const validEnemy = !!enemy && present(enemy)
    let cost = 0
    switch (command.kind) {
      case 'defend':
        break
      case 'attack':
      case 'spare':
        if (!validEnemy) return
        break
      case 'act':
        return this.actPick(target, command.index, command.data)?.plan
      case 'item':
        if (this.availableItem(command.index) < 1 || !r.heroes[target] || r.heroes[target].reserve)
          return
        if (
          !(r.bag[command.index].tp && !r.bag[command.index].reviveOnly && this.availableTP < 100) &&
          !r.heroes.some(
            (h, i) => (r.bag[command.index].all || i === target) && canSupport(h, r.bag[command.index]),
          )
        )
          return
        break
      case 'magic': {
        if (!integer(command.index)) return
        const skill = r.heroes[actor].skills[command.index]
        if (!skill) return
        if (allyEffect(skill.effect)) {
          if (
            !r.heroes[target] ||
            r.heroes[target].reserve ||
            !r.heroes.some((h, i) => (skill.effect.all || i === target) && canSupport(h, skill.effect))
          )
            return
        } else if (!validEnemy) return
        cost = skill.cost
        break
      }
      default:
        return
    }
    return this.quote(command, actor, [], cost)
  }
  private quote(command: Command, actor: number, helpers: number[], cost: number): Plan | undefined {
    const r = this.roster
    if (cost > this.availableTP) return
    try {
      const snapshot = { ...command }
      if (command.data !== undefined) snapshot.data = copyValue(command.data)
      const candidate = { actor, command: snapshot, helpers, cost }
      // 有延期时，新订单可能插在补给前。不能用未来到账的 TP 提前消费。
      if (cost && r.rules.defer?.length && budget(r, [...this.queue, candidate]) < 0) return
      return candidate
    } catch {
      return
    }
  }
}
