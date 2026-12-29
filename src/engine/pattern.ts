import type { Arena, Pattern, Point, Shot, Bullet } from './arena.ts'

/** @brief 相对波次起点的事件。repeat 计入首次，interval 单位为秒。 */
export type Emission = {
  at: number
  interval?: number
  repeat?: number
  fire: (arena: Arena, index: number) => void
}

/** @brief 编译可在多轮复用的时序谱，相同时间点按声明顺序发射。 */
export function sequence(...events: Emission[]): Pattern {
  const counters = new WeakMap<Arena, Map<number, number[]>>()
  for (const e of events) {
    const n = e.repeat ?? 1
    if (
      !Number.isFinite(e.at) ||
      e.at < 0 ||
      !Number.isSafeInteger(n) ||
      n < 1 ||
      (n > 1 && e.interval === undefined) ||
      (e.interval !== undefined && (!Number.isFinite(e.interval) || e.interval <= 0))
    )
      throw new RangeError('波次时间或次数无效')
  }
  return (a) => {
    let layers = counters.get(a)
    if (!layers) counters.set(a, (layers = new Map()))
    const layer = a.source ?? -1
    let count = layers.get(layer)
    if (!count) layers.set(layer, (count = events.map(() => 0)))
    for (let i = 0; i < events.length; i++) {
      const e = events[i]
      while (count[i] < (e.repeat ?? 1) && a.time + 1e-9 >= e.at + (e.interval ?? 0) * count[i]) {
        e.fire(a, count[i]++)
      }
    }
  }
}

/** @brief 均匀发射圆环，可在任一相位留出缺口。角度单位为弧度。 */
export function ring(
  a: Arena,
  x: number,
  y: number,
  speed: number,
  count: number,
  angle: number,
  gap = 0,
) {
  if (!Number.isSafeInteger(count) || count <= 0 || !Number.isInteger(gap) || gap < 0 || gap >= count)
    throw new RangeError('环状弹幕数量无效')
  for (let i = gap; i < count; i++) {
    const rad = angle + (Math.PI * 2 * i) / count
    a.emit({ x, y, dx: Math.cos(rad) * speed, dy: Math.sin(rad) * speed, kind: 'gold', damage: 10 })
  }
}

/** @brief 固定或瞄准目标点的扇形发射。宽度包含两端，单位为弧度。 */
export type Spread = Pick<Shot, 'x' | 'y'> & {
  aim: number | Point
  count: number
  speed: number
  arc: number
  /** @brief 按发射位置跳过指定序号，形成安全通道。 */
  gaps?: readonly number[]
  shot?: Omit<Shot, 'x' | 'y' | 'dx' | 'dy'>
}

/** @brief 射击时只采样一次目标，后续转弯可交给 shot.turn 或 shot.tick。 */
export function spread(a: Arena, s: Spread): Bullet[] {
  const { x, y, count, speed, arc, gaps, shot } = s
  const angle = typeof s.aim === 'number' ? s.aim : Math.atan2(s.aim.y - y, s.aim.x - x)
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    ![x, y, angle, speed, arc].every(Number.isFinite) ||
    speed < 0 ||
    arc < 0 ||
    arc > 2 * Math.PI ||
    gaps?.some((i) => !Number.isSafeInteger(i) || i < 0 || i >= count)
  )
    throw RangeError('扇形发射参数无效')
  const result: Bullet[] = []
  for (let i = 0; i < count; i++) {
    if (gaps?.includes(i)) continue
    const t = angle + (count === 1 ? 0 : arc * (i / (count - 1) - 0.5))
    result.push(a.emit({ ...shot, x, y, dx: Math.cos(t) * speed, dy: Math.sin(t) * speed }))
  }
  return result
}

/** @brief 预警射线。from 和 to 为两端圆心，width 为直径，active 以秒计且不包含预警。 */
export interface Beam {
  from: Point
  to: Point
  width: number
  warning: number
  active: number
  /** @brief 可指定速度、旋转、伤害规则、发射者以及脚本。 */
  shot?: Omit<
    Shot,
    'x' | 'y' | 'dx' | 'dy' | 'shape' | 'angle' | 'radius' | 'lifetime' | 'warning' | 'persistent'
  > &
    Partial<Pick<Shot, 'dx' | 'dy'>>
}

/** @brief 预警、绘制与命中使用同一条胶囊，不另建装饰弹。 */
export function beam(a: Arena, { from, to, width, warning, active, shot }: Beam): Bullet {
  const x = to.x - from.x,
    y = to.y - from.y
  if (
    ![x, y, width, warning, active].every(Number.isFinite) ||
    width <= 0 ||
    active <= 0 ||
    warning < 0 ||
    (x === 0 && y === 0)
  )
    throw RangeError('射线发射参数无效')
  return a.emit({
    ...shot,
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2,
    dx: shot?.dx ?? 0,
    dy: shot?.dy ?? 0,
    shape: { type: 'capsule', length: Math.hypot(x, y) },
    angle: Math.atan2(y, x),
    radius: width / 2,
    warning,
    lifetime: warning + active,
    persistent: true,
  })
}

/** @brief 可以在爆炸、净化和格挡后留下的拾取物。指定范围后才会向灵魂靠拢。 */
export type Pickup = {
  kind?: string
  radius?: number
  lifetime?: number
  /** @brief 距离小于此值后自动吸引，0 表示保持静止。 */
  attract?: number
  /** @brief 吸引速度，单位为逻辑像素每秒。 */
  speed?: number
} & ({ tp: number } | { heal: number; target?: number | 'all' })

/** @brief 在事件坐标生成拾取物。默认延续当前发射者，接触才会计入战报。 */
export function drop(a: Arena, position: Point, pickup: Pickup) {
  const attract = pickup.attract ?? 0,
    speed = pickup.speed ?? 124
  const amount = 'tp' in pickup ? pickup.tp : pickup.heal
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    ('tp' in pickup && 'heal' in pickup) ||
    !Number.isFinite(attract) ||
    attract < 0 ||
    !Number.isFinite(speed) ||
    speed < 0
  )
    throw new RangeError('无效拾取物参数')
  const item =
    'tp' in pickup
      ? { rule: 'tp' as const, reward: amount }
      : { rule: 'heal' as const, damage: amount, target: pickup.target }
  return a.emit({
    ...item,
    x: position.x,
    y: position.y,
    dx: 0,
    dy: 0,
    kind: pickup.kind,
    lifetime: pickup.lifetime ?? 2,
    radius: pickup.radius ?? 6,
    tick: attract
      ? (b, field, dt) => {
          const x = field.x - b.x,
            y = field.y - b.y,
            d = Math.hypot(x, y)
          const k = d > 0 && d <= attract ? Math.min(speed / d, 1 / dt) : 0
          b.dx = x * k
          b.dy = y * k
        }
      : undefined,
  })
}
