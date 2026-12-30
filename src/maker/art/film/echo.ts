/** @file 留声蟹。喇叭呼吸，钳子错拍，受惊就把眼梗收回机箱。 */
import {
  type Pixel,
  local,
  disc,
  tile,
  facet,
  wheel,
  ink,
  navy,
  coal,
  denim,
  fog,
  ice,
  aqua,
  lake,
  chalk,
  port,
  wine,
  tango,
  tomato,
  brown,
  blush,
  gold,
  butter,
} from './light.ts'
import { player, type Pose } from './ensemble.ts'

function bell(p: Pixel, a: Pose) {
  const width = 12 + Math.max(a.draw, a.speak)
  const height = width + 5
  const y = -15 + a.breath
  tile(
    p,
    brown,
    ink,
    [14, 15],
    [17, 10],
    [16, 4],
    [13, 1],
    [-width, -1],
    [-width, -24],
    [15, -12],
    [23, -3],
    [24, 11],
    [20, 17],
  )
  p.line(19, 13, 22, 9, port)
  p.line(21, -2, 19, 10, gold)
  facet(p, gold, [-width, -21], [16, -10], [20, -4], [4, -11], [1, -6], [-width, -5])
  p.line(-3, -15, 13, -10, butter)
  for (let j = 0; j < 5; j++) p.oval(-9, y, width - j, height - j, [ink, gold, butter, brown, port][j])
  for (let i = 0; i < 8; i++) {
    const t = (i / 4) * Math.PI
    p.line(
      -3,
      y + 1,
      -9 + Math.round((width - 4) * Math.cos(t)),
      y + Math.round((height - 4) * Math.sin(t)),
      i % 2 ? wine : brown,
    )
  }
  disc(p, -5, y, 5, brown, ink)
  disc(p, -6, y, 2, navy, a.draw || a.speak ? aqua : denim)
  p.star(-14, y - height + 2, 2, chalk)
  if (a.draw > 0) {
    p.star(-32, y - 3, 3, aqua)
    p.star(-34, y + 7, 1, butter)
  }
}
function claw(p: Pixel) {
  p.oval(0, 0, 8, 8, ink)
  p.oval(0, 0, 7, 7, tango)
  tile(p, tomato, ink, [-2, -5], [3, -12], [8, -14], [4, -5], [9, -7], [10, -5], [6, 2], [1, 4])
  p.line(0, -5, 4, -10, blush)
  p.line(3, -2, 5, -4, port)
  disc(p, -2, 1, 3, wine, tango)
}
function pose(p: Pixel, a: Pose) {
  const swing = a.hit * 2 - a.draw
  for (const flip of [false, true])
    local(p, 0, 0, flip, () => {
      for (let i = 0; i < 3; i++) {
        const x = 12 + i * 5,
          y = ((a.phase + i + (flip ? 1 : 0)) % 3) - 3
        tile(p, tango, ink, [8, -14], [x, -15], [x + 7, y], [x + 2, y], [x - 2, -9], [10, -7])
        p.line(x + 1, -10, x + 4, y, tomato)
      }
    })
  local(p, swing, -34 + a.breath + a.tired * 2, false, () => {
    bell(p, a)
    p.oval(4, 6, 19, 6, ink)
    p.oval(4, 5, 17, 5, denim)
    p.oval(4, 4, 13, 3, ink)
    p.oval(4, 4, 6, 2, gold)
    p.rect(3, 1, 2, 4, ice)
    p.rect(-20, 8, 42, 18, ink)
    p.rect(-18, 9, 38, 13, denim)
    p.rect(-17, 12, 36, 10, navy)
    p.rect(-17, 21, 36, 2, lake)
    for (const [i, flip] of [
      [0, true],
      [1, false],
    ] as const) {
      const x = -10 + i * 14,
        y = a.blink ? 6 : 0
      p.rect(x - 2, y, 5, 13 - y, ink)
      p.rect(x - 1, y, 3, 13 - y, tomato)
      disc(p, x, y, 6, ink, wine, tomato, coal)
      if (a.blink || a.ready) p.line(x - 2, y, x + 2, y, butter)
      else {
        p.rect(x - 2, y - 2, 2, 5, aqua)
        p.rect(x - 2, y - 2, 2, 1, chalk)
      }
      local(p, 0, 0, flip, () => {
        const lift = flip ? 6 - a.draw * 3 : 4 + a.breath
        p.rect(17, 12, 11, 5, ink)
        p.rect(18, 13, 9, 2, wine)
        tile(p, tango, ink, [24, 12], [25, lift], [29, lift], [28, 16], [24, 16])
        local(p, 28, lift, false, () => claw(p))
      })
    }
    wheel(p, 11, 16, 6, a.phase * 2)
    p.rect(-15, 14, 17, 5, ink)
    for (let i = 0; i < 5; i++) {
      const h = 1 + ((i * 3 + a.speak + a.phase) % 4)
      p.rect(-14 + i * 3, 19 - h, 2, h, i < 3 ? aqua : gold)
    }
    p.rect(-18, 24, 36, 1, fog)
  })
}
export function echo() {
  return player(98, pose)
}
