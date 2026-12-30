/** @file 海面折射、远近两层水下街区及浮游生物。每帧使用同一随机种子。 */
import { type Pixel, facet, random, at, foam, mist, cyan, peach, gold, milk } from './paint.ts'

/** @brief 水深分层。光束在同一深度再提亮一级，折射移动以像素为单位。 */
export function ocean(p: Pixel, n: number, dusk = false) {
  const sea = dusk
    ? [
        '#f58983',
        '#e97c91',
        '#c96c99',
        '#a75b9e',
        '#85509a',
        '#6c468d',
        '#563d81',
        '#453774',
        '#382f69',
        '#2d285c',
        '#232350',
        '#191c42',
      ]
    : [
        '#63eed6',
        '#43d8d3',
        '#33bfd0',
        '#24a6c0',
        '#1a91b5',
        '#107bab',
        '#1468a1',
        '#135591',
        '#154581',
        '#18396d',
        '#182e5b',
        '#151f48',
      ]
  const r = random(41)
  for (let i = 1; i < sea.length; i++) {
    const y = (i - 1) * 10
    p.rect(0, y, 384, Math.min(108 - y, 10), sea[i])
    for (let j = 0; j < 9; j++) {
      const x = 79 + j * 40 + Math.floor(r() * 9) - 2 * i - (j % 3 === 2 ? 2 : 0) * i
      if (x > 338) continue
      const w = j % 3 === 2 ? 3 : j % 3 === 1 ? 7 : 22
      const left = x + Math.abs(n - 3) - 2
      facet(
        p,
        sea[i - 1],
        [left, y],
        [left + w, y],
        [left + w - 3, Math.min(y + 9, 107)],
        [left - 4, Math.min(y + 9, 107)],
      )
    }
    for (let j = 0; j < 13; j++) {
      const x = 8 + Math.floor(r() * 342)
      p.rect(x, y + Math.floor(r() * 3), 4 + Math.floor(r() * 16), 1, sea[i - 1])
      p.rect(x + 5, y - 1 - Math.floor(r() * 2), 1 + Math.floor(r() * 12), 1, sea[i])
    }
  }
  for (let i = 0; i < 184; i++) {
    const x = 3 + Math.floor(r() * 378),
      y = 2 + Math.floor(r() * 95)
    if ((i + n) % 16 === 0) p.star(x, y, 1, dusk ? milk : mist)
    else p.rect(x, y, i % 3 === 0 ? 2 : 1, 1, sea[Math.max(0, Math.floor(y / 10) - 1)])
  }
  for (let i = 0; i < 38; i++) {
    const x = Math.floor(r() * 355),
      y = Math.floor(r() * 7)
    p.rect(x + n, y, 3 + Math.floor(r() * 12), 1, dusk ? peach : mist)
  }
}

/** @brief 黄昏的远景是钟楼，正午的远景是船坞。 */
export function skyline(p: Pixel, dusk = false, raised = 0) {
  const r = random(2343)
  const far = dusk ? '#502d68' : '#164579',
    next = dusk ? '#332155' : '#112e5b',
    edge = dusk ? '#231942' : '#101e43'
  for (let i = 0; i < 36; i++) {
    const x = 10 * i,
      h = 9 + raised + Math.floor(r() * 28)
    p.rect(x, 105 - h, 13, h, far)
    if (i % 3) p.rect(x + 3, 98 - h, 1, 7, far)
    if (i % 4 === 0) p.oval(x + 6, 105 - h, 6, 6, far)
  }
  for (let i = 0; i < 18; i++) {
    const x = 21 * i,
      h = 12 + raised + Math.floor(r() * 26)
    const y = 105 - h
    p.rect(x, y, 17, h, next)
    p.rect(x + 12, y, 5, h, edge)
    p.rect(x + 2, y - 4, 10, 4, next)
    p.rect(x + 8, y - 7, 3, 3, next)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < h - 3; k += 5)
        if (r() > 0.33)
          p.rect(x + j * 3 + 2, y + 2 + k, 2, 2, r() < 0.15 ? (dusk ? peach : '#3eacc0') : far)
  }
}
export function shoal(p: Pixel, x: number, y: number, n: number, flip = false) {
  at(p, x + n * 2, y, flip, () => {
    const f = random(102)
    for (let i = 0; i < 11; i++) {
      const dx = Math.round(f() * 47),
        dy = Math.round(f() * 14) + ((i + n) % 4 === 0 ? 1 : 0)
      const color = i % 3 ? cyan : gold
      p.rect(dx, dy, 5, 1, color)
      p.rect(dx + 2, dy - 1, 3, 1, color)
      p.rect(dx + 1, dy - 1, 2, 1, i % 3 ? foam : milk)
      p.rect(dx + 5, dy + (n % 2 ? 1 : 0), 1, 1, color)
    }
  })
}
