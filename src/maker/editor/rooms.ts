/** @file 地图编辑事务。每个操作只修改传入的历史副本；图像、草稿文件和浏览器无须参与。 */
import type { Point } from '../../engine/index.ts'
import { pieceArt } from '../art/library.ts'
import { district, districts, scenery, maxRooms, type District, type Annex } from '../project/atlas.ts'
import type { Draft } from '../project/draft.ts'
import { clearFloor, originalMap, separated } from '../project/placement.ts'
import { gallery } from './bridge.ts'
import { blankGround } from '../project/ground.ts'
import { remapRules } from '../project/logic/references.ts'
import { newPiece, clearStart, maxPieces, type Piece } from '../project/pieces.ts'
import { homeId, type Route } from '../project/route.ts'
import { freeSpot, makePiece } from './board.ts'

/** @brief 生成独立的可存档标识。删除后新建不复用旧地址。 */
export function identity() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('')
}
function defaultRoom(d: Draft): Annex {
  let id: string
  do {
    id = 'room-' + identity()
  } while (district(d, id))
  const n = (d.rooms?.length ?? 0) + 2
  return {
    id,
    place: { 'zh-CN': '房间 ' + n, en: 'Room ' + n, ja: '部屋 ' + n },
    map: { ...originalMap(), guide: false, ground: blankGround(), spawn: { x: 384, y: 238 } },
  }
}

/** @brief 插入双向门对。两侧使用独立编号和条件，后续可以改成任意单向连接。 */
function pair(d: Draft, from: string, origin: District, room: Annex, followers: readonly Point[]) {
  room.map.ground = gallery()
  const forward = makePiece(origin, 'door', undefined, followers, d)
  ;(origin.pieces ??= []).push(forward)
  const back = makePiece(room, 'door', undefined, [], d)
  back.x = 180
  back.y = 234
  room.pieces = [back]
  forward.route = { to: room.id, anchor: back.id, effect: 'iris', facing: 'right' }
  const dx = origin.map.spawn.x - forward.x,
    dy = origin.map.spawn.y - forward.y
  const facing = Math.abs(dx) < Math.abs(dy) ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left'
  back.route = { to: from, anchor: forward.id, effect: 'iris', facing }
}

/** @brief 复制后，内部传送重定向到副本，外部链接保持原目标，不改变外部房间。 */
function duplicate(d: Draft, from: string, origin: District, room: Annex) {
  room.map = structuredClone(origin.map)
  if (origin.climate) room.climate = structuredClone(origin.climate)
  if (origin.lens) room.lens = structuredClone(origin.lens)
  if (origin.paths) room.paths = structuredClone(origin.paths)
  if (origin.logic) room.logic = structuredClone(origin.logic)
  if (!origin.pieces?.length) return
  // 跨房间挂件在副本里本来就会跟随。只复制本地定义，避免两个图层完全重叠。
  const copied = structuredClone(origin.pieces.filter((p) => !p.pin?.across))
  if (!copied.length) return
  const ids = new Map<string, string>()
  const all = new Set(scenery(d).map((p) => p.id))
  for (const p of copied) {
    let id: string
    do {
      id = 'prop-' + identity()
    } while (all.has(id))
    all.add(id)
    ids.set(p.id, id)
    pieceArt(d, p.id, id)
    p.id = id
  }
  for (const { route, pin } of copied) {
    if (pin) pin.to = ids.get(pin.to) ?? pin.to
    if (route?.to !== from) continue
    route.to = room.id
    if (route.anchor) route.anchor = ids.get(route.anchor)
  }
  remapRules(room.logic ?? [], ids, room.lens)
  room.pieces = copied
}
export type BuildRoom = 'pair' | 'blank' | 'copy'

/** @brief 创建一间房。相连模式原子地添加两扇门，一次撤销同时移除两侧改动。 */
export function addRoom(
  d: Draft,
  from: string,
  kind: BuildRoom,
  followers: readonly Point[] = [],
): string | undefined {
  const origin = district(d, from)
  if (!origin || (d.rooms?.length ?? 0) >= maxRooms - 1) return
  if (kind === 'pair' && (origin.pieces?.length ?? 0) >= maxPieces) return
  const room = defaultRoom(d)
  if (kind === 'pair') pair(d, from, origin, room, followers)
  if (kind === 'copy') duplicate(d, from, origin, room)
  ;(d.rooms ??= []).push(room)
  return room.id
}

/** @brief 保留指向被删除房间的物件、对白与碰撞，将它们变成尚未接通的门。 */
export function eraseRoom(d: Draft, id: string) {
  const index = d.rooms?.findIndex((r) => r.id === id) ?? -1
  if (!d.rooms || index < 0) return false
  const [deleted] = d.rooms.splice(index, 1)
  if (!d.rooms.length) delete d.rooms
  for (const p of deleted.pieces ?? []) pieceArt(d, p.id)
  for (const p of scenery(d)) if (p.route?.to === id) delete p.route
  return true
}

/** @brief 开启向导时检查旧位置，必要时选择一处有效空地，不改动笔画和物件。 */
export function setGuide(d: District, on: boolean) {
  const { map } = d
  if (!on) {
    map.guide = false
    return true
  }
  const allowed = (post: Point) => {
    const next = { ...map, post, guide: true }
    return clearFloor(next) && separated(next) && !d.pieces?.some((p) => !clearStart(next, p))
  }
  if (!allowed(map.post)) {
    const temp = newPiece('prop-guide', map.post, 'talk')
    const post = freeSpot(d, { ...temp, ...map.post })
    if (!allowed(post)) return false
    map.post = post
  }
  delete map.guide
  return true
}

export interface Connection {
  from: string
  door: Piece
  route: Route
}

/** @brief 检查拓扑连通性。仅观察门的方向，不揣测玩家能否达成解锁剧情。 */
export function network(d: Draft) {
  const pages = districts(d)
  const links: Connection[] = []
  for (const [from, page] of pages)
    for (const door of page.pieces ?? []) {
      if (door.act === 'door' && door.route) links.push({ from, door, route: door.route })
    }
  const visit = (backwards: boolean) => {
    const seen = new Set([homeId])
    for (const at of seen)
      for (const { from, route } of links) {
        const end = route.to
        if ((backwards ? end : from) === at) seen.add(backwards ? from : end)
      }
    return seen
  }
  return { links, forward: visit(false), back: visit(true) }
}
