/** @file 以嵌入页面的 PNG 序列播放像素动画。 */

/** @brief name 是原文件名，用于自然排序。src 是通过 TypeScript 导入的 PNG 数据 URL。 */
export type FrameSource = Readonly<{ name: string; src: string }>

/** @brief 动画配置。默认每秒 8 帧，循环播放，锚点在每张图的底部中央。 */
export interface FramesOptions {
  fps?: number
  loop?: boolean
  /** @brief 锚点占各帧原始尺寸的比例，左上角为 (0,0)，右下角为 (1,1)。 */
  anchor?: Readonly<{ x: number; y: number }>
}

const byNumber = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

/**
 * @brief 可共享的动画资源。同一序列的多个实例分别传入自己的播放时间。
 * @example
 * ```ts
 * import idle2 from './idle_2.png'
 * import idle10 from './idle_10.png'
 * const idle = await Frames.load([
 *   { name: 'idle_10.png', src: idle10 },
 *   { name: 'idle_2.png', src: idle2 },
 * ], { fps: 6, anchor: { x: 0.5, y: 1 } })
 * idle.draw(ctx, 128, 96, seconds, 2)
 * ```
 */
export class Frames {
  /** @brief 帧数。 */
  readonly length: number
  /** @brief 每秒播放帧数。 */
  readonly fps: number
  /** @brief 播放一遍所需秒数。 */
  readonly duration: number
  /** @brief 是否在播放完毕后回到第一帧。 */
  readonly loop: boolean
  /** @brief 每帧的归一化定位点。 */
  readonly anchor: Readonly<{ x: number; y: number }>
  private images: HTMLImageElement[] = []

  private constructor(length: number, options: FramesOptions) {
    this.fps = options.fps ?? 8
    this.length = length
    this.duration = length / this.fps
    this.loop = options.loop ?? true
    this.anchor = { ...(options.anchor ?? { x: 0.5, y: 1 }) }
    if (
      length === 0 ||
      this.fps <= 0 ||
      ![this.fps, this.anchor.x, this.anchor.y].every(Number.isFinite)
    ) {
      throw new RangeError('动画需要至少一帧、正数帧率和有效的锚点')
    }
  }

  /**
   * @brief 按文件名自然排序后并行解码，idle_2.png 排在 idle_10.png 前面。
   * @param sources 带有文件名的嵌入式 PNG 序列。不会修改调用方的数组。
   * @param options 帧率、循环模式和锚点。
   * @return 全部帧解码成功后返回可绘制的资源。
   * @throws Error 配置错误、非 PNG 数据 URL 或解码失败时拒绝加载。
   */
  static async load(sources: readonly FrameSource[], options: FramesOptions = {}): Promise<Frames> {
    const frames = new Frames(sources.length, options)
    const sorted = [...sources].sort((a, b) => byNumber.compare(a.name, b.name))
    frames.images = await Promise.all(
      sorted.map(async ({ name, src }) => {
        if (!/^data:image\/png(?:;[^,]*)?,/i.test(src)) {
          throw new TypeError('请提供嵌入式 PNG 数据 URL：' + name)
        }
        const image = new Image()
        image.src = src
        try {
          await image.decode()
        } catch (cause) {
          throw new Error('无法解码动画帧：' + name, { cause })
        }
        return image
      }),
    )
    return frames
  }

  /**
   * @brief 计算当前帧序号。从 0 开始，负时间停在首帧，非循环动画结束后停在末帧。
   * @param seconds 该实例的播放时间，单位为秒。
   */
  indexAt(seconds: number): number {
    if (!Number.isFinite(seconds)) throw new RangeError('动画时间必须是有限数值')
    // 使用帧边界附近的浮点误差容限，防止 0.29 × 100 被截为 28。
    const frame = Math.max(0, seconds) * this.fps
    const index = Math.floor(frame + frame * Number.EPSILON)
    return this.loop ? index % this.length : Math.min(index, this.length - 1)
  }

  /**
   * @brief 按各帧自己的尺寸定位锚点，用最近邻采样绘制并恢复原有画布状态。
   * @param c 目标画布。
   * @param x 锚点横坐标。
   * @param y 锚点纵坐标。
   * @param seconds 该实例的播放时间，单位为秒。
   * @param scale 显示倍率，默认 1。
   */
  draw(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, scale = 1): void {
    if (!Number.isFinite(scale) || scale <= 0) throw new RangeError('显示倍率必须为正数')
    const image = this.images[this.indexAt(seconds)]
    const w = Math.max(1, Math.round(image.naturalWidth * scale))
    const h = Math.max(1, Math.round(image.naturalHeight * scale))
    const left = Math.round(x - this.anchor.x * w)
    const top = Math.round(y - this.anchor.y * h)
    c.save()
    try {
      c.imageSmoothingEnabled = false
      c.drawImage(image, left, top, w, h)
    } finally {
      c.restore()
    }
  }
}
