/** @file 七号座。猫耳藏在软垫，拍爪时两边扶手和脚踏板一起翻起。 */
import {
  type Pixel,
  local,
  tile,
  facet,
  disc,
  ink,
  plum,
  navy,
  fog,
  port,
  wine,
  tango,
  tomato,
  blush,
  brown,
  gold,
  butter,
  chalk,
  aqua,
} from './light.ts'
import { player, type Pose } from './ensemble.ts'

function shield(p: Pixel, n: number) {
  tile(p, gold, ink, [-7, -3], [-4, -6], [4, -6], [8, -2], [6, 4], [0, 6], [-6, 4])
  p.line(-4, -5, 4, -5, butter)
  p.rect(-3, -3, 7, 2, ink)
  p.line(2, -1, -1, 3, ink)
  p.line(3, -1, 0, 3, ink)
  if (n === 2) p.star(5, -3, 2, chalk)
}
function paw(p: Pixel, up: boolean) {
  p.oval(0, 0, 6, 6, ink)
  p.oval(0, 0, 5, 5, blush)
  p.oval(-1, 0, 4, 4, butter)
  for (let i = -1; i <= 1; i++) disc(p, i * 3, -2 + Math.abs(i), 1, up ? tango : brown)
  p.oval(0, 2, 2, 1, up ? tango : brown)
}
function seatPose(p: Pixel, a: Pose) {
  const lift = a.breath + a.hit + a.tired * 2
  for (const flip of [false, true])
    local(p, 0, 0, flip, () => {
      p.rect(11, -19, 7, 18, ink)
      p.rect(12, -12, 3, 10, navy)
      p.rect(12, -12, 1, 10, fog)
      p.rect(8, -4, 14, 5, ink)
      p.rect(9, -3, 12, 1, gold)
    })
  local(p, a.hit * 2 - a.draw, -33 + lift, false, () => {
    const end = 31 + a.phase + a.draw
    for (const [r, color] of [
      [4, ink],
      [3, wine],
      [1, tomato],
    ] as const) {
      for (let j = 0; j < 16; j++) {
        const t = (Math.PI * j) / 15
        const x = 14 + Math.round((end - 14) * Math.sin(0.75 * t))
        const y = 15 - j * 2 + Math.round(7 * Math.sin(1.5 * t))
        p.oval(x, y, r, r, color)
      }
    }
    p.oval(0, -4, 22, 24, ink)
    p.oval(0, -5, 21, 22, tomato)
    p.oval(0, -4, 20, 21, tango)
    p.rect(-22, -6, 45, 25, ink)
    p.rect(-21, -7, 43, 24, wine)
    p.rect(-18, -11, 37, 25, tango)
    for (const flip of [false, true])
      local(p, 0, 0, flip, () => {
        const v = -31 + a.tired * 5 + a.hit
        tile(p, wine, ink, [7, -20], [19, v], [21, -9], [17, 1])
        facet(p, port, [12, -18], [18, v + 4], [19, -12])
        p.line(10, -21, 17, v + 3, tomato)
        p.line(18, -6, 18, 5, port)
        p.line(19, 1, 19, 9, tomato)
      })
    p.oval(-2, -5, 16, 12, port)
    p.oval(-2, -6, 16, 10, plum)
    for (const i of [-10, 4]) {
      if (a.blink || a.ready) {
        p.line(i - 2, -4, i, -6, butter)
        p.line(i, -6, i + 3, -4, butter)
      } else {
        p.oval(i, -6, 3, 5, ink)
        p.oval(i - 1, -6, 2, 4, a.draw ? gold : aqua)
        p.rect(i - 1, -8, 1, 5, ink)
        p.rect(i - 2, -9, 2, 2, chalk)
      }
      for (let j = 0; j < 2; j++)
        p.line(i + (i < 0 ? -2 : 3), -1 + j, i + (i < 0 ? -9 : 10), -2 + j * 3, blush)
    }
    p.rect(-5, -3, 4, 1, tomato)
    p.rect(-4, -2, 2, 1, tomato)
    if (a.speak || a.draw > 0) {
      p.oval(-3, 1, 4, 3, ink)
      p.rect(-5, 2, 5, Math.min(2, a.speak || 2), tango)
      p.rect(-7, 0, 2, 2, chalk)
      p.rect(0, 0, 2, 2, chalk)
    } else {
      p.line(-7, 0, -5, 1, blush)
      p.line(-5, 1, -3, -1, blush)
      p.line(-3, -1, 0, 1, blush)
      p.line(0, 1, 2, 0, blush)
    }
    local(p, -1, -21, false, () => shield(p, a.phase))
    const z = a.draw > 0 ? 14 - a.draw : 13
    p.oval(0, z, 24, 7, ink)
    p.oval(0, z - 1, 23, 6, wine)
    p.oval(0, z - 3, 21, 4, tomato)
    p.oval(0, z - 3, 18, 3, tango)
    p.line(-17, z + 3, 16, z + 3, brown)
    for (const flip of [false, true])
      local(p, 0, 0, flip, () => {
        const dx = flip ? Math.max(0, a.draw) * 2 : 0,
          dy = flip ? -Math.max(0, a.draw * 3) : a.breath
        tile(p, port, ink, [15, 17], [16, 5 + dy], [24 + dx, 5 + dy], [23, 18])
        p.rect(16, 16, 6, 2, brown)
        p.oval(21 + dx, 4 + dy, 7, 4, ink)
        p.oval(21 + dx, 4 + dy, 6, 3, tango)
        p.line(18 + dx, 2 + dy, 23 + dx, 2 + dy, blush)
        local(p, 22 + dx, 7 + dy, false, () => paw(p, a.draw > 0))
      })
  })
}
export function seat() {
  return player(88, seatPose)
}
