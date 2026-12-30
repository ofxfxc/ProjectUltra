/** @file 铰链、手套和裙摆各自随动作改变。先落腿与披风，再画上身，避免手臂穿进衣服。 */
import type { Pose, Puppet } from './score.ts'
import {
  type Pixel,
  tile,
  pin,
  facet,
  paper,
  white,
  gold,
  lemon,
  soot,
  coal,
  fig,
  wine,
  blush,
  silk,
  azure,
  aqua,
  glacier,
  cobalt,
  twilight,
  lilac,
  lunar,
  copper,
  honey,
  sun,
} from './palette.ts'
type Point = [number, number]

function rod(p: Pixel, from: Point, to: Point, color: string, width = 1) {
  const [x, y] = from,
    [u, v] = to
  for (let j = -width; j <= width; j++)
    for (let i = -width; i <= width; i++) {
      if (Math.abs(i) + Math.abs(j) > width + 1) continue
      p.line(x + i, y + j, u + i, v + j, soot)
    }
  p.line(x, y, u, v, color)
  p.line(x - 1, y, u - 1, v, width === 1 ? color : lemon)
}
function hinge(p: Pixel, [x, y]: Point) {
  p.oval(x, y, 3, 3, soot)
  p.oval(x, y, 2, 2, copper)
  p.oval(x - 1, y - 1, 1, 1, sun)
  p.rect(x - 1, y - 2, 1, 1, lemon)
}
function leg(p: Pixel, knee: Point, start: Point, foot: Point, dress: boolean) {
  const [x, y] = foot
  rod(p, knee, [x, y - 1], dress ? blush : cobalt, 2)
  rod(p, start, knee, sun, 2)
  hinge(p, knee)
  if (dress) {
    tile(
      p,
      wine,
      soot,
      [x - 3, y - 3],
      [x + 2, y - 5],
      [x + 3, y - 1],
      [x + 6, y + 1],
      [x + 5, y + 3],
      [x - 1, y + 2],
    )
    p.line(x - 2, y - 3, x + 2, y - 1, silk)
    p.line(x + 1, y - 5, x - 2, y - 1, silk)
    p.rect(x + 2, y, 2, 1, blush)
  } else {
    tile(
      p,
      coal,
      soot,
      [x - 2, y - 5],
      [x + 3, y - 6],
      [x + 4, y + 1],
      [x - 7, y + 1],
      [x - 9, y - 2],
      [x - 4, y - 3],
    )
    p.rect(x - 7, y, 11, 1, honey)
    p.rect(x - 1, y - 5, 4, 2, sun)
    p.rect(x - 6, y - 2, 3, 1, glacier)
  }
}

function coat(p: Pixel, s: Pose) {
  const [x, y] = s.waist,
    d = s.lift
  p.c.save()
  p.c.translate(x, y)
  tile(
    p,
    fig,
    soot,
    [-8, -10],
    [8, -12],
    [17, 0],
    [23 + d, 9],
    [10, 8],
    [14, 16],
    [2, 12],
    [-6, 8],
    [-15, 12],
    [-9, 2],
  )
  facet(p, wine, [2, -9], [10, -2], [19 + d, 8], [10, 5], [12, 13], [2, 7])
  tile(
    p,
    azure,
    soot,
    [-6, -10],
    [9, -11],
    [14, 0],
    [22 + d, 4],
    [17 + d, 11],
    [10, 8],
    [4, 17],
    [2, 11],
    [-4, 9],
    [-1, 0],
  )
  facet(p, aqua, [10, -6], [14, 0], [20 + d, 5], [14, 4], [11, 7], [5, 14], [5, 10])
  p.line(5, 15, 10, 7, gold)
  p.line(10, 7, 17 + d, 10, lemon)
  p.line(17 + d, 10, 21 + d, 5, sun)
  p.c.restore()
}

function skirt(p: Pixel, s: Pose) {
  const [x, y] = s.waist,
    d = Math.floor(s.lift / 2)
  p.c.save()
  p.c.translate(x, y)
  for (const side of [-1, 1]) {
    p.c.save()
    p.c.scale(side, 1)
    tile(
      p,
      lunar,
      soot,
      [-1, 1],
      [8, 0],
      [19, 6 - d],
      [22, 6 - d],
      [20, 10 - d],
      [17, 11 - d],
      [15, 13 - d],
      [10, 12 - d],
      [7, 15 - d],
      [2, 14],
      [-1, 16],
    )
    tile(
      p,
      twilight,
      soot,
      [-1, -3],
      [7, -4],
      [15, 2 - d],
      [21, 4 - d],
      [18, 8 - d],
      [12, 9 - d],
      [10, 11 - d],
      [5, 11 - d],
      [1, 13],
      [-1, 8],
    )
    facet(p, lilac, [4, -1], [9, 2], [17, 5 - d], [12, 6 - d], [7, 4])
    facet(p, cobalt, [6, 2], [9, 9 - d], [6, 8 - d], [4, 10 - d])
    p.line(1, 11, 8, 9 - d, blush)
    p.line(10, 9 - d, 18, 6 - d, silk)
    p.star(13, 5 - d, 1, lemon)
    p.c.restore()
  }
  tile(p, fig, soot, [-8, -4], [7, -4], [7, -1], [4, 2], [1, 4], [-2, 4], [-7, 0])
  facet(p, blush, [-7, -4], [6, -4], [0, 2])
  pin(p, 0, 1)
  p.c.restore()
}

export function body(p: Pixel, s: Pose, kind: Puppet) {
  const [x, y] = s.waist
  const [a, b] = s.head
  const nightfall = kind === 'night'
  leg(p, [x + 8, 57 - Math.floor(s.lift / 2)], [x + 4, y], s.toe, nightfall)
  leg(p, [x - 7, 57], [x - 5, y], [nightfall ? 32 : 28, 69], nightfall)
  if (nightfall) skirt(p, s)
  else coat(p, s)
  rod(p, [a, b + 5], [x, y - 6], gold, 2)
  p.c.save()
  p.c.translate(x, y)
  tile(p, nightfall ? cobalt : azure, soot, [-11, -10], [-4, -14], [9, -14], [11, -8], [7, 2], [-5, 2])
  facet(p, nightfall ? twilight : aqua, [-8, -11], [-3, -14], [-4, 0], [-6, -2])
  facet(p, nightfall ? lilac : glacier, [-5, -10], [5, -11], [-2, 0])
  p.line(6, -12, -1, -4, white)
  p.line(6, -11, 3, 0, sun)
  p.line(-9, -9, -6, 0, honey)
  p.rect(-6, -2, 13, 3, soot)
  p.rect(-5, -1, 11, 1, nightfall ? blush : gold)
  p.rect(0, -2, 3, 3, lemon)
  for (let j = 0; j < 2; j++) p.rect(4, -7 + j * 3, 2, 1, lemon)
  for (let j = -2; j <= 2; j++) {
    const h = 11 + Math.abs(j)
    p.oval(j * 4, -h, 4, 4, soot)
    p.oval(j * 4, -h, 3, 3, nightfall ? lunar : paper)
    p.rect(j * 4 - 1, -h + 1, 3, 2, nightfall ? lilac : silk)
  }
  tile(p, wine, soot, [-7, -11], [-1, -9], [5, -11], [5, -6], [-1, -8], [-7, -6])
  p.oval(-1, -9, 2, 2, blush)
  p.rect(-2, -10, 2, 2, white)
  p.c.restore()
}

/** @brief 带球关节的袖臂。用手掌和肩膀反推肘部，手腕不会从袖口脱落。 */
export function arm(p: Pixel, s: Pose, kind: Puppet, side: -1 | 1) {
  const day = kind === 'day'
  const [x, y] = s.waist
  const [u, v] = side === -1 ? s.left : s.right
  const shoulder: Point = [x + side * 10, y - 11]
  const elbow: Point = [
    Math.round((u + shoulder[0]) / 2) + side * 4,
    Math.round((v + shoulder[1]) / 2) + 5,
  ]
  rod(p, shoulder, elbow, day ? azure : lilac, 2)
  p.oval(...shoulder, 5, 4, soot)
  p.oval(...shoulder, 4, 3, day ? honey : wine)
  p.rect(shoulder[0] - 3, shoulder[1] - 1, 7, 2, day ? lemon : blush)
  p.rect(shoulder[0] - 2, shoulder[1] - 2, 3, 1, white)
  hinge(p, elbow)
  rod(p, elbow, [u, v], day ? aqua : twilight, 2)
  const ex = Math.round((elbow[0] + u * 2) / 3),
    ey = Math.round((elbow[1] + v * 2) / 3)
  p.oval(ex, ey, 4, 3, soot)
  p.oval(ex, ey, 3, 2, day ? gold : blush)
  p.oval(u, v, 4, 4, soot)
  p.oval(u, v, 3, 3, day ? paper : lunar)
  p.rect(u - 2, v - 2, 4, 3, white)
  p.oval(u + side * 3, v - 1, 1, 1, day ? silk : lilac)
  if (side === -1) {
    if (day) {
      const tip: Point = [Math.max(u - 12, 3), v - 14 + s.sway]
      p.line(u, v, ...tip, soot)
      p.line(u - 1, v, ...tip, lemon)
      p.line(u, v, u + 3, v + 4, honey)
      p.star(...tip, s.flash ? 3 : 1, sun)
    } else if (s.flash || s.act === 'reach') {
      p.star(u - 2, v - 10, 4, glacier)
      p.star(u + 2, v - 15, 1, white)
    }
  }
}
