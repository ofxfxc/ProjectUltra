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

  constructor(spec: EncounterSpec, b: Combat, notify: FeedbackSink) {
    this.spec = spec
    this.combat = b
    this.notify = notify
    this.report = new Report(b)
  }

  decide() {
    this.intents = decide(this.spec, this.combat, this.previous)
    this.speech = new SpeechTrack(this.combat, this.intents)
    this.report = new Report(this.combat)
    return this.speech.active
  }

  start() {
    this.arena = composeWaves(this.spec, this.combat, this.intents)
    return !!this.arena
  }

  private resolve(event: Contact, injured: Set<number>) {
    const b = this.combat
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
      const n = b.hit(i, amount, source)
      if (!n) continue
      hurt = true
      injured.add(i)
      this.report.damage[i] += n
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
    if (this.combat.phase === 'wave') {
      for (const intent of this.intents) {
        const response = intent.respond?.(report, report.bySource[intent.source])
        if (response) this.combat.respond(intent.source, response)
      }
      this.combat.endWave()
    }
    this.arena = undefined
    this.intents = []
    this.speech = undefined
    return this.combat.phase
  }
}
