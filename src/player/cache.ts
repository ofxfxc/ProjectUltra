import type { Ink } from './paint.ts'

/**
 * @brief 有容量上限的像素帧缓存。用离散的姿势、表情和动画帧作键。
 * @details 缓存命中时仅合成一张透明图。超出容量时重用最久没有访问的画布。
 * 构造时不访问 DOM，首次 draw 时才创建画布。
 */
export class SpriteCache {
  readonly width: number
  readonly height: number
  readonly limit: number
  private frames = new Map<string | number, Ink>()
  /** @brief 预留单帧物理尺寸和最多保留的帧数。 */
  constructor(width: number, height: number, limit = 32) {
    if (![width, height, limit].every((value) => Number.isSafeInteger(value) && value > 0))
      throw new RangeError('像素缓存需要正整数尺寸和容量')
    this.width = width
    this.height = height
    this.limit = limit
  }
  /** @brief 已分配且可复用的画布数。 */
  get size() {
    return this.frames.size
  }
  /** @brief 替换调色板、外观或资源时使所有旧帧失效。 */
  clear() {
    this.frames.clear()
  }

  /**
   * @brief 在目标画布的 (x,y) 处合成缓存帧。目标变换、透明度、裁剪仍由调用方控制。
   * @param paint 仅在未命中时调用，绘制到独立透明画布的局部坐标。
   */
  draw(target: Ink, key: string | number, x: number, y: number, paint: (c: Ink) => void) {
    let ctx = this.frames.get(key)
    if (ctx) this.frames.delete(key)
    else {
      if (this.frames.size >= this.limit) {
        const first = this.frames.keys().next().value!
        ctx = this.frames.get(first)!
        this.frames.delete(first)
        ctx.clearRect(0, 0, this.width, this.height)
      } else {
        const image = document.createElement('canvas')
        image.width = this.width
        image.height = this.height
        ctx = image.getContext('2d')!
        ctx.imageSmoothingEnabled = false
      }
      ctx.save()
      ctx.beginPath()
      try {
        paint(ctx)
      } finally {
        ctx.restore()
      }
    }
    this.frames.set(key, ctx)
    target.drawImage(ctx.canvas, x, y)
  }
}
