/** @file 面朝镜头的像素角色。用透明度裁剪轮廓，未命中的像素不覆盖背景的深度和对象标识。 */
import type { Rect } from '../../engine/world/model.ts'
import type { Projected, Position3 } from '../../engine/view/projection.ts'
import type { Ink } from '../paint.ts'
import type { uprightDepth } from './upright.ts'
import { cover } from './compose.ts'
import { area, packed, type Buffers } from './raster.ts'

/** @brief 纹理按行存放原生 RGBA 字节顺序的像素。可从画布或自定义调色板一次制成。 */
export interface PixelTexture {
  width: number
  height: number
  pixels: Uint32Array
}

/** @brief 归一化锚点默认在脚底中央。scale 为原始贴图一个像素对应的世界长度。 */
export interface BillboardOptions {
  scale?: number
  anchorX?: number
  anchorY?: number
  flip?: boolean
  /** @brief 透明度低于此值的像素可穿透，范围 1 到 255。 */
  cutoff?: number
  /** @brief 共享图集中的像素裁片，锚点相对裁片计算。 */
  source?: Rect
  /** @brief 设为 0 至 1 时按源透明度与底图混合，未给出时仍沿用直接写入。 */
  opacity?: number
  /** @brief 用参考点的深度决定遮挡与拾取，图像位置和缩放仍由锚点决定。 */
  depthAt?: Position3
  /** @brief 从指定的参考点向上竖起深度平面，让人物头顶挡住背后的墙面。 */
  upright?: boolean
  /** @brief 允许阴影或脚下的衣摆盖过指定底图。 */
  through?: string
  /** @brief 绘制时忽略已有深度，仍向后续绘制提供自己的深度。 */
  overlay?: boolean
}

/** @brief 从离散像素图案生成纹理。没有调色板条目的字符保持透明，0x000000 仍是实心黑色。 */
export function pixelTexture(
  rows: readonly string[],
  palette: Readonly<Record<string, number>>,
): PixelTexture {
  const lines = rows.map((s) => Array.from(s))
  const width = lines.reduce((n, row) => Math.max(n, row.length), 0)
  const height = rows.length
  const pixels = new Uint32Array(area(width, height))
  lines.forEach((row, y) =>
    row.forEach((key, x) => {
      if (Object.hasOwn(palette, key)) pixels[y * width + x] = packed(palette[key])
    }),
  )
  return { width, height, pixels }
}

/** @brief 将一次 Canvas 画笔输出转为可复用的角色帧。建议按动画帧缓存，避免每次绘制都读回像素。 */
export function bakePixels(width: number, height: number, draw: (c: Ink) => void): PixelTexture {
  area(width, height)
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  const c = image.getContext('2d', { willReadFrequently: true })!
  c.imageSmoothingEnabled = false
  draw(c)
  const rgba = c.getImageData(0, 0, width, height).data
  return { width, height, pixels: new Uint32Array(rgba.buffer, rgba.byteOffset, width * height) }
}

export function billboard(
  target: Buffers,
  p: Projected,
  pixel: number,
  tex: PixelTexture,
  id: number,
  options: BillboardOptions,
  through?: number,
  sorting?: Projected,
  axis?: ReturnType<typeof uprightDepth>,
) {
  const { width, height, pixels, depths, tags } = target
  const { scale = 1, anchorX = 0.5, anchorY = 1, flip, cutoff = 128 } = options
  if (
    ![scale, anchorX, anchorY, cutoff].every(Number.isFinite) ||
    scale <= 0 ||
    cutoff < 1 ||
    cutoff > 255
  )
    throw new RangeError('角色贴图参数不合法')
  if (area(tex.width, tex.height) !== tex.pixels.length) throw new RangeError('角色像素尺寸不符')
  const { opacity, source = { x: 0, y: 0, w: tex.width, h: tex.height } } = options
  if (
    ![source.x, source.y, source.w, source.h].every(Number.isSafeInteger) ||
    source.w < 1 ||
    source.h < 1 ||
    source.x < 0 ||
    source.y < 0 ||
    source.x + source.w > tex.width ||
    source.y + source.h > tex.height
  )
    throw new RangeError('角色图集裁片越界')
  if (opacity !== undefined && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1))
    throw new RangeError('角色透明度超出范围')
  if (opacity === 0) return
  const size = (p.scale * scale) / pixel,
    refZ = sorting ? sorting.depth * sorting.scale : p.depth * p.scale
  const x = p.x / pixel - anchorX * source.w * size,
    y = p.y / pixel - anchorY * source.h * size
  const lo = Math.max(0, Math.ceil(x - 0.5)),
    hi = Math.min(width, Math.ceil(x + source.w * size - 0.5))
  const start = Math.max(0, Math.ceil(y - 0.5)),
    end = Math.min(height, Math.ceil(y + source.h * size - 0.5))
  const bytes = new Uint8Array(tex.pixels.buffer, tex.pixels.byteOffset, tex.pixels.byteLength)
  const destination =
    opacity === undefined
      ? undefined
      : new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength)
  for (let v = start; v < end; v++) {
    const src =
      (source.y + Math.min(source.h - 1, Math.max(0, Math.floor((v + 0.5 - y) / size)))) * tex.width +
      source.x
    const rowZ = axis ? refZ + axis.y * ((v + 0.5) * pixel - axis.oy) : refZ
    for (let u = lo, j = v * width + lo; u < hi; u++, j++) {
      const z = axis ? rowZ + axis.x * ((u + 0.5) * pixel - axis.ox) : rowZ
      if (axis && (z > axis.near || z <= axis.far)) continue
      if (z < depths[j] && !options.overlay && through !== tags[j]) continue
      const col = Math.min(source.w - 1, Math.max(0, Math.floor((u + 0.5 - x) / size)))
      const idx = src + (flip ? source.w - 1 - col : col)
      const alpha = bytes[idx * 4 + 3]
      if (alpha < cutoff) continue
      if (destination && opacity !== undefined && (alpha !== 255 || opacity !== 1)) {
        if (!cover(destination, j * 4, bytes, idx * 4, opacity)) continue
      } else pixels[j] = tex.pixels[idx]
      depths[j] = z
      tags[j] = id
    }
  }
}
