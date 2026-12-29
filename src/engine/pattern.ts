import type { Arena, Pattern } from './arena.ts'

/** @brief 相对波次起点的事件。repeat 计入首次，interval 单位为秒。 */
export type Emission = {
  at: number
  interval?: number
  repeat?: number
  fire: (arena: Arena, index: number) => void
}

/** @brief 编译可在多轮复用的时序谱，相同时间点按声明顺序发射。 */
export function sequence(...events: Emission[]): Pattern {
  const counters = new WeakMap<Arena, number[]>()
  for (const e of events) {
    const n = e.repeat ?? 1
    if (
      !Number.isFinite(e.at) ||
      e.at < 0 ||
      !Number.isSafeInteger(n) ||
      n < 1 ||
      (n > 1 && e.interval === undefined) ||
      (e.interval !== undefined && (!Number.isFinite(e.interval) || e.interval <= 0))
    )
      throw new RangeError('波次时间或次数无效')
  }
  return (a) => {
    let count = counters.get(a)
    if (!count) {
      count = events.map(() => 0)
      counters.set(a, count)
    }
    for (let i = 0; i < events.length; i++) {
      const e = events[i]
      while (count[i] < (e.repeat ?? 1) && a.time + 1e-9 >= e.at + (e.interval ?? 0) * count[i]) {
        e.fire(a, count[i]++)
      }
    }
  }
}

/** @brief 均匀发射圆环，可在任一相位留出缺口。角度单位为弧度。 */
export function ring(
  a: Arena,
  x: number,
  y: number,
  speed: number,
  count: number,
  angle: number,
  gap = 0,
) {
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isInteger(gap) || gap < 0 || gap >= count)
    throw new RangeError('环状弹幕数量无效')
  for (let i = gap; i < count; i++) {
    const rad = angle + (Math.PI * 2 * i) / count
    a.emit({ x, y, dx: Math.cos(rad) * speed, dy: Math.sin(rad) * speed, kind: 'gold', damage: 10 })
  }
}
