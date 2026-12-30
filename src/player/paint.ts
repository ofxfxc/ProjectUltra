import { fontFace, label } from './typography.ts'

/** @brief 默认画布的 2D 上下文。 */
export type Ink = CanvasRenderingContext2D

/** @brief 在统一的逻辑坐标系绘制文本。 */
export function text(
  c: Ink,
  str: string,
  x: number,
  y: number,
  size = 16,
  color = '#fff',
  align: CanvasTextAlign = 'center',
  maxWidth = 768,
) {
  if (maxWidth < 768) {
    label(c, str, x, y, maxWidth, size, color, undefined, align)
    return
  }
  c.fillStyle = color
  c.font = fontFace(size)
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(str, Math.round(x), Math.round(y), maxWidth)
}

/** @brief 在整像素位置画带边框的窗口。 */
export function frame(
  c: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  edge: string,
  fill: string,
  b = 2,
) {
  c.fillStyle = edge
  c.fillRect(x, y, w, h)
  c.fillStyle = fill
  c.fillRect(x + b, y + b, w - 2 * b, h - 2 * b)
}

/** @brief 以 # 为实心像素的图案。 */
export function stamp(
  c: Ink,
  shape: readonly string[],
  x: number,
  y: number,
  scale: number,
  color: string,
) {
  c.fillStyle = color
  const runs = Number.isInteger(scale)
  for (let j = 0; j < shape.length; j++) {
    const row = shape[j]
    const top = Math.round(y + j * scale)
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== '#') continue
      const start = i
      if (runs) while (row[i + 1] === '#') i++
      c.fillRect(Math.round(x + start * scale), top, (i - start + 1) * scale, scale)
    }
  }
}

/** @brief 绘制逐渐变细的四角星。 */
export function glint(c: Ink, x: number, y: number, radius: number, color: string) {
  x = Math.round(x)
  y = Math.round(y)
  const r = Math.round(radius)
  c.fillStyle = color
  c.fillRect(x - r, y - 1, r * 2, 2)
  c.fillRect(x - 1, y - r, 2, r * 2)
  if (r > 4) c.fillRect(x - 3, y - 3, 6, 6)
  c.fillStyle = '#fff'
  c.fillRect(x - 1, y - 1, 2, 2)
}

/** @brief 用径向渐变叠加局部高光，接受 Canvas 支持的颜色。 */
export function glow(c: Ink, x: number, y: number, radius: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, color)
  g.addColorStop(1, /^#[0-9a-f]{6,8}$/i.test(color) ? color.slice(0, 7) + '00' : 'transparent')
  c.fillStyle = g
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
}

/** @brief 加黑色描边的浮动数值和战斗提示。 */
export function outlined(c: Ink, message: string, x: number, y: number, size: number, color: string) {
  for (const [dx, dy] of [
    [-2, 0],
    [2, 0],
    [0, 2],
    [0, -2],
  ])
    text(c, message, x + dx, y + dy, size, '#060312')
  text(c, message, x, y, size, color)
}

/** @brief 深色双层方格。两层独立平移，保持整像素线条与弹体之间的对比度。 */
export function grid(c: Ink, time: number, height = 270) {
  c.fillStyle = '#000'
  c.fillRect(0, 0, 768, height)
  const pitch = 58
  for (const layer of [0, 1]) {
    const shift = Math.round(time * (layer ? -16 : 9))
    const start = (n: number) => ((n % pitch) + pitch) % pitch
    c.fillStyle = layer ? '#260f39' : '#15091f'
    for (let x = start(shift); x < 768; x += pitch) c.fillRect(x, 0, 2, height)
    for (let y = start(shift + (layer ? 18 : 0)); y < height; y += pitch) c.fillRect(0, y, 768, 2)
  }
}
