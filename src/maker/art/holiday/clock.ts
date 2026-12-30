/** @file 打卡钟。两个手套随曲柄摆动，左手出招时把印章压到纸卡上。 */
import {
  type Pixel,
  at,
  disc,
  box,
  tile,
  ink,
  navy,
  dark,
  slate,
  wet,
  pearl,
  ice,
  plum,
  bark,
  brick,
  coral,
  zest,
  peach,
  amber,
  gold,
  lamp,
  white,
  forest,
  ocean,
  lake,
  teal,
  mint,
} from './ink.ts'
import { foeActor, type EnemyBeat } from './foe.ts'

function feet(p: Pixel, a: EnemyBeat) {
  for (const s of [-1, 1]) {
    const x = s * 11
    box(p, x - 3, 14, 7, 23, ink, dark)
    const y = 23 + a.lift + a.rest
    for (let i = 0; i < 4; i++) {
      const j = Math.round(y + ((34 - y) * i) / 4)
      box(p, x - 4, j, 9, 3, ink, wet)
      p.rect(x - 3, j + 1, 4, 1, pearl)
    }
    p.oval(x - 2, 37, 9, 5, ink)
    p.oval(x - 2, 37, 8, 4, bark)
    p.oval(x - 3, 36, 7, 3, coral)
    p.rect(x - 6, 35, 5, 1, peach)
    p.rect(x - 10, 39, 18, 3, ink)
    p.rect(x - 9, 39, 16, 1, amber)
  }
}
function grip(p: Pixel, n: number, s: number) {
  for (let i = 0; i < 3; i++) {
    const y = i * 3
    box(p, -6 - (i % 2), y, 12, 5, ink, n < 0 ? ice : pearl)
    p.rect(-5, y + 1, 6, 2, white)
  }
  box(p, s < 0 ? 2 : -8, 1, 6, 9, ink, pearl)
  p.rect(s < 0 ? 3 : -7, 2, 3, 5, white)
}
function hand(p: Pixel, a: EnemyBeat, s: number) {
  const press = Math.min(a.reach, 0)
  const x = s * 30 + (s < 0 ? Math.round(a.reach * 0.55) : 0)
  const y = (s === 1 ? -5 : 3) - a.reach * 1.6 + a.lift + a.rest + a.alone
  const j = Math.round(y)
  for (let i = 0; i < 6; i++) {
    const u = Math.round(17 * s + ((x - 17 * s) * i) / 6),
      v = Math.round(11 + ((j - 5) * i) / 6 - 6 * Math.sin(i * 0.56))
    disc(p, u, v, 4, ink, slate, dark)
    p.rect(u - 2, v - 2, 2, 2, pearl)
  }
  at(p, x, j, () => {
    if (s > 0) {
      tile(p, lamp, ink, [-4, -12], [8, -15], [10, 2], [-2, 4])
      for (let i = 0; i < 3; i++) {
        p.line(-2, i * 3 - 9, 6, i * 3 - 11, i === 0 ? brick : wet)
      }
      p.rect(2, -5, 3, 2, amber)
    } else {
      box(p, -3, -6, 7, 22, ink, bark)
      disc(p, 0, -5, 5, ink, plum, brick, coral)
      box(p, -7, 10, 15, 4, ink, amber)
      box(p, -9, 13, 19, 7, ink, brick)
      p.rect(-8, 14, 17, 2, coral)
      p.rect(-7, 17, 15, 1, lamp)
      if (press < -5)
        for (const d of [-1, 1]) {
          p.line(d * 6, 22, d * 10, 24, amber)
          p.line(d * 7, 21, d * 12, 21, white)
        }
    }
    grip(p, press, s)
  })
}
function eyes(p: Pixel, a: EnemyBeat) {
  const sad = !!a.alone || !!a.rest
  for (const x of [-7, 5]) {
    if (a.narrow || a.offer) {
      for (const d of [-1, 1]) {
        p.line(x, -2, x + d * 3, a.offer ? 1 : -4, ink)
        p.line(x, -1, x + d * 3, a.offer ? 2 : -3, ink)
      }
    } else {
      p.rect(x - 2, -5, 5, 9, ink)
      p.rect(x - 1, -4, 3, 5, dark)
      p.rect(x - 1, 0, 2, 2, teal)
      p.rect(x - 1, -4, 2, 2, white)
    }
    if (a.hit || a.reach || sad) {
      const s = (x > 0 ? 1 : -1) * (sad ? -1 : 1)
      p.line(x - 4, -8 + s, x + 4, -8 - s, bark)
      p.line(x - 4, -7 + s, x + 4, -7 - s, bark)
    }
  }
  const gap = a.mouth + (a.reach < 0 ? 3 : 0)
  if (gap) {
    p.oval(-1, 8, 5, gap, ink)
    p.rect(-4, 8 + Math.max(gap - 2, 0), 5, 1, coral)
  } else {
    p.rect(-5, 7, 8, 1, plum)
    if (sad || a.offer) for (const x of [-6, 3]) p.rect(x, a.offer ? 6 : 8, 1, 1, plum)
  }
}
function dial(p: Pixel, a: EnemyBeat) {
  disc(p, 0, 0, 21, ink, bark, amber, zest, brick, plum, lamp)
  for (let i = 0; i < 12; i++) {
    const r = (i * Math.PI) / 6
    const x = Math.round(Math.cos(r) * 14),
      y = Math.round(Math.sin(r) * 14)
    p.rect(x, y, 1, 1, brick)
    if (i % 3 === 0) p.rect(x - 1, y - 1, 3, 2, bark)
  }
  const r = (a.frame * Math.PI) / 4
  p.line(0, 0, Math.round(Math.cos(r) * 13), Math.round(Math.sin(r) * 13), peach)
  disc(p, 0, 0, 2, zest, gold, white)
  eyes(p, a)
}
function clock(p: Pixel, a: EnemyBeat) {
  feet(p, a)
  const low = a.rest + (a.alone ? 3 + a.alone : 0)
  at(p, a.hit, Math.round(a.lift + low - a.hit / 2) - 3, () => {
    box(p, -19, -23, 39, 49, ink, ocean)
    p.rect(-17, -21, 33, 46, lake)
    p.rect(-16, -21, 32, 2, teal)
    box(p, -18, 17, 37, 11, ink, forest)
    p.rect(-16, 19, 32, 2, ocean)
    p.rect(-16, 25, 32, 1, teal)
    box(p, -12, 20, 25, 5, ink, plum)
    p.rect(-11, 21, 23, 1, bark)
    const tray = 4 + (a.frame % 3) + Math.max(0, -a.reach)
    box(p, -6, 22, 11, tray, ink, lamp)
    p.rect(-4, 23, 2, tray - 2, peach)
    p.rect(0, 24, 3, 1, coral)
    for (const s of [-1, 1]) {
      disc(p, 18 * s, 2, 6, ink, slate, wet, navy, slate)
      p.rect(s * 18 - 1, 1, 3, 2, ice)
    }
    dial(p, a)
    tile(p, lake, ink, [-16, -24], [-12, -31], [11, -34], [18, -27], [15, -18], [-13, -17])
    p.line(-11, -30, 9, -33, mint)
    box(p, -16, -24, 32, 7, ink, ocean)
    p.rect(-14, -23, 29, 1, teal)
    box(p, -23, -20, 29, 5, ink, forest)
    p.rect(-22, -19, 27, 1, lake)
    disc(p, -2, -23, 5, ink, zest, amber, bark, gold)
    p.star(-2, -23, 2, lamp)
  })
  for (const s of [-1, 1]) hand(p, a, s)
}
export const punch = () => foeActor(clock)
