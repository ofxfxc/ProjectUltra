/** @file 画布的拖动坐标。抓取时冻结参考系，拖动后的重算不会把握点推向新的瞄准目标。 */
import { Board, regularOutline, type Point, type Arena } from '../../../engine/index.ts'
import { origin, direction, radians, type Impact } from '../../project/chart/aim.ts'
import { fireKeys, frameKeys, type Cue, type Fire, type Frame } from '../../project/chart/model.ts'
import { bound, type Bounds } from './ui.ts'

export interface Grip {
  key: 'start' | 'tilt' | 'end' | 'centre' | 'size'
  pos: Point
  write: (c: Cue, p: Point, snap: boolean) => void
}
export interface Guides {
  grips: Grip[]
  rays: Point[][]
  outline?: Point[]
}
const fit = (v: number, range: Bounds, q: number = 1) => bound(Math.round(v / q) * q, ...range)
const plus = (p: Point, a: number, r: number) => ({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r })

/** @brief 框选使用目标轮廓和目标旋转。允许在渐变中提前修改终点。 */
function frameHandles(f: Frame): Guides {
  const mid = { x: f.cx, y: f.cy }
  const left = f.cx - f.w / 2,
    top = f.cy - f.h / 2
  const box = { left, top, right: left + f.w, bottom: top + f.h }
  const board = new Board(box, 4, f.rotation * radians)
  const vertices = f.sides
    ? regularOutline(f.sides)
    : [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 },
      ]
  const corner = board.screen({ x: box.right, y: box.bottom })
  return {
    outline: vertices.map(({ x, y }) => board.screen({ x: left + x * f.w, y: top + y * f.h })),
    rays: f.sides ? [[mid, corner]] : [],
    grips: [
      {
        key: 'centre',
        pos: mid,
        write(c, p, snap) {
          if (c.kind !== 'frame') return
          c.cx = fit(p.x, frameKeys.cx, snap ? 8 : 1)
          c.cy = fit(p.y, frameKeys.cy, snap ? 8 : 1)
        },
      },
      {
        key: 'size',
        pos: corner,
        write(c, p, snap) {
          if (c.kind !== 'frame') return
          const at = board.local(p)
          c.w = fit((at.x - f.cx) * 2, frameKeys.w, snap ? 8 : 1)
          c.h = fit((at.y - f.cy) * 2, frameKeys.h, snap ? 8 : 1)
        },
      },
    ],
  }
}

function fireHandles(f: Fire, a: Arena, impact?: Impact): Guides {
  const { rotation, ...box } = a.board.current
  const base = new Board(box, a.radius, rotation)
  const { x, y } = a.soul
  const soul = { x, y }
  const start = origin(f, 0, box, soul, impact)
  const anchor = origin({ ...f, x: 50, y: 50 }, 0, box, soul, impact)
  const first = base.screen(start)
  const angleHandle = base.screen(plus(start, start.angle, 58))
  const position = (p: Point, step: number) => {
    const loc = base.local(p)
    return {
      x: fit(50 + (100 * (loc.x - anchor.x)) / (box.right - box.left), fireKeys.x, step),
      y: fit(50 + (100 * (loc.y - anchor.y)) / (box.bottom - box.top), fireKeys.y, step),
    }
  }
  const grips: Grip[] = [
    {
      key: 'start',
      pos: first,
      write(c, p, snap) {
        if (c.kind === 'fire') Object.assign(c, position(p, snap ? 5 : 1))
      },
    },
    {
      key: 'tilt',
      pos: angleHandle,
      write(c, p, snap) {
        if (c.kind !== 'fire') return
        const loc = base.local(p)
        const angle = Math.atan2(loc.y - start.y, loc.x - start.x)
        const value = (angle - start.angle) / radians + f.angle
        const signed = (((value % 360) + 540) % 360) - 180
        c.angle = fit(signed, fireKeys.angle, snap ? 15 : 1)
      },
    },
  ]
  const rays: Point[][] = []
  const stride = Math.max(1, Math.ceil(f.count / 32))
  for (let i = 0; i < f.count; i += stride) {
    rays.push([first, base.screen(plus(start, direction(f, start, i), 43))])
  }
  if (f.end && f.repeat > 1) {
    const last = base.screen(origin(f, f.repeat - 1, box, soul, impact))
    grips.push({
      key: 'end',
      pos: last,
      write(c, p, snap) {
        if (c.kind === 'fire') c.end = position(p, snap ? 5 : 1)
      },
    })
    rays.push([first, last])
  }
  return { grips, rays }
}

export function guides(c: Cue | undefined, a: Arena, impact?: Impact): Guides {
  if (c?.kind === 'frame') return frameHandles(c)
  if (c?.kind === 'fire') return fireHandles(c, a, impact)
  return { grips: [], rays: [] }
}
export function nearest(points: Grip[], p: Point, r: number) {
  let selected: Grip | undefined
  for (const grip of points) {
    const d = Math.hypot(p.x - grip.pos.x, p.y - grip.pos.y)
    if (d < r) {
      r = d
      selected = grip
    }
  }
  return selected
}
