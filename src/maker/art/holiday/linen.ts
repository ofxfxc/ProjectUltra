/** @file 晒衣索。每件衣物固定两个夹子，布料向下逐行接受阵风。 */
import {
  type Pixel,
  sheet,
  at,
  tick,
  disc,
  box,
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

/** @brief 晾衣绳沿两端下垂，夹子高度始终按绳上同一点计算。 */
const sag = (x: number) => 6 + Math.round(44 * (1 - ((x - 150) / 144) ** 2))
function tower(p: Pixel, dir: boolean) {
  at(
    p,
    dir ? 294 : 6,
    0,
    () => {
      for (const k of [0, 1]) {
        p.line(0, 20 + k, 19, 98 + k, navy)
        p.line(0, 49 + k, 10, 96 + k, ink)
      }
      box(p, -3, 5, 7, 94, ink, slate)
      p.rect(2, 7, 1, 88, zest)
      p.rect(-1, 8, 1, 85, navy)
      for (let y = 24; y < 94; y += 11) p.rect(-2, y, 5, 2, plum)
      for (const y of [12, 39, 82]) {
        box(p, -5, y, 10, 6, ink, dark)
        p.rect(-4, y + 1, 8, 1, peach)
      }
      disc(p, 0, 7, 5, ink, bark, coral, peach, lamp)
      box(p, -5, 91, 12, 10, ink, navy)
      p.rect(-3, 92, 9, 2, brick)
      p.rect(-2, 94, 2, 1, amber)
    },
    dir,
  )
}
function towel(p: Pixel, x: number, w: number, h: number, n: number, tone: string[]) {
  const [light, base, mid, shade, rim] = tone
  const y = sag(x)
  const a = sag(x + w) - sag(x)
  const curve = (u: number) => Math.round(2 * Math.sin((u + n) * 0.4))
  for (let i = 0; i <= w; i++) {
    const sway = curve(i)
    const fold = (i + sway + 11) % 11
    const end = h + Math.round(sway / 2)
    const start = y + Math.round((i * a) / w)
    for (let j = 0; j <= end; j++) {
      const d = j / h
      const b = Math.round(d * (Math.sin((n * Math.PI) / 4 + j * 0.12 + i * 0.18) * 2.5 + 6))
      const k = fold === 0 || i === 0 ? shade : fold <= 3 || i === w ? mid : fold >= 9 ? light : base
      const c = j === end || i === 0 || i === w ? rim : j < 2 ? light : j === end - 3 ? mid : k
      p.rect(x + i + b, start + j, 1, 1, c)
    }
  }
  for (const i of [1, w - 1]) {
    box(p, x + i - 1, sag(x + i) - 3, 3, 7, plum, amber)
    p.rect(x + i, sag(x + i) - 2, 1, 2, lamp)
  }
}
function shadow(p: Pixel, x: number, n: number, big: boolean) {
  const y = sag(x)
  const wave = Math.round(Math.sin((n * Math.PI) / 4) * 2)
  at(p, x, y, () => {
    const h = big ? 24 : 16
    p.line(-9, 0, 0, 10, ink)
    p.line(8, 0, 0, 9, ink)
    p.line(-7, 0, 0, 10, ink)
    p.line(6, 0, 0, 9, ink)
    for (let j = 0; j < h; j++) {
      const u = Math.round((j * (wave + 4)) / 18)
      const r = j === 0 || j === h - 1 ? 4 : j < 7 ? 7 : 6
      if (j > h - 6) {
        p.rect(u - 7, j, 5, 1, ink)
        p.rect(u + 2, j, 5, 1, ink)
      } else {
        p.rect(u - r, j, r * 2 + 1, 1, ink)
        if (j > 0 && j < 11) p.rect(u - r + 1, j, 3, 1, navy)
      }
    }
    const shut = n % 8 === 6
    for (const i of [-2, 3]) p.rect(i, 4, 2, shut ? 1 : 3, lamp)
    p.rect(0, 9, 3, 1, dark)
    for (const s of [-1, 1]) {
      box(p, 7 * s - 1, -3, 3, 7, plum, peach)
      p.rect(7 * s, -2, 1, 1, lamp)
      p.rect(Math.round((h * (wave + 4)) / 18) + 5 * s - 2, h - 2, 6, 3, ink)
    }
  })
}

/** @brief 风从山侧吹来。远端影子比近端晚两帧摆脚。 */
export const linen = () =>
  sheet(
    {
      w: 304,
      h: 102,
      count: 8,
      columns: 4,
      paint(p, i) {
        for (let a = 6; a < 294; a++) {
          const y = sag(a)
          p.line(a, y, a + 1, sag(a + 1), ink)
          p.rect(a, y + 1, 1, 1, plum)
          if (a % 6 === 0) p.rect(a, y, 1, 1, peach)
        }
        const whiteSheet = [white, ice, pearl, wet, dark]
        tower(p, false)
        tower(p, true)
        towel(p, 22, 16, 25, i, [gold, amber, zest, brick, plum])
        towel(p, 43, 33, 34, i + 2, whiteSheet)
        shadow(p, 93, i, true)
        towel(p, 113, 15, 21, i, [mint, teal, lake, ocean, forest])
        towel(p, 143, 24, 35, i + 4, whiteSheet)
        shadow(p, 189, i + 2, false)
        towel(p, 210, 19, 24, i, [lamp, gold, peach, zest, bark])
        towel(p, 234, 26, 35, i + 1, [peach, zest, coral, brick, plum])
        shadow(p, 273, i + 3, true)
      },
    },
    { idle: [tick, 8] },
  )
