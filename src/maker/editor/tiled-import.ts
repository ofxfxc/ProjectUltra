/** @file 一次读入多张 Tiled 地图。逐份核对房间、图层、物件身份和出生点，全部成功才进入历史。 */
import type { Point } from '../../engine/index.ts'
import { district, maxRooms, type Atlas, type District } from '../project/atlas.ts'
import { openFoot } from '../project/ground.ts'
import {
  targets,
  travelLimits,
  readPlacement,
  type Placement,
  type Target,
} from '../project/placement.ts'
import { readPieces } from '../project/pieces.ts'
import { anchors, worldFormat } from './tiled-world.ts'
import { FloorFormatError, fromTiled } from './tiled-floor.ts'

type Row = Record<string, unknown>
type Reason = 'anchors' | 'batch' | 'unknownMap' | 'conflict'
type Focus = { id: string; object?: string; actor?: Target }
export class WorldFormatError extends RangeError {
  readonly key: Reason
  readonly location: string
  readonly focus?: Focus
  constructor(key: Reason, location = '', focus?: Focus) {
    super(key + ' ' + location)
    this.key = key
    this.location = location
    this.focus = focus
  }
}
function check(ok: unknown, key: Reason, at = ''): asserts ok {
  if (!ok) throw new WorldFormatError(key, at)
}
function record(x: unknown): Row {
  check(x && typeof x === 'object' && !Array.isArray(x), 'batch')
  return x as Row
}
function field(o: Row, k: string) {
  check(Array.isArray(o.properties), 'batch')
  const matched = o.properties.filter((p) => p?.name === k)
  check(matched.length === 1 && typeof matched[0].value === 'string', 'batch', k)
  return matched[0].value as string
}
function readMarkers(layer: Row, d: District, id: string) {
  const required = anchors(d)
  const found = new Map<string, Point>()
  check(
    layer.type === 'objectgroup' &&
      !layer.x &&
      !layer.y &&
      !layer.offsetx &&
      !layer.offsety &&
      Array.isArray(layer.objects) &&
      layer.objects.length === required.size,
    'anchors',
    id,
  )
  for (const n of layer.objects) {
    const o = record(n),
      key = field(o, 'key')
    const { x, y } = o
    check(
      required.has(key) &&
        !found.has(key) &&
        o.point === true &&
        !o.gid &&
        !o.template &&
        !o.rotation &&
        typeof x === 'number' &&
        Number.isFinite(x) &&
        typeof y === 'number' &&
        Number.isFinite(y),
      'anchors',
      id + '/' + key,
    )
    found.set(key, { x: Math.round(x), y: Math.round(y) })
  }
  return found
}

/** @brief 在校验失败时定位到原图，不在草稿里写入任何临时坐标。 */
function conflict(id: string, page: District, map: Placement, reason: string): Focus {
  const match = /^pieces\.(\d+)\./.exec(reason)
  const object = match ? page.pieces?.[Number(match[1])]?.id : undefined
  let actor: Target | undefined
  if (!object) {
    const range = travelLimits(map)
    actor = targets.find((k) =>
      (['x', 'y'] as const).some((n) => map[k][n] < range[n][0] || map[k][n] > range[n][1]),
    )
    if (!actor)
      actor =
        reason === 'ground.position' && map.ground && openFoot(map.ground, map.spawn) ? 'post' : 'spawn'
  }
  return object ? { id, object } : { id, actor }
}
type Change = { id: string; map: District['map']; points: Map<string, Point> }
/** @brief 只读校验；不读取文件引用，不创建新房间，也不允许输入修改剧情内容。 */
export async function checkMaps(d: Atlas, inputs: readonly unknown[]) {
  check(inputs.length > 0 && inputs.length <= maxRooms, 'batch')
  const roster = new Set<string>(),
    edits: Change[] = []
  for (const input of inputs) {
    const source = record(input)
    check(field(source, 'world') === worldFormat, 'batch')
    const id = field(source, 'room')
    check(!roster.has(id), 'batch', id)
    roster.add(id)
    const page = district(d, id)
    check(page?.map.ground, 'unknownMap', id)
    check(Array.isArray(source.layers) && source.layers.length < 24, 'batch', id)
    const layers = source.layers.map(record)
    const markers = layers.filter((l) => l.name === 'anchors')
    check(markers.length === 1, 'anchors', id)
    const points = readMarkers(markers[0], page, id)
    const ground = await fromTiled({ ...source, layers: layers.filter((l) => l !== markers[0]) }).catch(
      (e) => {
        if (e instanceof FloorFormatError)
          throw new FloorFormatError(e.key, [id, e.location].filter(Boolean).join(' · '))
        throw e
      },
    )
    const next = { ...page.map, ground }
    for (const key of targets) if (points.has(key)) next[key] = points.get(key)!
    try {
      const map = readPlacement(next)
      readPieces(
        (page.pieces ?? []).map((p) => ({ ...p, ...points.get(p.id) })),
        map,
      )
      edits.push({ id, map, points })
    } catch (e) {
      const reason = e instanceof Error ? e.message : ''
      const at = conflict(id, page, next, reason)
      const key = at.object ?? at.actor!
      const pos = points.get(key)
      const note = [id, key, pos && '(' + pos.x + ', ' + pos.y + ')', reason]
      throw new WorldFormatError('conflict', note.filter(Boolean).join(' · '), at)
    }
  }
  return edits
}

/** @brief 只写地面与绝对坐标。即使 Tiled 改了对象名，原作对白、连线、天气与画稿也完整保留。 */
export function applyMaps(d: Atlas, edits: readonly Change[]) {
  for (const { id, map, points } of edits) {
    const page = district(d, id)!
    page.map = map
    for (const p of page.pieces ?? []) {
      const at = points.get(p.id)
      if (at) Object.assign(p, at)
    }
  }
}
