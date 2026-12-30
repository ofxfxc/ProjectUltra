/** @file 双态机关。局部坐标每格对应两个逻辑像素，基点固定在接地处。 */
import type { Pixel } from '../art/pixel.ts'

const ink = '#110e2c',
  wood = '#6f3547',
  rim = '#d17a46',
  brace = '#f6ad4b',
  light = '#ffe69a'
const cold = '#397ea9',
  steel = '#202852',
  ice = '#91eefa'

/** @brief 铜铰链把盖子从垂直正面向后翻。暴露的内腔随开启角度扩大。 */
export function chest(p: Pixel, lift: number, time: number) {
  const angle = lift * Math.PI * 0.5
  const lid = -11 - Math.round(9 * Math.sin(angle))
  const lip = -9 - Math.round(4 * Math.sin(angle))
  p.oval(0, 0, 13, 2, '#100c2b99')
  p.rect(-12, -10, 24, 10, ink)
  p.rect(-10, -1, 4, 2, ink)
  p.rect(6, -1, 4, 2, ink)
  p.rect(-11, -9, 22, 8, wood)
  p.rect(-11, -8, 22, 2, rim)
  p.rect(-11, -3, 22, 1, '#904448')
  p.rect(-12, lid - 3, 24, lip - lid + 3, ink)
  p.rect(-10, lid - 5, 20, 2, ink)
  p.rect(-9, lid - 4, 18, 1, light)
  p.rect(-11, lid - 3, 22, lip - lid + 2, wood)
  p.rect(-10, lid - 3, 20, 1, rim)
  for (const x of [-10, 7]) {
    p.rect(x, -9, 3, 8, ink)
    p.rect(x, -8, 2, 6, brace)
    p.rect(x, -5, 1, 1, ink)
    p.rect(x, lid - 4, 3, lip - lid + 3, '#b3623d')
    p.rect(x, lid - 4, 2, lip - lid + 3, brace)
    p.rect(x, lid - 4, 1, 2, light)
  }
  if (lift > 0.12) {
    p.rect(-7, lid - 2, 14, lip - lid + 1, ink)
    p.rect(-6, lid - 1, 12, lip - lid - 1, '#46213f')
    p.rect(-11, lip, 22, -8 - lip, brace)
    p.rect(-10, lip + 1, 20, -9 - lip, ink)
    p.rect(-9, lip + 1, 18, 1, '#3a1743')
  } else {
    p.rect(-3, -12, 6, 7, ink)
    p.rect(-2, -11, 4, 5, brace)
    p.rect(-2, -11, 4, 1, light)
    p.rect(-1, -10, 2, 2, ink)
    p.rect(0, -8, 1, 1, ink)
    const shine = Math.sin(time * 3.2)
    if (shine > 0.42) p.star(-2, -11, shine > 0.87 ? 3 : 2, light)
  }
}

/** @brief 带瓷球握把和对应指示灯的拨杆。转轴不随动作平移。 */
export function lever(p: Pixel, lift: number, time: number) {
  const angle = (lift - 0.5) * 1.58
  const x = Math.round(13 * Math.sin(angle)),
    y = -6 - Math.round(13 * Math.cos(angle))
  const high = lift >= 0.5,
    signal = high ? '#64ffcc' : '#ff6b83'
  p.oval(0, 0, 12, 2, '#100c2b99')
  p.rect(-10, -6, 21, 7, ink)
  p.rect(-8, -8, 17, 2, ink)
  p.rect(-9, -5, 19, 4, steel)
  p.rect(-8, -7, 17, 2, cold)
  p.rect(-7, -7, 15, 1, ice)
  for (let i = -1; i <= 1; i++) p.line(i, -6, x + i, y, ink)
  p.line(0, -6, x, y, light)
  p.oval(x, y, 4, 4, ink)
  p.oval(x, y, 3, 3, high ? '#1e918c' : '#ad384b')
  p.oval(x, y - 1, 3, 2, signal)
  p.rect(x - 2, y - 2, 2, 1, '#ffffdc')
  p.rect(-3, -9, 7, 5, ink)
  p.rect(-2, -8, 5, 3, rim)
  p.rect(-1, -7, 3, 1, light)
  for (const dx of [-6, 6]) {
    const lit = dx > 0 === high
    p.rect(dx - 1, -4, 3, 2, lit ? signal : cold)
    if (lit) p.glow(dx, -3, 6, signal, 0.28 + 0.08 * Math.sin(time * 6))
  }
}

/** @brief 防波栏。跨过四块反光片的光点标出占地宽度。 */
export function fence(p: Pixel, lit: boolean, time: number) {
  const rail = lit ? ice : brace
  for (const x of [-12, 12]) {
    p.oval(x, 0, 5, 1, '#0b0c2899')
    p.rect(x - 2, -17, 5, 18, ink)
    p.rect(x - 1, -15, 3, 14, steel)
    p.rect(x - 1, -16, 1, 15, cold)
    p.rect(x - 2, -16, 5, 1, rail)
    p.rect(x - 3, -3, 7, 3, ink)
    p.rect(x - 2, -2, 5, 1, cold)
  }
  p.rect(-15, -14, 31, 9, ink)
  p.rect(-14, -13, 29, 6, lit ? '#164168' : wood)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) {
      const x = i * 7 - 11 - Math.floor(j / 2)
      p.rect(x, -13 + j, 4, 1, rail)
    }
  p.rect(-14, -13, 29, 1, lit ? '#ecffff' : light)
  const at = Math.floor((time * 2) % 4) * 7 - 11
  p.star(at, -13, 2, '#fff5b4')
}
