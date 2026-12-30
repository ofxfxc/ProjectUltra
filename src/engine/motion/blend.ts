/** @file 数值通道的校验与短弧插值。 */
import type { Pose } from './model.ts'

export class Channels<K extends string> {
  private readonly keys: K[]
  private readonly angles: Set<K>
  constructor(initial: Pose<K>, angles: readonly K[] = []) {
    this.keys = Object.keys(initial) as K[]
    if (!this.keys.length || angles.some((key) => !this.keys.includes(key)))
      throw RangeError('缺少姿势通道')
    this.angles = new Set(angles)
  }
  verify(pose: Pose<K>) {
    if (
      !pose ||
      typeof pose !== 'object' ||
      Array.isArray(pose) ||
      this.keys.length !== Object.keys(pose).length ||
      this.keys.some((k) => !Object.hasOwn(pose, k) || !Number.isFinite(pose[k]))
    )
      throw RangeError('姿势通道缺失或包含无效数值')
  }
  mix(from: Pose<K>, to: Pose<K>, t: number): Pose<K> {
    if (t <= 0 || from === to) return from
    if (t >= 1) return to
    const result = Object.create(null) as Record<K, number>
    for (const k of this.keys) {
      let a = from[k],
        b = to[k]
      if (this.angles.has(k)) {
        const diff = b - a
        b = a + Math.atan2(Math.sin(diff), Math.cos(diff))
      }
      result[k] = a * (1 - t) + b * t
    }
    return Object.freeze(result)
  }
}
