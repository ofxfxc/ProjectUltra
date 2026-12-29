import { Arena, combineGraze, type ArenaOptions, type Contact } from '../arena.ts'
import type { Combat } from '../combat.ts'
import type { Intent, AttackIntent, EncounterSpec, WaveReport } from './model.ts'

function targetOf(rule: Intent['target'], b: Combat, offset: number) {
  if (rule === undefined || rule === 'all') return rule
  const living = b.party.flatMap((h, i) => (h.hp ? [i] : []))
  const fallback = living[offset % living.length]
  if (typeof rule === 'number') return living.includes(rule) ? rule : fallback
  if (rule === 'rotate') return fallback
  const rate = (i: number) => b.party[i].hp / b.party[i].maxHp
  return living.reduce((a, i) =>
    rule === 'weakest' ? (rate(i) < rate(a) ? i : a) : rate(i) > rate(a) ? i : a,
  )
}

/** @brief 对在场敌人独立选招。旧的轮换配置按整体波次处理，不按敌人数重复发射。 */
export function decide(spec: EncounterSpec, b: Combat, previous?: WaveReport): AttackIntent[] {
  const live = b.enemies.flatMap((e, i) => (e.hp && !e.spared ? [i] : []))
  if (!spec.strategy) return [{ source: live[0], wave: b.round % spec.waves.length }]
  const { strategy } = spec
  return live.flatMap((index) => {
    const intent = strategy({ combat: b, index, enemy: b.enemies[index], round: b.round, previous })
    if (!intent) return []
    if (
      typeof intent.wave === 'number' &&
      (!Number.isSafeInteger(intent.wave) || !spec.waves[intent.wave])
    )
      throw new RangeError('不存在的攻击波次 ' + intent.wave)
    return [{ ...intent, source: index, target: targetOf(intent.target, b, index + b.round) }]
  })
}

/** @brief 在普通、协同与练习波次中使用相同的全队加成。不会改写作者的配置。 */
export function createArena(options: ArenaOptions, b: Combat) {
  const grazeBonus = combineGraze(options.grazeBonus, ...b.party.map((h) => h.grazeBonus))
  if (!b.darkness) return new Arena({ ...options, grazeBonus })
  // 仅修改波次默认值。特殊弹体仍可显式指定 graze 或 bonus。
  return new Arena({
    ...options,
    grazeBonus,
    grazeTP: options.grazeTP ?? 0,
    grazeRules: { ...options.grazeRules, bonus: 0 },
  })
}

type Layer = { options: ArenaOptions; intent: AttackIntent }

/** @brief 多个来源共享一个碰撞场。第一层提供心形和边框，所有层必须兼容，持续时间取最大值。 */
export function composeWaves(spec: EncounterSpec, b: Combat, intents: readonly AttackIntent[]) {
  const layers: Layer[] = []
  for (const intent of intents) {
    if (intent.wave === undefined) continue
    const make = typeof intent.wave === 'number' ? spec.waves[intent.wave] : intent.wave
    const options = make(b.round, b)
    if (!Number.isFinite(options.duration) || options.duration <= 0) throw new RangeError('无效波次时长')
    if (layers.length) {
      const base = layers[0].options
      if (
        (base.mode ?? 'free') !== (options.mode ?? 'free') ||
        (base.rotation ?? 0) !== (options.rotation ?? 0) ||
        (base.guardSides ?? 4) !== (options.guardSides ?? 4) ||
        (base.dashControl ?? 'repeat') !== (options.dashControl ?? 'repeat') ||
        (['left', 'right', 'top', 'bottom'] as const).some((k) => base.box[k] !== options.box[k])
      )
        throw new RangeError('协同波次的初始边界和心形模式必须一致')
    }
    layers.push({ options, intent })
  }
  if (!layers.length) return
  return createArena(
    {
      ...layers[0].options,
      duration: Math.max(...layers.map((l) => l.options.duration)),
      pattern(a, dt) {
        for (const { options, intent } of layers) {
          const fire = options.pattern
          if (fire && a.time < options.duration) a.within(intent, () => fire(a, dt))
        }
      },
    },
    b,
  )
}

function counts(): Record<Contact['kind'], number> {
  return {
    bounce: 0,
    pickup: 0,
    graze: 0,
    hit: 0,
    heal: 0,
    break: 0,
    guard: 0,
    perfect: 0,
    parry: 0,
    purify: 0,
  }
}

/** @brief 按发射者统计结果，帧间只累计增量，不保存弹体引用。 */
export class Report {
  readonly counts = counts()
  readonly bySource: Record<Contact['kind'], number>[]
  readonly damage: number[]
  constructor(b: Combat) {
    this.bySource = b.enemies.map(counts)
    this.damage = b.party.map(() => 0)
  }
  record({ source, kind }: Contact) {
    this.counts[kind]++
    if (source !== undefined && this.bySource[source]) this.bySource[source][kind]++
  }
  snapshot(a?: Arena): WaveReport {
    return {
      counts: this.counts,
      bySource: this.bySource,
      damage: this.damage,
      seconds: a?.time ?? 0,
      tp: a?.tp ?? 0,
      emitted: a?.emitted ?? 0,
    }
  }
}
