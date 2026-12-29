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
      this.arena = composeWaves(this.spec, this.combat, this.intents)
    } catch (error) {
      this.life.fault('wave-setup', 'team', error)
      for (const intent of this.intents) {
        if (intent.wave === undefined) continue
        try {
          this.arena = composeWaves(this.spec, this.combat, [intent])
          this.intents = [intent]
          break
        } catch (failure) {
          this.life.fault('wave-setup', String(intent.source), failure)
        }
      }
    }
    return !!this.arena
  }

  private resolve(event: Contact, injured: Set<number>) {
    const b = this.combat
    const battle = this.battle
    const agent = event.source === undefined ? undefined : b.agents[event.source]
    if (battle.events.wants('wave:contact')) {
      const request = battle.events.emit(
        'wave:contact',
        { battle, contact: { ...event }, agent },
        agent?.id,
      )
      if (request.cancelled) return
      event = request.data.contact
    }
    const { source, kind, target, amount } = event
    this.report.record(event)
    if (kind === 'graze') return this.notify('graze')
    if (kind === 'heal') {
      const i =
        target ??
        b.party.reduce(
          (best, h, j) => (h.hp / h.maxHp < b.party[best].hp / b.party[best].maxHp ? j : best),
          0,
        )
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
    const live = b.party.flatMap((h, i) => (h.hp ? [i] : []))
    const choice = target ?? this.spec.hitTarget?.(b, this.hits)
    const fallback = live[this.hits++ % live.length]
    const victims =
      choice === 'all' ? live : [typeof choice === 'number' && live.includes(choice) ? choice : fallback]
    const inflict = this.intents.find((intent) => intent.source === source)?.inflict
    let hurt = false
    for (const i of victims) {
      const request = battle.events.emit(
        'battle:damage',
        { battle, index: i, damage: amount, source },
        i,
      )
      if (request.cancelled) continue
      const n = b.hit(i, request.data.damage, source)
      if (!n) continue
      hurt = true
      injured.add(i)
      this.report.damage[i] += n
      battle.events.emit('battle:hurt', { battle, index: i, damage: n, source }, i)
      if (inflict) b.affect('party', i, inflict)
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
      if (this.combat.phase === 'lost') break
      this.resolve(event, injured)
    }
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
    if (this.combat.phase === 'wave') {
      for (const intent of this.intents) {
        try {
          const response = intent.respond?.(report, report.bySource[intent.source])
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
