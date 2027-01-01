/** @file 凸多边形的扫描线填充。插值深度乘画面倍率，透视下交叉的面无需按对象排序。 */
import type { Projected } from '../../engine/view/projection.ts'

const little = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1

export function packed(rgb: number) {
  return little
    ? (0xff000000 | ((rgb & 255) << 16) | (rgb & 0xff00) | ((rgb >>> 16) & 255)) >>> 0
    : ((rgb << 8) | 255) >>> 0
}

export interface Buffers {
  width: number
  height: number
  pixels: Uint32Array
  depths: Float64Array
  tags: Uint32Array
  /** @internal 同一目标的正向纹理采样暂存空间。每次只覆盖和读取当前投影范围。 */
  columns?: Int32Array
}

export function area(width: number, height: number) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 1 ||
    height < 1 ||
    width * height > 4194304
  )
    throw new RangeError('像素画面需要正整数尺寸，最多 4194304 个像素')
  return width * height
}

export function allocate(width: number, height: number): Buffers {
  const n = area(width, height)
  return {
    width,
    height,
    pixels: new Uint32Array(n),
    depths: new Float64Array(n),
    tags: new Uint32Array(n),
  }
}

export function raster(target: Buffers, poly: Projected[], pixel: number, color: number, id: number) {
  const { width, height, pixels, depths, tags } = target
  const n = poly.length
  let lo = height,
    hi = 0
  for (let i = 0; i < n; i++) {
    const v = poly[i]
    v.x /= pixel
    v.y /= pixel
    v.depth *= v.scale
    if (v.y < lo) lo = v.y
    if (v.y > hi) hi = v.y
  }
  const start = Math.max(0, Math.ceil(lo - 0.5)),
    end = Math.min(height, Math.ceil(hi - 0.5))
  for (let y = start; y < end; y++) {
    const cy = y + 0.5
    let left = Infinity,
      right = -Infinity,
      z0 = 0,
      z1 = 0
    let a = poly[n - 1]
    for (let i = 0; i < n; i++) {
      const b = poly[i]
      if (a.y > cy !== b.y > cy) {
        const u = (cy - a.y) / (b.y - a.y)
        const x = a.x + (b.x - a.x) * u,
          z = a.depth + (b.depth - a.depth) * u
        if (x < left) {
          left = x
          z0 = z
        }
        if (x > right) {
          right = x
          z1 = z
        }
      }
      a = b
    }
    if (left >= right) continue
    const first = Math.max(0, Math.ceil(left - 0.5)),
      last = Math.min(width, Math.ceil(right - 0.5))
    const slope = (z1 - z0) / (right - left)
    let z = z0 + slope * (first + 0.5 - left)
    const row = y * width
    for (let j = row + first, stop = row + last; j < stop; j++) {
      if (z >= depths[j]) {
        depths[j] = z
        pixels[j] = color
        tags[j] = id
      }
      z += slope
    }
  }
}
