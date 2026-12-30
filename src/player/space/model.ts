/** @file 由凸面和盒体构成的像素模型。物件的造型只计算一次，每个实例可指定局部变换、颜色和拾取 ID。 */
import type { Point3, Position3, Transform3 } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { boxFaces, high, visible } from './faces.ts'
import type { FaceColors, PixelStage } from './stage.ts'

/** @brief 与 PixelStage 共用造型接口。face 接受按边界排列的凸平面，box 的 size 为正。 */
export interface PixelGeometry {
  face(points: readonly Position3[], color: number, id?: string): void
  box(min: Point3, size: Point3, colors: FaceColors | number, id?: string): void
}

/** @brief 缺省时使用模型原始坐标、颜色和各部件拾取名。color 返回 null 时略过此面。 */
export interface ModelOptions {
  transform?: Transform3
  id?: string
  color?: (rgb: number, part?: string) => number | null
}

type Face = { points: readonly Position3[]; color: number }
type Element = { id?: string; faces: Face[]; lo?: Point3; hi?: Point3 }

function rgb(c: number) {
  if (!Number.isInteger(c) || c < 0 || c > 0xffffff) throw new RangeError('颜色应为 0xRRGGBB')
  return c
}

function record(build: (shape: PixelGeometry) => void) {
  const items: Element[] = []
  let open = true
  function active(id?: string) {
    if (!open) throw new Error('模型已完成，请在构造期间同步绘制')
    if (id !== undefined && typeof id !== 'string') throw new TypeError('拾取名应为字符串')
  }
  try {
    synchronous(
      build({
        face(points, color, id) {
          active(id)
          if (points.length < 3) throw new RangeError('面片至少需要三个点')
          const vertices = points.map(({ x, y, z = 0 }) => {
            if (![x, y, z].every(Number.isFinite)) throw new RangeError('顶点坐标无效')
            return { x, y, z }
          })
          items.push({ id, faces: [{ points: vertices, color: rgb(color) }] })
        },
        box(min, size, colors, id) {
          active(id)
          const lo = { x: min.x, y: min.y, z: min.z },
            hi = high(lo, size)
          const faces: Face[] = []
          boxFaces(
            {
              face(points, color) {
                faces.push({ points, color: rgb(color) })
              },
            },
            lo,
            hi,
            63,
            colors,
            id,
          )
          items.push({ id, faces, lo, hi })
        },
      }),
    )
  } finally {
    open = false
  }
  return items
}

/** @brief 复用三维造型。顶点和颜色在构造时复制，draw 不保存对场景、相机或实例的引用。 */
export class PixelModel {
  private readonly parts: readonly Element[]
  constructor(build: (shape: PixelGeometry) => void) {
    this.parts = record(build)
  }

  /** @brief 在当前深度缓冲上绘制一个实例。每个面单独判断遮挡，近面相交仍进行完整裁切。 */
  draw(stage: PixelStage, options: ModelOptions = {}) {
    const { transform: t, color: tint } = options
    const pose = stage.camera.pose,
      normal = stage.camera.ray({ x: pose.cx, y: pose.cy }).dir
    const focus = t ? t.inverse(pose) : pose
    const eye = t ? t.unrotate(normal) : normal
    const k = pose.perspective * (t?.scale ?? 1)
    const slots = t ? new Map<number, Point3[]>() : undefined
    for (const item of this.parts) {
      const mask = item.lo ? visible(item.lo, item.hi!, eye, focus, k) : 1
      const id = options.id ?? item.id
      for (let i = 0; i < item.faces.length; i++) {
        if (!(mask & (1 << i))) continue
        const { points, color } = item.faces[i]
        const fill = tint ? tint(color, item.id) : color
        if (fill === null) continue
        if (tint) rgb(fill)
        if (!t) stage.face(points, fill, id)
        else {
          let translated = slots!.get(points.length)
          if (!translated) {
            translated = Array.from({ length: points.length }, () => ({ x: 0, y: 0, z: 0 }))
            slots!.set(points.length, translated)
          }
          for (let j = 0; j < points.length; j++) t.apply(points[j], translated[j])
          stage.face(translated, fill, id)
        }
      }
    }
  }
}
