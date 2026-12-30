/** @file 六面可独立指定贴片、平铺次数与裁切阈值，共用盒体的拾取标记。 */
import type { Point3 } from '../../engine/view/projection.ts'
import type { SurfaceStyle } from './surface.ts'
import type { PixelTexture } from './billboard.ts'
import type { FaceColors, PixelStage } from './stage.ts'

/** @brief 各面可用 0xRRGGBB 或共享纹理。裁片与重复次数使用 surface 的坐标。 */
export type FaceMaterial = number | (SurfaceStyle & { texture: PixelTexture })
/** @brief 未指定的面沿用长方体的配色回退顺序。贴图正面朝外，顶面与地图同向。 */
export type BoxSkin = { [K in keyof FaceColors]: FaceMaterial }

export type Orientation = 'flip' | 'turn'
/** @internal 纹理面四个顶点按左上、右上、右下、左下排列，与相机转动无关。 */
export function paintFace(
  stage: PixelStage,
  points: readonly Point3[],
  paint: FaceMaterial,
  id?: string,
  orientation?: Orientation,
) {
  if (typeof paint === 'number') {
    stage.face(points, paint, id)
    return
  }
  // 只调整纹理的 UV 方向。纯色面沿用顶点原顺序，保持原有交点的浮点精度。
  const [a, b, c, d] = points
  if (orientation) points = orientation === 'turn' ? [c, d, a, b] : [d, c, b, a]
  const at = points[0]
  const edge = (end: Point3) => ({ x: end.x - at.x, y: end.y - at.y, z: end.z - at.z })
  stage.surface({ at, across: edge(points[1]), down: edge(points[3]) }, paint.texture, id, paint)
}
