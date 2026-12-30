/** @file 屋顶上的两人。行走以接地时钟驱动，呼吸、眨眼和风保持各自的节拍。 */
import {
  type Pixel,
  sheet,
  at,
  tile,
  box,
  ink,
  navy,
  dark,
  slate,
  plum,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
  teal,
} from './ink.ts'
import { head, type Look, skin } from './heads.ts'

function tail(p: Pixel, x: number, y: number, phase: number) {
  const tune = [0, 1, 2, 1, 0, -1, -2, -1]
  for (let i = 0; i < 12; i++) {
    const d = tune[(phase + (i >> 1)) % 8]
    const a = y + Math.round((i * (d - 4)) / 12)
    const b = x - i
    p.rect(b, a, 1, i >= 10 ? 4 : 5, ink)
    if (i < 11) p.rect(b, a + 1, 1, i === 10 ? 1 : 3, i % 5 === 4 ? lamp : i < 6 ? coral : amber)
  }
}
function boots(p: Pixel, look: Look, stride: number, knee: number, speed: boolean) {
  for (const sign of [-1, 1]) {
    const high = sign * knee > 0
    const step = look.side ? stride * (speed ? 6 : 4) * sign : 2 * sign
    const floor = high ? (speed ? 29 : 31) : 33
    if (high || !look.side || step === 0) {
      const u = look.side && sign === -1 ? -2 : step
      p.rect(u - 2, 23, 4, floor - 23, ink)
      p.rect(u - 1, 25, 2, floor - 25, look.shadow ? navy : dark)
    } else {
      for (let j = 0; j < 5; j++) p.line(j - 2, 25, step + j - 2, floor - 2, ink)
      p.line(0, 25, step, floor - 2, dark)
    }
    const x = step - 2
    const face = look.shadow ? navy : sign < 0 && look.side ? brick : coral
    box(p, x, floor - 4, 5, 5, ink, face)
    if (look.side) {
      p.rect(x + 4, floor - 2, 2, 3, ink)
      p.rect(x + 4, floor - 2, 1, 1, face)
    }
    p.rect(x + 1, floor - 3, 3, 1, look.shadow ? dark : look.back ? brick : zest)
  }
}
function cape(p: Pixel, look: Look, step: number) {
  const { side, shadow, back, sway } = look
  const high = shadow ? dark : gold,
    base = shadow ? navy : amber,
    low = shadow ? ink : brick
  tile(
    p,
    base,
    ink,
    [-6, 14],
    [6, 14],
    [side ? 5 : 7, 22],
    [side ? 6 : 8, 26],
    [0, 27],
    [-10 + sway, 26],
    [-7, 21],
  )
  p.rect(-6, 16, 11, 8, base)
  p.rect(-5, 18, 3, 3, high)
  p.rect(-5, 23, 11, 2, high)
  p.rect(-7, 25, 14, 1, low)
  p.rect(-6, 26, 10, 1, low)
  if (back) {
    p.oval(0, 18, 6, 4, low)
    p.oval(0, 17, 5, 4, base)
    p.rect(-2, 20, 5, 1, high)
  } else {
    const x = side ? 4 : 0
    p.rect(x - 1, 18, 1, 7, low)
    p.rect(x, 18, 1, 6, high)
    for (const y of [19, 22]) p.rect(x, y, 1, 1, shadow ? slate : plum)
  }
  if (side) {
    const x = -3 + step * 2
    tile(p, base, ink, [-4, 17], [0, 17], [x + 3, 22], [x - 1, 23])
    p.rect(-3, 17, 2, 2, high)
    box(p, x - 1, 22, 4, 4, ink, shadow ? navy : skin)
  } else {
    for (const sign of [-1, 1]) {
      const x = sign * 7,
        y = 19 - sign * step
      box(p, x - 2, y, 5, 6, ink, base)
      box(p, x - 1, y + 4, 4, 4, ink, shadow ? navy : skin)
      p.rect(x - 1, y + 1, 2, 1, high)
    }
  }
  if (shadow) {
    p.oval(0, 18, 8, 2, ink)
    p.oval(0, 17, 7, 2, amber)
    p.rect(-5, 18, 11, 1, zest)
    p.rect(-2, 19, 4, 1, coral)
    box(p, -7, 16, 5, 4, plum, gold)
    p.rect(-6, 20, 2, 3, amber)
  } else {
    p.oval(0, 16, 7, 2, brick)
    p.oval(0, 15, 7, 2, zest)
    p.rect(-4, 16, 4, 1, peach)
    p.rect(2, 16, 3, 1, peach)
    if (!back) p.rect(side ? 3 : -1, 17, 2, 2, teal)
  }
}
/** @brief 每个方向共享静止、走路、跑动三个标签。左转由播放器镜像右转。 */
export function body(p: Pixel, shadow: boolean, dir: number, frame: number) {
  const phase = frame & 7
  const active = frame >= 4,
    run = frame >= 12
  const blink = frame === 3
  const stride = active ? [1, 1, 0, 0, -1, -1, 0, 0][phase] : 0
  const knee = active ? [0, 1, 1, 1, 0, -1, -1, -1][phase] : 0
  const step = active ? [1, 1, 0, -1, -1, -1, 0, 1][phase] : 0
  const look = {
    shadow,
    back: dir === 1,
    side: dir === 2,
    blink,
    sway: [0, 1, 1, 0, 0, -1, -1, 0][phase],
  }
  const bob = active ? [0, -1, -1, 0, 0, -1, -1, 0][phase] * (run ? 2 : 1) : frame === 2 ? 1 : 0
  at(p, 20, 2, () => {
    p.oval(0, 32, 10, 2, ink)
    boots(p, look, stride, knee, run)
    at(p, look.side && run ? 1 : 0, bob, () => {
      if (shadow) tail(p, -5, 15, phase)
      cape(p, look, step)
      at(p, look.side && run ? 2 : 0, 1, () => head(p, look))
    })
  })
}
function walking(shadow: boolean) {
  const clips: Parameters<typeof sheet>[1] = { idle: [[0], 1], ko: [[3], 1] }
  for (const [dir, name] of ['down', 'up', 'right'].entries()) {
    const n = dir * 20
    const still = [0, 1, 2, 1, 0, 0, 1, 2, 1, 0, 1, 2, 1, 3, 0, 1]
    clips['idle.' + name] = [still.map((i) => n + i), 6]
    for (const [k, action] of ['walk', 'run'].entries())
      clips[action + '.' + name] = [Array.from({ length: 8 }, (_, i) => n + 4 + k * 8 + i), 14 + k * 5]
  }
  return sheet(
    { w: 40, h: 38, count: 60, columns: 10, paint: (p, i) => body(p, shadow, ~~(i / 20), i % 20) },
    clips,
  )
}
export const tang = () => walking(false)
export const mica = () => walking(true)
