/** @file 回潮。规则只读取游戏时钟，无需 Canvas、声音或角色 ID。 */
import type { Arena, GameScope, Point } from 'project-ultra'

/** @brief 所有长度使用游戏内的逻辑像素，时间使用秒。 */
export const settings = { lifetime: 3, speed: 490, timeout: 1, minimum: 18 }

/** @brief 只有模拟可以改变标记。画笔通过返回的读取函数观察它。 */
export interface Mark extends Point {
  until: number
  pulling: boolean
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** @brief 每个战场独立保存一次有效擦弹的位置。 */
export function installRecall(arena: Arena, scope: GameScope) {
  let mark: Mark | undefined
  let held = false
  scope.on('bullet:contact', ({ data }) => {
    const { contact } = data
    if (data.arena !== arena || contact.kind !== 'graze' || arena.mode !== 'free' || mark) return
    mark = {
      x: contact.soulX,
      y: contact.soulY,
      until: arena.time + settings.lifetime,
      pulling: false,
    }
  })
  // 共用事件总线时按对象身份过滤。先看到按键的上升沿才允许召回。
  scope.on(
    'arena:step',
    ({ data }) => {
      const down = data.held.has('ok')
      const pressed = down && !held
      held = down
      if (!mark) return
      const box = arena.box
      const r = arena.radius
      const clipped =
        mark.x < box.left + r ||
        mark.x > box.right - r ||
        mark.y < box.top + r ||
        mark.y > box.bottom - r
      if (
        arena.mode !== 'free' ||
        clipped ||
        arena.time >= mark.until ||
        (mark.pulling && distance(mark, arena) < 0.001)
      ) {
        mark = undefined
      } else if (pressed && !mark.pulling && distance(mark, arena) >= settings.minimum) {
        mark.pulling = true
        mark.until = arena.time + settings.timeout
      }
    },
    { target: arena },
  )
  // 只返回这一小步的目标。穿过另一枚弹体仍然会受伤。
  arena.motion.patch((next, { from, dt }) => {
    if (arena.mode !== 'free' || !mark?.pulling) return next
    const d = distance(mark, from)
    if (d <= settings.speed * dt) return { x: mark.x, y: mark.y }
    const t = (settings.speed * dt) / d
    return { x: from.x + (mark.x - from.x) * t, y: from.y + (mark.y - from.y) * t }
  }, scope)
  return (): Readonly<Mark> | undefined => mark
}
