/** @file 检票鹭。伸颈用喙打孔，受击时帽子先飞起，双腿仍踩住原地。 */
import {
  type Pixel,
  local,
  facet,
  tile,
  disc,
  ink,
  coal,
  navy,
  denim,
  fog,
  ice,
  chalk,
  port,
  wine,
  tango,
  tomato,
  gold,
  butter,
  brown,
  aqua,
} from './light.ts'
import { player, type Pose } from './ensemble.ts'

function beak(p: Pixel, b: number) {
  tile(p, brown, ink, [-8, -2], [-27, 2 + b], [-10, 6 + b], [-4, 4])
  tile(p, gold, ink, [-8, -4], [-17, -3], [-29, 2], [-12, 3], [-5, 2])
  p.line(-25, 1, -13, -2, butter)
  p.rect(-24, 1, 2, 2, port)
  p.rect(-15, 0, 2, 1, brown)
  p.rect(-8, 2, 3, 1, ink)
}
function head(p: Pixel, a: Pose) {
  for (let i = 0; i < 3; i++) {
    const x = 20 - 3 * i,
      y = -7 + i * 5 + a.breath
    tile(p, i ? ice : chalk, ink, [3, -7 + i * 3], [x, y], [x - 9, y + 6], [4, y + 5])
  }
  disc(p, 0, 0, 11, ink, ice, ice, chalk)
  facet(p, chalk, [-7, -4], [6, -4], [6, 7], [-5, 5])
  beak(p, a.speak + Math.max(0, a.draw))
  disc(p, -2, -2, 6, ink, brown, butter, coal)
  if (a.blink || a.ready) p.line(-4, -2, 0, -2, a.ready ? butter : chalk)
  else {
    p.rect(-4, -4, 2, 5, a.draw ? tomato : aqua)
    p.rect(-4, -4, 2, 1, chalk)
  }
  p.line(-7, -7, 3, -5, ink)
  for (let j = 0; j < 7; j++) p.rect(3 + j, -1 + j * 2, 1, 1, j % 2 ? gold : butter)
  p.rect(5, 3, 3, 1, tomato)
  local(p, 0, -8 - a.hit * 3, false, () => {
    tile(p, denim, ink, [-12, -4], [-8, -9], [8, -9], [14, -5], [10, 1], [-8, 1])
    p.rect(-8, -8, 15, 1, fog)
    p.rect(-10, -4, 21, 4, navy)
    p.rect(-10, -3, 20, 2, wine)
    p.line(-11, 0, 9, -1, gold)
    tile(p, coal, ink, [-10, 0], [3, 0], [-7, 4], [-20, 2])
    p.line(-17, 2, -8, 3, fog)
    disc(p, -5, -4, 3, ink, gold, brown)
    p.star(-5, -4, 1, butter)
  })
}
function actor(p: Pixel, a: Pose) {
  const { draw, breath, hit, tired } = a
  for (const side of [-1, 1]) {
    const x = side * 7
    p.rect(x - 1, -26, 3, 23, ink)
    p.rect(x, -24, 1, 22, gold)
    disc(p, x, -11, 2, ink, brown)
    tile(p, coal, ink, [x - 2, -5], [x + 1, -5], [x + 3, 0], [x - 11, 0], [x - 10, -2])
    p.line(x - 8, -2, x - 4, -3, fog)
    p.rect(x - 2, -4, 4, 1, gold)
  }
  const lift = breath + hit + tired * 2
  local(p, hit - draw, -30 + lift, false, () => {
    tile(p, navy, ink, [2, -7], [29, 9], [17, 8], [21, 15], [-8, 8], [-13, -2], [-9, -12])
    p.line(9, 5, 23, 9, fog)
    tile(p, ice, ink, [-10, -11], [3, -11], [-5, 6])
    p.line(-1, -9, -4, 3, chalk)
    for (let i = 0; i < 2; i++) disc(p, -7, 2 + i * 4, 1, gold)
    const neck = -22 + tired * 5 + draw + hit
    const x = -7 - 2 * draw + hit * 2
    for (const [r, color] of [
      [6, ink],
      [5, ice],
      [3, chalk],
    ] as const)
      for (let i = 0; i <= 12; i++) {
        const u = i / 12
        p.oval(
          Math.round(2 + x * u + 6 * Math.sin(Math.PI * u)),
          Math.round(-8 + u * (neck + 8)),
          r,
          r,
          color,
        )
      }
    tile(p, port, ink, [-13, -8], [10, -13], [8, -6], [-8, -3])
    tile(p, tango, ink, [-5, -7], [-18, -12], [-17, -3], [-6, -5], [3, -2], [4, -11])
    disc(p, -6, -7, 3, ink, wine, tomato)
    local(p, 2 + x, neck, false, () => head(p, a))
    const wing = draw < 0 ? draw * 3 : draw * 2
    tile(
      p,
      denim,
      ink,
      [3, -8],
      [13, -6],
      [22 + wing, 7],
      [13 + wing, 5],
      [16 + wing, 10],
      [6, 6],
      [0, -2],
    )
    facet(p, navy, [5, -3], [19 + wing, 5], [10 + wing, 4], [12 + wing, 7], [5, 4])
    p.line(5, -7, 12, -5, ice)
    p.line(7, -4, 15 + wing, 2, fog)
    const end = 29 - a.phase * 2
    tile(p, butter, ink, [9, 2], [end, -3], [end + 3, 5], [11, 9])
    p.line(12, 4, end - 1, 0, tango)
    p.line(13, 6, end, 2, brown)
    disc(p, end - 3, 2, 1, ink)
  })
}
export function heron() {
  return player(104, actor)
}
