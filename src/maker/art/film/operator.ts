/** @file 放映员。双卷盘逆向旋转，舞步和两条胶片臂互相错开。 */
import {
  type Pixel,
  local,
  wheel,
  tile,
  facet,
  disc,
  ink,
  navy,
  coal,
  denim,
  fog,
  ice,
  pool,
  aqua,
  lake,
  chalk,
  port,
  tango,
  tomato,
  gold,
  butter,
  brown,
} from './light.ts'
import { player, type Pose } from './ensemble.ts'

/** @brief 一端固定到肩，另一端跟随手。沿切线的垂线绘出胶片齿孔。 */
function ribbon(p: Pixel, a: Pose, flip: boolean) {
  const l = flip ? -1 : 1
  const x = 42 + (flip ? -a.draw : a.draw)
  const y = flip ? 5 - a.draw * 4 + a.breath : -15 + a.draw * 3 - a.breath
  const drift = a.phase * 2
  const curve = (t: number) => {
    const q = 1 - t
    return {
      x: q * q * q * 15 + 3 * t * q * q * (36 + drift) + 3 * t * t * q * 22 + t * t * t * x,
      y: q * q * q * 6 + 3 * t * q * q * (32 + l * drift) + 3 * t * t * q * (y - 14) + t * t * t * y,
    }
  }
  for (const [r, color] of [
    [5, ink],
    [4, denim],
    [3, ice],
    [2, coal],
  ] as const) {
    for (let i = 0; i <= 38; i++) {
      const t = i / 38
      const v = curve(t)
      p.oval(Math.round(v.x), Math.round(v.y), r, r, color)
    }
  }
  for (let i = 2; i < 37; i += 4) {
    const at = curve(i / 38),
      next = curve((i + 1) / 38)
    const dx = next.x - at.x,
      dy = next.y - at.y
    const k = 3 / Math.max(0.01, Math.hypot(dx, dy))
    for (const j of [-1, 1]) p.rect(at.x + j * dy * k, at.y - j * dx * k, 1, 1, ink)
    if (i % 3 === 0) p.rect(at.x - 1, at.y - 1, 2, 2, pool)
  }
  local(p, x, y, flip, () => {
    disc(p, 0, 0, 7, ink, gold, brown)
    p.oval(1, -4, 7, 6, ink)
    p.oval(1, -4, 6, 5, ice)
    p.oval(2, -5, 5, 4, chalk)
    for (let i = 0; i < 3; i++) {
      const pos = -14 + i - (a.draw > 0 ? 3 : 0)
      p.rect(i * 4 - 2, pos, 4, -5 - pos, ink)
      p.rect(i * 4 - 1, pos + 1, 2, -5 - pos, chalk)
    }
    tile(p, ice, ink, [-4, -1], [-9, -5], [-10, -9], [-8, -10], [-3, -7], [1, -6])
    p.line(-7, -8, -5, -6, chalk)
    p.line(-2, -4, 3, -6, fog)
    if (a.draw > 0) p.star(2, -20, 4, butter)
  })
}

function mask(p: Pixel, a: Pose) {
  for (const flip of [false, true]) {
    local(p, 0, 0, flip, () => {
      wheel(p, 17, -14 - a.hit * 2, 15, (a.phase * 2 + a.draw) * (flip ? -1 : 1), !flip)
      p.line(27, -6, 13, 6, ink)
      p.line(28, -6, 14, 6, brown)
      p.rect(20, -1, 4, 5, ink)
      p.line(21, 0, 21, 11, gold)
      disc(p, 21, 12, 2, brown, butter)
    })
  }
  tile(
    p,
    ice,
    ink,
    [-17, -12],
    [-10, -18],
    [8, -18],
    [16, -12],
    [13, 7],
    [2, 16],
    [-5, 17],
    [-14, 11],
    [-18, -5],
  )
  facet(p, chalk, [-16, -10], [-10, -16], [1, -17], [6, -8], [3, 6], [-4, 15], [-13, 9])
  facet(p, fog, [0, -13], [14, -12], [12, 6], [4, 11], [7, -3])
  tile(p, lake, ink, [-15, -8], [11, -13], [16, -7], [9, -3], [-17, -1])
  p.rect(-15, -6, 23, 2, aqua)
  disc(p, -10, -2, 10, ink, gold, brown, port, ink)
  disc(p, -10, -2, 5, lake, pool, navy)
  if (a.blink || a.ready) p.line(-13, -2, -7, -2, butter)
  else {
    disc(p, -10, -2, 3, a.draw > 0 ? tomato : aqua, chalk)
    p.rect(-13, -7, 3, 1, chalk)
  }
  disc(p, 7, -5, 5, ink, coal)
  p.line(3, -7, 10, -10, ink)
  if (a.blink) p.line(5, -5, 9, -5, butter)
  else p.rect(5, -8, 2, 6, a.draw > 0 ? tomato : gold)
  p.line(-2, 4, 1, -3, ice)
  p.line(9, 0, 6, 6, pool)
  p.line(10, 1, 7, 6, lake)
  if (a.speak || a.draw > 0) {
    p.oval(-3, 9, 5, 2, ink)
    p.rect(-6, 9, 6, 1, tomato)
  } else {
    p.line(-8, 8, -4, 9, port)
    p.line(-4, 9, 3, a.ready ? 5 : 7, port)
  }
  tile(p, navy, ink, [-12, -15], [-10, -21], [11, -21], [14, -17], [14, -10], [-3, -9], [-21, -11])
  p.line(-10, -19, 10, -19, fog)
  p.rect(-10, -16, 23, 3, port)
  p.line(-10, -14, 12, -14, tango)
  p.line(-16, -12, 11, -12, butter)
  p.star(-3, -15, 4, gold)
}
function figure(p: Pixel, a: Pose) {
  const x = a.hit * 2 - a.draw,
    v = a.breath + a.hit - a.tired * 2
  for (const side of [-1, 1]) {
    const dx = side * 10
    tile(p, navy, ink, [side * 5 + x, -31], [side * 10 + x, -27], [dx + 3, -4], [dx - 2, -4])
    p.line(side * 8 + x, -22, dx, -4, fog)
    tile(p, coal, ink, [dx - 2, -6], [dx + 4, -5], [dx + 5, 0], [dx - 13, 0], [dx - 9, -3])
    p.line(dx - 9, -2, dx - 3, -3, ice)
    p.rect(dx - 3, -6, 7, 1, gold)
  }
  local(p, x, -52 + v + 3 * a.tired, false, () => {
    for (const flip of [false, true])
      local(p, 0, 0, flip, () => {
        const t = flip ? a.draw : -a.draw
        const trail = 35 + t + a.breath
        tile(p, denim, ink, [2, 4], [19, -7], [18, 8], [trail, 35], [20, 31], [14, 41], [6, 24])
        facet(p, navy, [14, 1], [16, 9], [trail - 3, 33], [20, 28], [14, 37], [10, 24])
        facet(p, lake, [9, 7], [14, 18], [18, 27], [14, 35], [12, 30])
        p.line(17, 10, trail - 2, 33, pool)
        p.line(11, 15, 15, 33, aqua)
        ribbon(p, a, flip)
      })
    tile(
      p,
      coal,
      ink,
      [-19, -6],
      [-9, -11],
      [12, -10],
      [20, -3],
      [13, 14],
      [13, 23],
      [4, 31],
      [-13, 23],
      [-10, 9],
    )
    tile(p, ice, ink, [-10, -6], [8, -6], [-3, 18])
    facet(p, chalk, [-9, -5], [5, -6], [-4, 11])
    for (let j = 0; j < 3; j++) {
      p.line(3, 9 + j * 6, 10, 8 + j * 6, denim)
      disc(p, 3, 9 + j * 6, 1, gold)
    }
    for (const flip of [false, true])
      local(p, 0, 0, flip, () => {
        tile(p, port, ink, [1, -6], [18, -15], [23, -1], [8, -2], [14, 5], [2, 0])
        p.line(4, -6, 17, -12, tango)
        p.line(6, -5, 16, -5, tomato)
      })
    disc(p, 0, -3, 5, ink, brown, gold)
    p.star(0, -3, 2, chalk)
    local(p, -3 - a.draw, -21 + 3 * a.tired + a.hit, false, () => mask(p, a))
  })
}
export function operator() {
  return player(128, figure)
}
