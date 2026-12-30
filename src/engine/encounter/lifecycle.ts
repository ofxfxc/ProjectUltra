/** @file 将纯结算结果转换为一次性的实例事件。渲染和查询不影响结算。 */
import type { Encounter } from '../encounter.ts'
import type {
  BattleChange,
  BattleStatus,
  EnemyAgent,
  DeploymentResult,
  MoveDecision,
} from '../combat.ts'
import type { EnemyLife, MoveLife } from './events.ts'
import type { Intent, TeamTurn, AttackIntent, ReadyIntent } from './model.ts'
import type { Cancel } from '../events/lifetime.ts'
import { synchronous } from '../events/diagnostics.ts'

function install(
  b: Encounter,
  id: string,
  life: EnemyLife['scope'],
  setup: (scope: EnemyLife['scope']) => void | Cancel,
) {
  const owned = life.fork()
  try {
    const release = setup(owned)
    synchronous(release)
    if (typeof release === 'function') owned.own(release)
  } catch (error) {
    owned.dispose()
    b.events.diagnostics.fault('battle-setup', id, error, b.id, b.events.current)
  }
}

export class Lifecycle {
  private readonly battle: Encounter
  private readonly phases: number[]
  private readonly lives: EnemyLife[]
  private turn?: Encounter['scope']
  private plans: readonly MoveLife[] = []
  get moves() {
    return this.plans
  }
  get members(): readonly EnemyLife[] {
    return this.lives
  }
  constructor(battle: Encounter) {
    this.battle = battle
    this.phases = battle.combat.agents.map((a) => a.state.stage)
    this.lives = battle.combat.agents.map((agent) => this.create(agent))
  }
  private create(agent: EnemyAgent) {
    const battle = this.battle
    const scope = battle.scope.fork()
    if (!agent.active) scope.dispose()
    return { battle, agent, scope }
  }
  private prepare(life: EnemyLife) {
    const { battle: b, agent, scope } = life
    if (scope.disposed || !agent.active || b.finished) return
    if (agent.state.setup)
      install(b, agent.id, scope, (local) => agent.state.setup!({ ...life, scope: local }))
    if (!scope.disposed && !b.finished) b.events.emit('enemy:enter', life, agent.id)
  }
  change({ enemy }: DeploymentResult) {
    const b = this.battle
    for (const i of enemy.added) {
      this.lives.push(this.create(b.combat.agents[i]))
      this.phases.push(b.combat.enemies[i].stage)
    }
    for (const i of enemy.withdrawn) {
      const life = this.lives[i]
      if (life.scope.disposed) continue
      b.events.emit('enemy:withdraw', life, life.agent.id)
      life.scope.dispose()
    }
    for (const i of enemy.entered) {
      if (b.scope.disposed || b.finished) break
      if (this.lives[i].scope.disposed) this.lives[i] = this.create(b.combat.agents[i])
      this.prepare(this.lives[i])
    }
  }
  fault(code: string, source: string, error: unknown) {
    const b = this.battle
    b.events.diagnostics.fault(code, b.id, error, source, b.events.current)
  }
  start(opening: () => void) {
    const b = this.battle
    if (b.spec.setup) install(b, b.id, b.scope, () => b.spec.setup!(b))
    const start = b.events.emit('battle:start', { battle: b }, b.id)
    b.events.causedBy(start.id, () => {
      for (const life of this.members) this.prepare(life)
      opening()
    })
  }

  skip(agent: EnemyAgent, status: Readonly<BattleStatus>) {
    const { events } = this.battle
    if (events.wants('enemy:skip'))
      events.emit('enemy:skip', { ...this.members[agent.index], status }, agent.id)
  }

  select(agent: EnemyAgent, proposal: MoveDecision) {
    const event = this.battle.events.emit(
      'enemy:select',
      { ...this.members[agent.index], proposal, move: proposal.rolled },
      agent.id,
    )
    if (event.cancelled) return
    const { move } = event.data
    if (move === undefined || proposal.choices.some((c) => c.id === move && !c.blocked)) return move
    this.fault('move-override', agent.id, new RangeError('招式不可用'))
    return proposal.rolled
  }

  intent(agent: EnemyAgent, intent?: Intent) {
    const event = this.battle.events.emit(
      'enemy:intent',
      { ...this.members[agent.index], intent: intent && { ...intent } },
      agent.id,
    )
    return event.cancelled ? undefined : event.data.intent
  }

  team(team: TeamTurn, intents: readonly AttackIntent[]) {
    const battle = this.battle
    const event = battle.events.emit('team:intents', { battle, team, intents }, battle.id)
    return event.cancelled ? [] : event.data.intents
  }

  ready(round: number, intents: readonly AttackIntent[]) {
    const battle = this.battle
    this.turn?.dispose()
    const turn = (this.turn = battle.scope.fork())
    const accepted = intents.map(
      ({ source, move, target, wave }): ReadyIntent =>
        Object.freeze({
          source,
          move,
          target,
          wave: typeof wave === 'function' ? 'custom' : wave,
        }),
    )
    const parts = new Map<number, ReadyIntent[]>()
    for (const row of accepted) {
      const list = parts.get(row.source)
      if (list) list.push(row)
      else parts.set(row.source, [row])
    }
    const plans: MoveLife[] = []
    for (const life of this.members) {
      const rows = parts.get(life.agent.index)
      if (!rows || !life.agent.active || life.scope.disposed) continue
      plans.push(
        Object.freeze({ ...life, round, intents: Object.freeze(rows), scope: turn.fork(life.scope) }),
      )
    }
    this.plans = Object.freeze(plans)
    if (battle.events.wants('team:ready'))
      battle.events.emit('team:ready', { battle, round, accepted: Object.freeze(accepted) }, battle.id)
  }

  results() {
    const b = this.battle
    b.combat.results.forEach((result, index) => {
      const action = b.events.emit('action:result', { battle: b, result, index }, result.plan.actor)
      b.events.causedBy(action.id, () => {
        if (result.blocked)
          b.events.emit(
            'action:blocked',
            { battle: b, result, index, reason: result.blocked },
            result.blocked,
          )
        for (const change of result.changes) this.notify(change, result)
      })
    })
    this.refresh()
  }

  aftermath() {
    const b = this.battle
    for (const change of b.combat.aftermath) this.notify(change)
    this.refresh()
  }

  private notify(change: BattleChange, result?: Encounter['combat']['results'][number]) {
    const b = this.battle
    const id = change.side === 'party' ? change.target : b.combat.agents[change.target]?.id
    b.events.emit('action:change', { battle: b, change, result }, id)
  }

  refresh() {
    const { events } = this.battle
    for (const life of this.members) {
      const { agent, scope } = life
      if (scope.disposed) continue
      const previous = this.phases[agent.index],
        phase = agent.state.stage
      if (previous !== phase) {
        this.phases[agent.index] = phase
        const { crossing } = agent.state
        const matched = crossing && previous === crossing.previous && phase === crossing.phase
        events.emit('enemy:phase', { ...life, previous, phase, ...(matched && { crossing }) }, agent.id)
      }
      if (!agent.active) {
        const reason = agent.state.outcome ?? (agent.state.spared ? 'spared' : 'defeated')
        events.emit('enemy:leave', { ...life, reason }, agent.id)
        scope.dispose()
      }
    }
  }
}
