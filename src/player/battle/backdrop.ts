/** @file 可逐层接管的战斗布景。只从传入的时间取样，静止、预演和录制使用同一套定位。 */
import type { SpriteAsset } from '../../author/art.ts'
import type { SpriteFrame, Rect } from '../../engine/index.ts'
import type { BattleView } from '../layers.ts'
import type { Ink } from '../paint.ts'
import { sampleSprite, spriteSurface } from '../sprite-art.ts'

/** @brief 允许空白、水平重复、垂直重复或铺满整个裁剪区。 */
export const repeats = ['none', 'x', 'y', 'both'] as const
/** @brief 布景支持的画布合成模式。每层绘制后恢复上层设置。 */
export const blends = ['source-over', 'lighter', 'screen', 'multiply'] as const
/** @brief 中心点与速度使用逻辑像素和秒，角度和角速度使用度。透明度、播放速率与缩放均以 1 为原值。 */
export interface BackdropStyle {
  clip: string
  x: number
  y: number
  scale?: number
  rate?: number
  opacity?: number
  vx?: number
  vy?: number
  angle?: number
  spin?: number
  repeat?: (typeof repeats)[number]
  blend?: (typeof blends)[number]
}
/** @brief 单层绘制钩子收到的战况、实例编号、图集引用及当前条件下的样式。 */
export type BackdropView = BattleView & {
  id: string
  source: string
  asset: SpriteAsset
  style: Readonly<BackdropStyle>
}

const area: Rect = { x: 0, y: 0, w: 768, h: 272 }
const tiles = new WeakMap<SpriteAsset, HTMLCanvasElement>()
function texture(
  image: HTMLCanvasElement,
  frame: SpriteFrame,
  w: number,
  h: number,
  asset: SpriteAsset,
) {
  if (image.width === w && image.height === h && frame.w === w && frame.h === h) return image
  let tile = tiles.get(asset)
  if (!tile) {
    tile = document.createElement('canvas')
    tiles.set(asset, tile)
  }
  if (tile.width !== w) tile.width = w
  if (tile.height !== h) tile.height = h
  const c = tile.getContext('2d')
  if (!c) throw Error('backdrop.canvas')
  c.clearRect(0, 0, w, h)
  c.drawImage(
    image,
    frame.x,
    frame.y,
    frame.w,
    frame.h,
    frame.trim?.x ?? 0,
    frame.trim?.y ?? 0,
    frame.w,
    frame.h,
  )
  return tile
}
/** @brief 视口在图层局部空间中覆盖的索引区间。图层旋转时只需投影视口的两个半轴。 */
function range(center: number, radius: number, period: number, repeat: boolean) {
  const first = Math.floor((center - radius) / period + 0.5),
    last = Math.ceil((center + radius) / period + 0.5)
  return repeat ? [first, last] : [Math.max(0, first), Math.min(1, last)]
}
/** @brief 支持任意裁切图集。重复步距取未裁切帧，避免眨眼或裁边改变滚动速度。 */
export function drawBackdrop(
  c: Ink,
  asset: SpriteAsset,
  style: Readonly<BackdropStyle>,
  time: number,
  bounds: Readonly<Rect> = area,
) {
  const {
    clip,
    x,
    y,
    scale = 1,
    rate = 1,
    vx = 0,
    vy = 0,
    angle = 0,
    spin = 0,
    opacity = 1,
    repeat = 'none',
    blend = 'source-over',
  } = style
  const { x: left, y: top, w: width, h: height } = bounds
  if (
    ![x, y, scale, rate, vx, vy, angle, spin, opacity, time, width, height, left, top].every(
      Number.isFinite,
    ) ||
    scale < 0.1 ||
    scale > 64 ||
    rate < 0 ||
    opacity < 0 ||
    opacity > 1 ||
    width < 0 ||
    height < 0 ||
    !repeats.includes(repeat) ||
    !blends.includes(blend)
  )
    throw RangeError('backdrop.style')
  if (!opacity || !width || !height) return
  const { frame } = sampleSprite(asset, [{ name: clip }], time, { rate })
  if (!frame.w || !frame.h) return
  const { w, h } = frame.trim ?? frame
  const rad = (((angle + time * spin) % 360) * Math.PI) / 180,
    a = Math.cos(rad),
    b = Math.sin(rad)
  const x0 = Math.round(x + time * vx),
    y0 = Math.round(y + time * vy)
  const u = (left + width / 2 - x0) / scale,
    v = (top + height / 2 - y0) / scale
  const [x1, x2] = range(
    u * a + v * b,
    (width * Math.abs(a) + height * Math.abs(b)) / (2 * scale),
    w,
    repeat === 'x' || repeat === 'both',
  )
  const [y1, y2] = range(
    v * a - u * b,
    (width * Math.abs(b) + height * Math.abs(a)) / (2 * scale),
    h,
    repeat === 'y' || repeat === 'both',
  )
  if (x1 >= x2 || y1 >= y2) return
  const count = (x2 - x1) * (y2 - y1)
  if (![x0, y0, rad, x1, x2, y1, y2].every((v) => Number.isFinite(v) && Math.abs(v) < 2 ** 42))
    throw RangeError('backdrop.position')
  const image = spriteSurface(asset)
  c.save()
  try {
    c.beginPath()
    c.rect(left, top, width, height)
    c.clip()
    c.globalAlpha *= opacity
    c.globalCompositeOperation = blend
    c.imageSmoothingEnabled = false
    c.translate(x0, y0)
    if (rad) c.rotate(rad)
    c.scale(scale, scale)
    c.translate((x1 - 0.5) * w, (y1 - 0.5) * h)
    // 小图改用一次填充。大裁切框不分配完整画布，避免稀疏图层膨胀。
    if (count > 64 && w * h <= 262144) {
      const pattern = c.createPattern(texture(image, frame, w, h, asset), 'repeat')
      if (!pattern) throw Error('backdrop.pattern')
      c.fillStyle = pattern
      c.fillRect(0, 0, (x2 - x1) * w, (y2 - y1) * h)
    } else {
      if (count > 4096) throw RangeError('backdrop.copies')
      for (let j = 0; j < y2 - y1; j++)
        for (let i = 0; i < x2 - x1; i++)
          c.drawImage(
            image,
            frame.x,
            frame.y,
            frame.w,
            frame.h,
            i * w + (frame.trim?.x ?? 0),
            j * h + (frame.trim?.y ?? 0),
            frame.w,
            frame.h,
          )
    }
  } finally {
    c.restore()
  }
}
