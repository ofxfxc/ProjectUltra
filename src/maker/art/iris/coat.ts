/** @file 翅膀、披肩、信袋和靴子。脚底用地面坐标，翅膀跟随上身。 */
import {
  type Pixel,
  facet,
  tile,
  ink,
  plum,
  night,
  violet,
  gold,
  brass,
  lemon,
  blue,
  deep,
  sea,
  mint,
  ice,
  white,
  paper,
  shade,
  shadow,
  brick,
  red,
  pink,
  sienna,
} from './ink.ts'
import type { Pose } from './pose.ts'

function shoe(p: Pixel, t: Pose, sign: number) {
  const wave = t.pace * sign
  const dx = sign * (5 + t.stride)
  const x = 32 + dx
  const left = t.side ? -1 : sign
  const y =
    60 + (t.sleep ? 1 : 0) + Math.min(0, t.jump) - (wave > 0 && t.walk ? Math.round(wave * 5) : 0)
  p.c.save()
  p.c.translate(x, y)
  p.c.scale(left, 1)
  const hip = (t.x + sign * 4 - x) * left
  tile(p, night, ink, [hip - 3, -13], [hip + 3, -13], [3, -4], [-2, -2])
  p.line(hip + 2, -10, 2, -6, plum)
  tile(p, plum, ink, [-3, -6], [3, -6], [4, -3], [7, -2], [7, 0], [-3, 0])
  p.rect(-2, -5, 5, 1, brass)
  p.rect(1, -5, 2, 2, gold)
  p.rect(3, -2, 3, 1, violet)
  p.rect(-2, -1, 8, 1, night)
  p.c.restore()
}
export function feet(p: Pixel, t: Pose) {
  shoe(p, t, t.stride > 0 ? -1 : 1)
  shoe(p, t, t.stride > 0 ? 1 : -1)
}

function wing(p: Pixel, t: Pose, side: number) {
  p.c.save()
  p.c.translate(t.x, t.y)
  p.c.scale(side, 1)
  const a = side === 1 || t.back ? 1 : -1
  const high = t.wing + (t.walk ? a * t.stride : 0)
  const far = t.side && side < 0
  const reach = far ? 18 : 25
  const v = reach + (t.casting ? 1 : 0)
  const h = 25 - high + (far ? 4 : 0)
  tile(
    p,
    shade,
    ink,
    [6, 37],
    [v - 9, h + 7],
    [v, h],
    [v - 1, h + 6],
    [v - 4, h + 10],
    [v - 2, h + 10],
    [v - 5, h + 15],
    [v - 10, h + 18],
    [v - 8, h + 20],
    [8, 46],
    [4, 42],
  )
  facet(p, white, [8, 38], [v - 1, h + 2], [v - 3, h + 7], [v - 10, h + 13])
  facet(p, paper, [11, 39], [v - 4, h + 10], [v - 6, h + 13], [9, 43])
  p.line(v - 4, h + 9, 13, 39, shadow)
  facet(p, shadow, [6, 39], [13, 40], [v - 10, h + 19], [8, 45])
  p.line(9, 39, 13, 36, ice)
  p.c.restore()
}
export function wings(p: Pixel, t: Pose) {
  wing(p, t, -1)
  wing(p, t, 1)
}

export function coat(p: Pixel, t: Pose) {
  p.c.save()
  p.c.translate(t.x, t.y)
  const tail = 41 + t.flutter
  if (!t.back) {
    tile(
      p,
      brick,
      ink,
      [3, 35],
      [14, 33],
      [23, tail - 6],
      [25, tail - 8],
      [23, tail - 4],
      [26, tail - 2],
      [22, tail],
      [12, 37],
      [4, 39],
    )
    p.line(11, 35, 22, tail - 3, red)
    p.line(22, tail - 3, 25, tail - 4, pink)
  }
  tile(
    p,
    night,
    ink,
    [-10, 34],
    [9, 34],
    [11, 43],
    [15, 51],
    [6, 54],
    [1, 50],
    [-4, 53],
    [-14, 50],
    [-10, 41],
  )
  facet(p, blue, [-8, 36], [0, 38], [7, 36], [11, 48], [3, 46], [-2, 51], [-12, 48])
  facet(p, deep, [-8, 37], [-1, 38], [-4, 48], [-13, 48])
  facet(p, sea, [-7, 35], [-2, 38], [-9, 46])
  p.line(-11, 48, -5, 50, mint)
  p.line(1, 48, 11, 50, deep)
  p.rect(-8, 44, 16, 3, night)
  for (let d = 39; d <= 44; d += 4) p.rect(-3, d, 2, 2, gold)
  p.line(-8, 36, 9, 47, ink)
  p.line(-7, 36, 10, 47, brass)
  p.line(-7, 37, 8, 47, sienna)
  tile(p, brick, ink, [-12, 33], [-2, 34], [11, 32], [12, 36], [2, 39], [-6, 38], [-12, 36])
  facet(p, red, [-10, 34], [-4, 35], [10, 33], [6, 36], [-7, 37])
  p.line(-10, 34, -7, 35, pink)
  if (!t.back) p.rect(3, 36, 3, 2, lemon)
  p.c.restore()
}
function pack(p: Pixel, t: Pose) {
  p.c.save()
  p.c.translate(t.x + (t.back ? 1 : 7), t.y + (t.walk && t.stride < 0 ? -1 : 0))
  const w = t.back ? 9 : 6
  tile(p, sienna, ink, [-w, 41], [w, 41], [w, 49], [w - 2, 52], [-w + 1, 51])
  facet(p, brass, [-w + 1, 43], [w - 1, 42], [w - 1, 48], [0, 50], [-w + 1, 48])
  tile(p, gold, night, [-w, 41], [w, 40], [w, 45], [0, 48], [-w, 46])
  p.line(-w + 1, 42, w - 1, 41, lemon)
  p.rect(-1, 45, 3, 4, sienna)
  p.rect(0, 45, 2, 2, lemon)
  if (t.back) {
    p.rect(-5, 38, 8, 3, shade)
    p.rect(-4, 38, 6, 2, white)
    p.line(4, 35, 6, 40, gold)
  }
  p.c.restore()
}
function glove(p: Pixel, x: number, y: number) {
  p.oval(x, y, 4, 4, ink)
  p.oval(x, y, 3, 3, shadow)
  p.oval(x - 1, y - 1, 2, 2, paper)
  p.rect(x - 3, y, 2, 1, white)
}
export function arms(p: Pixel, t: Pose) {
  const x = t.x,
    y = t.y
  const swing = t.walk ? t.stride : 0
  const reach = t.lift
  const hand = x - 11 - reach + swing
  const high = y + 43 - reach * 2 + (t.hit ? 2 : 0)
  const cuff = x + 11 - swing
  tile(p, deep, ink, [x - 9, y + 36], [hand - 3, high], [hand + 3, high + 1], [x - 4, y + 37])
  p.line(hand - 3, high, hand + 1, high + 1, mint)
  glove(p, hand, high)
  const grip = y + 43 - (t.guard || t.row === 'glad' ? reach : 0)
  tile(p, sea, ink, [x + 6, y + 36], [x + 11, y + 35], [cuff + 4, grip], [cuff - 2, grip + 2])
  p.line(x + 10, y + 36, cuff + 2, grip - 1, mint)
  p.rect(cuff - 1, grip - 1, 4, 2, lemon)
  glove(p, cuff, grip + 1)
  pack(p, t)
}
