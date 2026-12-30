import type { Encounter } from '../encounter.ts'
import { Pipeline } from '../events/pipeline.ts'
import { synchronous } from '../events/diagnostics.ts'
import type { Point } from '../arena.ts'
import type { Combat, Command } from '../combat.ts'
import type { Text } from '../i18n.ts'
import type { Option, WaveReport } from './model.ts'
import { actions, type Stage } from './options.ts'

/** @brief 可伤害菜单光标的圆形音符，与按钮使用同一个 768×432 逻辑坐标系。 */
export interface MenuHazard extends Point {
  /** @brief 连续移动采用同一个 ID，瞬移和重生时换用新 ID。 */
  id: string
  radius: number
  damage: number
  /** @brief 预警中的危险物不会造成伤害。 */
  warning?: boolean
}

/** @brief x、y 是按钮左上角的绝对坐标。marker 是相对该角的光标锚点。 */
export interface ButtonBox {
  x?: number
  y?: number
  w?: number
  h?: number
  marker?: Point
}
/** @brief 默认移动后的候选索引和方向。返回值超出范围时沿用候选。 */
export interface MenuMove {
  cursor: number
  count: number
  next: number
  dir: number
  horizontal: boolean
}
/** @brief 对当前选令页的修改。每次采样都从原始按钮位置计算，无累计漂移。 */
export interface MenuFrame {
  /** @brief 目标、分支和明细菜单每页一列或两列，每列三行。根指令区始终保留六个位置。 */
  columns?: 1 | 2
  /** @brief 只需列出排在最前面的指令，其余按默认顺序补齐。 */
  order?: readonly Command['kind'][]
  /** @brief 不受 locked 影响的内置指令，默认 defend。false 允许锁定全部指令。 */
  protectedAction?: Command['kind'] | false
  /** @brief 暂时收起当前页并阻止选令和返回。菜单时钟仍推进，恢复时不补按。 */
  suspend?: boolean
  /** @brief 暂时封锁某些指令。可用 protectedAction 指定例外。 */
  locked?: readonly Command['kind'][]
  /** @brief 随封锁生效的指令说明，可提供词典键或带参数的消息。 */
  lockHints?: Partial<Record<Command['kind'], Text>>
  /** @brief 按显示索引平移指令或目标。 */
  offsets?: readonly Point[]
  boxes?: readonly (ButtonBox | undefined)[]
  navigate?: (move: MenuMove) => number
  reverse?: boolean
  hazards?: readonly MenuHazard[]
  hint?: Text
}

/** @brief 每轮选令期用同一时钟。可用上轮统计对玩家做出反应。 */
export interface MenuContext {
  battle: Encounter
  path: readonly string[]
  actor: number
  time: number
  round: number
  combat: Combat
  stage: 'command' | 'target' | 'detail' | 'branch'
  previous?: WaveReport
}

/** @brief 纯采样函数，同一时间可能被绘制、鼠标和键盘分别查询。 */
export type MenuScript = (ctx: MenuContext) => MenuFrame

/** @brief 同一份按钮矩形同时用于按键指示、鼠标命中和菜单弹幕判定。 */
export interface MenuButton extends Point {
  index: number
  marker?: Point
  opt: Option
  list?: boolean
  /** @brief 目标表，表头不属于命中区。手动指定 boxes 仍可覆盖每行位置。 */
  table?: boolean
  w: number
  h: number
}

export function rearrange(raw: Option[], frame: MenuFrame) {
  if (!frame.order && !frame.locked) return raw
  const keys = new Set([...(frame.order ?? []), ...actions])
  return Array.from(keys).flatMap((key) => {
    const opt = raw[actions.indexOf(key)]
    if (!opt) return []
    if (key === (frame.protectedAction ?? 'defend') || !frame.locked?.includes(key)) return [opt]
    const lockHint = frame.lockHints?.[key]
    return [{ ...opt, disabled: true, ...(lockHint === undefined ? {} : { lockHint }) }]
  })
}

/** @brief 当前选令者的位置。子菜单以两列三行显示，每页最多六项。 */
export type MenuPlacement = { actor: number; members: number; list: boolean }

/** @brief 根据在场顺序分配 768 像素的队员栏。四人起给选令者保留 256 像素，超过六人跟随焦点翻页。不可见项的宽为零。 */
export function partyBand(index: number, count: number, picking = -1, focus = picking) {
  const first = count <= 6 ? 0 : Math.floor(Math.max(0, Math.min(count - 1, focus)) / 6) * 6
  const total = Math.min(count - first, 6)
  const rank = index - first
  if (rank < 0 || rank >= total) return { x: 0, w: 0, first }
  const active = picking - first
  const wide = total > 3 && active >= 0 && active < total
  const edge = (i: number) =>
    wide
      ? Math.round(((i - Number(i > active)) * 512) / (total - 1)) + (i > active ? 256 : 0)
      : Math.round((i * 768) / total)
  const x = edge(rank)
  return { x, w: edge(rank + 1) - x, first }
}

/** @internal 布局、翻页、命中和读数的唯一分页依据。 */
export function capacity(frame: MenuFrame, list: boolean) {
  return list && frame.columns === 1 ? 3 : 6
}

/** @brief 由逻辑层给出可见区域，指令跟随当前队员，子菜单按列排列。 */
export function layout(
  options: readonly Option[],
  cursor: number,
  frame: MenuFrame = {},
  position: MenuPlacement = { actor: 0, members: 1, list: false },
): MenuButton[] {
  const { actor, members, list } = position
  const size = capacity(frame, list)
  const start = Math.floor(cursor / size) * size
  const visible = options.slice(start, start + size)
  const table = list && visible.every((o) => o.side !== undefined)
  const band = partyBand(actor, members, actor)
  const mid = band.x + band.w / 2
  const pitch = Math.min(46, Math.floor((band.w - 8) / 6))
  return visible.map((opt, i, arr) => {
    const index = start + i
    const offset = frame.offsets?.[index] ?? { x: 0, y: 0 }
    if (!Number.isFinite(offset.x) || !Number.isFinite(offset.y)) throw new RangeError('无效的指令偏移')
    const box = frame.boxes?.[index]
    const w =
      box?.w ?? (table ? (arr.length > 3 ? 368 : 724) : list ? (arr.length > 3 ? 224 : 452) : pitch - 2)
    const h = box?.h ?? (table ? 26 : list ? 30 : 34)
    const x = table
      ? arr.length > 3
        ? 12 + Math.floor(i / 3) * 376
        : 22
      : list
        ? 15 + Math.floor(i / 3) * 228
        : mid + pitch * (i - arr.length / 2) + 1
    const y = table ? 347 + (i % 3) * 26 : list ? 334 + (i % 3) * 30 : 288 - (cursor === index ? 2 : 0)
    return {
      index,
      opt,
      ...(table && { table: true }),
      x: Math.max(0, Math.min(768 - w, Math.round((box?.x ?? x) + offset.x))),
      y: Math.max(0, Math.min(432 - h, Math.round((box?.y ?? y) + offset.y))),
      ...(box?.marker && { marker: box.marker }),
      w,
      h,
      list,
    }
  })
}

/** @brief 光标有效判定为红心中心半径 4 像素，菜单移动时与按钮共同平移。 */
export function cursorPoint(button: MenuButton): Point {
  if (button.marker) return { x: button.x + button.marker.x, y: button.y + button.marker.y }
  return button.list
    ? {
        x: button.x + (button.table && button.w >= 560 ? 39 : Math.min(15, Math.floor(button.w / 2))),
        y: button.y + Math.floor(button.h / 2),
      }
    : { x: button.x + Math.floor(button.w / 2), y: button.y + button.h - 4 }
}

/** @brief 同列上下移动，左右切换到相邻列。末列不满时仍能选到最后一项。 */
export function navigate(cursor: number, count: number, dir: number, horizontal: boolean) {
  if (!count || dir === 0) return cursor
  if (!horizontal || count <= 3) return (cursor + dir + count) % count
  const columns = Math.ceil(count / 3)
  const column = (Math.floor(cursor / 3) + dir + columns) % columns
  return Math.min(count - 1, column * 3 + (cursor % 3))
}

function crosses(old: Point, now: Point, r: number) {
  const dx = now.x - old.x,
    dy = now.y - old.y
  const t = Math.min(1, Math.max(0, -(old.x * dx + old.y * dy) / (dx * dx + dy * dy || 1)))
  return (old.x + t * dx) ** 2 + (old.y + t * dy) ** 2 <= r * r
}

function validate(frame: MenuFrame) {
  if (!frame || typeof frame !== 'object') throw new TypeError('无效菜单帧')
  if (frame.columns !== undefined && frame.columns !== 1 && frame.columns !== 2)
    throw new RangeError('无效的菜单列数')
  if (frame.suspend !== undefined && typeof frame.suspend !== 'boolean')
    throw new TypeError('菜单暂停状态无效')
  if (
    frame.protectedAction !== undefined &&
    frame.protectedAction !== false &&
    !actions.includes(frame.protectedAction)
  )
    throw new RangeError('菜单保留指令无效')
  for (const key of [...(frame.order ?? []), ...(frame.locked ?? [])])
    if (!actions.includes(key)) throw new RangeError('无效的指令 ' + key)
  for (const [key, value] of Object.entries(frame.lockHints ?? {})) {
    if (
      !actions.includes(key as Command['kind']) ||
      (typeof value !== 'string' && (typeof value?.key !== 'string' || !value.key))
    )
      throw new RangeError('无效的封锁理由 ' + key)
  }
  for (const offset of frame.offsets ?? [])
    if (offset && ![offset.x, offset.y].every(Number.isFinite)) throw new RangeError('无效的指令偏移')
  for (const box of frame.boxes ?? []) {
    if (!box) continue
    const { x = 0, y = 0, w = 32, h = 32, marker } = box
    if (
      ![x, y].every(Number.isFinite) ||
      ![w, h].every(Number.isSafeInteger) ||
      w < 10 ||
      w > 768 ||
      h < 10 ||
      h > 432 ||
      (marker && ![marker.x, marker.y].every(Number.isFinite))
    )
      throw new RangeError('无效的指令区域')
  }
  const ids = new Set<string>()
  for (const { id, x, y, radius, damage } of frame.hazards ?? []) {
    if (
      !id ||
      ids.has(id) ||
      ![x, y, radius].every(Number.isFinite) ||
      radius < 0 ||
      !Number.isSafeInteger(damage) ||
      damage < 1
    )
      throw new RangeError('菜单危险物配置错误 ' + id)
    ids.add(id)
  }
}

/** @brief 每场独立的菜单时钟。离开子菜单不会重置攻击，瞬移光标不扫过中间的危险物。 */
export class MenuTrack {
  time = 0
  private round = -1
  private immune = 0
  private seen = new Map<string, Point>()
  private sampling = false
  private lastSize = 6
  private lastCursor = -1
  private lastActor = -1
  private lastStage?: Stage
  private lastKey?: string
  readonly layers: Pipeline<MenuFrame, MenuContext>
  private readonly battle: Encounter
  constructor(battle: Encounter) {
    this.battle = battle
    this.layers = new Pipeline(battle.scope, 'menu', validate)
    const script = battle.spec.menu
    if (script) this.layers.patch((_, ctx) => script(ctx))
  }

  sample(stage: Stage, b: Combat, previous?: WaveReport): MenuFrame {
    if (
      this.sampling ||
      !this.layers.size ||
      (stage !== 'command' && stage !== 'target' && stage !== 'detail' && stage !== 'branch')
    )
      return {}
    // 作者读取 battle.page、buttons 或 menu 时，内层只取基础布局，不再次调用同一个变换。
    this.sampling = true
    try {
      return this.layers.sample(
        {},
        {
          battle: this.battle,
          path: this.battle.menuPath,
          actor: b.actor,
          stage,
          time: b.round === this.round ? this.time : 0,
          round: b.round,
          combat: b,
          previous,
        },
      )
    } finally {
      this.sampling = false
    }
  }

  move(cursor: number, count: number, dir: number, horizontal: boolean) {
    const menu = this.battle.menu
    if (menu.reverse) dir = -dir
    const next = navigate(cursor, count, dir, horizontal)
    if (menu.navigate)
      try {
        const result = menu.navigate({ cursor, count, dir, horizontal, next })
        synchronous(result)
        if (!Number.isInteger(result) || result < 0 || result >= count)
          throw new RangeError('指令索引超出范围')
        return result
      } catch (error) {
        this.battle.events.diagnostics.fault('menu', 'navigate', error, this.battle.id)
      }
    return next
  }

  step(
    dt: number,
    b: Combat,
    stage: Stage,
    getFrame: () => MenuFrame,
    selected: () => MenuButton | undefined,
  ) {
    if (this.round !== b.round) {
      this.round = b.round
      this.immune = this.time = 0
      this.seen.clear()
    }
    this.time += dt
    this.immune = Math.max(0, this.immune - dt)
    const frame = this.layers.size ? getFrame() : {}
    const { hazards } = frame
    if (!hazards?.length) {
      this.seen.clear()
      return 0
    }
    const button = selected()
    if (!button) {
      this.seen.clear()
      return 0
    }
    const marker = cursorPoint(button)
    const size = capacity(frame, stage !== 'command')
    const switched =
      this.lastSize !== size ||
      this.lastCursor !== button.index ||
      this.lastKey !== button.opt.key ||
      stage !== this.lastStage ||
      b.actor !== this.lastActor
    this.lastActor = b.actor
    this.lastSize = size
    this.lastCursor = button.index
    this.lastKey = button.opt.key
    this.lastStage = stage
    const current = new Map<string, Point>()
    let loss = 0
    for (const hazard of hazards) {
      const { id, x, y, radius, damage } = hazard
      if (hazard.warning) continue
      const point = { x: x - marker.x, y: y - marker.y }
      current.set(id, point)
      const old = switched ? point : (this.seen.get(id) ?? point)
      if (this.immune || !crosses(old, point, radius + 4)) continue
      const request = { battle: this.battle, button, hazard, actor: b.actor, damage, immunity: 0.65 }
      const contact = this.battle.events.emit('menu:contact', request, id)
      if (contact.cancelled) continue
      if (
        this.battle.finished ||
        this.battle.stage !== stage ||
        this.battle.scope.disposed ||
        request.actor !== b.actor
      )
        break
      if (!Number.isFinite(request.immunity) || request.immunity < 0) continue
      this.immune = request.immunity
      const hp = b.pressure(b.actor, request.damage)
      loss += hp
      this.battle.events.causedBy(contact.id, () =>
        this.battle.events.emit('menu:hurt', { ...request, damage: hp }, id),
      )
    }
    this.seen = current
    return loss
  }
}
