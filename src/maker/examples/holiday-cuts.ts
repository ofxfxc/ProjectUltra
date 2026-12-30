/** @file 天台摄影。日月开关起效时，锁定机位暂时交给小墨，归队后恢复原先视角。 */
import { flatShot, freshLens, type Shot, type LensPlan } from '../project/lens/model.ts'
import { freshTrack } from '../project/lens/track.ts'
import { blankGround, cols, rows, size } from '../project/ground.ts'
import { originalMap, type Placement } from '../project/placement.ts'
import { gardenId } from '../../kit/index.ts'
const shot = (id: string, d: Partial<Shot>): Shot => ({ ...flatShot(id), ...d })
export function camera(i: number): LensPlan {
  const wide = flatShot('sky')
  const drift = shot('diagonal', {
    cy: 229,
    tilt: 35,
    yaw: -6,
    zoom: 102,
    follow: 18,
    track: { ...freshTrack(), halfLife: 180, marginX: 38 },
    duration: 960,
  })
  const depth = shot('near', {
    cy: 240,
    tilt: 57,
    yaw: -16,
    zoom: 122,
    distance: 860,
    follow: 85,
    track: { ...freshTrack(), lead: 44, halfLife: 170 },
    duration: 1190,
  })
  const shots = i === 1 ? [drift, wide, depth] : [wide, drift, depth]
  if (!i)
    shots.push(
      shot('shadow', {
        when: 'F',
        lock: true,
        cy: 250,
        tilt: 31,
        yaw: 12,
        zoom: 131,
        distance: 1060,
        follow: 86,
        track: { ...freshTrack('$ally1'), halfLife: 120, lead: 24 },
      }),
    )
  if (i === 2)
    shots.push(
      shot('carriage', {
        when: 'N',
        lock: true,
        cy: 260,
        tilt: 22,
        yaw: -6,
        zoom: 114,
        distance: 1130,
        follow: 65,
        track: { ...freshTrack('$ally1'), halfLife: 180, lead: 25 },
      }),
    )
  return { ...freshLens(), shots, cutout: ['deep'], thickness: 28, relief: {} }
}

/** @brief 两岸和可伸缩的桥面分别编入底层和 E 层，视角不参与可走性计算。 */
export function roofMap(i: number): Placement {
  const ground = blankGround()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const cell = x + y * cols
      const gap = i === 1 && x >= 12 && x < 20
      const wall = x < 2 || x >= 30 || y < 9 || y >= 16 || gap
      ground.base[cell] = gardenId(wall ? 'deep' : 'slate', wall)
      if (gap && y >= 12 && y < 14) {
        const span = (ground.layers.E ??= Array<number>(size).fill(0))
        span[cell] = gardenId('brass', false)
      }
    }
  return {
    ...originalMap(),
    delay: 474,
    guide: false,
    behavior: 'absent',
    ground,
    spawn: i ? { x: 205, y: 308 } : { x: 374, y: 313 },
    facing: i ? 'right' : 'left',
  }
}
