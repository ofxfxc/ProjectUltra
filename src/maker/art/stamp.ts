/** @file 离线帧画板。生成像素样例时不依赖浏览器画布的缩放、抗锯齿与透明色转换。 */
import type { Raster } from '../../author/index.ts'

type Transform = { x: number; y: number; facing: number }
/** @brief 仅接受整数平移与水平镜像。每帧有独立边界，复制时可以补外轮廓。 */
export class Stamp {
  readonly size: number
  private readonly image: Uint32Array
  private readonly stack: Transform[] = []
  private position: Transform = { x: 0, y: 0, facing: 1 }
  private readonly colors = new Map<string, number>()
  private color = 0
  constructor(size: number) {
    this.size = size
    this.image = new Uint32Array(size * size)
  }
  set fillStyle(color: string | CanvasGradient | CanvasPattern) {
    if (typeof color !== 'string') throw TypeError('stamp.color')
    let n = this.colors.get(color)
    if (n === undefined) {
      if (!/^#[a-f\d]{6}$/i.test(color)) throw TypeError('stamp.color')
      this.colors.set(color, (n = 0x1000000 + parseInt(color.slice(1), 16)))
    }
    this.color = n
  }
  save() {
    this.stack.push({ ...this.position })
  }
  restore() {
    const at = this.stack.pop()
    if (!at) throw Error('stamp.restore')
    this.position = at
  }
  translate(x: number, y: number) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw RangeError('stamp.translate')
    this.position.x += x * this.position.facing
    this.position.y += y
  }
  scale(facing: number, vertical: number) {
    if (Math.abs(facing) !== 1 || vertical !== 1) throw RangeError('stamp.scale')
    this.position.facing *= facing
  }
  fillRect(x: number, y: number, w: number, h: number) {
    this.write(x, y, w, h, this.color)
  }
  /** @brief 挖空局部区域，保留画笔颜色，遵循与填充相同的平移、翻转和越界检查。 */
  clearRect(x: number, y: number, w: number, h: number) {
    this.write(x, y, w, h, 0)
  }
  private write(x: number, y: number, w: number, h: number, color: number) {
    const at = this.position
    const a = at.x + (at.facing > 0 ? x : -x - w),
      b = at.y + y
    if (a < 0 || b < 0 || a + w > this.size || b + h > this.size)
      throw RangeError('stamp.bounds ' + [a, b, w, h])
    for (let j = 0; j < h; j++) {
      const i = (b + j) * this.size + a
      if (w === 1) this.image[i] = color
      else this.image.fill(color, i, i + w)
    }
  }

  /** @brief 写入图集的指定区域，清空帧缓冲。色彩按 RGBA 字节写入，与主机字节序无关。 */
  print(target: Raster, left: number, top: number, rim = false, rows = this.size) {
    if (
      this.stack.length ||
      left < 0 ||
      top < 0 ||
      left + this.size > target.width ||
      !Number.isSafeInteger(rows) ||
      rows < 1 ||
      rows > this.size ||
      top + rows > target.height
    )
      throw Error('stamp.frame')
    const data = target.data
    const s = this.size,
      src = this.image
    const skip = s - rows
    for (let y = skip; y < s; y++)
      for (let x = 0; x < s; x++) {
        const i = y * s + x
        let n = src[i]
        if (!n && rim) {
          if (src[i + s] || (x + 1 < s && src[i + 1])) n = 0x6576ac
          else if (src[i - s] || (x && src[i - 1])) n = 0x353452
        }
        if (!n) continue
        const j = ((top + y - skip) * target.width + left + x) * 4
        data[j] = (n >>> 16) & 255
        data[j + 1] = (n >>> 8) & 255
        data[j + 2] = n & 255
        data[j + 3] = 255
      }
    src.fill(0)
  }
}
