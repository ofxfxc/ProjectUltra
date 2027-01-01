/** @file 每个房间有自己的环境规则。采用最后一条满足条件的规则，互相不依赖。 */
import { weatherState, clearWeather, type Weather, weatherRanges } from '../../kit/index.ts'
import { readMix, type Mix } from './mix.ts'
import { patchKeys, type PatchKey } from './ground.ts'
import { integer, object, pick, valid } from './schema.ts'
export const musicChoices = [
  'auto',
  'world',
  'quiet',
  'battle',
  'boss',
  'fair',
  'clatter',
  'ascent',
  'duskwing',
  'punchcard',
  'homebound',
  'buttonhole',
  'selvage',
  'firstlight',
  'off',
] as const
export const climateLimit = 12
export const climateRanges = { ...weatherRanges, fade: [0, 12000] } as const

/** @brief 切换条件只在逻辑事件与游戏步读取。fade 为毫秒数。 */
export interface Climate extends Weather {
  when?: PatchKey
  unless?: boolean
  song: (typeof musicChoices)[number]
  mix?: Mix
  fade: number
}

export function freshClimate(): Climate {
  return { ...clearWeather, song: 'auto', fade: 800 }
}

export function readClimate(input: unknown): Climate[] {
  valid(Array.isArray(input) && input.length >= 1 && input.length <= climateLimit, 'climate')
  return Array.from(input, (v, i) => {
    const at = 'climate.' + i
    const r = object(v, at)
    valid(r.unless === undefined || typeof r.unless === 'boolean', at + '.unless')
    const row: Climate = {
      ...freshClimate(),
      ...(r.when === undefined
        ? {}
        : { when: pick(patchKeys, r.when, at + '.when'), ...(r.unless ? { unless: true } : {}) }),
      song: pick(musicChoices, r.song, at + '.song'),
      ...(r.mix !== undefined && { mix: readMix(r.mix, at + '.mix') }),
      fade: integer(r.fade, climateRanges.fade, at + '.fade'),
      density: integer(r.density, weatherRanges.density, at + '.density'),
      wind: integer(r.wind, weatherRanges.wind, at + '.wind'),
      wash: integer(r.wash, weatherRanges.wash, at + '.wash'),
    }
    try {
      return {
        ...row,
        ...weatherState({ ...row, kind: r.kind as Weather['kind'], tint: r.tint as string }),
      }
    } catch (e) {
      throw new RangeError(at + '.' + (e instanceof Error ? e.message : 'weather'))
    }
  })
}

/** @brief 逻辑、地图试灯和行列表共用的优先级。 */
export function forecast(rows: readonly Climate[], has: (flag: PatchKey) => boolean) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const { when, unless } = rows[i]
    if (!when || has(when) !== !!unless) return rows[i]
  }
  return undefined
}
