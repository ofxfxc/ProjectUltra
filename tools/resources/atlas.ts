/** @file 把现有的像素绘图钩子在固定时间点采样为透明 PNG 和带标签的 JSON。 */
import type { Ink } from '../../src/player/paint.ts'

type Frame = { image: ImageData; duration: number; filename: string }
type Tag = { name: string; from: number; to: number; direction: 'forward'; repeat: number }

function canvas(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return c
}

function equal(a: ImageData, b: ImageData) {
  const x = new Uint32Array(a.data.buffer),
    y = new Uint32Array(b.data.buffer)
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false
  return true
}

/** @brief 帧周围留一像素空隙，发现整帧透明或碰到裁切边时直接拒绝打包。 */
function validate(img: ImageData, label: string) {
  const { data, width, height } = img
  let pixels = 0
  for (let i = 3; i < data.length; i += 4)
    if (data[i]) {
      const n = (i - 3) / 4
      if (n < width || n >= width * (height - 1) || n % width === 0 || n % width === width - 1)
        throw RangeError(label + ' 图像超出预留空间')
      pixels++
    }
  if (!pixels) throw RangeError(label + ' 空帧')
}

/** @brief 所有片段使用统一原点，不在动画每帧重新计算锚点。 */
export class Atlas {
  private readonly c: Ink
  private readonly anchor: { x: number; y: number }
  private readonly tags: Tag[] = []
  private readonly frames: Frame[] = []
  readonly id: string
  /** @brief 需要手工改图时可以固定每行的格数。 */
  columns?: number

  constructor(id: string, width: number, height: number, y = height / 2) {
    this.id = id
    this.c = canvas(width, height).getContext('2d', { willReadFrequently: true })!
    this.c.imageSmoothingEnabled = false
    this.anchor = { x: 0.5, y: y / height }
  }

  /** @brief 依次采样并合并相邻的相同像素，保留各动作的总时长。 */
  clip(
    name: string,
    count: number,
    ms: number,
    draw: (c: Ink, t: number, i: number) => void,
    loop = true,
  ) {
    const { c, frames, tags } = this
    const { width, height } = c.canvas
    const from = frames.length
    for (let i = 0; i < count; i++) {
      c.clearRect(0, 0, width, height)
      c.save()
      c.translate(this.anchor.x * width, this.anchor.y * height)
      draw(c, (i * ms) / 1000, i)
      c.restore()
      const image = c.getImageData(0, 0, width, height)
      const previous = frames.at(-1)
      const filename = this.id + '-' + name + '-' + i
      if (i && previous && equal(previous.image, image)) previous.duration += ms
      else {
        validate(image, filename)
        frames.push({ image, filename, duration: ms })
      }
    }
    tags.push({ name, from, to: frames.length - 1, direction: 'forward', repeat: loop ? 0 : 1 })
  }

  /** @brief 单图集。使用 Aseprite JSON Array 帧字段，meta.anchor 为原始帧比例坐标。 */
  finish() {
    const { width: w, height: h } = this.c.canvas
    const cols = this.columns ?? Math.ceil(Math.sqrt((this.frames.length * h) / w))
    const size = { w: w * cols, h: h * Math.ceil(this.frames.length / cols) }
    const sheet = canvas(size.w, size.h)
    const ctx = sheet.getContext('2d')!
    const frames = this.frames.map(({ image, filename, duration }, i) => {
      const x = (i % cols) * w,
        y = Math.floor(i / cols) * h
      ctx.putImageData(image, x, y)
      return {
        filename,
        frame: { x, y, w, h },
        rotated: false,
        trimmed: false,
        sourceSize: { w, h },
        spriteSourceSize: { x: 0, y: 0, w, h },
        duration,
      }
    })
    const meta = {
      image: this.id + '.png',
      format: 'RGBA8888',
      size,
      scale: '1',
      frameTags: this.tags,
      anchor: this.anchor,
    }
    return { sheet: { frames, meta }, base64: sheet.toDataURL('image/png').split(',')[1] }
  }
}
