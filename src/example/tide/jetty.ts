/** @file 落日下的栈桥。木板、门闸与纸页的包边都由同一份地图坐标生成。 */
import type { PixelGeometry } from '../../player/space/model.ts'
import { board, foot, stepPlate, planks, seal } from './layout.ts'
import {
  Mason,
  ink,
  plum,
  shadow,
  violet,
  copper,
  brass,
  gold,
  pale,
  jade,
  light,
  blue,
  darkIron,
  metal,
  gilt,
} from './solid.ts'
import { random } from '../../kit/art/pixel.ts'

function support(m: Mason, x: number, y: number) {
  for (const side of [-1, 1]) {
    m.beam(x, y, -96, x + side * 43, -23, 10, ink)
    m.beam(x, y + 1, -94, x + side * 43, -21, 3, shadow)
  }
  m.box(x - 10, y - 10, -116, 20, 20, 94, darkIron)
  for (const z of [-79, -46, -32]) {
    m.box(x - 13, y - 13, z, 26, 26, 7, metal)
    m.facade(x - 3, y + 14, z + 2, 5, 4, brass)
  }
}

function lightPost(m: Mason, x: number, y: number, h: number, bulb: boolean) {
  m.box(x - 7, y - 7, 0, 14, 14, h, darkIron)
  m.box(x - 8, y - 8, h - 8, 16, 16, 4, metal)
  m.box(x - 9, y - 9, h - 2, 18, 18, 4, gilt)
  if (!bulb) return
  m.box(x - 6, y - 6, h + 1, 12, 12, 19, { top: pale, front: gold, left: brass, right: brass })
  m.facade(x - 3, y + 7, h + 4, 6, 13, pale)
  m.box(x - 9, y - 9, h + 20, 18, 18, 4, darkIron)
  m.box(x - 3, y - 3, h + 24, 6, 6, 6, gilt)
}

const wood = [0x433555, 0x493352, 0x4b3657, 0x523758, 0x493459, 0x443155]
export function jetty(stage: PixelGeometry) {
  const m = new Mason(stage, 'jetty')
  const { x, y, end, front } = board,
    w = end - x,
    d = front - y
  const rnd = random(57)
  // 可见的侧壁和潮汐下露出的桥墩。
  m.box(x, y, -26, w, d, 26, { top: 0x271e3d, left: shadow, front: ink, right: plum })
  m.facade(x, front + 0.2, -8, w, 5, violet)
  m.facade(x, front + 0.2, -22, w, 5, 0x2e2045)
  m.facade(x, front + 0.3, -14, w, 2, 0x815073)
  for (let i = 0; i < 8; i++) support(m, x + 26 + i * 96, front - 6)
  for (let i = 0; i < 22; i++) {
    const left = x + 8 + i * 33
    m.facade(left, front + 0.4, -21, 5, 16, plum)
    m.facade(left + 1, front + 0.6, -17, 3, 4, brass)
  }
  // 不重复的拼板纹理。板缝用深色负空间，纹理不遮住人物。
  for (let i = 0; i < 22; i++) {
    const a = x + i * 33
    m.ground(a, y, 0.2, 31, d, wood[Math.floor(rnd() * wood.length)])
    const brk = Math.round(33 + rnd() * 146)
    m.ground(a, y + brk, 0.3, 31, 2, plum)
    m.ground(a + 2, y + brk + 2, 0.4, 26, 2, 0x624064)
    m.ground(a, y, 0.5, 2, d, 0x674368)
    for (let j = 0; j < 3; j++)
      m.ground(
        a + 4 + rnd() * 22,
        y + 2 + rnd() * (d - 49),
        0.6,
        2,
        6 + rnd() * 39,
        j % 2 ? 0x5e4265 : 0x362849,
      )
  }
  for (const q of [y + 14, front - 31]) {
    m.ground(x, q, 0.7, w, 15, plum)
    m.ground(x, q + 2, 0.8, w, 3, copper)
    m.ground(x, q + 7, 0.8, w, 4, 0x553256)
    for (let j = 0; j < 16; j++) {
      const a = x + 19 + j * 45
      m.ground(a, q, 0.9, 8, 13, shadow)
      m.ground(a + 2, q + 5, 1, 4, 4, brass)
    }
  }
  // 远端一排旧系缆桩，轮廓落在水面上。
  for (let i = 0; i < 7; i++) {
    const x = 42 + i * 110
    const h = i % 3 ? 31 : 59
    m.quad(
      plum,
      [x - 7, y + 9, 1.1],
      [x + 7, y + 9, 1.1],
      [x + 9 + h * 0.64, y + 12 + h, 1.1],
      [x - 7 + h * 0.64, y + 12 + h, 1.1],
    )
    lightPost(m, x, y + 8, h, i % 3 === 0)
    if (i === 6) break
    for (let j = 0; j < 4; j++) {
      const rope = (n: number) => 22 - 12 * Math.sin((n * Math.PI) / 4)
      m.beam(x + 27.5 * j, y + 6, rope(j), x + 27.5 * (j + 1), rope(j + 1), 3, ink)
    }
  }
  // 纸签与邮戳散落在旧货架附近。
  for (const [a, b] of [
    [78, 210],
    [382, 193],
    [498, 300],
    [483, 316],
    [662, 331],
  ]) {
    m.quad(
      0x925675,
      [a - 6, b + 2, 1.3],
      [a + 8, b - 4, 1.3],
      [a + 13, b + 7, 1.3],
      [a - 1, b + 13, 1.3],
    )
    m.ground(a + 5, b, 1.4, 4, 4, copper)
  }
  for (const [a, b, z] of [
    [55, 172, 0],
    [91, 172, 0],
    [83, 173, 35],
    [450, 171, 0],
    [482, 168, 0],
  ]) {
    const v = b + 31
    m.box(a, b, z, 32, 30, 34, { top: 0xb4645d, left: 0x8b4551, front: 0x723552, right: plum })
    m.facade(a + 3, v, z + 4, 26, 26, shadow)
    for (const e of [3, 29]) m.beam(a + e, v + 1, z + 4, a + 32 - e, z + 30, 4, 0x99515a)
    m.facade(a + 19, v + 2, z + 15, 10, 8, 0xdb8963)
    m.ground(a + 5, b, z + 34.2, 4, 30, copper)
  }
  for (const x of [36, 732]) lightPost(m, x, front - 7, 31, true)
}

/** @brief 跨过踏板后，横向的金属路标在折页时沿高度展开。 */
export function bridge(stage: PixelGeometry, fold: number, rung: boolean, open: boolean) {
  const m = new Mason(stage, 'bell')
  const { x, y } = stepPlate
  for (const [r, col] of [
    [36, ink],
    [32, brass],
    [28, plum],
    [22, rung ? blue : shadow],
    [16, rung ? jade : gold],
    [10, rung ? light : copper],
  ]) {
    const z = 2 + (36 - r) * 0.02
    m.quad(col, [x - r, y, z], [x, y - r, z], [x + r, y, z], [x, y + r, z])
  }
  if (fold > 0.005) {
    for (const s of planks) {
      const a = s.x - s.length / 2,
        y = board.front - 28
      const z = (foot - s.y + 3) * fold
      const plank = new Mason(stage, s.id)
      plank.box(a, y, z - 14, s.length, 25, 14, darkIron)
      plank.facade(a, y + 26, z - 5, s.length, 4, rung ? light : gold)
      plank.facade(a, y + 26, z - 9, s.length, 3, rung ? blue : copper)
      for (const u of [a, a + s.length - 12]) {
        plank.box(u, y, z - 18, 12, 26, 17, metal)
        plank.facade(u + 2, y + 27, z - 13, 8, 8, ink)
        plank.facade(u + 4, y + 28, z - 11, 4, 4, rung ? jade : gold)
      }
    }
  }
  if (fold > 0.02) {
    // 关闭时侧面投影是一条竖向的能量闸，阻挡范围与地图格的 x 一致。
    const screen = new Mason(stage, 'locks')
    const level = 226 * fold
    const x = seal.x,
      y = board.front - 3
    if (!open) {
      screen.box(x + 6, y - 5, 0, 8, 8, level, { top: pale, front: 0xc5325a, left: plum, right: ink })
      screen.facade(x + 8, y + 4, 0, 3, level, 0xff8672)
      for (let i = 0; i <= 4; i++) {
        const h = (level * i) / 4
        screen.box(x, y - 6, h - 2, 20, 12, 9, darkIron)
        screen.facade(x + 4, y + 8, h, 12, 4, 0xff4669)
      }
    }
    if (fold > 0.98) return
  }
  const gate = new Mason(stage, 'locks')
  const a = seal.x + seal.width / 2
  gate.ground(a - 10, board.y, 1, 20, board.front - board.y, ink)
  gate.ground(a - 2, board.y, 1.2, 4, board.front - board.y, open ? jade : copper)
  if (open) return
  const ht = (1 - fold) * 56
  for (let i = 0; i <= 4; i++) {
    const b = board.y + 12 + i * 48
    gate.box(a - 5, b - 5, 1, 10, 10, ht, darkIron)
    gate.box(a - 7, b - 7, ht, 14, 14, 6, metal)
    gate.ground(a - 4, b - 4, ht + 6.2, 8, 8, 0xff5867)
    if (i === 4) break
    for (const j of [-1, 1]) {
      const k = ht * (j === 1 ? 0.84 : 0.11),
        l = ht - k
      gate.quad(
        0xa93357,
        [a + 6 * j, b, k],
        [a + 6 * j, b + 48, l],
        [a + 6 * j, b + 48, l + 5],
        [a + 6 * j, b, k + 5],
      )
      gate.quad(
        j > 0 ? 0xfd5774 : 0xc53d68,
        [a + 6 * j - 3, b, k + 5],
        [a + 6 * j - 3, b + 48, l + 5],
        [a + 6 * j + 3, b + 48, l + 5],
        [a + 6 * j + 3, b, k + 5],
      )
    }
  }
}
