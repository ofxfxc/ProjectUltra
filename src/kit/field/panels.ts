/** @file 将地图画笔的一幅裁片绕世界中的轴线立起。裁片可以跨过近裁剪面。 */
import type { Point3, Rect } from '../../engine/index.ts'
import type { Surface } from '../../player/space/surface.ts'
import type { CastItem } from '../cast.ts'

/** @brief 转角使用弧度。原点默认在物件脚底，支点偏移以世界像素表示。 */
export interface PanelPose {
  pitch: number
  yaw?: number
  dx?: number
  dy?: number
}
/** @brief 围绕锚点立起的贴图。包含取图范围、绘制深度和可拾取的几何面。 */
export interface FieldPanel {
  bounds: Rect
  depth: number
  item: CastItem
  id?: string
  face: Surface
}

/** @brief 先绕横轴立起，再绕竖轴旋转。正俯仰角让图案顶部离开地面。 */
export function foldPanel(
  at: Point3,
  rect: Rect,
  { pitch, yaw = 0, dx = 0, dy = 0 }: PanelPose,
  scale = 1,
  flip = false,
): Surface {
  if (![pitch, yaw, dx, dy, scale].every(Number.isFinite) || scale <= 0)
    throw RangeError('布景的角度、支点或比例无效')
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    t = Math.cos(pitch),
    r = Math.sin(pitch)
  const u = flip ? -scale : scale
  const x = at.x + dx,
    y = at.y + dy
  const a = (rect.x - x) * u,
    b = (rect.y - y) * scale
  return {
    at: { x: x + c * a - s * t * b, y: y + s * a + c * t * b, z: at.z - r * b },
    across: { x: c * u * rect.w, y: s * u * rect.w, z: 0 },
    down: { x: -s * t * scale * rect.h, y: c * t * scale * rect.h, z: -r * scale * rect.h },
  }
}
