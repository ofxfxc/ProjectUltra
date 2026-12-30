/** @file 预演使用战斗的物理和画笔。辅助线单独叠加，不参与碰撞、录像或单页导出。 */
import { drawArena } from '../../../player/index.ts'
import type { Arena, Point } from '../../../engine/index.ts'
import type { Guides, Grip } from './handles.ts'

type Ink = CanvasRenderingContext2D
export function pointer(canvas: HTMLCanvasElement, e: PointerEvent, zoom: number): Point {
  const rect = canvas.getBoundingClientRect()
  return {
    x: 384 + (canvas.width * ((e.clientX - rect.left) / rect.width - 0.5)) / zoom,
    y: 136 + (canvas.height * ((e.clientY - rect.top) / rect.height - 0.5)) / zoom,
  }
}
function path(c: Ink, ps: Point[], close = false) {
  c.beginPath()
  ps.forEach(({ x, y }, i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  if (close) c.closePath()
  c.stroke()
}
function paintGrip(c: Ink, g: Grip, r: number) {
  const { x, y } = g.pos
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  const focus = g.key === 'start' || g.key === 'centre'
  c.fillStyle = '#090812'
  c.strokeStyle = focus ? '#67f8db' : g.key === 'end' ? '#f69ac8' : '#ffdc73'
  c.lineWidth = 0.3
  if (g.key === 'tilt' || focus) {
    c.beginPath()
    c.arc(0, 0, 1, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    if (focus) {
      c.fillStyle = c.strokeStyle
      c.fillRect(-0.7, -0.13, 1.4, 0.26)
      c.fillRect(-0.13, -0.7, 0.26, 1.4)
    }
  } else {
    if (g.key === 'end') c.rotate(Math.PI / 4)
    c.fillRect(-0.9, -0.9, 1.8, 1.8)
    c.strokeRect(-0.9, -0.9, 1.8, 1.8)
  }
  c.restore()
}
function rulers(c: Ink, h: Guides, r: number) {
  c.save()
  c.lineWidth = r * 0.18
  c.strokeStyle = '#7cf8eac2'
  c.setLineDash([r * 0.75, r * 0.42])
  if (h.outline) path(c, h.outline, true)
  for (const ray of h.rays) path(c, ray)
  c.setLineDash([])
  if (h.grips[1]?.key === 'tilt') {
    c.strokeStyle = '#ffda71'
    path(
      c,
      h.grips.slice(0, 2).map((g) => g.pos),
    )
  }
  for (const g of h.grips.slice().reverse()) paintGrip(c, g, r)
  c.restore()
}

function backdrop(c: Ink, w: number, h: number) {
  c.fillStyle = '#080910'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#28283b'
  for (let x = (w / 2) % 24; x < w; x += 24)
    for (let y = (h / 2) % 24; y < h; y += 24) c.fillRect(x, y, 1, 1)
  c.fillStyle = '#343547'
  for (const x of [0, w - 1]) for (let i = -6; i <= 6; i++) c.fillRect(x, h / 2 + 24 * i, x ? -5 : 5, 1)
  for (const y of [0, h - 1])
    for (let i = -15; i <= 15; i++) c.fillRect(w / 2 + 24 * i, y, 1, y ? -5 : 5)
}

/** @brief 绘图以 768 × 320 的可见区中心取景。界面缩小时保持握点在物理像素上可见。 */
export function paint(
  canvas: HTMLCanvasElement,
  arena: Arena,
  zoom: number,
  debug: boolean,
  overlay?: Guides,
) {
  const { width, height } = canvas
  const c = canvas.getContext('2d')!
  c.save()
  c.imageSmoothingEnabled = false
  backdrop(c, width, height)
  c.translate(width / 2, height / 2)
  c.scale(zoom, zoom)
  c.translate(-384, -136)
  drawArena(c, arena, { hitboxes: debug })
  if (overlay) rulers(c, overlay, Math.max(6, (7 * width) / Math.max(canvas.clientWidth, 320)) / zoom)
  c.restore()
}
