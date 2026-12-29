/** @file 钟底的三种攻击。黑暗战内没有普通擦弹收入，灯籽照亮后要靠近才能拾取。 */
import { beam, drop, sequence, type WaveFactory, type Shot } from '../../engine/index.ts'

const field = {
  box: { left: 250, right: 518, top: 35, bottom: 235 },
  radius: 5,
  duration: 6,
  invincibility: 0.86,
}
const seed: Pick<Shot, 'exposure' | 'reward' | 'kind' | 'onEvent' | 'damage' | 'radius'> = {
  kind: 'wick',
  radius: 8,
  damage: 11,
  exposure: 0.27,
  reward: 0,
  onEvent(contact, _, a) {
    if (contact.kind === 'purify')
      drop(a, contact, { tp: 4, attract: 54, speed: 132, lifetime: 1.65, kind: 'spark' })
  },
}

/** @brief 四周的灯籽追瞄一次。白色鱼骨穿光而过，必须自行躲开。 */
export const bloom: WaveFactory = () => ({
  ...field,
  mode: 'light',
  duration: 6.7,
  pattern: sequence({
    at: 0.04,
    repeat: 12,
    interval: 0.415,
    fire(a, i) {
      const rad = i * 2.38 + 0.7,
        x = 384 + 112 * Math.cos(rad),
        y = 135 + 92 * Math.sin(rad)
      const dir = Math.atan2(a.y - y, a.x - x)
      const hard = i === 3 || i === 8
      const speed = hard ? 92 : 69
      a.emit({
        x,
        y,
        dx: speed * Math.cos(dir),
        dy: speed * Math.sin(dir),
        ...(hard ? { kind: 'fishbone', radius: 6, angle: dir, damage: 9, warning: 0.24 } : seed),
      })
    },
  }),
})

/** @brief 四向护盾拦截钓钩。交错的金色双钩会退后再来一次。 */
export const coils: WaveFactory = () => ({
  ...field,
  mode: 'guard',
  duration: 7,
  pattern: sequence({
    at: 0.05,
    interval: 0.64,
    repeat: 10,
    fire(a, i) {
      const dir = ([2, 3, 0, 1, 1, 0, 3, 2, 3, 1][i] * Math.PI) / 2
      const dx = Math.cos(dir),
        dy = Math.sin(dir),
        twice = i === 2 || i === 6
      a.emit({
        x: 384 + 90 * dx,
        y: 135 + 90 * dy,
        dx: -99 * dx,
        dy: -99 * dy,
        damage: 10,
        radius: 7,
        blocks: twice ? 2 : 1,
        kind: twice ? 'doubleHook' : 'hook',
        angle: dir + Math.PI,
        tick(b) {
          b.angle = Math.atan2(b.dy, b.dx)
        },
      })
    },
  }),
})

/** @brief 先标出玩家横坐标，再从钟底拉起射线。相邻灯籽可净化，取走前要留意预警。 */
export const haul: WaveFactory = () => ({
  ...field,
  mode: 'light',
  duration: 6.7,
  pattern: sequence({
    at: 0.12,
    interval: 1.16,
    repeat: 5,
    fire(a, i) {
      const x = a.x
      beam(a, {
        from: { x, y: 30 },
        to: { x, y: 240 },
        width: 15,
        warning: 0.68,
        active: 0.3,
        shot: { damage: 14 },
      })
      for (const dir of [-1, 1]) {
        const y = dir < 0 ? 38 : 232
        const px = Math.max(266, Math.min(502, x + dir * (i % 2 ? 48 : -48)))
        a.emit({ ...seed, x: px, y, dx: 0, dy: -dir * 79 })
      }
    },
  }),
})
