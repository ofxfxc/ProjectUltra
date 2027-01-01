/** @file 在任意空间平行四边形上绘制像素纹理。屏幕到贴图只算一次逆变换。 */
import { projectionLimit, type Point3, type Projection } from '../../engine/view/projection.ts'
import type { SpriteFrame } from '../../engine/sprite.ts'
import { region } from './region.ts'
import type { PixelTexture } from './billboard.ts'
import { extent } from './extent.ts'
import { cover } from './compose.ts'
import type { Buffers } from './raster.ts'

/** @brief at 是纹理左上角，across 和 down 是两条边向量。交换方向可用于镜像。 */
export interface Surface {
  at: Point3
  across: Point3
  down: Point3
}

/** @brief source 是像素图集上的整数裁片。透明像素不会写入深度或覆盖可拾取对象。 */
export interface SurfaceStyle {
  /** @brief 图集裁片。存在 trim 时平铺周期保留原始帧的透明边缘。 */
  source?: SpriteFrame
  cutoff?: number
  /** @brief 指定时按源图 alpha 混合，0 表示完全穿透。省略时保留逐像素原色。 */
  opacity?: number
  /** @brief 沿两条边平铺的次数，1 表示刚好铺满。 */
  repeatX?: number
  repeatY?: number
}

const plus = (a: Point3, b: Point3) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
const cross = (a: Point3, b: Point3) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
})
const dot = (p: Point3, q: Point3) => p.x * q.x + p.y * q.y + p.z * q.z
const length = (p: Point3) => Math.hypot(p.x, p.y, p.z)
const finite = (p: Point3) => [p.x, p.y, p.z].every(Number.isFinite)

function basis(camera: Projection, corners: Point3[]) {
  const { perspective: k, zoom } = camera.pose
  const o = camera.local(corners[0])
  const side = camera.local(corners[1]),
    lower = camera.local(corners[3])
  function edge(b: Point3) {
    return { x: zoom * (b.x - o.x), y: zoom * (b.y - o.y), z: -k * (b.z - o.z) }
  }
  const x = edge(side),
    y = edge(lower),
    base = { x: zoom * o.x, y: zoom * o.y, z: 1 - k * o.z }
  const v = cross(base, x),
    u = cross(y, base),
    w = cross(x, y)
  const det = dot(base, w)
  // 镜头恰好沿着墙面观察时没有可覆盖的像素。
  if (
    !Number.isFinite(det) ||
    Math.abs(det) <= length(x) * length(y) * length(base) * Number.EPSILON * 8
  )
    return
  function normalize(p: Point3) {
    return { x: p.x / det, y: p.y / det, z: p.z / det }
  }
  const dz = zoom * (side.z - o.z),
    ez = zoom * (lower.z - o.z)
  const depth = (i: keyof Point3) => (dz * u[i] + ez * v[i] + zoom * o.z * w[i]) / det
  return {
    u: normalize(u),
    v: normalize(v),
    w: normalize(w),
    z: { x: depth('x'), y: depth('y'), z: depth('z') },
  }
}

const sample = (p: Point3, x: number, y: number) => p.x * x + p.y * y + p.z

/** @internal 模型和即时绘制共用顶点校验。 */
export function surfaceCorners(plane: Surface) {
  const { at, across, down } = plane
  if (!finite(at) || !finite(across) || !finite(down) || !length(cross(across, down)))
    throw new RangeError('贴图需要有限坐标和两条不平行的边')
  const right = plus(at, across)
  const corners = [at, right, plus(right, down), plus(at, down)]
  if (!corners.every(finite)) throw new RangeError('贴图坐标溢出')
  return corners
}

/** @internal 模型在创建时验证裁片，绘制时仍允许共享图集更新像素。 */
export function surfaceSample(texture: PixelTexture, style: SurfaceStyle) {
  const { cutoff = 128, opacity, repeatX = 1, repeatY = 1 } = style
  const source = region(texture, style.source)
  if (
    ![cutoff, repeatX, repeatY].every(Number.isFinite) ||
    cutoff < 1 ||
    cutoff > 255 ||
    repeatX <= 0 ||
    repeatY <= 0 ||
    repeatX > 65536 ||
    repeatY > 65536
  )
    throw new RangeError('贴图透明度或重复次数超出范围')
  if (opacity !== undefined && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1))
    throw new RangeError('贴图透明度超出范围')
  return { cutoff, opacity, source, repeatX, repeatY }
}

/** @brief 使用齐次纹理坐标做透视校正。深度和其它多边形、精灵共用一个缓冲。 */
export function surface(
  target: Buffers,
  camera: Projection,
  pixel: number,
  plane: Surface,
  texture: PixelTexture,
  id: number,
  style: SurfaceStyle,
) {
  const corners = surfaceCorners(plane)
  const { cutoff, opacity, source, repeatX, repeatY } = surfaceSample(texture, style)
  if (opacity === 0) return
  const { width, height, pixels, tags, depths } = target
  const destination =
    opacity === undefined
      ? undefined
      : new Uint8ClampedArray(pixels.buffer, pixels.byteOffset, pixels.byteLength)
  const bounds = extent(camera, corners, width, height, pixel)
  if (!bounds) return
  const inv = basis(camera, corners)
  if (!inv) return
  const { u, v, w, z } = inv
  const { start, end, left, rightEdge } = bounds
  const bytes = new Uint8Array(
    texture.pixels.buffer,
    texture.pixels.byteOffset,
    texture.pixels.byteLength,
  )
  const { cx, cy } = camera.pose
  // 半开区间。像素中心恰好落在图素边界时向右下取整，避免逐列累加的舍入误差。
  const edge = 1e-12
  const sx = (left + 0.5) * pixel - cx
  const du = u.x * pixel,
    dv = v.x * pixel,
    dw = w.x * pixel,
    dz = z.x * pixel
  const { trim } = source
  const ox = trim?.x ?? 0,
    oy = trim?.y ?? 0
  const x0 = source.x - ox,
    y0 = source.y - oy,
    sw = trim?.w ?? source.w,
    sh = trim?.h ?? source.h,
    stride = texture.width
  // 两条扫描路径保持相同的 alpha 门限、深度和拾取写入规则。
  const paint = (j: number, index: number, depth: number) => {
    const alpha = bytes[index * 4 + 3]
    if (alpha < cutoff) return
    if (destination && opacity !== undefined && (alpha !== 255 || opacity !== 1)) {
      if (!cover(destination, j * 4, bytes, index * 4, opacity)) return
    } else pixels[j] = texture.pixels[index]
    depths[j] = depth
    tags[j] = id
  }
  // 正对镜头的裁片，每一列命中同一纹理横坐标。共用计算结果，保留像素中心的半开区间。
  if (end - start > 1 && u.y === 0 && v.x === 0 && w.x === 0 && w.y === 0 && z.x === 0 && z.y === 0) {
    const d = w.z,
      depth = z.z
    if (d <= 0 || d > projectionLimit + 1e-9) return
    const columns = (target.columns ??= new Int32Array(width))
    let a = sample(u, sx, 0)
    for (let x = left; x < rightEdge; x++, a += du) {
      const i = (a / d + edge) * repeatX
      const tx = Math.floor((i - Math.floor(i)) * sw)
      columns[x] = a < -edge * d || a >= (1 - edge) * d || tx < ox || tx >= ox + source.w ? -1 : x0 + tx
    }
    for (let row = start; row < end; row++) {
      const b = sample(v, 0, (row + 0.5) * pixel - cy)
      if (b < -edge * d || b >= (1 - edge) * d) continue
      const k = (b / d + edge) * repeatY
      const ty = Math.floor((k - Math.floor(k)) * sh)
      if (ty < oy || ty >= oy + source.h) continue
      const base = (y0 + ty) * stride
      for (let x = left, j = row * width + left; x < rightEdge; x++, j++) {
        const column = columns[x]
        if (column < 0 || depth < depths[j]) continue
        const index = base + column
        paint(j, index, depth)
      }
    }
    return
  }
  for (let row = start; row < end; row++) {
    const sy = (row + 0.5) * pixel - cy
    let a = sample(u, sx, sy),
      b = sample(v, sx, sy),
      d = sample(w, sx, sy),
      depth = sample(z, sx, sy)
    for (
      let j = row * width + left, last = row * width + rightEdge;
      j < last;
      j++, a += du, b += dv, d += dw, depth += dz
    ) {
      if (
        depth < depths[j] ||
        d <= 0 ||
        d > projectionLimit + 1e-9 ||
        a < -edge * d ||
        b < -edge * d ||
        a >= (1 - edge) * d ||
        b >= (1 - edge) * d
      )
        continue
      const i = (a / d + edge) * repeatX,
        k = (b / d + edge) * repeatY
      const tx = Math.floor((i - Math.floor(i)) * sw),
        ty = Math.floor((k - Math.floor(k)) * sh)
      if (trim && (tx < ox || tx >= ox + source.w || ty < oy || ty >= oy + source.h)) continue
      const index = (y0 + ty) * stride + x0 + tx
      paint(j, index, depth)
    }
  }
}
