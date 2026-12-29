import type { Arena } from '../arena.ts'
import type { Box, Bullet, Contact, Shot, Emitter } from './model.ts'
import { defend, defenseAward, returnVolley, shoot } from './defense.ts'
import { distanceSquared, roundness } from './geometry.ts'

const nonnegative = (n: number) => Number.isFinite(n) && n >= 0

/** @brief 创建独立弹体并校验物理参数。生命周期内改变外形时请重新发射。 */
export function projectile(shot: Shot, id: number, emitter?: Emitter): Bullet {
  const {
    x,
    y,
    dx,
    dy,
    ax = 0,
    ay = 0,
    radius = 5,
    damage = 1,
    kind = 'normal',
    angle = 0,
    spin = 0,
    turn = 0,
    warning = 0,
    lifetime = Infinity,
    rule = 'always',
    shape,
    source = emitter?.source,
    target = emitter?.target,
  } = shot
  if (
    ![x, y, dx, dy, ax, ay, angle, spin, turn].every(Number.isFinite) ||
    ![
      radius,
      damage,
      warning,
      shot.invincibility ?? 0,
      shot.reward ?? 0,
      shot.bonus ?? 0,
      shot.graze === false ? 0 : (shot.graze ?? 0),
    ].every(nonnegative) ||
    !Number.isSafeInteger(damage) ||
    !['always', 'moving', 'still', 'heal', 'tp', 'decoration'].includes(rule) ||
    (shot.dash !== undefined &&
      shot.dash !== 'break' &&
      shot.dash !== 'parry' &&
      shot.dash !== 'bounce') ||
    (shot.altitude !== undefined &&
      (!Array.isArray(shot.altitude) ||
        shot.altitude.length !== 2 ||
        !shot.altitude.every(nonnegative) ||
        shot.altitude[0] > shot.altitude[1])) ||
    (shot.durability !== undefined && (!Number.isSafeInteger(shot.durability) || shot.durability < 1)) ||
    (shot.blocks !== undefined &&
      shot.blocks !== false &&
      (!Number.isSafeInteger(shot.blocks) || shot.blocks < 1)) ||
    (shot.exposure !== undefined && (!Number.isFinite(shot.exposure) || shot.exposure <= 0)) ||
    !(lifetime > 0) ||
    (source !== undefined && (!Number.isSafeInteger(source) || source < 0)) ||
    (target !== undefined && target !== 'all' && (!Number.isSafeInteger(target) || target < 0)) ||
    (shape &&
      (shape.type === 'rect'
        ? ![shape.width, shape.height].every((n) => Number.isFinite(n) && n > 0)
        : shape.type !== 'capsule' || !nonnegative(shape.length)))
  )
    throw RangeError('弹体参数无效')
  const extent = !shape
    ? radius
    : shape.type === 'capsule'
      ? radius + shape.length / 2
      : Math.hypot(shape.width, shape.height) / 2
  return {
    id,
    x,
    y,
    dx,
    dy,
    ax,
    ay,
    angle,
    spin,
    turn,
    radius,
    damage,
    kind,
    age: 0,
    grazed: false,
    alive: true,
    warning,
    lifetime,
    rule,
    shape,
    extent,
    blocks: shot.blocks,
    durability: shot.durability,
    dash: shot.dash,
    altitude: shot.altitude,
    reward: shot.reward,
    exposure: shot.exposure,
    lit: 0,
    rebound: 0,
    source,
    target,
    graze: shot.graze,
    bonus: shot.bonus,
    invincibility: shot.invincibility,
    persistent: shot.persistent,
    keepOutside: shot.keepOutside,
    tick: shot.tick,
    onEvent: shot.onEvent,
  }
}

function move(b: Bullet, dt: number) {
  if (b.turn) {
    const cos = Math.cos(b.turn * dt),
      sin = Math.sin(b.turn * dt)
    const x = b.dx * cos - b.dy * sin
    b.dy = b.dx * sin + b.dy * cos
    b.dx = x
  }
  b.x += dt * (b.dx + (b.ax * dt) / 2)
  b.y += dt * (b.dy + (b.ay * dt) / 2)
  b.dx += dt * b.ax
  b.dy += dt * b.ay
  b.angle += dt * b.spin
  b.age += dt
}

function outside(b: Bullet, box: Box) {
  if (b.rebound || b.keepOutside || b.turn || b.tick) return false
  const r = b.extent
  return (
    (b.x + r < box.left && b.dx <= 0 && b.ax <= 0) ||
    (b.x - r > box.right && b.dx >= 0 && b.ax >= 0) ||
    (b.y + r < box.top && b.dy <= 0 && b.ay <= 0) ||
    (b.y - r > box.bottom && b.dy >= 0 && b.ay >= 0)
  )
}

/** @brief 发射、积分、碰撞和回收。物理步内按发射顺序结算，列表保持稳定。 */
export class Field {
  readonly bullets: Bullet[] = []
  readonly contacts: Contact[] = []
  readonly recent: Contact[] = []
  emitted = 0
  private readonly capacity: number
  private readonly invincibility: number
  private immuneUntil = 0
  private damage = 0
  private pending: Bullet[] = []
  private updating = false
  private emitter?: Emitter

  /** @brief 共享发射谱借此区分敌方来源。 */
  get source() {
    return this.emitter?.source
  }

  within(scope: Emitter, run: () => void) {
    const previous = this.emitter
    this.emitter = scope
    try {
      run()
    } finally {
      this.emitter = previous
    }
  }

  /** @brief 设置活动上限与默认受击保护秒数。 */
  constructor(capacity: number, invincibility: number) {
    if (!Number.isSafeInteger(capacity) || capacity < 1 || !nonnegative(invincibility))
      throw RangeError('弹幕上限或无敌时间无效')
    this.capacity = capacity
    this.invincibility = invincibility
  }

  /** @brief 创建弹体。回调发射的子弹延迟到本步之后入列。 */
  emit(shot: Shot) {
    if (this.bullets.length + this.pending.length >= this.capacity)
      throw RangeError('弹体数超过波次上限 ' + this.capacity)
    const b = projectile(shot, this.emitted + 1, this.emitter)
    this.emitted++
    if (this.updating) this.pending.push(b)
    else this.bullets.push(b)
    return b
  }

  /** @brief 剩余受击保护时间。 */
  shield(time: number) {
    return Math.max(0, this.immuneUntil - time)
  }

  private report(a: Arena, b: Bullet, kind: Contact['kind'], amount: number) {
    const event = {
      kind,
      amount,
      time: a.time,
      id: b.id,
      soulX: a.x,
      soulY: a.y,
      x: b.x,
      y: b.y,
      target: b.target,
      source: b.source,
    }
    this.contacts.push(event)
    if (this.recent.length === 24) this.recent.shift()
    this.recent.push(event)
    if (b.onEvent) this.within(b, () => b.onEvent!(event, b, a))
  }

  private collide(a: Arena, b: Bullet, dt: number, x: number, y: number, angle: number, moved: boolean) {
    if (b.rebound || b.rule === 'decoration' || (b.age <= b.warning + 1e-10 && b.warning > 0)) return
    if (b.altitude) {
      const z = a.soul.powers.bounce.height
      if (z < b.altitude[0] || z > b.altitude[1]) return
    }
    const ex = b.x - a.x,
      ey = b.y - a.y
    const reach =
      b.extent +
      Math.max(
        a.radius + a.graze.radius,
        a.mode === 'guard'
          ? 26
          : a.mode === 'light'
            ? a.soul.powers.light
            : a.mode === 'dash'
              ? a.radius + 6
              : 0,
      )
    if (
      (x > reach && ex > reach) ||
      (x < -reach && ex < -reach) ||
      (y > reach && ey > reach) ||
      (y < -reach && ey < -reach)
    )
      return
    const d = distanceSquared(b, x, y, ex, ey, angle)
    if (b.rule === 'tp') {
      if (d <= (a.radius + roundness(b)) ** 2) {
        b.alive = false
        const award = b.reward ?? 2
        a.graze.award(award)
        this.report(a, b, 'pickup', award)
      }
      return
    }
    if (b.rule !== 'heal') {
      const defense = defend(a, b, dt, d, x, y)
      if (defense) {
        const award = b.reward ?? defenseAward(defense, a.soul.powers)
        a.graze.award(award)
        this.report(a, b, defense, award)
        return
      }
    }
    if (b.dash === 'bounce') return
    const contact = a.radius + roundness(b)
    if (d <= contact * contact) {
      if (b.rule === 'heal') {
        b.alive = false
        this.report(a, b, 'heal', b.damage)
        return
      }
      if ((b.rule === 'moving' && !moved) || (b.rule === 'still' && moved)) return
      if (!b.persistent) b.alive = false
      if (a.shield <= 1e-10) {
        this.damage += b.damage
        this.immuneUntil = a.time + (b.invincibility ?? this.invincibility)
        this.report(a, b, 'hit', b.damage)
      }
    } else if (
      a.mode !== 'guard' &&
      !(a.mode === 'dash' && a.soul.powers.dashing) &&
      b.rule !== 'heal' &&
      b.graze !== false &&
      d <= (contact + a.graze.radius) ** 2 &&
      (a.graze.whileImmune || a.shield <= 1e-10)
    ) {
      const award = a.graze.near(b, a.time, dt)
      if (award !== undefined) this.report(a, b, 'graze', award)
    }
  }

  /** @brief 扫描上一位置到当前位置的相对位移。压缩原数组避免每帧分配弹体副本。 */
  advance(a: Arena, dt: number, oldX: number, oldY: number) {
    const moved = Math.abs(a.x - oldX) + Math.abs(a.y - oldY) > 1e-9
    let n = 0
    this.damage = 0
    this.updating = true
    try {
      for (let i = 0; i < this.bullets.length; i++) {
        const b = this.bullets[i]
        if (!b.alive) continue
        if (b.rebound) returnVolley(a, b, dt)
        const x = b.x - oldX,
          y = b.y - oldY,
          angle = b.angle
        if (b.tick) this.within(b, () => b.tick!(b, a, dt))
        if (!b.alive) continue
        move(b, dt)
        if (b.durability && b.age > b.warning && shoot(a, b, x + oldX, y + oldY, angle)) {
          b.alive = false
          const award = b.reward ?? defenseAward('break')
          a.graze.award(award)
          this.report(a, b, 'break', award)
        } else this.collide(a, b, dt, x, y, angle, moved)
        if (b.alive && b.age + 1e-10 < b.lifetime && !outside(b, a.box)) this.bullets[n++] = b
      }
      this.bullets.length = n
      for (const b of this.pending) this.bullets.push(b)
      this.pending.length = 0
    } finally {
      this.updating = false
    }
    return this.damage
  }
}
