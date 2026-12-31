/** @file 地图和编队都可以调五个声部。编队的附加条件与选招共用同一套读数。 */
import type { Encounter } from '../../engine/index.ts'
import { sceneLoop, arrangeLoop, type SynthScore, type MusicScene } from '../../player/index.ts'
import { integer, object, pick } from './schema.ts'
import { readConditions, fits, type Conditions } from './conditions.ts'

/** @brief 内置曲的声部名称。静谧没有打击乐，保留设置以便换曲时恢复。 */
export const sections = ['lead', 'answer', 'bass', 'pulse', 'air'] as const
export type Section = (typeof sections)[number]
export type Song = MusicScene | 'auto'
export interface Stem extends Conditions {
  /** @brief 以百分数表示的音量。没有条件时始终使用。 */
  level: number
  /** @brief 条件不满足时的音量。 */
  rest: number
}
export type Mix = Partial<Record<Section, Stem>>
export const freshStem = (): Stem => ({ level: 100, rest: 0, tests: [], mode: 'all' })

export function readMix(value: unknown, path: string, cast?: ReadonlySet<string>): Mix {
  const input = object(value, path),
    result: Mix = {}
  for (const [key, row] of Object.entries(input)) {
    const prefix = path + '.' + key
    const part = pick(sections, key, prefix),
      config = object(row, prefix)
    result[part] = {
      level: integer(config.level, [0, 100], prefix + '.level'),
      rest: integer(config.rest, [0, 100], prefix + '.rest'),
      ...readConditions(config, prefix, cast),
    }
  }
  return result
}

/** @brief 每个声部两档，五声部最多缓存 32 种组合。仅在组合变化时创建编配。 */
export function arrangement(
  song: MusicScene,
  mix?: Mix,
): (battle?: Encounter) => MusicScene | SynthScore {
  if (song === 'off' || !mix || !Object.keys(mix).length) return () => song
  const score = sceneLoop(song)
  const table = sections.flatMap((part) => {
    const row = mix[part]
    return row && Object.hasOwn(score.mix, part) ? [{ part, row }] : []
  })
  const cache = new Map<number, SynthScore>()
  return (battle) => {
    let mask = 0
    for (let i = 0; i < table.length; i++) {
      const { row } = table[i]
      if (fits(row, battle)) mask |= 1 << i
    }
    const active = cache.get(mask)
    if (active) return active
    const next = arrangeLoop(
      score,
      Object.fromEntries(
        table.map(({ row, part }, i) => [part, (mask & (1 << i) ? row.level : row.rest) / 100]),
      ),
    )
    cache.set(mask, next)
    return next
  }
}
