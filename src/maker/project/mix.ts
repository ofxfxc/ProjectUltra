/** @file 地图和编队都可以调五个声部。编队的附加条件与选招共用同一套读数。 */
import type { Encounter } from '../../engine/index.ts'
import { sceneLoop, arrangeLoop, type SynthScore, type MusicScene } from '../../player/index.ts'
import { integer, object, valid, pick } from './schema.ts'
import { combine, maxTests, readCheck, type Check } from './tactics.ts'
import { matches } from './reactions.ts'

/** @brief 内置曲的声部名称。静谧没有打击乐，保留设置以便换曲时恢复。 */
export const sections = ['lead', 'answer', 'bass', 'pulse', 'air'] as const
export type Section = (typeof sections)[number]
export type Song = MusicScene | 'auto'
export interface Stem {
  /** @brief 以百分数表示的音量。没有条件时始终使用。 */
  level: number
  /** @brief 满足全部或任一条件。未选对象时从该场首位对手读取。 */
  tests: Check[]
  mode: (typeof combine)[number]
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
    valid(Array.isArray(config.tests) && config.tests.length <= (cast ? maxTests : 0), prefix + '.tests')
    result[part] = {
      level: integer(config.level, [0, 100], prefix + '.level'),
      rest: integer(config.rest, [0, 100], prefix + '.rest'),
      mode: pick(combine, config.mode, prefix + '.mode'),
      tests: Array.from(config.tests, (t, i) => {
        const name = prefix + '.tests.' + i,
          test = readCheck(t, name, cast)
        valid(test.ref === undefined, name + '.ref')
        return test
      }),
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
    const ctx = battle && {
      combat: battle.combat,
      previous: battle.lastWave,
      agent: battle.combat.agents[0],
      round: battle.round,
    }
    let mask = 0
    for (let i = 0; i < table.length; i++) {
      const { row } = table[i]
      if (!row.tests.length || (ctx && matches(row, ctx))) mask |= 1 << i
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
