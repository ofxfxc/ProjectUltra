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

/** @brief 对当前选令页的修改。每次采样都从原始按钮位置计算，无累计漂移。 */
export interface MenuFrame {
  /** @brief 只需列出排在最前面的指令，其余按默认顺序补齐。 */
  order?: readonly Command['kind'][]
  /** @brief 暂时封锁某些指令。防御始终可选。 */
  locked?: readonly Command['kind'][]
  /** @brief 按显示索引平移指令或目标。 */
  offsets?: readonly Point[]
  reverse?: boolean
  hazards?: readonly MenuHazard[]
  hint?: Text
}

/** @brief 每轮选令期用同一时钟。可用上轮统计对玩家做出反应。 */
export interface MenuContext {
  time: number
  round: number
  combat: Combat
  stage: 'command' | 'target' | 'detail'
  previous?: WaveReport
}

/** @brief 纯采样函数，同一时间可能被绘制、鼠标和键盘分别查询。 */
export type MenuScript = (ctx: MenuContext) => MenuFrame

/** @brief 同一份按钮矩形同时用于按键指示、鼠标命中和菜单弹幕判定。 */
export interface MenuButton extends Point {
  index: number
  opt: Option
  w: number
  h: number
}

export function rearrange(raw: Option[], frame: MenuFrame) {
  if (!frame.order && !frame.locked) return raw
  const keys = new Set([...(frame.order ?? []), ...actions])
  return Array.from(keys).flatMap((key) => {
    const opt = raw[actions.indexOf(key)]
    if (!opt) return []
    if (key === 'defend' || !frame.locked?.includes(key)) return [opt]
    return [{ ...opt, disabled: true }]
  })
}

/** @brief 计算当前页的按钮与点击区域，最多六个，页码与光标同步。 */
export function layout(options: readonly Option[], cursor: number, frame: MenuFrame = {}): MenuButton[] {
  const count = Math.min(6, options.length)
  if (!count) return []
  const start = Math.floor(cursor / 6) * 6
  const w = Math.min(210, Math.floor(740 / count) - 8)
  return options.slice(start, start + 6).map((opt, i, arr) => {
    const index = start + i
    const offset = frame.offsets?.[index] ?? { x: 0, y: 0 }
    if (!Number.isFinite(offset.x) || !Number.isFinite(offset.y)) throw new RangeError('无效的指令偏移')
    const x = 384 - ((w + 8) * arr.length) / 2 + 4 + i * (w + 8) + offset.x
    const y = 339 + (cursor === index ? -3 : 0) + offset.y
    return {
      index,
      opt,
      x: Math.max(0, Math.min(768 - w, Math.round(x))),
      y: Math.max(0, Math.min(384, Math.round(y))),
      w,
      h: 48,
    }
  })
}

/** @brief 光标有效判定为底边红心中心半径 4 像素。 */
export function cursorPoint(button: MenuButton): Point {
  return { x: button.x + Math.floor(button.w / 2), y: button.y + button.h - 5 }
}

function crosses(old: Point, now: Point, r: number) {
  const dx = now.x - old.x,
    dy = now.y - old.y
  const t = Math.min(1, Math.max(0, -(old.x * dx + old.y * dy) / (dx * dx + dy * dy || 1)))
  return (old.x + t * dx) ** 2 + (old.y + t * dy) ** 2 <= r * r
}

/** @brief 每场独立的菜单时钟。离开子菜单不会重置攻击，瞬移光标不扫过中间的危险物。 */
export class MenuTrack {
  time = 0
  private round = -1
  private immune = 0
  private seen = new Map<string, Point>()
  private lastCursor = -1
  private lastStage?: Stage
  private readonly script?: MenuScript
  constructor(script?: MenuScript) {
    this.script = script
  }

  sample(stage: Stage, b: Combat, previous?: WaveReport): MenuFrame {
    if (!this.script || (stage !== 'command' && stage !== 'target' && stage !== 'detail')) return {}
    return this.script({
      stage,
      time: b.round === this.round ? this.time : 0,
      round: b.round,
      combat: b,
      previous,
    })
  }

  step(
    dt: number,
    b: Combat,
    stage: Stage,
    getFrame: () => MenuFrame,
    selected: () => MenuButton | undefined,
  ) {
    if (!this.script) return 0
    if (this.round !== b.round) {
      this.round = b.round
      this.immune = this.time = 0
      this.seen.clear()
    }
    this.time += dt
    this.immune = Math.max(0, this.immune - dt)
    const hazards = getFrame().hazards ?? []
    const button = selected()
    if (!button || !hazards.length) {
      this.seen.clear()
      return 0
    }
    const marker = cursorPoint(button)
    const switched = this.lastCursor !== button.index || stage !== this.lastStage
    this.lastCursor = button.index
    this.lastStage = stage
    const current = new Map<string, Point>()
    let loss = 0
    for (const hazard of hazards) {
      const { id, x, y, radius, damage } = hazard
      if (
        !id ||
        current.has(id) ||
        ![x, y, radius].every(Number.isFinite) ||
        radius < 0 ||
        !Number.isSafeInteger(damage) ||
        damage < 1
      )
        throw new RangeError('菜单危险物配置错误 ' + id)
      if (hazard.warning) continue
      const point = { x: x - marker.x, y: y - marker.y }
      current.set(id, point)
      const old = switched ? point : (this.seen.get(id) ?? point)
      if (this.immune || !crosses(old, point, radius + 4)) continue
      this.immune = 0.65
      loss = b.pressure(b.actor, damage)
    }
    this.seen = current
    return loss
  }
}
