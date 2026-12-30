/** @file 航标钟楼。塔顶透镜、表盘和指针各自占据真实的深度。 */
import { Transform3 } from '../../engine/view/transform.ts'
import { PixelModel, type PixelGeometry } from '../../player/space/model.ts'
import type { PixelStage } from '../../player/space/stage.ts'
import { clock } from './layout.ts'
import {
  Mason,
  ink,
  plum,
  violet,
  copper,
  brass,
  gold,
  pale,
  jade,
  light,
  blue,
  ocean,
  darkIron,
  gilt,
} from './solid.ts'

const paint = [0xf69972, 0xbe5360, 0x972957, 0x59204c, 0x3d2144]
const panel = [0xffc18a, 0xf68d70, 0xe96b66, 0x9b4456, 0x54305a]
const dark = [0x7e516b, violet, 0x33204b, plum, ink]
const shine = [pale, gold, brass, copper, 0x713553]
const dialZ = 93,
  radius = 32

export function lighthouse(stage: PixelGeometry, lit: boolean) {
  const m = new Mason(stage, 'tower')
  const { x, y } = clock
  // 石砌底座和镶边。不同高度的建筑与栈桥共用深度测试。
  m.drum(x, y, -76, 84, 74, 86, dark)
  m.drum(x, y, 8, 76, 76, 6, shine)
  m.drum(x, y, 14, 72, 56, 39, paint)
  m.drum(x, y, 53, 58, 58, 9, dark)
  m.drum(x, y, 61, 57, 48, 60, panel)
  m.drum(x, y, 121, 48, 48, 8, paint)
  m.drum(x, y, 129, 55, 63, 9, dark)
  m.drum(x, y, 138, 64, 64, 4, shine)
  m.drum(x, y, 142, 64, 47, 7, dark)
  // 塔门、门框和把手。
  const front = y + 67
  m.box(x - 22, front - 18, 1, 44, 19, 39, darkIron)
  m.facade(x - 15, front + 2, 1, 30, 34, ink)
  for (const a of [-1, 1]) {
    m.facade(x + 16 * a - 1, front + 2, 2, 3, 33, brass)
    m.facade(x + 8 * a - 5, front + 3, 2, 10, 30, plum)
    m.facade(x + 6 * a - 2, front + 4, 14, 4, 5, lit ? light : gold)
  }
  m.facade(x - 18, front + 2, 34, 36, 4, gold)
  for (let i = 0; i < 3; i++) m.box(x - 25 - i * 4, front + i * 7, 0, 50 + i * 8, 8, 8 - i * 3, darkIron)
  for (const a of [-1, 1]) {
    const u = x + a * 39
    m.box(u - 5, y + 24, 18, 10, 14, 26, darkIron)
    m.facade(u - 2, y + 39, 20, 4, 19, lit ? light : brass)
    m.facade(u - 5, y + 40, 27, 10, 3, ink)
  }
  const cy = y + 55
  for (const [r, hue, d] of [
    [radius + 6, ink, 0],
    [radius + 3, brass, 1],
    [radius, gold, 2],
    [radius - 3, plum, 3],
    [radius - 7, ink, 4],
  ]) {
    m.quad(
      hue,
      ...Array.from({ length: 16 }, (_, i): [number, number, number] => {
        const a = ((i + 0.5) * Math.PI) / 8
        return [x + r * Math.sin(a), cy + d, dialZ + r * Math.cos(a)]
      }),
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a),
      r = i % 3 ? 21 : 17
    m.beam(
      x + s * r,
      cy + 5,
      dialZ + c * r,
      x + s * 26,
      dialZ + c * 26,
      i % 3 ? 2 : 4,
      i % 3 ? gold : pale,
    )
  }
  // 环廊和玻璃。玻璃的背面仍由透镜照亮。
  m.drum(x, y, 148, 36, 36, 9, paint)
  m.drum(
    x,
    y,
    156,
    30,
    30,
    32,
    lit ? [pale, light, pale, jade, blue] : [gold, brass, pale, brass, copper],
  )
  m.drum(x, y, 187, 38, 42, 7, shine)
  m.drum(x, y, 193, 46, 38, 5, dark)
  m.drum(x, y, 198, 38, 9, 21, paint)
  m.drum(x, y, 218, 11, 6, 5, shine)
  m.box(x - 2, y - 2, 221, 4, 4, 25, gilt)
  m.box(x - 4, y - 4, 243, 8, 8, 6, gilt)
  for (let i = -3; i <= 3; i++) {
    const a = (i * Math.PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a)
    m.box(x + s * 57 - 1, y + c * 57 - 1, 142, 3, 3, 19, darkIron)
    if (i !== 0) m.box(x + s * 32 - 2, y + c * 32 - 2, 153, 4, 4, 36, darkIron)
    if (i === 3) break
    const b = a + Math.PI / 6
    m.quad(
      ink,
      [x + s * 57, y + c * 57, 158],
      [x + Math.sin(b) * 57, y + Math.cos(b) * 57, 158],
      [x + Math.sin(b) * 57, y + Math.cos(b) * 57, 161],
      [x + s * 57, y + c * 57, 161],
    )
  }
}

function pointer(length: number, width: number, ink: number) {
  const r = width / 2
  return new PixelModel((s) =>
    new Mason(s, 'tower').quad(ink, [r, 0, 0], [r, 0, length], [-r, 0, length], [-r, 0, 0]),
  )
}
const axle = new Transform3({ x: clock.x, y: clock.y + 62, z: dialZ })
const minute = pointer(21, 3, brass),
  hour = pointer(15, 5, pale)

export function hands(stage: PixelStage, angle: number, lit: boolean, time: number) {
  const m = new Mason(stage, 'tower'),
    { x, y } = clock
  // 长针在短针前半个单位。两针重合时也保留稳定的遮挡次序。
  minute.draw(stage, {
    transform: axle.child({ y: 0.5, rotation: { y: angle } }),
    color: lit ? () => jade : undefined,
  })
  hour.draw(stage, { transform: axle.child({ rotation: { y: angle / 12 + 2.5 } }) })
  m.facade(x - 3, y + 63, dialZ - 3, 6, 6, lit ? light : gold)
  const v = Math.sin(time * 5.4) * 3
  m.quad(
    lit ? light : 0xff4164,
    [x - 2, y, 242],
    [x - 16, y, 243 + v],
    [x - 36, y, 236 - v],
    [x - 20, y, 232 + v],
    [x - 2, y, 231],
  )
  m.facade(x - 19, y + 1, 235 + v, 9, 3, pale)
  if (lit) m.facade(x - 4, y + 39, 160, 8, 22, ocean)
}
