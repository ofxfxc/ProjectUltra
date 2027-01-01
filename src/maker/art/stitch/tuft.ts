/** @file 茸师傅的地图立绘和对话表情。店内近景继续用独立的柜台画面。 */
import { type Pixel, k, tile, disc, at, seam, box, sheet } from './ink.ts'
import { type CloseUp, expressions } from '../expressions.ts'
import { shade } from './glow.ts'
import { bobbin, jars, cabinet } from './stockroom.ts'

function tuft(p: Pixel, f: CloseUp) {
  const { black, ink, wine, bark, brick, rose, peach, apricot, bone, paper, honey, ochre, ice, mint } = k
  for (const j of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        tile(p, bark, black, [-15, -7], [-20, -16], [-20, -20], [-14, -18], [-8, -11])
        p.line(-18, -18, -12, -11, rose)
        p.line(-18, -17, -15, -15, bone)
      },
      j > 0,
    )
  p.oval(0, 0, 18, 14, black)
  p.oval(0, 0, 17, 13, bark)
  p.oval(0, -1, 17, 12, rose)
  p.oval(0, -3, 16, 10, peach)
  p.oval(0, -8, 11, 5, bone)
  p.oval(0, 6, 15, 8, brick)
  p.oval(0, 5, 14, 8, peach)
  p.oval(0, 7, 12, 5, bone)
  for (const j of [-1, 1])
    at(
      p,
      0,
      0,
      () => {
        tile(p, rose, wine, [-14, -6], [-20, -2], [-17, -2], [-21, 3], [-17, 2], [-20, 7], [-14, 4])
        p.line(-14, -6, -17, -3, apricot)
        p.line(-17, 3, -20, 3, brick)
        p.line(-12, -7, -8, -11, bone)
        p.line(-9, -9, -5, -12, paper)
        p.line(-3, -7, -1, -12, peach)
      },
      j > 0,
    )
  p.oval(0, 0, 15, 10, bark)
  p.oval(0, 0, 14, 9, black)
  p.rect(-14, -5, 29, 11, black)
  p.rect(-17, -2, 35, 2, k.rust)
  for (const j of [-1, 1])
    at(
      p,
      j * 7,
      0,
      () => {
        box(p, -6, -5, 13, 11, ochre, ink)
        p.rect(-5, -5, 10, 1, honey)
        p.rect(-4, -5, 6, 1, bone)
        p.rect(-5, 4, 10, 1, k.rind)
        if (f.blink || f.mood === 'smile') {
          p.line(-3, 1, 3, 1, mint)
          if (!f.blink) {
            p.rect(-3, 0, 2, 1, ice)
            p.rect(2, 0, 2, 1, ice)
          }
        } else {
          p.rect(-1, -3, 3, 6, mint)
          p.rect(0, -3, 2, 5, ice)
          if (f.mood === 'shock') p.star(0, -1, 4, bone)
          if (f.mood === 'sad') p.line(-3, -2, 3, -4, k.ink)
        }
        p.rect(-4, -3, 2, 1, paper)
      },
      j > 0,
    )
  if (f.mouth) p.oval(0, 7, 2, f.mouth, k.rose)
  else p.rect(-1, 7, 3, 1, honey)
  disc(p, 0, 13, 3, k.bark, ochre, bone, mint)
}
export function counter(p: Pixel, n: number) {
  const h = n === 2 ? 1 : 0
  p.oval(64, 72, 60, 3, shade.coal)
  box(p, 8, 40, 112, 32, k.black, shade.wool)
  box(p, 4, 42, 120, 9, k.black, shade.stove)
  p.rect(6, 43, 116, 3, shade.red)
  p.rect(6, 48, 116, 1, shade.clay)
  cabinet(p, 10, 50, 108)
  box(p, 8, 69, 112, 5, k.black, shade.wool)
  p.rect(10, 70, 108, 1, shade.red)
  box(p, 36, 41, 56, 33, k.ink, k.bark)
  p.rect(38, 42, 52, 30, shade.berry)
  for (let j = 0; j < 2; j++) {
    const x = 40 + 48 * j
    p.rect(x, 43, 1, 29, shade.clay)
    seam(p, [x + 2 - 4 * j, 46], [x + 2 - 4 * j, 71], k.ochre, j, 2, 2)
  }
  p.line(51, 56, 77, 65, k.ochre)
  p.line(51, 65, 77, 56, k.ochre)
  for (const v of [56, 65]) disc(p, 51, v, 4, k.wine, k.ochre, k.honey, k.plum)
  p.star(64, 60, 3, k.bone)
  at(p, 64, 26 + h, () =>
    tuft(p, { mood: n === 5 ? 'smile' : '', blink: n === 3, mouth: n === 4 ? 2 : 0, tilt: h }),
  )
  for (const x of [45, 83]) {
    box(p, x - 5, 38, 11, 9, k.black, k.brick)
    p.oval(x, 42, 4, 3, k.peach)
    p.rect(x - 2, 41, 5, 3, k.bone)
    for (let j = 0; j < 2; j++) p.rect(x - 2 + 3 * j, 43, 1, 2, k.peach)
  }
  bobbin(p, 18, 45, 0, 11)
  bobbin(p, 29, 46, 1, 8)
  jars(p, 112, 44, 3, 12)
  for (let j = 0; j <= 2; j++) {
    p.rect(97, 43 - j * 3, 9, 3, k.rind)
    p.rect(98, 43 - j * 3, 7, 1, k.honey)
  }
  p.c.light(63, 38, 42, 29, [14, 3, 0])
}
export const desk = () =>
  sheet(
    { w: 128, h: 76, count: 6, columns: 3, paint: counter },
    {
      idle: [[0, 1, 2, 1, 0, 0, 3, 0, 1, 2, 1, 0], 4],
      talk: [[4, 0, 4, 5, 4, 1], 10],
      on: [[5, 5, 1, 0, 1, 2], 4],
    },
  )
export const tuftFace = () => expressions(sheet, (p, f) => at(p, 21, 24 + f.tilt, () => tuft(p, f)))
