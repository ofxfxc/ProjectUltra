/** @file 铃用一枚旧顶针当头盔，羽冠从中间的孔里伸出来。 */
import { type Pixel, type Acting, at, k, disc, tile, seam } from './ink.ts'

export function tin(p: Pixel, { face, wave: w, mood: m }: Acting) {
  const { ink, iron, blue, silver, ice, zinc, ochre, sun, honey, sand, bone } = k
  const side = face === 'right',
    back = face === 'back'
  tile(
    p,
    k.rose,
    ink,
    [-2, -10],
    [-6, -15],
    [-7 + w, -19],
    [-2, -18],
    [1, -14],
    [3 + w, -18],
    [6 + w, -18],
    [3, -11],
  )
  p.line(-5 + w, -18, -2, -14, k.peach)
  p.oval(0, 0, 10, 10, ink)
  p.oval(0, -1, 9, 10, ochre)
  p.oval(0, -1, 9, 8, honey)
  if (!back) {
    const x = side ? 4 : 0
    p.oval(x, 2, side ? 5 : 8, 6, sand)
    p.oval(x, 2, side ? 4 : 7, 5, bone)
    for (const j of side ? [1] : [-1, 1]) {
      const tx = side ? 4 : j * 5
      at(
        p,
        tx,
        1,
        () => {
          if (m === 'blink' || m === 'thinking' || m === 'hit') p.rect(-1, 1, 4, 1, ink)
          else if (m === 'laugh' || m === 'cheer') {
            p.rect(-1, 0, 3, 1, ink)
            p.rect(-2, 1, 1, 1, ink)
            p.rect(2, 1, 1, 1, ink)
          } else {
            p.rect(-1, -1, 3, 4, ink)
            p.rect(0, -1, 1, 1, ice)
            if (m === 'worry') p.line(0, -3, 2, -4, k.bark)
          }
          p.rect(-2, 3, 3, 1, k.peach)
        },
        !side && j === 1,
      )
    }
    const open = m === 'call' || m === 'laugh' || m === 'hit'
    if (side) {
      tile(p, k.ochre, ink, [8, 2], [9, 0], [13, 2], [9, open ? 6 : 4], [8, 4])
      p.rect(9, 1, 2, 1, sun)
      if (open) p.line(9, 3, 12, 2, k.brick)
    } else {
      tile(p, k.ochre, k.bark, [-2, 3], [0, 1], [2, 3], [0, open ? 6 : 4])
      p.rect(-1, 2, 3, 1, sun)
      if (open) p.rect(-1, 4, 3, 1, k.rose)
    }
  } else {
    for (let j = 0; j < 3; j++) tile(p, honey, k.rust, [-7 + j * 4, 2], [-4 + j * 4, 5], [-2 + j * 4, 2])
  }
  tile(p, iron, ink, [-10, -3], [-8, -12], [-5, -14], [5, -14], [8, -12], [10, -3], [0, -2])
  p.oval(-1, -9, 7, 4, blue)
  p.oval(-3, -9, 4, 4, zinc)
  p.rect(-5, -12, 2, 7, silver)
  p.line(-6, -12, 4, -13, ice)
  p.rect(4, -11, 2, 5, iron)
  for (let y = 0; y < 2; y++)
    for (let x = 0; x < 4; x++) {
      const u = x * 4 - 6 + y
      p.rect(u, -10 + y * 3, 2, 1, x < 2 ? blue : k.lead)
      p.rect(u + 1, -9 + y * 3, 1, 1, x < 2 ? ice : zinc)
    }
  tile(p, k.lead, ink, [-11, -3], [-10, -5], [2, -4], [10, -5], [11, -3], [1, -2], [-10, -1])
  p.line(-8, -4, 2, -3, silver)
  p.rect(-6, -4, 4, 1, ice)
  p.rect(7, -4, 2, 1, blue)
  const u = side ? -4 : back ? 0 : 7
  disc(p, u, -3, 3, ink, k.rust, k.honey)
  p.rect(u - 1, -4, 2, 2, bone)
  p.rect(u + 1, -2, 1, 1, k.ochre)
}

export function wing(p: Pixel, w: number, side: boolean) {
  const { ink, ochre, honey, sun, bone } = k
  const tip = side ? -2 : -7
  tile(
    p,
    ochre,
    ink,
    [1, -1],
    [-3, 0],
    [tip - 4, w],
    [tip - 4, w + 2],
    [tip - 2, w + 3],
    [tip - 2, w + 5],
    [tip + 2, w + 6],
    [0, 5],
    [2, 3],
  )
  p.line(tip - 3, w + 1, -1, 1, bone)
  p.line(tip - 2, w + 2, 0, 2, sun)
  p.line(tip, w + 4, -1, 3, honey)
}
export function kerchief(p: Pixel, f: Acting) {
  const { ink, bark, brick, rose, peach } = k
  const w = f.wave
  if (f.face === 'right') {
    tile(
      p,
      brick,
      ink,
      [-3, 1],
      [-10, -2],
      [-15, -1 + w],
      [-20, -2 + w],
      [-18, 1 + w],
      [-20, 4 + w],
      [-11, 3],
      [-6, 6],
    )
    p.line(-16, 2 + w, -7, 2, rose)
    seam(p, [-18, -1 + w], [-10, 0], peach)
  } else {
    tile(p, brick, ink, [-3, 2], [-6, 6], [-9 + w, 8], [-5 + w, 7], [-2 + w, 9], [1, 5])
    p.line(-5, 5, -4 + w, 7, rose)
  }
  p.oval(0, 1, 7, 2, ink)
  p.oval(-1, 1, 6, 3, bark)
  p.oval(0, 1, 6, 2, rose)
  p.rect(-4, 0, 6, 1, peach)
}
