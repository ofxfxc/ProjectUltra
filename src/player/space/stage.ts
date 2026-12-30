/** @file 像素分辨率软件渲染器。不依赖 WebGL，衔接已有的 Canvas、像素画和组件画笔。 */
import { Projection, type Point3, type Position3, type Projected } from '../../engine/view/projection.ts'
import type { Point } from '../../engine/world/model.ts'
import { paintFace, type BoxSkin } from './material.ts'
import { boxFaces, high, visible } from './faces.ts'
import { surface, type Surface, type SurfaceStyle } from './surface.ts'
import { allocate, packed, raster, type Buffers } from './raster.ts'
import { uprightDepth } from './upright.ts'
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
  box(min: Point3, size: Point3, colors: BoxSkin | number, id?: string) {
    const max = high(min, size)
    const camera = this.lens.pose
    boxFaces(
      { face: (points, paint, part, uv) => paintFace(this, points, paint, part, uv) },
      min,
      max,
      visible(min, max, this.eye, camera, camera.perspective),
      colors,
      id,
    )
  }

  /** @brief 给地面、斜坡、墙面或活动布景贴上像素图。方向、裁片和重复次数互相独立。 */
  surface(plane: Surface, texture: PixelTexture, id?: string, style: SurfaceStyle = {}) {
    surface(this.buffer, this.lens, this.pixel, plane, texture, this.tag(id), style)
  }

  /** @brief 面向镜头的透明像素贴图。避开无效深度，按脚底和其他几何体逐像素判遮挡。 */
  sprite(at: Position3, texture: PixelTexture, id?: string, options: BillboardOptions = {}) {
    const point = this.lens.project(at)
    if (!point) return
    const sorting = options.depthAt ? this.lens.project(options.depthAt) : undefined
    if (options.depthAt && !sorting) return
    billboard(
      this.buffer,
      point,
      this.pixel,
      texture,
      this.tag(id),
      options,
      options.through ? this.ids.get(options.through) : undefined,
      sorting,
      options.upright ? uprightDepth(sorting ?? point, this.lens.pose) : undefined,
    )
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

  /**
   * @brief 按拾取编号返回当前可见像素的最小外接矩形。单位是画布逻辑像素。
   * @details 与 pick 共用本帧深度和遮挡结果。完全透明、离屏或全部被遮住时返回 undefined。
   * 在需要放置标签或对焦时调用。仅扫描一次编号缓冲，不读取画布或重绘模型。
   */
  visibleBounds(id: string) {
    const tag = this.ids.get(id)
    if (!tag) return
    const { tags, width } = this.buffer
    let left = width,
      right = -1,
      top = -1,
      bottom = 0
    for (let i = 0; i < tags.length; i++) {
      if (tags[i] !== tag) continue
      if (top < 0) top = i
      bottom = i
      const column = i % width
      if (column < left) left = column
      if (column > right) right = column
    }
    if (top < 0) return
    const row = Math.floor(top / width)
    return {
      x: left * this.pixel,
      y: row * this.pixel,
      w: (right - left + 1) * this.pixel,
      h: (Math.floor(bottom / width) - row + 1) * this.pixel,
    }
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
