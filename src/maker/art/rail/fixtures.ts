/** @file 站务物品。存档灯、引导箭头、信号机、茶箱和车票共用图集，各自有独立锚点和触发逻辑。 */
import {
  type Pixel,
  sheet,
  at,
  tile,
  facet,
  box,
  disc,
  crest,
  ink,
  tar,
  steel,
  navy,
  pine,
  bay,
  reef,
  teal,
  mint,
  ice,
  sky,
  indigo,
  mauve,
  wine,
  brick,
  red,
  flare,
  rust,
  amber,
  gold,
  glow,
  cream,
  white,
  sw,
  cycle,
} from './ink.ts'

function checkpoint(p: Pixel, k: number) {
  p.oval(0, -3, 15, 3, ink)
  box(p, -12, -13, 25, 11, ink, bay)
  p.rect(-11, -5, 23, 2, steel)
  box(p, -8, -20, 17, 14, ink, pine)
  box(p, -6, -18, 13, 10, reef, navy)
  crest(p, 0, -13, sky, mint)
  box(p, -11, -23, 23, 5, ink, reef)
  p.rect(-9, -22, 19, 1, mint)
  p.rect(-4, -20, 8, 1, sky)
  at(p, 0, -33 + sw[k], () => {
    disc(p, 0, 0, 9, bay, pine, reef, teal, mint, ice)
    for (const i of [-1, 1]) {
      p.line(i, 2, 11 * i, 5, teal)
      p.line(i, 3, i * 9, 6, reef)
    }
    for (const [dx, dy] of [
      [-1, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
    ]) {
      facet(p, cream, [0, 0], [dx * 3, dy * 3], [0, dy * 10])
      facet(p, cream, [0, 0], [dx * 3, dy * 3], [dx * 10, 0])
    }
    p.star(0, 0, 9, white)
  })
  for (const [i, [x, y]] of [
    [-14, -40],
    [15, -30],
    [10, -44],
    [-13, -27],
  ].entries()) {
    const n = (k + i * 2) & 7
    if (n < 5) p.star(x, y - n, 3 - Math.abs(2 - n), mint)
  }
}
export function beacon(p: Pixel, on: boolean, tick = 0) {
  p.oval(0, -3, 14, 3, ink)
  box(p, -10, -11, 21, 9, ink, pine)
  p.rect(-8, -10, 17, 1, teal)
  box(p, -4, -35, 9, 31, ink, navy)
  p.rect(2, -26, 1, 19, indigo)
  for (let y = -19; y <= -8; y += 5) {
    p.line(-3, y + 1, 2, y - 2, rust)
    p.line(-3, y + 2, 2, y - 1, gold)
  }
  box(p, -9, -49, 19, 30, ink, bay)
  box(p, -8, -48, 17, 28, steel, tar)
  disc(
    p,
    0,
    -41,
    6,
    ink,
    on ? pine : wine,
    on ? bay : brick,
    on ? navy : red,
    on ? steel : flare,
    on ? bay : cream,
  )
  disc(
    p,
    0,
    -28,
    6,
    ink,
    on ? reef : pine,
    on ? teal : bay,
    on ? mint : navy,
    on ? ice : steel,
    on ? white : bay,
  )
  p.rect(-10, -51, 21, 4, ink)
  p.rect(-8, -50, 17, 1, on ? mint : amber)
  p.rect(-9, -35, 19, 2, ink)
  if (tick < 4) p.star(on ? -2 : 2, on ? -29 : -42, 2 + Math.min(tick, 3 - tick), on ? mint : glow)
  const dx = on ? 11 : -11
  for (let i = -1; i < 2; i++) p.line(i, -10, dx + i, -19, ink)
  p.line(0, -10, dx, -19, mauve)
  disc(p, dx, -19, 4, ink, rust, gold, glow, white)
  disc(p, 0, -10, 3, ink, steel, amber, glow)
}
function storage(p: Pixel, open: boolean) {
  p.oval(0, -2, 17, 2, ink)
  box(p, -14, -16, 29, 15, ink, wine)
  p.rect(-13, -14, 26, 9, brick)
  p.rect(-12, -13, 24, 1, red)
  p.rect(-12, -4, 24, 1, rust)
  if (open) {
    box(p, -14, -26, 29, 13, ink, rust)
    box(p, -12, -24, 25, 9, navy, tar)
    box(p, -14, -16, 29, 6, ink, bay)
  } else {
    box(p, -13, -20, 27, 11, ink, red)
    p.rect(-12, -19, 25, 3, flare)
    p.rect(-12, -16, 25, 1, amber)
    p.rect(-12, -15, 7, 1, gold)
    p.rect(-11, -11, 22, 1, brick)
  }
  for (const x of [-10, 7]) {
    box(p, x, -19, 4, 17, ink, rust)
    p.rect(x + 1, -18, 2, 14, amber)
    p.rect(x + 1, -17, 1, 4, cream)
    p.rect(x + 1, -11, 2, 2, tar)
  }
  box(p, -3, -12, 7, 7, ink, gold)
  p.rect(-1, -10, 3, 2, wine)
  p.rect(0, -9, 1, 2, ink)
}
function kettle(p: Pixel, k: number) {
  at(p, 0, -10 + sw[k], () => {
    box(p, -6, -9, 14, 16, ink, cream)
    box(p, -5, -12, 12, 5, ink, red)
    p.rect(-5, -5, 12, 6, teal)
    crest(p, 0, -3, navy, white)
    p.star(8, -8, 2, glow)
    p.star(-8, 1, 1, mint)
  })
}
function fold(p: Pixel, k: number) {
  at(p, 0, -10 + sw[k], () => {
    tile(p, glow, ink, [-12, -2], [-7, -10], [12, -6], [7, 4])
    p.line(-8, -5, 8, -2, amber)
    p.line(5, -6, 2, 1, wine)
    p.line(-6, -7, -1, -6, red)
    p.star(10, -7, 3, mint)
  })
}
export function arrow(p: Pixel, k: number) {
  at(p, 0, -10 + sw[k], () => {
    tile(p, gold, ink, [-9, 3], [0, -6], [9, 3], [9, 7], [0, 0], [-9, 7])
    p.line(-7, 2, 0, -5, white)
    p.line(0, -5, 7, 2, white)
    p.line(-8, 5, 0, -2, amber)
    p.line(0, -2, 8, 5, amber)
  })
}
function handbrake(p: Pixel, k: number) {
  box(p, -10, -46, 21, 8, ink, wine)
  p.rect(-9, -45, 19, 1, amber)
  box(p, -2, -39, 5, 15, ink, glow)
  p.oval(0, -20, 9, 8, ink)
  p.oval(0, -20, 8, 7, red)
  p.oval(0, -20, 5, 4, wine)
  p.oval(0, -20, 4, 3, ink)
  p.rect(-5, -15, 11, 1, gold)
  if (k < 5) p.star(6, -24 + k, 2 + Number(k === 2), glow)
}
function piece(p: Pixel, i: number) {
  const k = i % 8
  at(p, 28, 55, () => {
    if (i < 8) checkpoint(p, k)
    else if (i < 24) beacon(p, i >= 16, k)
    else if (i < 32) arrow(p, k)
    else if (i < 40) kettle(p, k)
    else if (i < 48) fold(p, k)
    else if (i < 56) handbrake(p, k)
    else storage(p, i !== 56)
  })
}
const frames = (n: number) => cycle.map((k) => n + k)
export const fixtures = () =>
  sheet(
    { w: 56, h: 56, count: 58, columns: 8, paint: piece },
    {
      idle: [frames(0), 8],
      stop: [frames(8), 7],
      go: [frames(16), 9],
      enter: [frames(24), 7],
      tea: [frames(32), 8],
      ticket: [frames(40), 8],
      brake: [frames(48), 7],
      crate: [[56], 1],
      open: [[57], 1],
    },
  )
