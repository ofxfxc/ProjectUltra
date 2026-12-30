/** @file 面朝镜头的像素角色。用透明度裁剪轮廓，未命中的像素不覆盖背景的深度和对象标识。 */
import type { Projected } from '../../engine/view/projection.ts'
import type { Ink } from '../paint.ts'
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
  const size = (p.scale * scale) / pixel,
    z = p.depth * p.scale
  const x = p.x / pixel - anchorX * tex.width * size,
    y = p.y / pixel - anchorY * tex.height * size
  const lo = Math.max(0, Math.ceil(x - 0.5)),
    hi = Math.min(width, Math.ceil(x + tex.width * size - 0.5))
  const start = Math.max(0, Math.ceil(y - 0.5)),
    end = Math.min(height, Math.ceil(y + tex.height * size - 0.5))
  const bytes = new Uint8Array(tex.pixels.buffer, tex.pixels.byteOffset, tex.pixels.byteLength)
  for (let v = start; v < end; v++) {
    const src = Math.floor((v + 0.5 - y) / size) * tex.width
    for (let u = lo, j = v * width + lo; u < hi; u++, j++) {
      if (z < depths[j]) continue
      const col = Math.floor((u + 0.5 - x) / size)
      const idx = src + (flip ? tex.width - 1 - col : col)
      if (bytes[idx * 4 + 3] < cutoff) continue
      pixels[j] = tex.pixels[idx]
      depths[j] = z
      tags[j] = id
    }
  }
}
