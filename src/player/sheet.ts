/** @file 从单张纹理绘制图集动画。不存储动画游标。 */
import type { SpriteFrame, Point } from '../engine/index.ts'
import type { Ink } from './paint.ts'

/** @brief 缩放围绕原始帧锚点进行，再按需翻转。anchor 采用未裁切帧的宽高比例。 */
export interface SpriteOptions {
  scale?: number
  anchor?: Readonly<Point>
  flipX?: boolean
  flipY?: boolean
}

/** @brief 解码内联 PNG 或 WebP，避免把外部路径意外写入单页发行版。 */
export async function loadSprite(src: string) {
  if (!/^data:image\/(?:png|webp)(?:;[^,]*)?,/i.test(src)) throw TypeError('请使用内嵌 PNG 或 WebP 图集')
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

/**
 * @brief 使用最近邻采样在整像素位置绘制一帧。透明空帧只占时间。
 * @param c 目标画布。
 * @param image 已加载的图集或离屏画布。
 * @param frame 由 Animator.value 或 Animator.sample 提供的帧。
 * @param x 脚底横坐标。
 * @param y 脚底纵坐标。
 * @param options 默认原尺寸，帧底边中央为锚点。
 */
export function drawSprite(
  c: Ink,
  image: CanvasImageSource,
  frame: SpriteFrame,
  x: number,
  y: number,
  options: SpriteOptions = {},
) {
  const { scale = 1, anchor = { x: 0.5, y: 1 }, flipX, flipY } = options
  if (![x, y, scale, anchor.x, anchor.y].every(Number.isFinite) || scale <= 0)
    throw RangeError('无效的图集绘制参数')
  if (frame.w === 0 || frame.h === 0) return
  const trim = frame.trim
  const left = Math.round(((trim?.x ?? 0) - (trim?.w ?? frame.w) * anchor.x) * scale)
  const top = Math.round(((trim?.y ?? 0) - (trim?.h ?? frame.h) * anchor.y) * scale)
  c.save()
  try {
    c.imageSmoothingEnabled = false
    c.translate(Math.round(x), Math.round(y))
    if (flipX || flipY) c.scale(flipX ? -1 : 1, flipY ? -1 : 1)
    c.drawImage(
      image,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      left,
      top,
      Math.round(frame.w * scale),
      Math.round(frame.h * scale),
    )
  } finally {
    c.restore()
  }
}
