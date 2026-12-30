/** @file 让任意脚本随时排队请求换人，演出结束后再原子地修改双方阵容。 */
import { synchronous } from '../events/diagnostics.ts'
import { Exclusive } from '../events/exclusive.ts'
import type { Cancel, Lifetime } from '../events/lifetime.ts'
import type { Deployment, DeploymentResult, Rotation } from '../combat.ts'
import type { Encounter } from '../encounter.ts'

/** @brief opening 为登场，menu 为尚未预定指令的根菜单，opposition 在我方演出后，round 在上一波结算后。 */
export type LineupPoint = 'opening' | 'menu' | 'opposition' | 'round'
/** @brief 可查询的调度单。pending 期间可以撤销，已提交的换人不会因为原监听被销毁而反悔。 */
export interface LineupTicket {
  readonly id: number
  readonly status: 'pending' | 'applied' | 'cancelled' | 'invalid' | 'closed'
  readonly result?: DeploymentResult
  cancel: Cancel
}
/** @brief 允许监听者在提交之前改写整批调动。 */
export interface LineupRequest {
  readonly battle: Encounter
  readonly point: LineupPoint
  readonly ticket: LineupTicket
  changes: Deployment
}
/** @brief 战斗换人接口。作用域参数可选，默认由战斗本身持有请求。 */
export interface Lineup {
  readonly pending: number
  request(changes: Deployment, at?: LineupPoint | 'next', owner?: Lifetime): LineupTicket
}

type Job = {
  id: number
  status: LineupTicket['status']
  result?: DeploymentResult
  ticket?: LineupTicket
  changes: Deployment
  at: LineupPoint | 'next'
  cancel: Cancel
  release?: Cancel
}

function copy<T>(s: Rotation<T> | undefined) {
  if (!s) return
  return {
    ...s,
    ...(Array.isArray(s.enter) ? { enter: [...s.enter] } : {}),
    ...(Array.isArray(s.withdraw) ? { withdraw: [...s.withdraw] } : {}),
    ...(Array.isArray(s.add) ? { add: s.add.map((u) => ({ ...u })) } : {}),
  }
}

/** @internal 只允许遭遇控制流推进队列。请求中的招式函数、条件和剧情引用仍归项目持有。 */
export class BattleLineup implements Lineup {
  private readonly battle: Encounter
  private readonly apply: (delta: DeploymentResult) => void
  private readonly pass = new Exclusive()
  private readonly queue = new Set<Job>()
  private serial = 0
  private opening = true
  private readonly check?: (changes: Deployment) => void
  constructor(
    battle: Encounter,
    apply: (delta: DeploymentResult) => void,
    check?: (changes: Deployment) => void,
  ) {
    this.check = check
    this.battle = battle
    this.apply = apply
    battle.scope.own(() => this.close())
  }
  get pending() {
    return this.queue.size
  }
  close() {
    for (const j of this.queue) this.settle(j, 'closed')
  }
  private settle(job: Job, status: LineupTicket['status']) {
    this.queue.delete(job)
    job.status = status
    job.release?.()
    job.release = undefined
  }
  request(changes: Deployment, at: LineupPoint | 'next' = 'next', owner?: Lifetime): LineupTicket {
    const b = this.battle
    const job: Job = {
      id: ++this.serial,
      changes,
      at,
      status: 'pending',
      cancel: () => {
        if (job.status === 'pending') this.settle(job, 'cancelled')
      },
    }
    const ticket: LineupTicket = {
      get id() {
        return job.id
      },
      get status() {
        return job.status
      },
      get result() {
        return job.result
      },
      cancel: job.cancel,
    }
    job.ticket = ticket
    if (b.scope.disposed || b.finished) {
      job.status = 'closed'
      return ticket
    }
    try {
      if (
        !['opening', 'menu', 'opposition', 'round', 'next'].includes(at) ||
        (at === 'opening' && !this.opening) ||
        !changes ||
        (!changes.party && !changes.enemy) ||
        this.queue.size >= 512
      )
        throw new RangeError('无效的换阵请求或队列已满')
      job.changes = { party: copy(changes.party), enemy: copy(changes.enemy) }
      this.queue.add(job)
      job.release = owner?.own(job.cancel)
    } catch (error) {
      job.status = 'invalid'
      this.queue.delete(job)
      b.events.diagnostics.fault('lineup', b.id, error, owner?.owner ?? b.id, b.events.current)
    }
    return ticket
  }

  /** @brief 按请求顺序消费本轮开始前已存在的调动。监听者再提交的请求留待下一次处理。 */
  flush(point: LineupPoint) {
    const b = this.battle
    if (point === 'opening') this.opening = false
    if (!this.queue.size || b.scope.disposed || b.finished || b.combat.phase === 'lost') return false
    return this.pass.run(b.events, 'lineup', false, () => {
      let applied = false
      for (const job of [...this.queue]) {
        if (b.scope.disposed || b.finished) break
        if (job.status !== 'pending' || (job.at !== point && job.at !== 'next')) continue
        const event: LineupRequest = { battle: b, point, ticket: job.ticket!, changes: job.changes }
        const before = b.events.emit('lineup:before', event, b.id)
        if (job.status !== 'pending') continue
        if (b.scope.disposed || b.finished) {
          this.settle(job, 'closed')
          break
        }
        if (before.cancelled) {
          this.settle(job, 'cancelled')
          continue
        }
        b.events.causedBy(before.id, () => {
          let result: DeploymentResult | undefined
          try {
            if (this.check) synchronous(this.check(event.changes))
            if (job.status !== 'pending' || b.finished || b.scope.disposed) return
            result = b.combat.deploy(event.changes, point === 'opposition' ? 'wave' : 'plan')
            if (!result) throw new Error('当前不能换阵')
          } catch (error) {
            this.settle(job, 'invalid')
            const issue = b.events.diagnostics.fault('lineup', b.id, error, b.id, b.events.current)
            b.events.emit('lineup:reject', { ...event, issue }, b.id)
            return
          }
          job.result = result
          this.settle(job, 'applied')
          applied = true
          this.apply(result)
          if (!b.scope.disposed) b.events.emit('lineup:change', { ...event, result }, b.id)
        })
      }
      return applied
    })
  }
}
