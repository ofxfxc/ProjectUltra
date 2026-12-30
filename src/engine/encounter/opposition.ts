import { synchronous } from '../events/diagnostics.ts'
import type { Encounter } from '../encounter.ts'
import type { Lifecycle } from './lifecycle.ts'
import type { GameScope } from '../events/game-events.ts'
import type { Arena, Contact, Point } from '../arena.ts'
import type { Combat } from '../combat.ts'
import type { AttackIntent, EncounterSpec, FeedbackSink, WaveReport } from './model.ts'
import { decide, composeWaves, Report } from './strategy.ts'
import { SpeechTrack } from './speech.ts'

/** @brief 管理敌人的意图、发言和一轮共享弹幕。按遭遇持有命中序号。 */
export class Opposition {
  readonly spec: EncounterSpec
  readonly combat: Combat
  readonly notify: FeedbackSink
  intents: readonly AttackIntent[] = []
  speech?: SpeechTrack
  arena?: Arena
  previous?: WaveReport
  private report: Report
  private hits = 0
  private readonly battle: Encounter
  private readonly life: Lifecycle
  waveScope?: GameScope

  constructor(battle: Encounter, life: Lifecycle, notify: FeedbackSink) {
    this.life = life
    this.battle = battle
    const b = battle.combat
    this.spec = battle.spec
    this.combat = b
    this.notify = notify
    this.report = new Report(b)
  }

  decide() {
    try {
      this.intents = decide(this.spec, this.combat, this.previous, this.life)
    } catch (error) {
      this.life.fault('strategy', 'team', error)
      this.intents = []
    }
    this.speech = new SpeechTrack(this.combat, this.intents)
    this.report = new Report(this.combat)
    return this.speech.active
  }

  start() {
    try {
      this.arena = composeWaves(this.spec, this.combat, this.intents, this.battle.scope)
    } catch (error) {
      this.life.fault('wave-setup', 'team', error)
    }
    return !!this.arena
  }

  private resolve(event: Contact, injured: Set<number>) {
    const b = this.combat
    const battle = this.battle
    const agent = event.source === undefined ? undefined : b.agents[event.source]
    if (battle.events.wants('wave:contact')) {
      return battle.events.request(
        'wave:contact',
        { battle, contact: { ...event }, agent },
        ({ contact: next }) => {
          if (battle.finished || battle.scope.disposed) return
          if (
            next &&
            Object.hasOwn(this.report.counts, next.kind) &&
            Number.isFinite(next.amount) &&
            next.amount >= 0
          )
            return this.apply(next, injured)
          this.life.fault('contact', agent?.id ?? 'wave', new TypeError('无效的接触事件'))
          this.apply(event, injured)
        },
        agent?.id,
      )
    }
    this.apply(event, injured)
  }

  private apply(event: Contact, injured: Set<number>) {
    const b = this.combat
    const battle = this.battle
    const { source, kind, target, amount } = event
    const agent = source === undefined ? undefined : b.agents[source]
    this.report.record(event)
    if (kind === 'graze') return this.notify('graze')
    if (kind === 'heal') {
      const slots = b.fielded
      const ratio = (index: number) => b.party[index].hp / b.party[index].maxHp
      const i =
        target === 'all' || (target !== undefined && slots.includes(target))
          ? target
          : slots.reduce((best, j) => (ratio(j) < ratio(best) ? j : best))
      if (i === 'all') b.party.forEach((_, j) => b.recover(j, amount))
      else b.recover(i, amount)
      return this.notify('heal')
    }
    if (kind === 'bounce') return this.notify('jump')
    if (kind !== 'hit')
      return this.notify(
        kind === 'perfect' || kind === 'parry' ? 'critical' : kind === 'guard' ? 'defend' : 'pulse',
      )
    if (!amount) return
    const live = b.living
    let choice = target
    if (choice === undefined && this.spec.hitTarget) {
      try {
        const requested = this.spec.hitTarget(b, this.hits)
        synchronous(requested)
        if (!Number.isSafeInteger(requested) || !b.party[requested] || b.party[requested].reserve)
          throw new RangeError('无效受击目标')
        choice = requested
      } catch (error) {
        this.life.fault('hit-target', agent?.id ?? 'wave', error)
      }
    }
    const fallback = live[this.hits++ % live.length]
    const victims =
      choice === 'all' ? live : [typeof choice === 'number' && live.includes(choice) ? choice : fallback]
    const inflict = this.intents.find((intent) => intent.source === source)?.inflict
    let hurt = false
    for (const i of victims) {
      if (battle.finished || battle.scope.disposed) break
      battle.events.request(
        'battle:damage',
        { battle, index: i, damage: amount, source },
        ({ damage }) => {
          if (battle.finished || battle.scope.disposed) return
          const n = b.hit(i, damage, source)
          if (!n) return
          hurt = true
          injured.add(i)
          this.report.damage[i] += n
          battle.events.emit('battle:hurt', { battle, index: i, damage: n, source }, i)
          if (inflict) b.affect('party', i, inflict)
        },
        i,
      )
    }
    this.notify(hurt ? 'hit' : 'defend')
  }

  step(dt: number, held: ReadonlySet<string>, pointer?: Point) {
    const a = this.arena!
    const { emitted, jumps } = a
    const activations = a.soul.powers.activations
    const { tp } = a.update(dt, held, pointer)
    if (a.jumps !== jumps) this.notify('jump')
    if (a.emitted !== emitted) this.notify('shoot')
    if (activations !== a.soul.powers.activations)
      this.notify(a.mode === 'dash' ? 'attack' : a.mode === 'shot' ? 'shoot' : 'pulse')
    if (tp) this.combat.graze(tp)
    const injured = new Set<number>()
    for (const event of a.contacts) {
      if (this.combat.phase === 'lost' || this.battle.finished || this.battle.scope.disposed) break
      this.resolve(event, injured)
    }
    this.life.refresh()
    if (!this.combat.agents.some((agent) => agent.active)) a.finish()
    return [...injured]
  }

  finish() {
    const report = this.report.snapshot(this.arena)
    this.previous = report
    this.battle.events.emit(
      'wave:end',
      { battle: this.battle, arena: this.arena, report },
      this.battle.id,
    )
    this.waveScope?.dispose()
    this.waveScope = undefined
    if (this.combat.phase === 'wave' && !this.battle.finished && !this.battle.scope.disposed) {
      for (const intent of this.intents) {
        try {
          const response = intent.respond?.(report, report.bySource[intent.source])
          synchronous(response)
          if (response) this.combat.respond(intent.source, response)
        } catch (error) {
          this.life.fault('wave-response', String(intent.source), error)
        }
      }
      this.combat.endWave()
      this.life.aftermath()
    }
    this.arena = undefined
    this.intents = []
    this.speech = undefined
    return this.combat.phase
  }
}
