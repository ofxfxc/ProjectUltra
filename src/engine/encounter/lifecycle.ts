/** @file 将纯结算结果转换为一次性的实例事件。渲染和查询不影响结算。 */
import type { Encounter } from '../encounter.ts'
import type { BattleChange, EnemyAgent } from '../combat.ts'
import type { EnemyLife } from './events.ts'
import type { Intent, TeamTurn, AttackIntent } from './model.ts'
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
  readonly members: readonly EnemyLife[]
  constructor(battle: Encounter) {
    this.battle = battle
    this.phases = battle.combat.agents.map((a) => a.state.stage)
    this.members = battle.combat.agents.map((agent) => ({ battle, agent, scope: battle.scope.fork() }))
  }
  fault(code: string, source: string, error: unknown) {
    const b = this.battle
    b.events.diagnostics.fault(code, b.id, error, source, b.events.current)
  }
  start() {
    const b = this.battle
    if (b.spec.setup) install(b, b.id, b.scope, () => b.spec.setup!(b))
    const start = b.events.emit('battle:start', { battle: b }, b.id)
    b.events.causedBy(start.id, () => {
      for (const life of this.members) {
        const { agent, scope } = life
        if (agent.state.setup)
          install(b, agent.id, scope, (local) => agent.state.setup!({ ...life, scope: local }))
        b.events.emit('enemy:enter', life, agent.id)
      }
      b.events.emit('battle:round', { battle: b, round: b.round }, b.id)
    })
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

  results() {
    const b = this.battle
    b.combat.results.forEach((result, index) => {
      const action = b.events.emit('action:result', { battle: b, result, index }, result.plan.actor)
      b.events.causedBy(action.id, () => {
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
        events.emit('enemy:phase', { ...life, previous, phase }, agent.id)
      }
      if (!agent.active) {
        const reason = agent.state.outcome ?? (agent.state.spared ? 'spared' : 'defeated')
        events.emit('enemy:leave', { ...life, reason }, agent.id)
        scope.dispose()
      }
    }
  }
}
