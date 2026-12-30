/** @file 小型连通地图。首张地图保留旧版位置，其余地图与它共用同一套结构和校验。 */
import { readPaths, type Course } from './movement.ts'
import type { RoomRule } from './logic/model.ts'
import { readRules } from './logic/read.ts'
import { readLens } from './lens/read.ts'
import type { LensPlan } from './lens/model.ts'
import type { Draft, Locale } from './draft.ts'
import { readClimate, type Climate } from './climate.ts'
import { pinChecks } from './pin.ts'
import { maxSpeech, speechBytes } from './speech.ts'
import { homeId } from './route.ts'
import { readPieces, type Piece } from './pieces.ts'
import { originalMap, readPlacement, type Placement } from './placement.ts'
import { object, translated, valid, type Translation } from './schema.ts'

/** @brief 创作页的历史和离线存储预算。编程接口的房间数不受本值限制。 */
export const maxRooms = 16
export const roomTitleLimit = 36

export interface District {
  /** @brief 仅用于界面、过场和存档。改名不影响已有连接和剧情进度。 */
  place?: Translation
  map: Placement
  climate?: Climate[]
  lens?: LensPlan
  logic?: RoomRule[]
  pieces?: Piece[]
  paths?: Course[]
}
export interface Annex extends District {
  id: string
}
export interface Atlas extends District {
  rooms?: Annex[]
}

/** @brief 返回原数据的可写视图。入口场景使用固定内部编号，保留旧存档的房间名。 */
export function districts(d: Atlas): [string, District][] {
  return [[homeId, d], ...(d.rooms ?? []).map((v): [string, District] => [v.id, v])]
}
export function district(d: Atlas, id: string): District | undefined {
  return id === homeId ? d : d.rooms?.find((r) => r.id === id)
}
export function scenery(d: Atlas): Piece[] {
  return districts(d).flatMap(([, page]) => page.pieces ?? [])
}
export function nameOfRoom(d: Draft, id: string, locale: Locale = d.locale) {
  const page = district(d, id)
  return page?.place?.[locale].trim() || (id === homeId ? d.lines[locale].title : id)
}

/** @brief 物件编号同时用作贴图、对白和开箱标记。必须在整个作品中唯一。 */
function links(d: Atlas) {
  const owners = new Map<string, string>()
  for (const [id, page] of districts(d)) {
    for (const p of page.pieces ?? []) {
      valid(!owners.has(p.id), id + '.pieces.' + p.id + '.id')
      owners.set(p.id, p.pin ? '' : id)
    }
  }
  for (const p of scenery(d)) {
    const r = p.route
    if (!r) continue
    valid(district(d, r.to), p.id + '.route.to')
    valid(r.anchor === undefined || owners.get(r.anchor) === r.to, p.id + '.route.anchor')
  }
}
function readPage(src: Record<string, unknown>): District {
  const map = src.map === undefined ? originalMap() : readPlacement(src.map)
  const pieces = src.pieces === undefined ? [] : readPieces(src.pieces, map)
  pinChecks(pieces)
  const paths = src.paths === undefined ? [] : readPaths(src.paths, map)
  for (const [i, p] of pieces.entries())
    if (p.motion?.path)
      valid(
        paths.some((c) => c.id === p.motion?.path),
        'pieces.' + i + '.motion.path',
      )
  const place = src.place === undefined ? undefined : translated(src.place, roomTitleLimit, 'place')
  if (place) valid(!Object.values(place).some((t) => t.includes('\n')), 'place')
  const climate = src.climate === undefined ? undefined : readClimate(src.climate)
  return {
    map,
    ...(climate ? { climate } : {}),
    ...(src.logic === undefined ? {} : { logic: readRules(src.logic) }),
    ...(src.lens === undefined ? {} : { lens: readLens(src.lens) }),
    ...(place ? { place } : {}),
    ...(paths.length ? { paths } : {}),
    ...(pieces.length ? { pieces } : {}),
  }
}

/** @brief 旧稿不必转换。先构建所有房间，再核对跨房间的目标。 */
export function readAtlas(src: Record<string, unknown>): Atlas {
  const root = readPage(src)
  const rooms = src.rooms ?? []
  valid(src.rooms !== null && Array.isArray(rooms) && rooms.length < maxRooms, 'rooms')
  const seen = new Set<string>()
  const more = Array.from(rooms, (value, i): Annex => {
    const key = 'rooms.' + i
    const row = object(value, key)
    const id = row.id
    valid(typeof id === 'string' && /^room-[a-z0-9]{1,24}$/.test(id) && !seen.has(id), key + '.id')
    valid(row.map !== undefined, key + '.map')
    seen.add(id)
    try {
      return { id, ...readPage(row) }
    } catch (e) {
      throw new RangeError(key + '.' + (e instanceof Error ? e.message : 'map'))
    }
  })
  const atlas = { ...root, ...(more.length ? { rooms: more } : {}) }
  links(atlas)
  valid(speechBytes(scenery(atlas)) <= maxSpeech.bytes, 'speech.size')
  return atlas
}
