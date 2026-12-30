/** @file 用战斗事件连接输入、共享判定时间轴和成绩。战斗规则只读取最终成绩，不依赖画布。 */
import type { Encounter } from '../encounter.ts'
import type { BattleInput } from './events.ts'
import { AttackTrack, type AttackPattern, type StrikeLane } from './timing.ts'
import { topActivity } from '../events/index.ts'

/** @brief 可重排本轮已有攻击者，不能增删成员。pattern 为空时使用逐个计时。 */
export interface TimingChart {
  readonly battle: Encounter
  actors: number[]
  pattern?: AttackPattern
}

/** @brief 判定成绩的单次快照。失误时 raw 为零，delta 负值代表提前，单位为秒。 */
export interface StrikeGrade {
  readonly battle: Encounter
  readonly actor: number
  readonly target: number
  readonly at: number
  readonly time: number
  readonly delta: number
  readonly raw: number
  quality: number
}

/** @brief 按遭遇配置建立默认时间轴，丢弃整组非法覆盖。 */
export function prepareStrikes(battle: Encounter, actors: number[]) {
  const { events, id } = battle
  const pattern = battle.spec.rules?.timing
  const fallback = () => new AttackTrack(actors, pattern)
  if (!events.wants('timing:chart')) return fallback()
  const chart: TimingChart = {
    battle,
    actors: actors.slice(),
    pattern: pattern
      ? { ...pattern, ...(Array.isArray(pattern.spacing) ? { spacing: pattern.spacing.slice() } : {}) }
      : undefined,
  }
  const event = events.emit('timing:chart', chart, id)
  if (event.cancelled) return fallback()
  try {
    if (
      !Array.isArray(chart.actors) ||
      chart.actors.length !== actors.length ||
      !actors.every((i) => chart.actors.includes(i))
    )
      throw new RangeError('只可重排当前攻击者')
    return new AttackTrack(chart.actors, chart.pattern)
  } catch (error) {
    events.diagnostics.fault('timing', 'timing:chart', error, id, event.id)
    return fallback()
  }
}

function score(battle: Encounter, track: AttackTrack, row: Readonly<StrikeLane>) {
  const { actor, at } = row,
    time = row.judged!,
    raw = row.quality!
  const { events, combat } = battle
  const key = combat.party[actor].id ?? String(actor)
  const target = combat.plans.find((p) => p.actor === actor)!.command.target
  const initial: StrikeGrade = { battle, actor, target, at, time, delta: time - at, raw, quality: raw }
  const proposal = { ...initial }
  const event = events.emit('timing:judge', proposal, key)
  if (battle.finished || battle.scope.disposed) return
  if (!event.cancelled && proposal.quality !== raw) {
    try {
      track.applyGrade(row, proposal.quality)
    } catch (error) {
      events.diagnostics.fault('timing', 'timing:judge', error, key, event.id)
    }
  }
  events.causedBy(event.id, () =>
    events.emit('timing:result', Object.freeze({ ...initial, quality: row.quality! }), key),
  )
}

/** @brief 同一击可以包含多个演员。每人只处理一次。过早、失误和命中是独立信号。 */
export function stepStrikes(input: BattleInput, unchanged: () => boolean) {
  const { battle } = input
  const { timing: track, events, id } = battle
  if (!track?.next) return
  let dt = input.dt,
    confirm = input.pressed.has('ok')
  if (events.wants('timing:input')) {
    const attempt = { ...input, confirm }
    const event = events.emit('timing:input', attempt, id)
    if (
      event.cancelled ||
      battle.scope.disposed ||
      battle.finished ||
      topActivity(events) ||
      !unchanged()
    )
      return
    if (!Number.isFinite(attempt.dt) || attempt.dt < 0 || typeof attempt.confirm !== 'boolean') {
      events.diagnostics.fault('timing', 'timing:input', '判定输入或时间增量无效', id, event.id)
    } else {
      dt = attempt.dt
      confirm = attempt.confirm
    }
  }
  const changes = track.advance(dt, confirm)
  if (events.wants('timing:judge') || events.wants('timing:result')) {
    for (const row of changes) {
      score(battle, track, row)
      if (battle.finished || battle.scope.disposed || !unchanged()) return
    }
  }
  if (track.premature && track.next) {
    const { actor, at } = track.next
    events.emit(
      'timing:early',
      { battle, actor, remaining: at - track.time - track.early },
      battle.combat.party[actor].id ?? String(actor),
    )
  }
  return changes
}
