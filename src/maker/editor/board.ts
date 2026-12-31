/** @file 地图编辑选区与试灯状态属于作者视图，不写入剧本或游戏存档。 */
import type { Point, Game } from '../../engine/index.ts'
import { anchorForSeat } from '../project/pin.ts'
import { scenery, type Atlas, type District } from '../project/atlas.ts'
import { homeId } from '../project/route.ts'
import { wire } from '../project/fixtures.ts'
import { FloorBrush } from './floor-brush.ts'
import type { Decision } from '../project/speech.ts'
import { gateName } from '../project/ground-story.ts'
import { openFoot, type PatchKey } from '../project/ground.ts'
import { travelLimits } from '../project/placement.ts'
import {
  channels,
  planes,
  clearStart,
  footprint,
  newPiece,
  type Channel,
  type Operation,
  type Piece,
} from '../project/pieces.ts'

export const endings = ['start', 'safe', 'quiet'] as const
export const listens = (p: Piece) => p.show === 'on' || p.show === 'off'
function decision(p: Piece, test: (row: Decision) => boolean) {
  return p.act === 'talk' && !!p.speech?.some((row) => test(row) || row.answers?.some(test))
}
export const watches = (p: Piece, key: Channel) =>
  p.pose === key ||
  !!p.tests?.some((t) => t.key === key) ||
  (listens(p) && p.watch === key) ||
  (p.act === 'door' && p.route?.require === key) ||
  decision(p, (d) => !!d.tests?.some((t) => t.key === key))
/** @brief 未指定通道时只判断物件自身的动作。指定后也检索对白和选项。 */
export const sends = (p: Piece, key?: Channel) =>
  (p.act !== 'idle' && p.write !== 'none' && (!key || p.channel === key)) ||
  (key !== undefined && decision(p, (d) => d.send?.channel === key))

/** @brief 先显示主信号，再按字母顺序检查对话产生的通道。 */
export function link(from: Piece, to: Piece) {
  if (from === to) return
  if (sends(from) && watches(to, from.channel)) return from.channel
  if (from.speech) return channels.find((key) => sends(from, key) && watches(to, key))
}

/** @brief 距离原物或玩家最近的空地。优先同一水平线，脚下与实心物件的实际宽度参与计算。 */
export function freeSpot(d: District, item: Piece, followers: readonly Point[] = []) {
  const mapLimits = travelLimits(d.map)
  const [x0, x1] = mapLimits.x,
    [y0, y1] = mapLimits.y
  const box = footprint(item),
    half = box.w / 2,
    shift = box.x + half,
    dyBox = box.y + box.h / 2
  const people = [d.map.spawn, ...(d.map.guide === false ? [] : [d.map.post]), ...followers]
  if (d.map.behavior !== 'absent') people.push(d.map.rover)
  const busy = [
    ...people.map(({ x, y }) => ({ x, y, half: 17, height: 68, gap: 28 })),
    ...(d.pieces ?? []).map((p) => {
      const b = footprint(p)
      return {
        x: p.x + b.x + b.w / 2,
        y: p.y + b.y + b.h / 2,
        half: b.w / 2,
        height: 52,
        gap: Math.max(28, (b.h + box.h) / 2 + 4),
      }
    }),
  ]

  // 选点用整数网格，按距离比较；最后才允许美术重叠，始终保护出发点和向导。
  let best: Point | undefined
  let cost = Infinity
  for (let y = y0; y <= y1; y += 2)
    for (let x = x0; x <= x1; x += 4) {
      let score = (x - item.x) ** 2 + 2.25 * (y - item.y) ** 2
      if (score >= cost) continue
      for (const p of busy) {
        const dx = Math.abs(p.x - x - shift),
          dy = Math.abs(p.y - y - dyBox)
        if (dx >= half + p.half + 18 || dy >= Math.max(p.height, p.gap, box.h / 2 + 6)) continue
        if (dx < half + p.half + 8 && dy < Math.max(p.gap, box.h / 2 + 6)) {
          score = Infinity
          break
        }
        // 地面放得下，但会遮住另一件物体的上半部。优先选择没有遮挡的空位。
        score += 1_000_000 + (half + p.half + 18 - dx) * (Math.max(p.height, p.gap, box.h / 2 + 6) - dy)
      }
      // 满地是墙仍可添加装饰物，但只要有空地就优先落在那里。
      if (d.map.ground && !openFoot(d.map.ground, { x, y })) score += 4_000_000
      if (score < cost) {
        best = { x, y }
        cost = score
      }
    }
  if (best) return best
  for (const x of [x0, x1, 384]) {
    const at = { x, y: y1 }
    if (clearStart(d.map, { ...item, ...at })) return at
  }
  throw RangeError('PIER_NO_SPACE')
}

/** @brief 复制时分配新身份，持久剧情与掉落归属不会互相覆盖。 */
export function makePiece(
  d: District,
  act: Operation,
  source?: Piece,
  followers?: readonly Point[],
  atlas: Atlas = d,
) {
  let id = ''
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(8))
    id = 'prop-' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  } while (scenery(atlas).some((p) => p.id === id))
  const item = source ? { ...source, id, text: { ...source.text } } : newPiece(id, d.map.spawn, act)
  return {
    ...item,
    ...(item.tests && { tests: item.tests.map((t) => ({ ...t })) }),
    ...freeSpot(d, item, followers),
  }
}

/** @brief 重叠时优先选中已经抓住的物件，其次是画在前景的一件。 */
export function pickPiece(pieces: readonly Piece[], at: Point, selected?: Piece) {
  const order = [...pieces]
    .reverse()
    .sort(
      (a, b) =>
        planes.indexOf(b.plane ?? 'feet') - planes.indexOf(a.plane ?? 'feet') ||
        b.y + (b.offset ?? 0) - a.y - (a.offset ?? 0),
    )
  if (selected) order.unshift(selected)
  return order.find((p) => {
    const b = footprint(p)
    const w = b.w / 2 + 6
    if (at.x >= p.x + b.x && at.x <= p.x + b.x + b.w && at.y >= p.y + b.y && at.y <= p.y + b.y + b.h)
      return true
    return (
      (Math.abs(p.x - at.x) <= w && at.y >= p.y - 48 && at.y <= p.y + 7) ||
      (Math.abs(p.x - at.x) <= 14 && at.y > p.y + 7 && at.y <= p.y + 35)
    )
  })
}

export class Board {
  room = homeId
  floor = new FloorBrush()
  /** @brief undefined 表示当前编辑路线，空字符串表示暂时没有物件。 */
  id?: string
  ending: (typeof endings)[number] = 'start'
  readonly on = new Set<Channel>()
  followers: Point[] = []
  readonly roots = new Map<string, Point & { left: boolean }>()

  /** @brief 编辑的是未加浮动的参考点。拖曳与键盘操作不会把动画的一帧写回去。 */
  display = (p: Piece): Piece => {
    const pin = p.pin
    const root = pin && this.roots.get(pin.to)
    if (!root || !pin) return p
    return { ...p, x: root.x + (pin.turn && root.left ? -pin.dx : pin.dx), y: root.y + pin.dy }
  }
  matches(key: PatchKey) {
    if (key === 'done') return this.ending !== 'start'
    if (key === 'quiet' || key === 'safe') return this.ending === key
    return this.on.has(key)
  }
  get editing() {
    return !this.floor.editing && this.id !== undefined
  }

  reset(room = homeId) {
    this.room = room
    this.floor = new FloorBrush()
    this.id = undefined
    this.ending = 'start'
    this.on.clear()
    this.followers = []
    this.roots.clear()
  }

  selected(d: District) {
    if (!this.editing) return
    return d.pieces?.find((p) => p.id === this.id) ?? d.pieces?.[0]
  }

  /** @brief 只替换取景或指定条件试玩的进度。从头试玩和发布时始终回到游戏自己的初始状态。 */
  preview(game: Game) {
    if (this.floor.editing && this.floor.layer !== 'base') {
      const save = game.save()
      for (const k of this.floor.active) save.world.flags.push(gateName(k))
      game.restore(save)
    } else if (this.editing && (this.on.size || this.ending !== 'start')) {
      const save = game.save()
      if (this.ending !== 'start') save.world.flags.push('done', this.ending)
      for (const name of this.on) save.world.flags.push(wire(name))
      game.restore(save)
    }
    const world = game.world
    this.roots.clear()
    const record = (key: string, p: Point, dir?: string) =>
      this.roots.set(key, { x: Math.round(p.x), y: Math.round(p.y), left: dir === 'left' })
    record('leader', world.hero, world.hero.dir)
    for (const [i, actor] of world.followers.entries()) record(anchorForSeat(i + 1), actor, actor.dir)
    for (const n of world.npcs) record(n.id, n, world.agent(n.id)?.dir ?? n.patrol?.facing)
    this.followers = game.world.followers.map(({ x, y }) => ({ x, y }))
  }
}
