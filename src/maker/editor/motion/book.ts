/** @file 独立编辑路线与进场配置。历史只捕获本次改动的路径和演员，不复制整部作品或解码图集。 */
import type { Point } from '../../../engine/index.ts'
import { readDraft, type Draft } from '../../project/draft.ts'
import { district, type District } from '../../project/atlas.ts'
import { maxPieces, type Piece } from '../../project/pieces.ts'
import { pinned } from '../../project/pin.ts'
import {
  courseLimit,
  stopLimit,
  newCourse,
  newMotion,
  newStop,
  type Stop,
  type Course,
  type Movement,
} from '../../project/movement.ts'
import { suggestStop } from './paths.ts'
import { makePiece } from '../board.ts'
import { Journal } from '../journal.ts'
import { person, dress, type PlayerKey } from './players.ts'

interface Frame {
  pieces: Piece[]
  paths: Course[]
  added: { id: string; key: PlayerKey }[]
  actor: string
  index: number
  step: number
}
function select(pieces: Piece[], preferred?: string) {
  const all = pieces.filter((p) => !pinned(p))
  return all.find((p) => p.id === preferred) ?? all.find((p) => p.motion) ?? all[0]
}
function aim(paths: Course[], actor?: Piece) {
  return Math.max(
    0,
    paths.findIndex((p) => p.id === actor?.motion?.path),
  )
}
function assign(p: Piece, motion?: Movement) {
  const next = { ...p }
  if (motion) next.motion = motion
  else delete next.motion
  return next
}
function attached(p: Piece, id?: string) {
  const move = { ...(p.motion ?? newMotion()) }
  if (id) move.path = id
  else delete move.path
  return assign(p, move)
}
/** @brief 路线选择和演员选择独立。切换查看另一条路线不会同步改动默认进场动作。 */
export class RouteBook extends Journal<Frame> {
  readonly room: string
  readonly page: District
  private followers: readonly Point[]
  constructor(d: Draft, room: string, preferred?: string, followers: readonly Point[] = []) {
    const page = district(d, room)!
    const pieces = page.pieces ?? [],
      paths = page.paths ?? []
    const actor = select(pieces, preferred)
    super({ pieces, paths, actor: actor?.id ?? '', index: aim(paths, actor), step: 0, added: [] })
    this.followers = followers
    this.room = room
    this.page = page
  }
  get index() {
    return this.state.index
  }
  get step() {
    return this.state.step
  }
  get paths() {
    return this.state.paths
  }
  get pieces() {
    return this.state.pieces
  }
  get mobile() {
    return this.pieces.filter((p) => !pinned(p))
  }
  get actor() {
    return this.pieces.find((p) => p.id === this.state.actor)
  }
  get path(): Course | undefined {
    return this.paths[this.index]
  }
  get point(): Stop | undefined {
    return this.path?.points[this.step]
  }
  get full() {
    return this.paths.length >= courseLimit
  }
  get crowded() {
    return this.pieces.length >= maxPieces
  }
  get filled() {
    return (this.path?.points.length ?? 0) >= stopLimit
  }
  get bound() {
    return this.path && this.actor?.motion?.path === this.path.id
  }
  get refs() {
    const id = this.path?.id
    return (this.page.logic ?? []).filter((r) =>
      r.actions.some((a) => a.type === 'course' && a.path === id),
    )
  }
  get used() {
    const path = this.path
    return path ? this.pieces.filter((p) => p.motion?.path === path.id) : []
  }
  choose(id: string) {
    const p = this.mobile.find((p) => p.id === id)
    if (!p) return
    this.split()
    this.state = {
      ...this.state,
      actor: id,
      ...(p.motion?.path ? { index: aim(this.paths, p), step: 0 } : {}),
    }
  }
  focus(index: number, step = 0) {
    if (!this.paths[index]?.points[step]) return
    this.split()
    this.state = { ...this.state, index, step }
  }
  /** @brief 给临时演员分配真正的对象编号。取消窗口时草稿和美术册均不受影响。 */
  addPlayer(d: Draft, key: PlayerKey, followers: readonly Point[] = []) {
    if (this.crowded) return false
    const page = { ...this.page, pieces: this.pieces }
    const p = person(makePiece(page, 'talk', undefined, followers, d), key)
    return this.commit({
      ...this.state,
      actor: p.id,
      pieces: [...this.pieces, p],
      added: [...this.state.added, { id: p.id, key }],
    })
  }
  changeMotion(edit?: (m: Movement) => void, group?: string) {
    const actor = this.actor
    if (!actor || (!edit && !actor.motion)) return false
    const m = edit ? structuredClone(actor.motion ?? newMotion()) : undefined
    if (m && edit) edit(m)
    if (JSON.stringify(m) === JSON.stringify(actor.motion)) return false
    return this.commit(
      { ...this.state, pieces: this.pieces.map((p) => (p === actor ? assign(p, m) : p)) },
      group,
    )
  }
  bind(path?: string) {
    if (path && !this.paths.some((p) => p.id === path)) return false
    const changed = this.changeMotion((m) => {
      if (path) m.path = path
      else delete m.path
    })
    if (path && this.path?.id !== path) this.focus(this.paths.findIndex((p) => p.id === path))
    return changed
  }
  /** @brief 初次新建时从当前角色出发。自动往返包括起点；有进场路线的角色保留旧绑定。 */
  add(copy = false, at?: Point, group?: string) {
    if (this.full || (copy && !this.path)) return false
    const start = this.actor ?? this.page.map.spawn
    const route = newCourse(this.paths, start)
    if (copy && this.path) {
      route.title = this.path.title
      route.points = this.path.points.slice()
      route.finish = this.path.finish
    } else if (at) route.points = [newStop(at)]
    else route.points.push(newStop(this.next(start, [])))
    const pieces = copy
      ? this.pieces
      : this.pieces.map((p) => (p === this.actor && !p.motion?.path ? attached(p, route.id) : p))
    return this.commit(
      {
        ...this.state,
        paths: [...this.paths, route],
        index: this.paths.length,
        step: copy ? this.step : route.points.length - 1,
        pieces,
      },
      group,
    )
  }
  /** @brief 不改写已有事件目标。先在房间事件中换线，再移除旧路线。进场引用与路线共同撤销。 */
  drop() {
    const path = this.path
    if (!path || this.refs.length) return false
    const paths = this.paths.filter((p) => p !== path)
    const pieces = this.pieces.map((p) => (p.motion?.path === path.id ? attached(p) : p))
    return this.commit({
      ...this.state,
      paths,
      pieces,
      index: Math.max(0, Math.min(this.index, paths.length - 1)),
      step: 0,
    })
  }
  private save(path: Course, step: number, group?: string) {
    const paths = this.paths.slice()
    paths[this.index] = path
    return this.commit({ ...this.state, paths, step }, group)
  }
  update(changes: Partial<Pick<Course, 'title' | 'finish'>>, group?: string) {
    const path = this.path
    if (!path) return false
    const next = { ...path, ...changes }
    if (next.title === path.title && next.finish === path.finish) return false
    return this.save(next, this.step, group)
  }
  set(changes: Partial<Stop>, group?: string) {
    const path = this.path,
      point = this.point
    if (!path || !point) return false
    const row = { ...point, ...changes }
    if ((Object.keys(changes) as (keyof Stop)[]).every((k) => row[k] === point[k])) return false
    const points = path.points.slice()
    points[this.step] = row
    return this.save({ ...path, points }, this.step, group)
  }
  private next(at: Point, visited = this.path?.points ?? []) {
    return suggestStop(
      at,
      this.page.map,
      [...this.followers, ...this.mobile.filter((p) => p.id !== this.state.actor)],
      visited,
    )
  }
  insert(at?: Point, group?: string, copy = false) {
    const path = this.path,
      point = this.point
    if (!path || !point) return this.add(false, at, group)
    if (this.filled) return false
    const points = path.points.slice()
    points.splice(this.step + 1, 0, copy ? { ...point } : newStop(at ?? this.next(point)))
    return this.save({ ...path, points }, this.step + 1, group)
  }
  reorder(n: -1 | 0 | 1) {
    const path = this.path,
      next = this.step + n
    if (!path || !path.points[next] || (!n && path.points.length === 1)) return false
    const points = path.points.slice()
    const [removed] = points.splice(this.step, 1)
    if (n) points.splice(next, 0, removed)
    return this.save({ ...path, points }, Math.min(next, points.length - 1))
  }
  /** @brief 只在应用或排练时编译。即使校验失败，外层历史仍持有原始版本。 */
  write(d: Draft) {
    const page = district(d, this.room)
    if (!page) throw RangeError(this.room)
    if (this.paths.length) page.paths = this.paths
    else delete page.paths
    if (this.pieces.length) page.pieces = this.pieces
    else delete page.pieces
    for (const { id, key } of this.state.added) dress(d, id, key)
  }
  preview(d: Draft) {
    const copy = readDraft(d)
    this.write(copy)
    return readDraft(copy)
  }
}
