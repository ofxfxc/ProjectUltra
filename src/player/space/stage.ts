/** @file 像素分辨率软件渲染器。不依赖 WebGL，衔接已有的 Canvas、像素画和组件画笔。 */
import { Projection, type Point3, type Position3, type Projected } from '../../engine/view/projection.ts'
import type { Point } from '../../engine/world/model.ts'
import { allocate, packed, raster, type Buffers } from './raster.ts'
import { billboard, type BillboardOptions, type PixelTexture } from './billboard.ts'
import type { Ink } from '../paint.ts'

/** @brief 长方体按面设置 0xRRGGBB。顶面 z 最大，front 面的 y 最大，right 面的 x 最大。 */
export interface FaceColors {
  top: number
  bottom?: number
  left?: number
  right?: number
  front?: number
  back?: number
}

/** @brief 视口内实际显示的像素、命中的对象名和三维交点。无标识的遮挡物也会挡住后面的拾取。 */
export interface PixelHit {
  id?: string
  screen: Point
  world: Point3
  depth: number
}

// 高密度场景的短面片共享输出槽。跨越近面的几何体仍交给完整多边形裁切。
function vertexSlots(size: number): Projected[] {
  return Array.from({ length: size }, () => ({ x: 0, y: 0, depth: 0, scale: 0 }))
}

/** @brief 可嵌入 Canvas 的低分辨率三维场景。深度缓冲使同一张贴图能同时出现在栏杆前后。 */
export class PixelStage {
  readonly width: number
  readonly height: number
  readonly pixel: number
  private readonly buffer: Buffers
  private readonly tri = vertexSlots(3)
  private readonly quad = vertexSlots(4)
  private lens = new Projection()
  private eye: Point3 = { x: 0, y: 0, z: 1 }
  private readonly names: string[] = []
  private readonly ids = new Map<string, number>()
  private output?: { ctx: Ink; image: ImageData }

  /** @brief 宽高为逻辑画布尺寸，pixel 为一个场景像素覆盖的边长。默认分辨率为 384 × 216。 */
  constructor(width = 768, height = 432, pixel = 2) {
    if (!Number.isSafeInteger(pixel) || pixel < 1 || width % pixel || height % pixel)
      throw new RangeError('场景分辨率需要整除视口')
    this.width = width
    this.height = height
    this.pixel = pixel
    this.buffer = allocate(width / pixel, height / pixel)
    this.begin(this.lens)
  }
  /** @brief 原始 RGBA 像素，缓冲在所有帧间复用。 */
  get pixels() {
    return this.buffer.pixels
  }
  /** @brief 整帧共用的镜头，拾取也使用这份快照。 */
  get camera() {
    return this.lens
  }

  /** @brief 清理上一帧。省略底色即可在场景下方使用其他画笔绘制天空。 */
  begin(camera: Projection, background?: number) {
    this.lens = camera
    this.eye = camera.ray({ x: camera.pose.cx, y: camera.pose.cy }).dir
    this.names.length = 0
    this.ids.clear()
    this.pixels.fill(background === undefined ? 0 : packed(background))
    this.buffer.depths.fill(-Infinity)
    this.buffer.tags.fill(0)
  }
  /** @brief 从预绘制场景开始一帧。复制相机、颜色、深度和拾取信息，后续绘制不会改变原场景。 */
  beginFrom(base: PixelStage) {
    if (
      this === base ||
      this.width !== base.width ||
      this.height !== base.height ||
      this.pixel !== base.pixel
    )
      throw RangeError('底图需要另一座相同分辨率的舞台')
    this.lens = base.lens
    this.eye = base.eye
    this.pixels.set(base.pixels)
    this.buffer.depths.set(base.buffer.depths)
    this.buffer.tags.set(base.buffer.tags)
    this.names.length = 0
    this.ids.clear()
    for (const id of base.names) this.tag(id)
  }
  private tag(id?: string) {
    if (!id) return 0
    let n = this.ids.get(id)
    if (!n) {
      n = this.names.push(id)
      this.ids.set(id, n)
    }
    return n
  }

  /** @brief 绘制凸平面。深度相等时最后绘制的像素优先。 */
  face(points: readonly Position3[], color: number, id?: string) {
    const slots = points.length === 4 ? this.quad : points.length === 3 ? this.tri : undefined
    if (slots) {
      let i = 0
      for (; i < points.length; i++) if (!this.lens.projectInto(points[i], slots[i])) break
      if (i === points.length) return raster(this.buffer, slots, this.pixel, packed(color), this.tag(id))
    }
    const polygon = this.lens.polygon(points)
    if (polygon.length) raster(this.buffer, polygon, this.pixel, packed(color), this.tag(id))
  }

  /** @brief 以最小坐标和三个方向的长度绘制长方体，各面共享同一可选对象 ID。 */
  box(min: Point3, size: Point3, colors: FaceColors | number, id?: string) {
    if (![size.x, size.y, size.z].every((n) => Number.isFinite(n) && n > 0))
      throw new RangeError('长方体边长必须为正')
    const paint = typeof colors === 'number' ? { top: colors } : colors
    const { x, y, z } = min,
      u = x + size.x,
      v = y + size.y,
      h = z + size.z
    const a = { x, y, z },
      b = { x: u, y, z },
      c = { x: u, y: v, z },
      d = { x, y: v, z }
    const e = { x, y, z: h },
      f = { x: u, y, z: h },
      g = { x: u, y: v, z: h },
      j = { x, y: v, z: h }
    // 封闭物体只光栅化朝向观察者的面。与近裁剪面相交时保留内侧，避免切开后出现空洞。
    const eye = this.eye,
      focus = this.lens.pose,
      k = focus.perspective
    const near =
      k > 0 &&
      k *
        ((eye.x >= 0 ? u - focus.x : x - focus.x) * eye.x +
          (eye.y >= 0 ? v - focus.y : y - focus.y) * eye.y +
          (eye.z >= 0 ? h - focus.z : z - focus.z) * eye.z) >=
        31 / 32
    if (near || eye.z + k * (focus.z - z) < 0) this.face([a, b, c, d], paint.bottom ?? paint.top, id)
    if (near || eye.y + k * (focus.y - y) < 0)
      this.face([a, b, f, e], paint.back ?? paint.front ?? paint.top, id)
    if (near || eye.y + k * (focus.y - v) > 0) this.face([d, c, g, j], paint.front ?? paint.top, id)
    if (near || eye.x + k * (focus.x - x) < 0)
      this.face([a, d, j, e], paint.left ?? paint.right ?? paint.top, id)
    if (near || eye.x + k * (focus.x - u) > 0)
      this.face([b, c, g, f], paint.right ?? paint.front ?? paint.top, id)
    if (near || eye.z + k * (focus.z - h) > 0) this.face([e, f, g, j], paint.top, id)
  }

  /** @brief 面向镜头的透明像素贴图。避开无效深度，按脚底和其他几何体逐像素判遮挡。 */
  sprite(at: Position3, texture: PixelTexture, id?: string, options: BillboardOptions = {}) {
    const point = this.lens.project(at)
    if (point) billboard(this.buffer, point, this.pixel, texture, this.tag(id), options)
  }

  /** @brief 用最后一帧的深度和 ID 返回命中对象，坐标相对当前视口左上角。 */
  pick(x: number, y: number): PixelHit | undefined {
    if (!(x >= 0 && x < this.width && y >= 0 && y < this.height)) return
    const col = Math.floor(x / this.pixel),
      row = Math.floor(y / this.pixel)
    const i = row * this.buffer.width + col
    const z = this.buffer.depths[i]
    if (!Number.isFinite(z)) return
    const { zoom, perspective } = this.lens.pose
    const depth = z / (zoom + z * perspective)
    const screen = { x: (col + 0.5) * this.pixel, y: (row + 0.5) * this.pixel }
    const { origin: o, dir: d } = this.lens.ray(screen)
    const world = { x: o.x + depth * d.x, y: o.y + depth * d.y, z: o.z + depth * d.z }
    return { id: this.names[this.buffer.tags[i] - 1], world, depth, screen }
  }

  /** @brief 把低分辨率缓冲贴入任意画布，遵守调用者的裁剪、缩放与透明度。 */
  present(c: Ink, x = 0, y = 0) {
    const { width, height, pixels } = this.buffer
    if (!this.output) {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      this.output = {
        ctx,
        image: new ImageData(new Uint8ClampedArray(pixels.buffer as ArrayBuffer), width, height),
      }
    }
    const { ctx, image } = this.output
    ctx.putImageData(image, 0, 0)
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(ctx.canvas, x, y, this.width, this.height)
    c.restore()
  }
}
