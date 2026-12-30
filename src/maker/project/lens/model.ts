/** @file 剧本镜头以逻辑像素、角度和毫秒记录，编译时换成核心相机使用的弧度与秒。 */
import type { CameraMove, Rect } from '../../../engine/index.ts'
import type { GardenTile } from '../../../kit/index.ts'
import type { TrackSettings } from './track.ts'
import type { PatchKey } from '../ground.ts'

export const lensLimits = {
  x: [0, 768],
  y: [0, 432],
  /** @brief 对焦位置在屏幕上的落点。与地图坐标分开，满跟随时也可留出视线空间。 */
  cx: [0, 768],
  cy: [0, 432],
  tilt: [0, 78],
  yaw: [-180, 180],
  roll: [-45, 45],
  zoom: [35, 260],
  /** @brief 零表示正交，其余按焦距像素解释。 */
  distance: [0, 4200],
  duration: [0, 12000],
  follow: [0, 100],
} as const
export const eyeEase = ['smooth', 'in', 'out', 'linear', 'hold'] as const
export const maxShots = 16
export const thicknessRange = [0, 192] as const
export const heightRange = [0, 144] as const
export const lensKeys = Object.keys(lensLimits) as (keyof typeof lensLimits)[]

/** @brief 区域与开关取交集，首项是无条件的默认视角。 */
export type Shot = Record<keyof typeof lensLimits, number> & {
  id: string
  ease: CameraMove['ease']
  zone?: Rect
  when?: PatchKey
  unless?: boolean
  lock?: boolean
  /** @brief 省略时直接跟随领队。follow 控制该目标在构图中的权重。 */
  track?: TrackSettings
}

/** @brief 同一套物件、地面和碰撞在几个视角间共用。抬高只改外观，碰撞由地图画笔选择。 */
export interface LensPlan {
  shots: Shot[]
  pixel: 1 | 2 | 3
  screenWalk: boolean
  controls: boolean
  sky: string
  horizon: string
  /** @brief 选中图块不绘制地面和高墙。通行性仍按画笔设置。 */
  cutout?: GardenTile[]
  /** @brief 地面向下延伸的厚度，0 表示不绘制底座。 */
  thickness?: number
  relief: Partial<Record<GardenTile, number>>
}

export function flatShot(id = 'view-0'): Shot {
  return {
    id,
    x: 384,
    y: 216,
    cx: 384,
    cy: 216,
    tilt: 0,
    yaw: 0,
    roll: 0,
    zoom: 100,
    distance: 0,
    duration: 700,
    follow: 0,
    ease: 'smooth',
  }
}

/** @brief 三个可拆开的起始镜头。删除或改写它们不影响其它房间的镜头。 */
export function freshLens(): LensPlan {
  return {
    shots: [
      flatShot(),
      { ...flatShot('view-1'), cy: 252, tilt: 36, zoom: 109, follow: 65 },
      { ...flatShot('view-2'), cy: 270, tilt: 56, yaw: -16, zoom: 125, distance: 850, follow: 94 },
    ],
    pixel: 2,
    screenWalk: true,
    controls: true,
    sky: '#090925',
    horizon: '#6c387f',
    relief: { wall: 54, hedge: 28, rail: 18 },
  }
}
