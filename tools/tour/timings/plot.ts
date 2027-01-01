/** @file 以每列最大值绘制时间轴。选中的帧仍由原始滑块按帧定位。 */
import { peaks } from './inspect.ts'
import { budget, type Summary } from './stats.ts'

/** @brief 缩放时重算分桶，逐帧移动只重绘可见列。 */
export function plot(
  canvas: HTMLCanvasElement,
  costs: number[],
  summary: Summary,
  seek: (frame: number) => void,
) {
  const ctx = canvas.getContext('2d')!
  let width = 0,
    height = 0,
    points: ReturnType<typeof peaks> = [],
    frame = 1
  // 平方根轴能留住短回调与极端峰值。刻度直接以毫秒标出。
  const top = Math.ceil(Math.max(25000, summary.maxUs) / 5000) * 5000
  const y = (value: number) => height - 1 - (height - 14) * Math.sqrt(value / top)
  function render() {
    ctx.fillStyle = '#eeede6'
    ctx.fillRect(0, 0, width, height)
    const gap = width / points.length
    points.forEach(({ cost }, i) => {
      ctx.fillStyle = cost > budget ? '#c54c32' : '#267e77'
      ctx.fillRect(i * gap, y(cost), Math.max(1, gap - 0.7), height - y(cost))
    })
    ctx.font = '11px monospace'
    for (const value of [top, budget, 4000]) {
      if (value === 4000 && y(value) - y(budget) < 16) continue
      const pos = Math.round(y(value))
      ctx.fillStyle = '#211e3180'
      ctx.fillRect(0, pos, width, 1)
      const title = (value === budget ? '16⅔' : String(value / 1000)) + ' ms'
      const length = ctx.measureText(title).width + 6
      ctx.fillStyle = '#fbf9f4ec'
      ctx.fillRect(0, pos - 14, length, 14)
      ctx.fillStyle = '#211e31'
      ctx.fillText(title, 3, pos - 3)
    }
    const x = width * ((frame - 0.5) / costs.length)
    const pos = y(costs[frame - 1])
    ctx.fillStyle = '#211e31'
    ctx.fillRect(Math.min(width - 2, Math.max(0, x - 1)), 0, 2, height)
    ctx.beginPath()
    ctx.arc(x, pos, 4, 0, 2 * Math.PI)
    ctx.fill()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3)
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    points = peaks(costs, width / 3)
    render()
  }
  canvas.onclick = (e) => {
    const point =
      points[Math.min(points.length - 1, Math.max(0, Math.floor((points.length * e.offsetX) / width)))]
    if (point) seek(point.frame)
  }
  resize()
  new ResizeObserver(resize).observe(canvas)
  return (n: number) => {
    frame = n
    if (points.length) render()
  }
}
