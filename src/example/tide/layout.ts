/** @file 钟楼、跳台和机关的位置。地图、碰撞、镜头与场景绘制共享这些坐标。 */
import { flatView, type CameraPose, type Point, type Point3 } from '../../engine/index.ts'

export const viewOrder = ['pier', 'page', 'deep'] as const
export type View = (typeof viewOrder)[number]
export const board = { x: 22, end: 746, y: 154, front: 374 }
export const clock = { x: 650, y: 181 }
export const foot = 354
export const stepPlate = { x: 278, y: 301 }
export const seal = { x: 562, y: 132, width: 20 }
export const steps = [
  { id: 'low', x: 300, y: 297, length: 152 },
  { id: 'middle', x: 419, y: 237, length: 144 },
  { id: 'upper', x: 529, y: 181, length: 108 },
]
export const views: Record<View, CameraPose> = {
  pier: { ...flatView, y: 266, cy: 268, tilt: 0.84, yaw: -0.1, zoom: 0.97 },
  page: { ...flatView, y: foot, z: 138, tilt: Math.PI / 2 },
  deep: { ...flatView, y: 262, cy: 271, tilt: 1.1, yaw: 0.3, zoom: 0.87, perspective: 1 / 968 },
}

/** @brief 转到侧面时让角色沿纸页立起。正侧面时投影坐标恰好等于原地图坐标。 */
export function folding(tilt: number) {
  const a = Math.max(0, Math.min(1, (tilt - 1.1) / (Math.PI / 2 - 1.1)))
  return a * a * (3 - 2 * a)
}
export function stand(p: Point, fold: number, height = 0): Point3 {
  return { x: p.x, y: p.y + (board.front + 12 - p.y) * fold, z: 2 + (foot - p.y - 2) * fold + height }
}
