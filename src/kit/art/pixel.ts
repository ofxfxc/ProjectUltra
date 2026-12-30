/** @file 像素画的整数坐标绘图工具。 */

/** @brief 创建独立的确定性随机序列，避免每帧重绘时纹理抖动。 */
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

/** @internal 可绘制到浏览器画布或离线整数图集。 */
export class Pen<C extends Pick<CanvasRenderingContext2D, 'fillStyle' | 'fillRect'>> {
  readonly c: C
  constructor(c: C) {
    this.c = c
  }

  /** @brief 绘制像素矩形，位置与宽高均就近取整。 */
  rect(x: number, y: number, w: number, h: number, color: string | CanvasGradient) {
    this.c.fillStyle = color
    this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  /** @brief 用水平扫描线填充椭圆。 */
  oval(x: number, y: number, a: number, b: number, color: string | CanvasGradient) {
    const c = this.c
    c.fillStyle = color
    for (let i = -b; i <= b; i++) {
      const dx = Math.floor(a * Math.sqrt(1 - (i / (b + 0.4)) ** 2))
      c.fillRect(Math.round(x - dx), Math.round(y + i), 1 + dx * 2, 1)
    }
  }

  /** @brief 绘制单像素线段。 */
  line(x: number, y: number, ex: number, ey: number, color: string) {
    const n = Math.ceil(Math.max(Math.abs(ex - x), Math.abs(ey - y))) || 1
    const c = this.c
    c.fillStyle = color
    for (let i = 0; i <= n; i++)
      c.fillRect(Math.round(x + ((ex - x) * i) / n), Math.round(y + ((ey - y) * i) / n), 1, 1)
  }

  /** @brief 绘制十字星。 */
  star(x: number, y: number, r: number, color: string) {
    this.rect(x - r, y, r * 2 + 1, 1, color)
    this.rect(x, y - r, 1, 2 * r + 1, color)
    if (r > 2) this.rect(x - 1, y - 1, 3, 3, color)
    this.rect(x, y, 1, 1, '#fffdea')
  }
}

/** @brief 在 384 × 216 的网格中绘制背景，每格对应两个逻辑像素。 */
export class Pixel extends Pen<CanvasRenderingContext2D> {
  /** @brief 绘制柔光，传入六位十六进制色值。 */
  glow(x: number, y: number, r: number, color: string, alpha: number) {
    const g = this.c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    this.c.save()
    this.c.globalAlpha *= alpha
    this.c.globalCompositeOperation = 'lighter'
    this.rect(x - r, y - r, r * 2, r * 2, g)
    this.c.restore()
  }
}

/** @brief 预绘静态层，运行时只合成缓存与动画。 */
export function layer(draw: (p: Pixel) => void, width = 768, height = 432) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.scale(2, 2)
  draw(new Pixel(c))
  return canvas
}

type Vertex = [number, number]
/** @brief 用扫描线填充整数像素多边形，顶点按边界顺序给出，末点自动连回起点。 */
export function facet(p: Pick<Pixel, 'rect'>, color: string, ...v: Vertex[]) {
  if (
    v.length < 3 ||
    v.some(([x, y]) => !Number.isSafeInteger(Math.round(x)) || !Number.isSafeInteger(Math.round(y)))
  )
    throw new RangeError('多边形至少需要三个有效顶点')
  const rows = v.map((t) => t[1])
  for (let y = Math.ceil(Math.min(...rows)); y <= Math.max(...rows); y++) {
    const cuts: number[] = []
    v.forEach(([x1, y1], i) => {
      const [x2, y2] = v[(i + 1) % v.length]
      if ((y1 <= y && y2 > y) || (y1 > y && y2 <= y)) cuts.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1))
    })
    cuts.sort((a, b) => a - b)
    for (let i = 0; i + 1 < cuts.length; i += 2)
      p.rect(Math.round(cuts[i]), y, Math.round(cuts[i + 1]) - Math.round(cuts[i]) + 1, 1, color)
  }
}
