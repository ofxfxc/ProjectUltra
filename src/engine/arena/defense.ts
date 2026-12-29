/** @file 主动防御判定。发射器只需声明弹体可接受的交互。 */
import type { Powers } from './powers.ts'
import type { Arena } from '../arena.ts'
import type { Bullet, Contact } from './model.ts'
import { distanceSquared, roundness } from './geometry.ts'

/** @brief 发射的友方弹和移动靶使用相对路径扫掠。耐久降为零才破坏。 */
export function shoot(a: Arena, b: Bullet, oldX: number, oldY: number, angle: number) {
  if (!b.durability || a.mode !== 'shot' || (b.altitude && b.altitude[0] > 0)) return false
  for (const r of a.soul.powers.rounds) {
    if (r.spent) continue
    const d = distanceSquared(b, oldX - r.previousX, oldY - r.y, b.x - r.x, b.y - r.y, angle)
    if (d > (roundness(b) + r.radius) ** 2) continue
    r.spent = true
    b.durability = Math.max(0, b.durability - r.power)
    if (b.durability === 0) return true
  }
  return false
}

/** @brief 格挡后需要再次抵挡的弹体先飞离盾牌，再从另一侧入场。 */
export function returnVolley(a: Arena, b: Bullet, dt: number) {
  if (!b.rebound) return
  b.rebound = Math.max(0, b.rebound - dt)
  if (b.rebound > 0) return
  const angle = Math.atan2(b.dy, b.dx) + Math.PI / 2
  const speed = Math.max(100, Math.hypot(b.dx, b.dy))
  const x = Math.cos(angle),
    y = Math.sin(angle)
  const box = a.box
  const r = Math.min(
    ((box.right - box.left) * 0.48) / (Math.abs(x) || 1e-9),
    ((box.bottom - box.top) * 0.48) / (Math.abs(y) || 1e-9),
  )
  b.x = a.x + r * x
  b.y = a.y + r * y
  b.dx = -x * speed
  b.dy = -y * speed
}

function block(a: Arena, b: Bullet, x: number, y: number): Contact['kind'] | undefined {
  const power = a.soul.powers
  // 只允许从盾牌外侧入射，无法用背后的盾追补一次漏防。
  const d = Math.hypot(x, y)
  if (d <= a.radius || x * b.dx + y * b.dy >= 0) return
  const facing = (x * Math.cos(power.guard) + y * Math.sin(power.guard)) / d
  if (facing < Math.cos(Math.PI / power.sides) - 1e-8) return
  const perfect = power.heldFor <= (power.sides === 8 ? 0.2 : 0.135)
  if (b.blocks && b.blocks > 1) {
    b.blocks--
    b.rebound = 0.17
    b.dx = -b.dx
    b.dy = -b.dy
  } else b.alive = false
  return perfect ? 'perfect' : 'guard'
}

/** @brief 返回挡下的攻击种类。未挡下时交给普通命中和近擦逻辑。 */
export function defend(
  a: Arena,
  b: Bullet,
  dt: number,
  d: number,
  x: number,
  y: number,
): Contact['kind'] | undefined {
  const power = a.soul.powers,
    r = roundness(b)
  if (a.mode === 'guard' && b.blocks !== false && d <= (26 + r) ** 2) return block(a, b, x, y)
  if (a.mode === 'dash' && b.dash && d <= (a.radius + 6 + r) ** 2) {
    if (b.dash === 'bounce' ? !power.launch(b.x) : !power.dashing) return
    b.alive = false
    return b.dash
  }
  if (a.mode === 'light' && b.exposure && power.light > 0 && d <= (power.light + r) ** 2) {
    b.lit += dt
    if (b.lit + 1e-9 >= b.exposure) {
      b.alive = false
      return 'purify'
    }
  }
}

/** @brief 主动防御收益，不和近擦叠加。 */
export function defenseAward(kind: Contact['kind'], powers?: Powers) {
  if (kind === 'bounce' && powers) return 1 + Math.min(4, powers.bounce.combo)
  if (kind === 'parry' && powers?.dashControl === 'release') return 1 + Math.round(powers.momentum * 3)
  return kind === 'perfect' || kind === 'parry' ? 2 : kind === 'guard' ? 0.5 : 1
}
