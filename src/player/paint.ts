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
  c.font = size + 'px "UltraPixel","Courier New","Noto Sans CJK SC","Microsoft YaHei",monospace'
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
  g.addColorStop(1, /^#[0-9a-f]{6}$/i.test(color) ? color + '00' : 'transparent')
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

interface ArenaTrace {
  trail: { x: number; y: number; time: number }[]
  lastTP: number
  graze: number
}
const traces = new WeakMap<Arena, ArenaTrace>()

/** @brief 渲染战斗框、灵魂轨迹、弹幕和倒计时。轨迹随模拟时钟推进，暂停时保持静止。 */
export function drawArena(c: Ink, a: Arena) {
  const { left, right, top, bottom } = a.box
  const w = right - left,
    h = bottom - top
  const trace = traces.get(a) ?? { trail: [], lastTP: 0, graze: -1 }
  if (!traces.has(a)) traces.set(a, trace)
  if (a.tp > trace.lastTP) trace.graze = a.time
  trace.lastTP = a.tp
  if (a.time - (trace.trail.at(-1)?.time ?? -1) >= 0.02) {
    trace.trail.push({ x: a.x, y: a.y, time: a.time })
    if (trace.trail.length > 6) trace.trail.shift()
  }
  const pulse = a.time - trace.graze
  const bright = pulse < 0.16 ? '#ffca58' : '#77ffa8'
  const edge = a.time < 0.15 ? '#ffffff' : bright
  frame(c, left - 8, top - 8, w + 16, h + 16, '#1a1034', '#020206', 3)
  frame(c, left - 5, top - 5, w + 10, h + 10, edge, '#020206', 4)
  c.fillStyle = '#302947'
  c.fillRect(left - 4, bottom + 10, w + 8, 4)
  c.fillStyle = bright
  c.fillRect(left - 4, bottom + 10, Math.round((w + 8) * a.remaining), 4)
  c.save()
  c.beginPath()
  c.rect(left, top, w, h)
  c.clip()
  for (const b of a.bullets) {
    const color = b.kind === 'gold' ? '#ffbb43' : b.kind === 'ice' ? '#62dfff' : '#f1ebff'
    const s = Math.max(1, Math.round((b.radius * 2) / 5))
    const x = b.x - 2.5 * s,
      y = b.y - 2.5 * s
    stamp(c, shard, x - b.dx * 0.08, y - b.dy * 0.08, s, color + '28')
    stamp(c, shard, x - b.dx * 0.045, y - b.dy * 0.045, s, color + '55')
    stamp(c, shard, x, y, s, color)
    stamp(c, shard, b.x - 2, b.y - 2, 1, b.grazed ? '#ff803d' : '#fff')
  }
  const color = a.mode === 'gravity' ? '#4b8bff' : '#ff233f'
  for (const point of trace.trail) {
    c.globalAlpha = Math.max(0, 0.4 - (a.time - point.time) * 2)
    stamp(c, soul, point.x - 7, point.y - 6, 2, color)
  }
  if (pulse < 0.36) {
    c.globalAlpha = 1 - pulse / 0.36
    for (let i = 0; i < 10; i++) {
      const r = 11 + pulse * 42,
        angle = i * 0.628 + pulse * 3
      glint(c, a.x + Math.cos(angle) * r, a.y + Math.sin(angle) * r, i % 2 ? 2 : 4, '#ffcd59')
    }
  }
  c.globalAlpha = 0.38
  glow(c, a.x, a.y, 18, color)
  c.globalAlpha = Math.floor(a.shield * 12) % 2 ? 0.42 : 1
  stamp(c, soul, a.x - 7, a.y - 6, 2, color)
  c.fillStyle = '#ffe7ee'
  c.fillRect(Math.round(a.x) - 5, Math.round(a.y) - 4, 3, 2)
  c.restore()
}

/** @brief 双层滚动菱形网格、透视地面与晶体微粒。 */
export function grid(c: Ink, time: number, height = 270) {
  c.save()
  const horizon = Math.round(height * 0.61)
  const g = c.createLinearGradient(0, 0, 0, height)
  g.addColorStop(0, '#030109')
  g.addColorStop(0.43, '#100722')
  g.addColorStop(0.61, '#32104e')
  g.addColorStop(0.62, '#1c0a31')
  g.addColorStop(1, '#06030f')
  c.fillStyle = g
  c.fillRect(0, 0, 768, height)
  c.beginPath()
  c.rect(0, 0, 768, height)
  c.clip()
  c.globalAlpha = 0.22
  glow(c, 180, horizon, 184, '#2f4fd9')
  glow(c, 570, horizon, 209, '#bd168f')
  c.globalAlpha = 1
  for (const dir of [-1, 1]) {
    for (let band = 0; band < 2; band++) {
      const pitch = band ? 90 : 45
      const offset = Math.round((time * (band ? 7 : -4)) % pitch)
      c.strokeStyle = band ? '#5d328388' : '#2f204b88'
      c.lineWidth = band ? 1.6 : 1
      c.beginPath()
      for (let x = -3 * horizon + offset; x < 768 + 3 * horizon; x += pitch) {
        c.moveTo(x, 0)
        c.lineTo(x + dir * horizon * 1.5, horizon)
      }
      c.stroke()
    }
  }
  c.strokeStyle = '#68378a99'
  c.lineWidth = 1.35
  c.beginPath()
  for (let i = -20; i <= 20; i++) {
    c.moveTo(384 + i * 22, horizon)
    c.lineTo(384 + i * 116, height)
  }
  c.stroke()
  c.fillStyle = '#5b317c'
  for (let i = 0; i < 9; i++) {
    const f = ((i + time * 0.46) % 9) / 9
    c.fillRect(0, Math.round(horizon + (height - horizon) * f * f), 768, 1)
  }
  const mist = c.createLinearGradient(0, horizon - 18, 0, horizon + 9)
  mist.addColorStop(0, '#a130cd00')
  mist.addColorStop(0.65, '#b537e94a')
  mist.addColorStop(1, '#a130cd00')
  c.fillStyle = mist
  c.fillRect(0, horizon - 18, 768, 27)
  c.fillStyle = '#a154d5'
  c.fillRect(0, horizon, 768, 2)
  for (let i = 0; i < 86; i++) {
    const x = ((i * 477 + 39) % 768) + Math.round(5 * Math.sin(time + i))
    const y = Math.floor(((i * i * 13 + i * 71 + 9 - time * (4 + (i % 5))) % height) + height) % height
    const color = i % 4 ? '#c598ff' : '#79eafa'
    c.globalAlpha = 0.52 + 0.28 * Math.sin(time * 2 + i)
    if (i % 11 === 0) {
      const r = 3 + (i % 4)
      c.fillStyle = '#9d5ffe'
      c.beginPath()
      c.moveTo(x + r, y - 2 * r)
      c.lineTo(x + r, y + r)
      c.lineTo(x - r, y + 2 * r)
      c.closePath()
      c.fill()
    } else if (i % 7 === 0) glint(c, x, y, Math.round(3 + 2 * Math.sin(i + time * 3)), color)
    else {
      c.fillStyle = color
      c.fillRect(x, y, 2, 2)
    }
  }
  c.restore()
}
