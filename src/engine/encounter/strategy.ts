import { equivalentOutline, validateOutline } from '../arena/outline.ts'
import { validateCast } from './cast.ts'
import { validateStatus } from '../combat/rules.ts'
import type { GameScope } from '../events/game-events.ts'
import type { Lifecycle } from './lifecycle.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Arena, combineGraze, type ArenaOptions, type Contact } from '../arena.ts'
import type { Combat } from '../combat.ts'
import type { Intent, AttackIntent, EncounterSpec, WaveReport } from './model.ts'

function targetOf(rule: Intent['target'], b: Combat, offset: number) {
  if (rule === undefined || rule === 'all') return rule
  const living = b.living
  const fallback = living[offset % living.length]
  if (typeof rule === 'number') return living.includes(rule) ? rule : fallback
  if (rule === 'rotate') return fallback
  if (rule !== 'weakest' && rule !== 'strongest') throw new RangeError('无效攻击目标')
  const rate = (i: number) => b.party[i].hp / b.party[i].maxHp
  return living.reduce((a, i) =>
    rule === 'weakest' ? (rate(i) < rate(a) ? i : a) : rate(i) > rate(a) ? i : a,
  )
}

/** @brief 每个在场实例独立选招，然后给整队一次协调机会。恢复旧的单一攻击可设 wavePolicy: shared。 */
export function decide(
  spec: EncounterSpec,
  b: Combat,
  previous?: WaveReport,
  runtime?: Lifecycle,
): AttackIntent[] {
  const live = b.agents.filter((a) => a.active)
  const skipped = new Set<number>()
  const lead = spec.wavePolicy === 'shared' ? live.find((a) => a.canAttack) : undefined
  const intents: AttackIntent[] = []
  const automatic = new Map<number, number>()
  for (const agent of live) {
    const { index, state: enemy } = agent
    const status = agent.recordPause()
    if (status) {
      skipped.add(index)
      runtime?.skip(agent, status)
      continue
    }
    const ctx = { combat: b, enemy, index, agent, live, round: b.round, previous }
    let intent: Intent | undefined
    try {
      if (enemy.brain) intent = enemy.brain(ctx)
      else if (enemy.moves)
        intent = agent.choose(ctx, runtime && ((proposal) => runtime.select(agent, proposal)))
      else if (spec.strategy) intent = spec.strategy(ctx)
      else if (spec.wavePolicy !== 'shared' || agent === lead) {
        const wave = (b.round + (spec.wavePolicy === 'shared' ? 0 : index)) % spec.waves.length
        const duplicate = automatic.get(wave) ?? 0
        automatic.set(wave, duplicate + 1)
        intent = duplicate ? { wave, delay: duplicate * 0.25 } : { wave }
      }
      synchronous(intent)
      const move = intent && !enemy.brain && enemy.moves ? agent.lastMove : undefined
      if (runtime) intent = runtime.intent(agent, intent)
      if (intent)
        intents.push({
          ...intent,
          ...(move !== undefined ? { move } : {}),
          source: index,
          target: targetOf(intent.target, b, index + b.round),
        })
    } catch (error) {
      if (!runtime) throw error
      runtime.fault('strategy', agent.id, error)
    }
  }
  const team = { combat: b, round: b.round, live, previous, intents }
  let arranged: readonly AttackIntent[] = intents
  if (spec.coordinate) {
    try {
      arranged = spec.coordinate(team)
      synchronous(arranged)
      if (!Array.isArray(arranged)) throw new TypeError('编队规则必须返回数组')
    } catch (error) {
      if (!runtime) throw error
      runtime.fault('coordinate', 'team', error)
      arranged = intents
    }
  }
  if (runtime) {
    const next = runtime.team(team, arranged)
    if (Array.isArray(next)) arranged = next
    else runtime.fault('coordinate', 'team', new TypeError('无效的攻击列表'))
  }
  const accepted = arranged.filter((intent: AttackIntent) => {
    let owner = 'team'
    try {
      const agent = b.agents[intent?.source]
      if (!agent || !Number.isSafeInteger(intent.source)) throw new RangeError('不存在的攻击来源')
      owner = agent.id
      if (!agent.canAttack || skipped.has(agent.index)) return false
      if (
        intent.target !== undefined &&
        intent.target !== 'all' &&
        (!Number.isSafeInteger(intent.target) ||
          !b.party[intent.target] ||
          b.party[intent.target].reserve)
      )
        throw new RangeError('无效攻击目标')
      if (intent.move !== undefined && (typeof intent.move !== 'string' || !intent.move))
        throw new TypeError('无效招式名')
      if (intent.cast !== undefined) validateCast(intent.cast)
      if (intent.inflict) validateStatus(intent.inflict)
      if (intent.lines !== undefined) {
        if (!Array.isArray(intent.lines)) throw new TypeError('发言列表必须是数组')
        for (const line of intent.lines) {
          if (
            !line ||
            (typeof line.text !== 'string' && typeof line.text?.key !== 'string') ||
            (line.hold !== undefined && (!Number.isFinite(line.hold) || line.hold < 0)) ||
            (line.voice !== undefined && (!Number.isSafeInteger(line.voice) || line.voice < 0)) ||
            (line.speaker !== undefined && typeof line.speaker !== 'string')
          )
            throw new TypeError('无效的敌人发言')
        }
      }
      if (
        (intent.wave !== undefined &&
          typeof intent.wave !== 'function' &&
          (!Number.isSafeInteger(intent.wave) || !spec.waves[intent.wave])) ||
        (intent.delay !== undefined && (!Number.isFinite(intent.delay) || intent.delay < 0))
      )
        throw new RangeError('不存在的攻击波次或延迟无效 ' + intent.wave)
      return true
    } catch (error) {
      if (!runtime) throw error
      runtime.fault('intent', owner, error)
      return false
    }
  })
  runtime?.ready(team.round, accepted)
  return accepted
}

/** @brief 在普通、协同与练习波次中使用相同的全队加成。不会改写作者的配置。 */
export function createArena(options: ArenaOptions, b: Combat, parent?: GameScope) {
  const grazeBonus = combineGraze(options.grazeBonus, ...b.fielded.map((i) => b.party[i].grazeBonus))
  if (!b.darkness) return new Arena({ ...options, grazeBonus }, parent)
  // 仅修改波次默认值。特殊弹体仍可显式指定 graze 或 bonus。
  return new Arena(
    {
      ...options,
      grazeBonus,
      grazeTP: options.grazeTP ?? 0,
      grazeRules: { ...options.grazeRules, bonus: 0 },
    },
    parent,
  )
}

type Layer = { options: ArenaOptions; intent: AttackIntent; start: number }

/** @brief 多个来源共享一个碰撞场。第一层提供心形和边框，所有层必须兼容，持续时间取最大值。 */
export function composeWaves(
  spec: EncounterSpec,
  b: Combat,
  intents: readonly AttackIntent[],
  parent?: GameScope,
) {
  const pending: Layer[] = []
  const reject = (intent: AttackIntent, error: unknown) => {
    if (!parent) throw error
    parent.events.diagnostics.fault(
      'wave-setup',
      String(intent.source),
      error,
      'enemy/' + intent.source,
      parent.events.current,
    )
  }
  for (const intent of intents) {
    if (intent.wave === undefined) continue
    try {
      const make = typeof intent.wave === 'number' ? spec.waves[intent.wave] : intent.wave
      const options = make(b.round, b, b.agents[intent.source])
      synchronous(options)
      if (!Number.isFinite(options.duration) || options.duration <= 0 || !options.box)
        throw new RangeError('无效波次时长或边界')
      pending.push({
        options: {
          ...options,
          outline: options.outline === undefined ? undefined : validateOutline(options.outline),
        },
        intent,
        start: Math.round((intent.delay ?? 0) * 120) / 120,
      })
    } catch (error) {
      reject(intent, error)
    }
  }
  // 工厂可能消耗随机数或产生副作用。每位参战者只求值一次，首个框无效时沿用下一位的框。
  while (pending.length) {
    const base = pending[0].options
    const layers = pending.filter(
      ({ options }) =>
        (base.mode ?? 'free') === (options.mode ?? 'free') &&
        equivalentOutline(base.outline, options.outline) &&
        (base.rotation ?? 0) === (options.rotation ?? 0) &&
        (base.guardSides ?? 4) === (options.guardSides ?? 4) &&
        (base.dashControl ?? 'repeat') === (options.dashControl ?? 'repeat') &&
        (['left', 'right', 'top', 'bottom'] as const).every((k) => base.box[k] === options.box[k]),
    )
    let arena: Arena
    try {
      arena = createArena(
        {
          ...base,
          duration: Math.max(...layers.map((l) => l.start + l.options.duration)),
          pattern(a, dt) {
            for (const { options, intent, start } of layers) {
              if (b.agents[intent.source] && !b.agents[intent.source].canAttack) continue
              const fire = options.pattern,
                t = a.globalTime - start
              if (fire && t >= 0 && t < options.duration) {
                try {
                  a.within(intent, () => fire(a, dt), t)
                } catch (error) {
                  a.fault('wave-layer', error, intent.source)
                  options.pattern = undefined
                }
              }
            }
          },
        },
        b,
        parent,
      )
    } catch (error) {
      reject(pending.shift()!.intent, error)
      continue
    }
    for (const candidate of pending)
      if (!layers.includes(candidate))
        reject(candidate.intent, new RangeError('协同波次的初始边界和心形模式必须一致'))
    return arena
  }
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
