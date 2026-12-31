/** @file 列车的弹幕原画。票长和指针宽度按实际判定框的长短轴之比设计。 */
import {
  type Pixel,
  at,
  box,
  disc,
  tile,
  ink,
  navy,
  blue,
  pine,
  reef,
  teal,
  mint,
  sky,
  ice,
  wine,
  red,
  flare,
  rust,
  gold,
  glow,
  cream,
  white,
  sheet,
} from './ink.ts'

function ticket(p: Pixel, t: number, valid: boolean) {
  box(p, -11, -6, 22, 12, valid ? mint : cream, valid ? pine : red)
  box(p, -9, -4, 11, 8, ink, valid ? teal : cream)
  p.rect(3, -5, 1, 10, ink)
  p.rect(5, -4, 2, 8, white)
  p.rect(8, -4, 1, 8, ink)
  for (const j of [-1, 1]) p.rect(j * 10 - 1, -1, 2, 2, navy)
  if (valid) p.star(-4, 0, 3, white)
  else {
    p.rect(-7, -2, 7, 1, wine)
    p.rect(-7, 0, 5, 2, rust)
  }
  p.rect(-9 + t * 4, -5, 4, 1, white)
}
function dial(p: Pixel, t: number) {
  disc(p, 0, 0, 9, cream, rust, gold, ink, navy)
  for (let i = 0; i < 4; i++) {
    const u = i === 0 ? -1 : i === 2 ? 1 : 0,
      v = i === 1 ? 1 : i === 3 ? -1 : 0
    p.rect(u * 5, v * 5, 1, 1, glow)
    if (i === t) p.line(0, 0, u * 5, v * 5, white)
  }
  p.line(0, 0, -3, -3, flare)
  disc(p, 0, 0, 1, red, white)
}
function feather(p: Pixel, t: number) {
  tile(p, teal, ice, [-9, 0], [-6, -2], [9, -4], [6, 0], [3, 2], [-8, 3])
  p.line(-11, 3, 9, -4, white)
  p.line(2, -1, 5, 0, mint)
  p.rect(-7 + t * 4, 0, 2, 1, white)
}
function hand(p: Pixel, t: number) {
  p.rect(-11, -1, 18, 3, cream)
  p.rect(-10, 0, 16, 1, wine)
  tile(p, gold, white, [3, -3], [11, 0], [3, 3])
  disc(p, -8, 0, 3, white, red, gold, ink)
  p.rect(-6 + t * 3, -1, 3, 1, white)
}
function swallow(p: Pixel, t: number) {
  const a = [-8, -2, 6, -1][t]
  tile(p, reef, mint, [-4, 0], [-7, a], [-4, a], [4, 0])
  tile(p, blue, ice, [-8, -4], [-4, -2], [2, -4], [8, 0], [3, 4], [-4, 2], [-8, 4], [-5, 0])
  tile(p, mint, white, [-5, 0], [-8, a], [-3, a], [4, 1])
  p.oval(4, -1, 4, 3, white)
  p.rect(5, -2, 2, 2, ink)
  p.rect(7, 0, 3, 1, gold)
}
function spark(p: Pixel, t: number) {
  p.star(0, 0, 8 - t, glow)
  p.star(0, 0, 6 - t, red)
  p.star(0, 0, 3, white)
}
function cog(p: Pixel, t: number) {
  for (let i = 0; i < 8; i++) {
    const a = ((i + t / 4) * Math.PI) / 4
    box(p, Math.round(7 * Math.sin(a)) - 2, Math.round(7 * Math.cos(a)) - 2, 5, 5, ice, blue)
  }
  disc(p, 0, 0, 7, sky, blue, ice, pine, navy, white)
}
const frames = {
  dial,
  hand,
  swallow,
  feather,
  spark,
  cog,
  ticket: (p, t) => ticket(p, t, false),
  valid: (p, t) => ticket(p, t, true),
} satisfies Record<string, (p: Pixel, t: number) => void>
export type Fare = keyof typeof frames
export const tickets = () => {
  const names = Object.keys(frames) as Fare[]
  const tags: Parameters<typeof sheet>[1] = { idle: [[0, 1, 2, 3], 6] }
  for (const [i, name] of names.entries())
    tags[name] = [[0, 1, 2, 3].map((x) => 4 * i + x), name === 'dial' ? 4 : 10]
  return sheet(
    {
      w: 24,
      h: 24,
      count: names.length * 4,
      columns: 8,
      paint(p, n) {
        at(p, 12, 12, () => frames[names[Math.floor(n / 4)]](p, n % 4))
      },
    },
    tags,
  )
}
