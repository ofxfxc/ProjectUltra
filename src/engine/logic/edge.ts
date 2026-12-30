/** @file 时间门限与脉冲计数。所有时间以调用方使用的模拟秒计，不依赖墙钟和渲染帧率。 */

/** @brief true 持续 rise 秒才成立，false 持续 fall 秒才解除。period 为 0 时不重复。 */
export interface TriggerTiming {
  rise?: number
  fall?: number
  period?: number
}
/** @brief 每条规则独立的接通状态、确认中时长、接通时长与累计接通次数。 */
export type TriggerState = {
  active: boolean
  pending: number
  age: number
  visits: number
}
/** @brief 跨越多次周期时合并为一个 pulse，通过 count 和 index 还原节拍，避免丢帧时回调风暴。 */
export type TriggerEdge = Readonly<{
  group: string
  id: string
  phase: 'enter' | 'pulse' | 'leave'
  age: number
  visits: number
  /** @brief 本次覆盖的第一个脉冲编号，从 1 计数。进出事件为 0。 */
  index: number
  count: number
}>

export const emptyState = (): TriggerState => ({ active: false, pending: 0, age: 0, visits: 0 })
export const duration = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0

/** @internal 受损存档不能让未确认的触发器跳过门限。 */
export function checkState(data: unknown, timing: TriggerTiming): TriggerState | undefined {
  if (!data || typeof data !== 'object') return
  const { active, pending, age, visits } = data as TriggerState
  if (
    typeof active !== 'boolean' ||
    !duration(pending) ||
    !duration(age) ||
    !Number.isSafeInteger(visits) ||
    visits < 0
  )
    return
  if (active ? visits === 0 || age < pending : age !== 0) return
  const threshold = (active ? timing.fall : timing.rise) ?? 0
  if (pending > 0 && pending >= threshold) return
  if (timing.period && !Number.isSafeInteger(beats(age, timing.period))) return
  return { active, pending, age, visits }
}
const beats = (t: number, period: number) => Math.floor(t / period + 1e-9)

/** @internal 真值在本次给定的时间段内不变。若中途达到门限，只让余下时间累计到新状态。 */
export function integrate(
  group: string,
  id: string,
  timing: TriggerTiming,
  last: TriggerState,
  match: boolean,
  dt: number,
  out: TriggerEdge[],
) {
  const state = { ...last }
  const emit = (phase: TriggerEdge['phase'], index = 0, count = 1) => {
    out.push(Object.freeze({ group, id, phase, index, count, age: state.age, visits: state.visits }))
  }
  const advance = (time: number) => {
    const prev = state.age
    state.age += time
    if (!duration(state.age)) throw RangeError('触发计时超出范围')
    if (!timing.period) return
    const from = beats(prev, timing.period),
      to = beats(state.age, timing.period)
    if (!Number.isSafeInteger(to)) throw RangeError('脉冲计数超出范围')
    if (to > from) emit('pulse', from + 1, to - from)
  }
  if (match === state.active) {
    state.pending = 0
    if (match) advance(dt)
    return state
  }
  const wait = (match ? timing.rise : timing.fall) ?? 0
  const remaining = Math.max(0, wait - state.pending)
  if (dt + Number.EPSILON * 8 * Math.max(1, wait) < remaining) {
    state.pending += dt
    if (state.active) advance(dt)
    return state
  }
  state.pending = 0
  if (match) {
    if (!Number.isSafeInteger(++state.visits)) throw RangeError('触发次数超出范围')
    state.active = true
    emit('enter')
    advance(Math.max(0, dt - remaining))
  } else {
    advance(remaining)
    emit('leave')
    state.age = 0
    state.active = false
  }
  return state
}
