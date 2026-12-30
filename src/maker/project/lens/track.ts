/** @file 房间跟拍参数。脚本总是以逻辑像素、毫秒和稳定对象编号记录。 */
import { CameraFollow, type Point3, type Position3, type Direction } from '../../../engine/index.ts'
import { integer, object, pick, readActor } from '../schema.ts'

export const losses = ['hold', 'hero', 'frame'] as const
export const trackingRanges = {
  marginX: [0, 384],
  marginY: [0, 216],
  lead: [-192, 192],
  halfLife: [0, 3000],
} as const
export type TrackSettings = Record<keyof typeof trackingRanges, number> & {
  actor: string
  lost: (typeof losses)[number]
}
export function freshTrack(actor = '$hero'): TrackSettings {
  return { actor, marginX: 0, marginY: 0, lead: 0, halfLife: 0, lost: 'hold' }
}

export function readTrack(v: unknown, path: string): TrackSettings {
  const a = object(v, path)
  const output = freshTrack(a.actor === '$party' ? '$party' : readActor(a.actor, path + '.actor'))
  output.lost = pick(losses, a.lost, path + '.lost')
  for (const k of Object.keys(trackingRanges) as (keyof typeof trackingRanges)[])
    output[k] = integer(a[k], trackingRanges[k], path + '.' + k)
  return output
}

type Pose = Position3 & { dir?: Direction }
export function lookAt(at: Pose, lead = 0): Point3 {
  const { x, y, dir } = at
  return {
    x: x + lead * (Number(dir === 'right') - Number(dir === 'left')),
    y: y + lead * (Number(dir === 'down') - Number(dir === 'up')),
    z: at.z ?? 0,
  }
}

export function tracker(at: Position3, t?: TrackSettings) {
  return new CameraFollow(at, {
    halfLife: (t?.halfLife ?? 0) / 1000,
    margin: { x: t?.marginX ?? 0, y: t?.marginY ?? 0 },
  })
}
