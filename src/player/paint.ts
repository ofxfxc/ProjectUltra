import type { Arena } from '../engine/index.ts'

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
  c.fillStyle = color
  c.font = 'bold ' + size + 'px "Courier New","Noto Sans CJK SC","Microsoft YaHei",monospace'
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
export function stamp(c: Ink, shape: string[], x: number, y: number, scale: number, color: string) {
  c.fillStyle = color
  shape.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (row[i] === '#') c.fillRect(Math.round(x + i * scale), Math.round(y + j * scale), scale, scale)
  })
}

const soul = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']
const shard = ['..#..', '.###.', '#####', '.###.', '..#..']

/** @brief 渲染战斗框、灵魂、弹幕和倒计时。 */
export function drawArena(c: Ink, a: Arena) {
  const { left, right, top, bottom } = a.box
  const w = right - left,
    h = bottom - top
  frame(c, left - 5, top - 5, w + 10, h + 10, '#54ff8c', '#020206', 5)
  c.fillStyle = '#50fc84'
  c.fillRect(left - 5, bottom + 10, Math.round((w + 10) * a.remaining), 3)
  c.save()
  c.beginPath()
  c.rect(left, top, w, h)
  c.clip()
  for (const b of a.bullets) {
    const color = b.kind === 'gold' ? '#ffbb43' : b.kind === 'ice' ? '#62dfff' : '#fff'
    const s = Math.max(1, Math.round((b.radius * 2) / 5))
    stamp(c, shard, b.x - 2.5 * s - b.dx * 0.045, b.y - 2.5 * s - b.dy * 0.045, s, color + '55')
    stamp(c, shard, b.x - 2.5 * s, b.y - 2.5 * s, s, color)
    if (b.grazed) stamp(c, shard, b.x - 2, b.y - 2, 1, '#ff803d')
  }
  if (Math.floor(a.shield * 12) % 2) c.globalAlpha = 0.42
  stamp(c, soul, a.x - 7, a.y - 6, 2, a.mode === 'gravity' ? '#457bff' : '#ff2036')
  c.restore()
}

/** @brief 像素战斗舞台，背景网格和地面分别滚动。 */
export function grid(c: Ink, time: number, height = 270) {
  const g = c.createLinearGradient(0, 0, 0, height)
  g.addColorStop(0, '#03020a')
  g.addColorStop(0.59, '#100923')
  g.addColorStop(0.6, '#1a0c32')
  g.addColorStop(1, '#06030f')
  c.fillStyle = g
  c.fillRect(0, 0, 768, height)
  const horizon = Math.floor(height * 0.6)
  for (let k = 0; k < 2; k++) {
    const space = k ? 72 : 36
    const offset = Math.round((k ? time * 6 : -time * 3) % space) - space
    c.fillStyle = k ? '#29163f' : '#160d28'
    for (let x = offset; x < 768; x += space) c.fillRect(x, 0, 1, horizon)
    for (let y = offset; y < horizon; y += space) c.fillRect(0, y, 768, 1)
  }
  c.save()
  c.beginPath()
  c.rect(0, horizon, 768, height - horizon)
  c.clip()
  c.strokeStyle = '#462463'
  c.lineWidth = 1.3
  c.beginPath()
  for (let i = -18; i <= 18; i++) {
    c.moveTo(384 + i * 22, horizon)
    c.lineTo(384 + i * 108, height)
  }
  c.stroke()
  c.fillStyle = '#462463'
  for (let i = 0; i < 10; i++) {
    const f = ((i + time * 0.44) % 10) / 10
    c.fillRect(0, Math.round(horizon + (height - horizon) * f * f), 768, 1)
  }
  c.restore()
  c.fillStyle = '#753891'
  c.fillRect(0, horizon, 768, 2)
  for (let i = 0; i < 68; i++) {
    const x = (i * 477 + 39) % 768,
      y =
        Math.floor(((i * i * 13 + i * 71 + 9 + height - time * (3 + (i % 4))) % height) + height) %
        height
    c.fillStyle = i % 3 ? '#a279db88' : '#5ccfff88'
    c.fillRect(x, y, 2, 2)
    if (Math.sin(i * 9 + time * 2) > 0.85) {
      c.fillRect(x - 2, y, 6, 2)
      c.fillRect(x, y - 2, 2, 6)
    }
  }
}
