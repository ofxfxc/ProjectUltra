/** @file 角色与物体共用的图集取样。裁片尺寸是实际像素，trim 保留完整帧上的坐标。 */
import type { SpriteFrame } from '../../engine/sprite.ts'
import type { PixelTexture } from './billboard.ts'
import { area } from './raster.ts'

/** @internal 检查物理裁片与原始画幅。贴图经过裁切后，留白仍参与锚点、翻转和重复的计算。 */
export function region(texture: PixelTexture, source?: SpriteFrame): SpriteFrame {
  const { width, height, pixels } = texture
  if (area(width, height) !== pixels.length) throw new RangeError('像素纹理尺寸不符')
  if (source === undefined) return { x: 0, y: 0, w: width, h: height }
  if (
    !source ||
    ![source.x, source.y, source.w, source.h].every(Number.isSafeInteger) ||
    source.w <= 0 ||
    source.h <= 0 ||
    source.x < 0 ||
    source.y < 0 ||
    source.x + source.w > width ||
    source.y + source.h > height
  )
    throw new RangeError('贴图裁片超出像素范围')
  const trim = source.trim
  if (trim !== undefined) {
    if (
      !trim ||
      !Number.isSafeInteger(trim.x) ||
      !Number.isSafeInteger(trim.y) ||
      trim.x < 0 ||
      trim.y < 0 ||
      trim.x + source.w > trim.w ||
      trim.y + source.h > trim.h
    )
      throw new RangeError('裁片超出原始帧范围')
    area(trim.w, trim.h)
  }
  return source
}
