/** @file 校验嵌在房间里的镜头清单。只保留受支持的数值和颜色，不执行剧本脚本。 */
import { readTrack } from './track.ts'
import { gardenTiles } from '../../../kit/index.ts'
import { integer, object, pick, valid } from '../schema.ts'
import { patchKeys } from '../ground.ts'
import {
  eyeEase,
  flatShot,
  thicknessRange,
  heightRange,
  lensKeys,
  lensLimits,
  maxShots,
  type LensPlan,
  type Shot,
} from './model.ts'

function tint(v: unknown, name: string) {
  valid(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v), name)
  return v
}
function readShot(v: unknown, i: number, used: Set<string>): Shot {
  const at = 'lens.shots.' + i
  const row = object(v, at)
  const id = row.id
  valid(typeof id === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(id) && !used.has(id), at + '.id')
  used.add(id)
  const shot = flatShot(id)
  for (const key of lensKeys) {
    if ((key === 'cx' || key === 'cy') && row[key] === undefined) continue
    shot[key] = integer(row[key], lensLimits[key], at + '.' + key)
  }
  valid(!shot.distance || shot.distance >= 360, at + '.distance')
  shot.ease = pick(eyeEase, row.ease, at + '.ease')
  if (row.when !== undefined) shot.when = pick(patchKeys, row.when, at + '.when')
  if (row.zone !== undefined) {
    const z = object(row.zone, at + '.zone')
    const x = integer(z.x, [0, 767], at + '.zone.x'),
      y = integer(z.y, [0, 431], at + '.zone.y')
    shot.zone = {
      x,
      y,
      w: integer(z.w, [1, 768 - x], at + '.zone.w'),
      h: integer(z.h, [1, 432 - y], at + '.zone.h'),
    }
  }
  if (row.track !== undefined) shot.track = readTrack(row.track, at + '.track')
  const conditional = !!(shot.when || shot.zone)
  valid(i > 0 || !conditional, at + '.default')
  if (row.unless !== undefined) {
    valid(shot.when && typeof row.unless === 'boolean', at + '.unless')
    shot.unless = row.unless
  }
  if (row.lock !== undefined) {
    valid(conditional && typeof row.lock === 'boolean', at + '.lock')
    shot.lock = row.lock
  }
  return shot
}

export function readLens(value: unknown): LensPlan {
  const input = object(value, 'lens')
  valid(
    Array.isArray(input.shots) && input.shots.length > 0 && input.shots.length <= maxShots,
    'lens.shots',
  )
  const ids = new Set<string>()
  const shots = Array.from(input.shots, (row, i) => readShot(row, i, ids))
  const pixel = input.pixel
  valid(pixel === 1 || pixel === 2 || pixel === 3, 'lens.pixel')
  valid(typeof input.controls === 'boolean', 'lens.controls')
  valid(typeof input.screenWalk === 'boolean', 'lens.screenWalk')
  const relief: LensPlan['relief'] = {}
  for (const [name, h] of Object.entries(object(input.relief, 'lens.relief'))) {
    const tile = pick(gardenTiles, name, 'lens.relief')
    relief[tile] = integer(h, heightRange, 'lens.relief.' + name)
  }
  const raw = input.cutout ?? []
  valid(input.cutout !== null && Array.isArray(raw) && raw.length <= gardenTiles.length, 'lens.cutout')
  const cutout = Array.from(raw, (v, i) => pick(gardenTiles, v, 'lens.cutout.' + i))
  valid(new Set(cutout).size === cutout.length, 'lens.cutout')
  return {
    ...(cutout.length ? { cutout } : {}),
    ...(input.thickness === undefined
      ? {}
      : { thickness: integer(input.thickness, thicknessRange, 'lens.thickness') }),
    shots,
    pixel,
    controls: input.controls,
    screenWalk: input.screenWalk,
    relief,
    sky: tint(input.sky, 'lens.sky'),
    horizon: tint(input.horizon, 'lens.horizon'),
  }
}
