/** @file 三张平面图和可切换的镜头。通行图只读取逻辑坐标，过桥后再拉远也不会挪动落脚点。 */
import { gardenId } from '../../../kit/index.ts'
import { slot, across } from '../../art/stitch/gap.ts'
import { blankGround, cols, rows } from '../../project/ground.ts'
import { flatShot, freshLens, type LensPlan } from '../../project/lens/model.ts'
import { freshTrack } from '../../project/lens/track.ts'
import { originalMap, type Placement } from '../../project/placement.ts'

export type Scene = 'shop' | 'mill' | 'roof'
export function layout(scene: Scene): Placement {
  const ground = blankGround()
  const floor = gardenId('slate', false),
    voidTile = gardenId('deep', true)
  const start = scene === 'roof' ? 11 : scene === 'shop' ? 9 : 8
  const patch = ground.base.map(() => 0)
  for (let row = 0; row < rows; row++)
    for (let x = 0; x < cols; x++) {
      const i = row * cols + x
      const gap = scene === 'mill' && x >= slot.a && x < slot.b
      const margin = scene === 'mill' ? 1 : 2
      const inside = x >= margin && x < cols - margin && row >= start && row < 17
      ground.base[i] = inside && !gap ? floor : voidTile
      if (inside && gap && across(x, row)) patch[i] = floor
    }
  if (scene === 'mill') ground.layers.D = patch
  return {
    ...originalMap(),
    ground,
    guide: false,
    behavior: 'absent',
    delay: 365,
    spawn:
      scene === 'shop' ? { x: 384, y: 334 } : scene === 'mill' ? { x: 80, y: 296 } : { x: 108, y: 344 },
    facing: scene === 'shop' ? 'up' : 'right',
  }
}
export function lenses(scene: Scene): LensPlan {
  const flat = { ...flatShot('flat'), duration: 850 }
  const slope = {
    ...flatShot('slope'),
    tilt: 28,
    cy: 240,
    zoom: 105,
    yaw: scene === 'mill' ? 0 : -4,
    follow: 13,
    duration: 915,
    track: { ...freshTrack(), halfLife: 164, marginX: 23 },
  }
  const thread = {
    ...flatShot('thread'),
    tilt: 49,
    cy: 246,
    zoom: 112,
    yaw: scene === 'roof' ? -12 : 9,
    distance: 940,
    follow: 75,
    duration: 990,
    track: { ...freshTrack(), lead: 19, halfLife: 155 },
  }
  return {
    ...freshLens(),
    shots: scene === 'mill' ? [slope, flat, thread] : [flat, slope, thread],
    cutout: ['deep'],
    sky: '#100d25',
    horizon: '#36224b',
    thickness: 12,
    relief: {},
  }
}
