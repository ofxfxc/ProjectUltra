/** @file 统一坐标下的图块、站台和机位。平面视角的 2× 像素图在转动时按墙面和地面分别投影。 */
import { gardenId } from '../../../kit/index.ts'
import { passable, type Zone } from '../../art/rail/platform.ts'
import { blankGround, cols, rows } from '../../project/ground.ts'
import { originalMap, type Placement } from '../../project/placement.ts'
import { flatShot, freshLens, type LensPlan, type Shot } from '../../project/lens/model.ts'
import { freshTrack } from '../../project/lens/track.ts'

export function groundPlan(zone: Zone): Placement {
  const ground = blankGround()
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      ground.base[y * cols + x] = passable(zone, x, y)
        ? gardenId('slate', false)
        : gardenId('deep', true)
  return {
    ...originalMap(),
    guide: false,
    behavior: 'absent',
    delay: 346,
    ground,
    spawn:
      zone === 'platform'
        ? { x: 345, y: 316 }
        : zone === 'cabin'
          ? { x: 199, y: 322 }
          : { x: 154, y: 313 },
    facing: zone === 'platform' ? 'left' : 'right',
  }
}
const shot = (id: string, settings: Partial<Shot>): Shot => ({ ...flatShot(id), ...settings })
/** @brief 倾斜镜头跟随站台上奔跑的旅客。车厢内平行于铁轨，只保留少量纵深。 */
export function lenses(zone: Zone): LensPlan {
  const plan = shot('plan', { duration: 950 })
  const turn = shot('turn', {
    cy: 241,
    tilt: 28,
    yaw: zone === 'cabin' ? 0 : -5,
    zoom: 105,
    follow: 9,
    duration: 980,
    track: { ...freshTrack(), halfLife: 162, marginX: 34 },
  })
  const track = shot('track', {
    cy: 254,
    tilt: 50,
    yaw: zone === 'cabin' ? 9 : -10,
    zoom: 114,
    distance: 1020,
    follow: 67,
    duration: 1060,
    track: { ...freshTrack(), lead: 22, halfLife: 184 },
  })
  return {
    ...freshLens(),
    shots: zone === 'cabin' ? [turn, plan, track] : [plan, turn, track],
    cutout: ['deep'],
    relief: {},
    thickness: 16,
  }
}
