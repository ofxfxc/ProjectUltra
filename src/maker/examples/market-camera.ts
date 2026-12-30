/** @file 三个码头共用木板轮廓。静态桥岸与可变的浮桥分别决定碰撞，不依赖视角。 */
import { gardenId } from '../../kit/index.ts'
import { plank, type Dock } from '../art/market/deck.ts'
import { blankGround, cols, rows, size } from '../project/ground.ts'
import { flatShot, freshLens, type LensPlan, type Shot } from '../project/lens/model.ts'
import { freshTrack } from '../project/lens/track.ts'
import { originalMap, type Placement } from '../project/placement.ts'

export type DockName = Exclude<Dock, 'joined'>

export function floor(dock: DockName): Placement {
  const ground = blankGround()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const cell = x + y * cols
      const open = plank(dock, x, y)
      ground.base[cell] = open ? gardenId('slate', false) : gardenId('deep', true)
      if (dock === 'gap' && !open && plank('joined', x, y)) {
        const span = (ground.layers.E ??= Array<number>(size).fill(0))
        span[cell] = gardenId('brass', false)
      }
    }
  return {
    ...originalMap(),
    guide: false,
    behavior: 'absent',
    delay: 430,
    ground,
    spawn:
      dock === 'market' ? { x: 380, y: 328 } : dock === 'gap' ? { x: 121, y: 317 } : { x: 180, y: 340 },
    facing: dock === 'market' ? 'up' : 'right',
  }
}

const shot = (id: string, s: Partial<Shot>): Shot => ({ ...flatShot(id), ...s })
/** @brief V 轮换俯视、斜投影、透视跟随。鼓的回应将观众带回俯视，落脚点始终用同一组坐标。 */
export function cameras(dock: DockName): LensPlan {
  const flat = flatShot('plan')
  const tilt = shot('slant', {
    cy: 233,
    tilt: 32,
    yaw: -5,
    zoom: 104,
    follow: 15,
    track: { ...freshTrack(), halfLife: 145, marginX: 24 },
    duration: 860,
  })
  const depth = shot('deck', {
    cy: 248,
    tilt: 54,
    yaw: -13,
    zoom: 118,
    distance: 900,
    follow: 83,
    track: { ...freshTrack(), lead: 31, halfLife: 188 },
    duration: 1050,
  })
  const shots = dock === 'gap' ? [tilt, flat, depth] : [flat, tilt, depth]
  return { ...freshLens(), shots, cutout: ['deep'], thickness: 22, relief: {} }
}
