/** @file 导出 Tiled 的 .world 总览和独立 TMJ。浏览器由画布生成一份共享的 garden.png。 */
import type { Point } from '../../engine/index.ts'
import { districts, nameOfRoom, type District, type Atlas } from '../project/atlas.ts'
import { cols, rows } from '../project/ground.ts'
import { gardenSize } from '../../kit/index.ts'
import type { Draft } from '../project/draft.ts'
import { lineFormat, lineLayer } from './tiled-lines.ts'
import { toTiled } from './tiled-floor.ts'

const width = cols * gardenSize,
  height = rows * gardenSize
const ways = { right: [1, 0], down: [0, 1], left: [-1, 0], up: [0, -1] } as const
type Step = { id: string; dx: number; dy: number }
export const worldFormat = 'ProjectUltra/World/1'
export const atlasPages = (d: Atlas) => districts(d).filter(([, p]) => p.map.ground)

/** @brief 按门的连接顺序广度优先摆放。遇到占用就沿当前方向延伸，孤立地图另起一行。 */
export function tiledWorld(d: Atlas) {
  const pages = atlasPages(d)
  const graph = new Map<string, Step[]>(pages.map(([id]) => [id, []]))
  for (const [id, page] of pages)
    for (const p of page.pieces ?? []) {
      const door = p.act === 'door' ? p.route : undefined
      if (!door || door.to === id || !graph.has(door.to)) continue
      const [dx, dy] = ways[door.facing]
      graph.get(id)!.push({ id: door.to, dx, dy })
      graph.get(door.to)!.push({ id, dx: -dx, dy: -dy })
    }
  const placed = new Map<string, Point>(),
    used = new Set<string>()
  let bottom = -1
  function put(id: string, x: number, y: number) {
    used.add(x + '/' + y)
    placed.set(id, { x, y })
    bottom = Math.max(bottom, y)
  }
  for (const [root] of pages) {
    if (placed.has(root)) continue
    put(root, 0, bottom + 1)
    const queue = [root]
    for (const id of queue) {
      const at = placed.get(id)!
      for (const { id: to, dx, dy } of graph.get(id)!) {
        if (placed.has(to)) continue
        let x = at.x + dx,
          y = at.y + dy
        while (used.has(x + '/' + y)) {
          x += dx
          y += dy
        }
        put(to, x, y)
        queue.push(to)
      }
    }
  }
  return {
    type: 'world',
    maps: pages.map(([id]) => {
      const at = placed.get(id)!
      return { fileName: id + '.tmj', x: at.x * width, y: at.y * height, width, height }
    }),
  }
}

/** @brief 只有在房间里有绝对坐标的对象才写入 anchors 层。携带物继续跟随宿主。 */
export function anchors(page: District) {
  const { map, pieces } = page
  const list = new Map<string, Point>([['spawn', map.spawn]])
  if (map.guide !== false) list.set('post', map.post)
  if (map.behavior !== 'absent') {
    list.set('rover', map.rover)
    list.set('turn', map.turn)
  }
  for (const p of pieces ?? []) if (!p.pin) list.set(p.id, p)
  return list
}

const text = (name: string, value: string) => ({ name, type: 'string', value })

/** @brief 每个点携带不可见的身份字段。Tiled 的对象编号与显示名称可修改。 */
export function toWorldMap(d: Draft, id: string, page: District) {
  if (!page.map.ground) throw RangeError('map.ground')
  const base = toTiled(page.map.ground)
  const objects = Array.from(anchors(page), ([key, { x, y }], i) => {
    const obj = page.pieces?.find((p) => p.id === key)
    const label = obj?.label?.[d.locale] || obj?.act || key
    return {
      id: base.nextobjectid + i,
      name: label,
      point: true,
      x,
      y,
      width: 0,
      height: 0,
      rotation: 0,
      visible: true,
      properties: [text('key', key)],
    }
  })
  const pins = {
    id: base.nextlayerid,
    name: 'anchors',
    type: 'objectgroup',
    visible: true,
    x: 0,
    y: 0,
    opacity: 1,
    color: '#ffd058',
    draworder: 'topdown',
    objects,
  }
  const next = base.nextobjectid + objects.length
  const lines = page.paths?.length ? [lineLayer(page.paths, pins.id + 1, next)] : []
  return {
    ...base,
    nextlayerid: pins.id + 1 + lines.length,
    nextobjectid: next + (page.paths?.length ?? 0),
    properties: [
      ...base.properties,
      text('world', worldFormat),
      text('room', id),
      text('title', nameOfRoom(d, id)),
      ...(lines.length ? [text('paths', lineFormat)] : []),
    ],
    layers: [...base.layers, pins, ...lines],
  }
}
