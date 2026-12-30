/** @file 取景器的坐标和预演。与运行时一样对透视系数作插值，跟随量单独平滑变化。 */
import {
  easeValue,
  flatView,
  Projection,
  type Rect,
  type Position3,
  type Point,
} from '../../../engine/index.ts'
import { poseFields } from '../../../engine/view/projection.ts'
import { lensPose } from '../../project/lens/shots.ts'
import type { Shot } from '../../project/lens/model.ts'

export const whole = (n: number, [lo, hi]: readonly [number, number]) =>
  Math.max(lo, Math.min(hi, Math.round(n)))
export function previewCamera(a: Shot, b: Shot, t: number, actor: Position3, dest: Position3 = actor) {
  const blend = b.duration ? easeValue(t, b.ease) : 1
  const from = { ...flatView, ...lensPose(a) },
    to = { ...flatView, ...lensPose(b) }
  const current = { ...from }
  for (const k of poseFields) current[k] = from[k] * (1 - blend) + to[k] * blend
  const follow = a.follow / 100 + (b.follow / 100 - a.follow / 100) * blend
  for (const k of ['x', 'y', 'z'] as const) {
    const target = (actor[k] ?? 0) * (1 - blend) + (dest[k] ?? 0) * blend
    current[k] += (target - current[k]) * follow
  }
  return new Projection(current)
}

/** @brief 在原始 24 像素网格选择区域，边缘单击总是包含最后一格。 */
export function drawZone(start: Point, end: Point, grid = 24): Rect {
  const cell = (v: number, n: number) => Math.floor(whole(Math.floor(v), [0, n - 1]) / grid) * grid
  const x1 = cell(start.x, 768),
    x2 = cell(end.x, 768)
  const y1 = cell(start.y, 432),
    y2 = cell(end.y, 432)
  const x = Math.min(x1, x2),
    y = Math.min(y1, y2)
  return {
    x,
    y,
    w: Math.min(768, Math.max(x1, x2) + grid) - x,
    h: Math.min(432, Math.max(y1, y2) + grid) - y,
  }
}

export function zoneLimits({ x, y, w, h }: Rect) {
  return { x: [0, 768 - w], y: [0, 432 - h], w: [1, 768 - x], h: [1, 432 - y] } as const
}

/** @brief 地图和拖杆按实际渲染尺寸换算逻辑坐标，支持缩放后的移动浏览器。 */
export function cursor(c: HTMLCanvasElement, p: MouseEvent) {
  const r = c.getBoundingClientRect()
  return {
    x: ((p.clientX - r.left) * c.width) / r.width,
    y: ((p.clientY - r.top) * c.height) / r.height,
  }
}
