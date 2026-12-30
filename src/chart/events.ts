/** @file 轨道执行前后的扩展契约。触发器和重复次数在编排时固定，发射点和效果可逐次替换。 */
import type { Arena } from '../engine/index.ts'
import type { Cue } from './model.ts'
import type { Impact } from './aim.ts'
import type { Entry } from './queue.ts'
import { readCue } from './read.ts'

/** @brief 实际执行结果。部分弹体或变形被拒绝时为 partial。 */
export type Played = 'applied' | 'blocked' | 'partial'
/** @brief user:pier.cue 请求和 user:pier.cued 通知的内容。只有通知含 result。 */
export interface ChartEvent {
  arena: Arena
  /** @brief 轨道所属角色的稳定标识和当时在战斗中的槽位。 */
  actor?: string
  source?: number
  wave?: number
  /** @brief 本组编号从零开始。origin 为触发本次反应的母弹编号。 */
  part: number
  origin?: number
  /** @brief 反应发生时的碰撞坐标与朝向。按值传递，监听器不会改写母弹或其他待发轨。 */
  impact?: Impact
  cue: Cue
  result?: Played
}

function copy(c: Cue): Cue {
  const out = { ...c }
  if (c.when) out.when = { ...c.when }
  if (out.kind === 'fire' && out.image) out.image = { ...out.image }
  if (out.kind === 'mark' && out.send) out.send = { ...out.send }
  if (out.kind === 'fire' && out.end) out.end = { ...out.end }
  return out
}

/** @brief 拦截器仅能改当前一次，不能把一发改成超过原预算的多发，或伪装成另一种动作。 */
function checked(raw: unknown, base: Cue) {
  const change = readCue(raw, 'user:pier.cue')
  if (change.id !== base.id || change.kind !== base.kind) throw RangeError('user:pier.cue.id')
  if (change.kind === 'fire' && base.kind === 'fire') {
    if (change.count > base.count) throw RangeError('user:pier.cue.count')
    change.interval = base.interval
    change.repeat = base.repeat
  }
  change.at = base.at
  change.chance = base.chance
  change.enabled = base.enabled
  if (base.when) change.when = { ...base.when }
  else delete change.when
  return change
}

export function perform(a: Arena, row: Entry, run: (cue: Cue) => Played, wave?: number, actor?: string) {
  const c = row.cue,
    source = a.source
  const details = (cue: Cue): ChartEvent => ({
    arena: a,
    ...(actor !== undefined && { actor }),
    source,
    wave,
    part: row.part,
    origin: row.impact?.id,
    ...(row.impact && { impact: { ...row.impact } }),
    cue: copy(cue),
  })
  const act = (cue: Cue) => {
    if (a.scope.disposed) return
    const result = run(cue)
    if (!a.scope.disposed && a.events.wants('user:pier.cued'))
      a.scope.emit('user:pier.cued', { ...details(cue), result }, c.id)
  }
  try {
    if (!a.events.wants('user:pier.cue')) return act(c)
    const request = details(c)
    a.scope.request('user:pier.cue', request, () => act(checked(request.cue, c)), c.id)
  } catch (error) {
    a.fault('chart/' + c.id, error, source)
  }
}
