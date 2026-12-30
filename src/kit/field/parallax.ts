/** @file 正交、斜视与透视共用的画面视差层。只消费相机姿态和时间，不持有玩法状态。 */
import type { CameraPose, Point, Rect } from '../../engine/index.ts'
import type { Ink } from '../../player/paint.ts'
import { paintCastItem, type CastItem } from '../cast.ts'
import { paper } from './sheet.ts'
import { stampId, type StampKey } from './stamp.ts'

/** @brief 以未移动的地图为零点。默认跟随量为零，视差层停在屏幕原位。 */
export interface Parallax {
  /** @brief 相机移动 1 像素时，画面向相反方向移动多少像素。负值允许反向。 */
  factor?: Partial<Point>
  /** @brief 每秒自动平移的逻辑像素。 */
  velocity?: Partial<Point>
  /** @brief 每轴循环的画幅尺寸，0 表示不循环。水平围绕物件居中，竖直向上从脚底量起。 */
  repeat?: Partial<Point>
  /** @brief 转一周时向左滚动的像素数。 */
  turn?: number
  /** @brief 仰角增加 90 度时向下移动的像素数。 */
  tilt?: number
  /** @brief 绘制在场景之前。画面视差层始终不遮挡世界拾取。 */
  front?: boolean
}
/** @brief 应用独立视差的场景笔画、滚动参数和可选裁切范围。 */
export interface ParallaxItem {
  item: CastItem
  layer: Parallax
  bounds?: Rect
}
const tau = 2 * Math.PI
function offset(value: number, span = 0) {
  if (!Number.isFinite(value) || !Number.isSafeInteger(span) || span < 0)
    throw RangeError('视差位移或循环宽高无效')
  const n = Math.round(value)
  return span ? ((n % span) + span) % span : n || 0
}

/** @brief 时间以秒计。合并相机、方向与自主漂移后再对齐像素，来回切换镜头不会累积位移。 */
export function parallaxOffset(p: CameraPose, t: number, layer: Parallax) {
  const { factor, velocity, repeat, turn = 0, tilt = 0 } = layer
  return {
    x: offset(
      (p.cx - p.x) * (factor?.x ?? 0) + t * (velocity?.x ?? 0) - (p.yaw / tau) * turn,
      repeat?.x,
    ),
    y: offset(
      (p.cy - p.y) * (factor?.y ?? 0) + t * (velocity?.y ?? 0) + (p.tilt / tau) * 4 * tilt,
      repeat?.y,
    ),
  }
}

/** @internal 平铺时一次绘制，使用浏览器原生重复填充。临时画布按画幅复用，离开房间随视口释放。 */
export class ParallaxPaint {
  private readonly papers = new Map<string, Ink>()
  private pixels = 0
  /** @brief 未声明版本的画笔只复用空白画布。显式声明版本的画笔可在镜头运动时复用整张底片。 */
  private texture(w: number, h: number, version: string | undefined, draw: (image: Ink) => void) {
    if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w <= 0 || h <= 0 || w * h > 4194304)
      throw RangeError('视差画幅无效')
    const key = w + '/' + h + '/' + (version ?? '')
    const cached = this.papers.get(key)
    if (cached) {
      this.papers.delete(key)
      this.papers.set(key, cached)
      if (version) return cached
      cached.clearRect(0, 0, w, h)
      draw(cached)
      return cached
    }
    while (this.papers.size >= 16 || this.pixels + w * h > 4194304) {
      const [old, { canvas }] = this.papers.entries().next().value!
      this.papers.delete(old)
      this.pixels -= canvas.width * canvas.height
    }
    const ctx = paper(w, h)
    draw(ctx)
    this.pixels += w * h
    this.papers.set(key, ctx)
    return ctx
  }
  draw(
    c: Ink,
    p: CameraPose,
    t: number,
    width: number,
    height: number,
    { item, layer, bounds }: ParallaxItem,
    stamp?: StampKey,
  ) {
    const { x, y } = parallaxOffset(p, t, layer)
    const rx = layer.repeat?.x,
      ry = layer.repeat?.y
    c.save()
    try {
      if (!rx && !ry) {
        c.translate(x, y)
        c.beginPath()
        paintCastItem(c, item)
        return
      }
      const left = Math.floor(rx ? item.x - rx / 2 : bounds ? item.x + bounds.x : 0)
      const top = Math.floor(ry ? item.foot - ry : bounds ? item.foot + bounds.y : 0)
      const w = rx || bounds?.w || width,
        h = ry || bounds?.h || height
      const key = stampId(stamp?.(item), { x: left, y: top, w, h })
      const version = key && JSON.stringify([key, item.alpha])
      const image = this.texture(w, h, version, (target) => {
        target.save()
        try {
          target.translate(-left, -top)
          target.beginPath()
          paintCastItem(target, item)
        } finally {
          target.restore()
        }
      })
      const pattern = c.createPattern(image.canvas, rx && ry ? 'repeat' : rx ? 'repeat-x' : 'repeat-y')
      if (!pattern) throw Error('无法平铺视差图像')
      c.translate(left + x, top + y)
      c.imageSmoothingEnabled = false
      c.fillStyle = pattern
      c.fillRect(-left - x, -top - y, width, height)
    } finally {
      c.restore()
    }
  }
}
