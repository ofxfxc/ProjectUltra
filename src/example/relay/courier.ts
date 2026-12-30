/** @file 戴黄雨帽的邮差。帽檐、刘海、背包、靴子使用同一组局部动作。 */
import { facet, type Pixel } from '../../kit/art/pixel.ts'
import { blue, brass, cream, gold, ink, mint, navy, pink, red, rust, shell, white } from './pose.ts'

const shadow = '#ad4632',
  skin = '#ffd0aa',
  hair = '#492543',
  dark = '#241738'

function hood(p: Pixel, t: number, talk: boolean, bright: boolean) {
  const c = p.c
  p.oval(1, -3, 10, 10, ink)
  p.oval(1, -3, 9, 9, shadow)
  p.oval(1, -4, 9, 8, brass)
  p.oval(1, -5, 8, 7, gold)
  facet(p, ink, [-9, -3], [-3, -11], [8, -8], [10, 6], [4, 4], [0, 8], [-9, 5])
  p.oval(-2, 0, 7, 6, hair)
  p.oval(-3, 1, 5, 5, skin)
  p.rect(-4, 5, 4, 1, '#f39188')
  p.oval(3, 1, 1, 2, pink)
  p.rect(3, 0, 1, 2, skin)
  p.rect(2, 3, 2, 1, mint)
  if (Math.floor(t * 2) % 9 === 1 || bright) {
    for (const x of [-8, -3]) {
      p.line(x, 1, x + 1, 0, dark)
      p.rect(x + 1, 0, 2, 1, dark)
    }
  } else {
    for (const x of [-7, -2]) {
      p.rect(x, -1, 2, 3, dark)
      p.rect(x, -1, 1, 1, white)
    }
    p.line(-3, -3, 0, -2, hair)
  }
  p.rect(-1, 2, 2, 1, pink)
  if (talk && Math.floor(t * 12) % 3 !== 0) p.oval(-4, 4, 1, 1, rust)
  else p.rect(-5, 4, 2, 1, shadow)
  facet(p, hair, [-9, -6], [2, -10], [7, -1], [4, 3], [1, -3], [-3, 0], [-3, -4], [-8, -1])
  p.line(-5, -3, -8, -1, shadow)
  p.line(0, -4, -2, -2, shadow)
  p.rect(4, -1, 2, 5, dark)
  facet(p, shadow, [1, -8], [9, -6], [11, 5], [6, 4], [6, -1])
  facet(p, brass, [2, -9], [8, -7], [10, 4], [7, 2], [6, -2])
  p.line(7, -6, 9, 1, cream)
  p.line(8, -1, 8, 2, gold)
  // 黄蜡布帽檐。
  facet(p, ink, [-13, -4], [-6, -10], [6, -9], [9, -3], [-12, -2])
  facet(p, brass, [-12, -4], [-6, -9], [5, -8], [7, -4])
  facet(p, gold, [-11, -5], [-6, -10], [4, -10], [7, -5])
  p.line(-9, -6, -5, -10, cream)
  p.line(-5, -10, 1, -10, cream)
  p.line(-11, -4, 6, -5, cream)
  p.rect(3, -9, 3, 4, red)
  p.rect(4, -9, 1, 3, white)
  c.save()
  c.translate(6, 5)
  const dx = Math.round(Math.sin(5 * t))
  p.oval(0, 1, 2, 3, hair)
  p.rect(-1, 3, 3, 1, mint)
  p.oval(dx, 5, 2, 2, hair)
  p.rect(dx, 6, 2, 1, shadow)
  c.restore()
}

/** @brief 肖像和走路使用同一个角色图层。知道物证的下落后会把信贴近胸前。 */
export function courier(p: Pixel, t: number, walk: number, seen: boolean, day: boolean, talk = false) {
  const c = p.c
  const step = walk < 0 ? 0 : Math.round(Math.sin(walk * 12) * 3)
  const bounce = Math.abs(step) > 1 ? 1 : 0
  for (const s of [-1, 1]) {
    const x = s * 3 + s * step
    p.rect(x - 2, -9, 5, 8, ink)
    p.rect(x - 1, -7, 3, 5, navy)
    p.rect(x - 1, -5, 3, 1, blue)
    p.rect(x - 4, -3, 7, 3, ink)
    p.rect(x - 3, -3, 4, 1, shell)
  }
  c.save()
  c.translate(0, -16 - bounce)
  facet(p, ink, [-6, -3], [4, -3], [12, 9], [9, 12], [-8, 12], [-9, 6])
  facet(p, shadow, [-4, -3], [4, -2], [10, 9], [8, 11], [-7, 10], [-6, 5])
  facet(p, gold, [-5, -1], [3, -3], [7, 8], [-6, 10], [-8, 6])
  p.line(-5, 2, -3, 9, brass)
  p.line(-6, 7, 7, 6, cream)
  p.rect(0, 3, 2, 2, brass)
  p.oval(7, 5, 4, 5, ink)
  p.rect(5, 1, 6, 8, rust)
  p.line(4, 4, 10, 3, brass)
  p.rect(7, 4, 2, 2, cream)
  p.line(-4, -2, 6, 5, hair)
  p.oval(-1, -1, 8, 3, ink)
  p.oval(-1, -1, 7, 2, red)
  p.line(-6, -1, 0, 0, pink)
  const hand = seen ? -5 : 0
  if (seen) {
    p.rect(-10, 1, 9, 6, ink)
    p.rect(-9, 2, 7, 4, white)
    p.line(-9, 2, -6, 4, brass)
    p.line(-6, 4, -3, 2, brass)
  }
  p.oval(1 + hand, 6 + (seen ? 0 : step), 3, 3, ink)
  p.oval(1 + hand, 6 + (seen ? 0 : step), 2, 2, gold)
  p.rect(-1 + hand, 6 + (seen ? 0 : step), 2, 2, cream)
  c.translate(0, -8 + (seen && !day ? 1 : 0))
  hood(p, t, talk, day)
  c.restore()
}
