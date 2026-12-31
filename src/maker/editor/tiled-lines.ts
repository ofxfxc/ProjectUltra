/** @file Tiled 只改路线几何。对象按稳定编号匹配，路点按顺序匹配，不接受外部行为、节奏或消息。 */
import type { Point } from '../../engine/index.ts'
import type { District } from '../project/atlas.ts'
import type { Course } from '../project/movement.ts'
import { travelLimits } from '../project/placement.ts'
import { check, field, record, type Row } from './tiled-format.ts'

export const lineFormat = 'ProjectUltra/Paths/1'

/** @brief Tiled 的顶点相对于物件原点。单点路线导出为点，不创建零长度的额外路段。 */
export function lineLayer(paths: readonly Course[], id: number, first: number) {
  return {
    id,
    name: 'paths',
    type: 'objectgroup',
    visible: true,
    x: 0,
    y: 0,
    opacity: 1,
    color: '#48ebc3',
    draworder: 'index',
    objects: paths.map((p, i) => {
      const { x, y } = p.points[0]
      return {
        id: first + i,
        name: p.title || p.id,
        type: 'Route',
        x,
        y,
        width: 0,
        height: 0,
        rotation: 0,
        visible: true,
        properties: [{ name: 'key', type: 'string', value: p.id }],
        ...(p.points.length === 1
          ? { point: true }
          : { polyline: p.points.map((pt) => ({ x: pt.x - x, y: pt.y - y })) }),
      }
    }),
  }
}

function point(r: Row, at: string): Point {
  const { x, y } = r
  check(
    typeof x === 'number' && Number.isFinite(x) && typeof y === 'number' && Number.isFinite(y),
    'paths',
    at,
  )
  return { x, y }
}

/** @brief 只写入坐标。当顶点有增删时拒绝整批，避免把首领登场的标记错绑到下一站。 */
export function readLines(source: Row, layers: Row[], page: District, room: string) {
  const entries = layers.filter((l) => l.name === 'paths')
  const marked = Array.isArray(source.properties) && source.properties.some((p) => p?.name === 'paths')
  // 旧版地图没有路线声明，不影响后来新增的路线。
  if (!marked && !entries.length) return
  const paths = page.paths ?? []
  check(
    marked && field(source, 'paths') === lineFormat && entries.length === 1 && paths.length,
    'paths',
    room,
  )
  const [layer] = entries
  check(
    layer.type === 'objectgroup' &&
      !layer.x &&
      !layer.y &&
      !layer.offsetx &&
      !layer.offsety &&
      Array.isArray(layer.objects) &&
      layer.objects.length === paths.length,
    'paths',
    room,
  )
  const keys = new Map<string, Row>()
  for (const v of layer.objects) {
    const o = record(v)
    const id = field(o, 'key')
    check(
      !keys.has(id) && !o.rotation && !o.gid && !o.template && !o.ellipse && !o.polygon && !o.text,
      'paths',
      room + '/' + id,
    )
    keys.set(id, o)
  }
  const bounds = travelLimits(page.map)
  return paths.map((p) => {
    const o = keys.get(p.id)
    const at = room + '/' + p.id
    check(o, 'paths', at)
    const start = point(o, at)
    const list = o.point === true && o.polyline === undefined ? [{ x: 0, y: 0 }] : !o.point && o.polyline
    check(Array.isArray(list) && list.length === p.points.length, 'paths', at)
    return {
      ...p,
      points: p.points.map((stop, i) => {
        const where = at + ' #' + (i + 1)
        const offset = point(record(list[i]), where)
        const x = Math.round(start.x + offset.x),
          y = Math.round(start.y + offset.y)
        check(
          x >= bounds.x[0] && x <= bounds.x[1] && y >= bounds.y[0] && y <= bounds.y[1],
          'paths',
          where + ' (' + x + ', ' + y + ')',
        )
        return { ...stop, x, y }
      }),
    }
  })
}
