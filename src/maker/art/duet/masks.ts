/** @file 剧团的日月面具。月亮是单侧镶边的轮廓，太阳由十二片金叶组成。 */
import type { Pose, Puppet } from './score.ts'
import {
  type Pixel,
  tile,
  pin,
  facet,
  night,
  paper,
  white,
  red,
  pink,
  gold,
  lemon,
  soot,
  coal,
  fig,
  wine,
  blush,
  glacier,
  cobalt,
  twilight,
  lilac,
  lunar,
  copper,
  honey,
  sun,
} from './palette.ts'

function light(p: Pixel, s: Pose) {
  for (let k = 0; k < 12; k++) {
    const angle = (k * Math.PI) / 6 + (s.beat % 4 === 2 ? 0.025 : 0)
    const ray = (a: number, r: number): [number, number] => [
      Math.round(Math.cos(a) * r),
      Math.round(Math.sin(a) * r),
    ]
    const r = k % 2 === 0 ? 16 : 14
    tile(
      p,
      honey,
      soot,
      ray(angle - 0.28, 9),
      ray(angle - 0.14, 13),
      ray(angle, r),
      ray(angle + 0.2, 12),
      ray(angle + 0.25, 8),
    )
    facet(p, sun, ray(angle - 0.15, 11), ray(angle, r - 1), ray(angle + 0.14, 12), ray(angle, 8))
    p.rect(...ray(angle, r - 2), 1, 1, lemon)
  }
  p.oval(0, 0, 12, 12, soot)
  p.oval(0, 0, 11, 11, copper)
  p.oval(0, -1, 11, 10, sun)
  p.oval(0, 0, 10, 10, lemon)
  p.oval(-1, 0, 9, 9, honey)
  p.oval(-2, -1, 8, 8, '#ffdc71')
  p.oval(-3, -3, 6, 5, lemon)
  // 半面铜戏妆，背光的一侧嵌有单片镜。
  tile(p, copper, night, [0, -9], [6, -7], [9, -2], [9, 3], [6, 7], [0, 9], [2, 5], [-1, 3], [1, 0])
  p.oval(3, -1, 5, 5, soot)
  p.oval(3, -1, 4, 4, copper)
  p.oval(3, -1, 4, 3, sun)
  p.oval(3, -1, 3, 3, coal)
  p.line(7, -1, 11, -2, soot)
  p.line(8, 0, 11, -1, gold)
  p.line(6, 4, 6, 8, soot)
  p.rect(6, 5, 1, 2, lemon)
  p.rect(-9, -4, 2, 1, white)
  p.line(-8, -5, -5, -7, white)
  p.rect(-8, 3, 3, 2, pink)
  p.line(-3, -9, -1, -8, gold)
}

function moon(p: Pixel, s: Pose) {
  const bend = Math.round(s.sway / 2)
  // 发髻、垂下的丝带和弯月顶端。
  for (let i = 0; i < 2; i++) {
    p.oval(10 - i * 3, -4 - i * 6, 7 - i, 7 - i, soot)
    p.oval(10 - i * 3, -4 - i * 6, 6 - i, 6 - i, twilight)
    p.oval(9 - i * 3, -6 - i * 6, 4 - i, 3 - i, lilac)
    p.line(10 - i * 3, -8 - i * 6, 12 - i * 3, -7 - i * 6, lunar)
  }
  tile(p, wine, soot, [10, 0], [18, 2], [24 + bend, 13], [20 + bend, 10], [18 + bend, 16], [14, 7])
  facet(p, blush, [11, 1], [17, 3], [21 + bend, 10], [16, 5])
  p.oval(1, 1, 13, 13, soot)
  p.oval(1, 0, 12, 12, cobalt)
  p.oval(2, -1, 11, 11, lilac)
  p.oval(-2, 0, 10, 10, night)
  p.oval(-2, 0, 9, 9, '#aaa2de')
  p.oval(-3, -1, 8, 8, lunar)
  p.oval(-4, -1, 7, 7, paper)
  // 帽檐沿弯月向右收，脸朝场地中心。
  tile(
    p,
    twilight,
    soot,
    [-13, 0],
    [-12, -6],
    [-8, -11],
    [-1, -13],
    [5, -12],
    [10, -5],
    [11, 1],
    [8, 7],
    [6, 0],
    [2, -5],
    [-4, -5],
    [-10, -2],
  )
  facet(p, lilac, [-12, -3], [-7, -10], [-1, -11], [-6, -6])
  facet(p, lunar, [-10, -5], [-7, -9], [-4, -10], [-6, -8])
  p.line(2, -8, 6, -4, lilac)
  p.line(3, -9, 6, -6, lunar)
  tile(
    p,
    gold,
    soot,
    [-4, -15],
    [2, -16],
    [9, -13],
    [15, -7],
    [16, 1],
    [14, 7],
    [10, 12],
    [3, 15],
    [-3, 13],
    [3, 12],
    [9, 7],
    [11, 1],
    [9, -6],
    [4, -12],
  )
  p.line(2, -15, 8, -12, lemon)
  p.line(9, -11, 14, -6, lemon)
  p.line(15, -5, 15, 1, lemon)
  p.line(14, 5, 11, 9, honey)
  p.line(12, -3, 12, 2, '#e2764b')
  p.line(5, 12, 9, 9, lemon)
  pin(p, 10, 3)
  p.rect(-10, 3, 3, 1, blush)
  p.rect(2, 3, 3, 1, blush)
  p.line(11, 7, 11, 13, gold)
  p.oval(11, 14, 1, 2, lemon)
}

function expression(p: Pixel, s: Pose, day: boolean) {
  const x = day ? -5 : -7
  if (s.closing) {
    const down = s.sad ? -1 : 1
    p.line(x - 2, 1, x, 1 - down, soot)
    p.line(x, 1 - down, x + 2, 1, soot)
    p.line(0, 1, 2, 1 - down, day ? lemon : soot)
    p.line(2, 1 - down, 4, 1, day ? lemon : soot)
  } else {
    p.oval(x, 0, 1, 2, soot)
    p.rect(x, -2, 1, 1, white)
    if (day) {
      p.oval(2, 0, 1, 2, glacier)
      p.rect(3, -2, 1, 1, white)
    } else {
      p.oval(1, 0, 1, 2, soot)
      p.rect(1, -2, 1, 1, white)
      p.line(0, -2, 3, -2, soot)
      p.line(2, -1, 4, -3, soot)
      p.line(-10, -3, -8, -1, soot)
    }
  }
  if (s.sad) {
    p.line(x - 2, -3, x + 1, -5, soot)
    p.line(0, -5, 4, -3, day ? lemon : soot)
    p.rect(x, 3, 1, 2, '#3e98da')
    p.rect(x, 4, 1, 1, glacier)
  } else p.line(x - 2, -4, x + 1, -4, soot)
  const cx = day ? -2 : -3
  if (s.mouth) {
    p.oval(cx, 5, s.mouth > 2 ? 2 : 3, Math.ceil(s.mouth / 2), soot)
    p.rect(cx - 1, 6, 3, 1, red)
    if (!s.sad) p.rect(cx - 2, 4, 4, 1, white)
  } else {
    p.rect(cx - 1, 5, 3, 1, soot)
    p.rect(cx - 2, s.sad ? 6 : 4, 1, 1, soot)
    p.rect(cx + 2, s.sad ? 6 : 4, 1, 1, soot)
  }
  if (day) {
    p.rect(-3, 2, 2, 1, copper)
    p.line(-2, 3, -1, 2, white)
  } else {
    p.rect(-3, 2, 1, 1, fig)
    p.rect(5, 4, 1, 1, wine)
  }
}

export function mask(p: Pixel, s: Pose, kind: Puppet) {
  const day = kind === 'day'
  p.c.save()
  p.c.translate(...s.head)
  if (day) light(p, s)
  else moon(p, s)
  expression(p, s, day)
  p.c.restore()
}
