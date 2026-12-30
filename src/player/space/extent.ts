/** @file 为凸贴图求可见像素范围。完全在视口内的面跳过近面和四条边的重复裁剪。 */
import type { Projection, Point3 } from '../../engine/view/projection.ts'

/**
 * @brief 用同一个临时点收集投影包围盒。四角都在近面前时，凸面的极值必在角点。
 * @details 跨近面或屏幕边缘的情况仍精确裁剪，避免倾斜的长条在视口外延伸到整屏。
 */
export function extent(
  camera: Projection,
  points: readonly Point3[],
  width: number,
  height: number,
  pixel: number,
) {
  let x = Infinity,
    y = Infinity,
    right = -Infinity,
    bottom = -Infinity
  const spot = { x: 0, y: 0, depth: 0, scale: 0 }
  let clipped = false
  for (const point of points) {
    if (!camera.projectInto(point, spot)) {
      clipped = true
      break
    }
    x = Math.min(x, spot.x)
    y = Math.min(y, spot.y)
    right = Math.max(right, spot.x)
    bottom = Math.max(bottom, spot.y)
  }
  const w = width * pixel,
    h = height * pixel
  if (!clipped && (right <= 0 || bottom <= 0 || x >= w || y >= h)) return
  if (clipped || x < 0 || y < 0 || right > w || bottom > h) {
    const poly = camera.polygon(points, { x: 0, y: 0, w, h })
    if (!poly.length) return
    x = y = Infinity
    right = bottom = -Infinity
    for (const p of poly) {
      x = Math.min(x, p.x)
      y = Math.min(y, p.y)
      right = Math.max(right, p.x)
      bottom = Math.max(bottom, p.y)
    }
  }
  return {
    start: Math.max(0, Math.floor(y / pixel)),
    end: Math.min(height, Math.ceil(bottom / pixel)),
    left: Math.max(0, Math.floor(x / pixel)),
    rightEdge: Math.min(width, Math.ceil(right / pixel)),
  }
}
