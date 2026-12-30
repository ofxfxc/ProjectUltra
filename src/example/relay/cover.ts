/** @file 标题画面的码头、水纹、来电与邮差。 */
import { Pixel, layer, random } from '../../kit/art/pixel.ts'
import type { Ink } from '../../player/paint.ts'
import { courier } from './courier.ts'
import { inlet, tide } from './inlet.ts'
import { phone } from './props.ts'
import { blue, ink, navy, shell, cable, brass } from './pose.ts'

let sky: HTMLCanvasElement | undefined
let wharf: HTMLCanvasElement | undefined

function plank(p: Pixel) {
  const rand = random(113)
  p.rect(0, 141, 384, 76, ink)
  for (let i = 0; i < 13; i++) {
    const y = 142 + i * (4 + i * 0.18)
    p.rect(0, y, 384, 3 + Math.round(i * 0.3), i % 2 ? '#242146' : '#2a2851')
    for (let j = 0; j < 90; j++) {
      const x = Math.floor(rand() * 384)
      const tint =
        Math.abs(x - 319) < 12 + rand() * 19 ? brass : Math.abs(x - 271) < 4 + rand() * 40 ? shell : blue
      p.rect(
        x,
        y + rand() * (2 + i * 0.26),
        1 + rand() * 9,
        1,
        rand() > 0.55 ? tint + '55' : '#09092774',
      )
    }
  }
  for (const y of [122, 132]) {
    p.rect(0, y, 384, 3, ink)
    p.rect(0, y, 384, 1, blue)
  }
  for (let i = -1; i < 8; i++) {
    const x = 33 + i * 52
    p.rect(x, 114, 5, 31, ink)
    p.rect(x, 116, 2, 24, navy)
    p.rect(x - 1, 114, 7, 4, ink)
    p.rect(x, 114, 5, 1, shell)
  }
  for (const y of [-16, -3]) cable(p, -10, -12, 396, y, 16 + Math.abs(y), ink)
  for (const y of [0, 1]) cable(p, 205, y - 19, 383, y - 5, 43, ink)
  p.rect(371, 0, 9, 148, ink)
  p.rect(371, 0, 2, 142, navy)
  p.rect(363, 12, 21, 5, ink)
  p.rect(364, 13, 3, 2, blue)
  p.oval(319, 181, 39, 7, '#050414ae')
  p.oval(263, 193, 25, 4, '#050414db')
}

/** @brief 倒映在栈桥上的公用电话，快门和雨点只依赖传入的时间。 */
export function nightCover(c: Ink, t: number) {
  sky ??= layer((p) => inlet(p, false))
  wharf ??= layer(plank)
  c.save()
  c.imageSmoothingEnabled = false
  const p = new Pixel(c)
  c.save()
  c.translate(768, 0)
  c.scale(-1, 1)
  c.drawImage(sky, 0, 0)
  c.scale(2, 2)
  tide(p, t, false)
  c.restore()
  c.drawImage(wharf, 0, 0)
  c.save()
  c.translate(638, 362)
  c.scale(5, 5)
  phone(p, t, false)
  c.restore()
  c.save()
  c.translate(638, 362)
  c.scale(2, 2)
  p.rect(-18, -96, 37, 5, '#fee5a3')
  for (let i = 0; i < 4; i++) p.rect(-8 + 5 * i, -95, 3, 3, i === 1 ? '#d46236' : '#74233c')
  p.rect(-19, -87, 39, 2, '#7b1738')
  p.rect(18, -98, 2, 56, '#ea6889')
  p.rect(15, -40, 5, 1, '#ff827d')
  p.rect(-16, -44, 9, 1, '#ff7e72')
  p.rect(0, -78, 8, 1, '#354884')
  p.rect(9, -78, 4, 1, '#8192af')
  p.rect(-8, -49, 26, 2, ink)
  p.rect(-7, -48, 17, 1, shell)
  p.rect(-8, -26, 3, 18, blue)
  p.rect(-20, -6, 42, 2, navy)
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6
    p.oval(3 + 10 * Math.cos(a), -62 + 10 * Math.sin(a), 1, 1, ink)
  }
  c.restore()
  c.save()
  c.translate(524, 386)
  c.scale(4, 4)
  courier(p, t, -1, false, false)
  c.restore()
  c.scale(2, 2)
  for (let i = 0; i < 61; i++) {
    const seed = t * (0.93 + (i % 7) * 0.05) + i * 0.479
    const x = (i * 127 + Math.floor(seed) * 31) % 384
    const y = (seed % 1) * 216
    if (y < 177) p.line(x, y, x - 3, y + 8, '#b6e3ff50')
    else {
      const gap = ((seed * 7) % 1) * 4
      p.rect(x + gap, (y % 2) + 165 + (i % 48), 2, 1, '#80c0ec7a')
      p.rect(x - gap, (y % 2) + 165 + (i % 48), 2, 1, '#80c0ec7a')
    }
  }
  c.restore()
}
