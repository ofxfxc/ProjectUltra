/** @file 双行线标。针眼留透，绣字的暗边兼顾深色海面和浅色天空。 */
import { k, thread, type Pixel, type Dot } from '../../../src/maker/art/stitch/ink.ts'
import { paper } from './paper.ts'
import { lettering } from './letters.ts'

function needle(p: Pixel, y: number) {
  for (const [offset, color] of [
    [-1, k.ink],
    [1, k.ink],
    [0, k.peach],
  ] as const) {
    thread(p, [48, y + offset], [1, y + 13 + offset], [10, y - 1 + offset], color)
    thread(p, [10, y - 1 + offset], [18, y - 13 + offset], [38, y + 3 + offset], color)
  }
  p.rect(36, y - 3, 16, 7, k.ink)
  p.rect(35, y - 2, 165, 5, k.ink)
  p.rect(37, y - 2, 14, 5, k.honey)
  p.rect(37, y - 2, 14, 2, k.bone)
  p.rect(39, y - 1, 9, 3, k.plum)
  p.rect(40, y, 8, 1, k.peach)
  p.rect(50, y - 1, 143, 3, k.honey)
  p.rect(50, y - 1, 143, 1, k.paper)
  p.rect(193, y, 11, 1, k.bone)
  p.star(208, y, 4, k.sand)
  p.star(208, y, 2, k.paper)
  p.star(218, y - 4, 1, k.honey)
}

const palette = [
  [k.paper, k.paper, k.paper, k.bone, k.bone, k.bone, k.sand],
  ['#fff3b7', '#ffe198', '#ffd378', '#ffbd58', '#ffa246', '#ff8944', '#ff6a43'],
]
/** @brief 图形与文字一起排版。标志不包含字幕、评奖信息或画幅以外的底色。 */
export function mark(locale: string) {
  return paper(228, 126, (p) => {
    const parts: { x: number; y: number; unit: number; row: number; order: number }[] = []
    lettering(locale, (x, y, unit, row, order) => parts.push({ x, y, unit, row, order }))
    const border = (radius: number, dx: number, dy: number, color: string) => {
      for (const { x, y, unit } of parts)
        p.rect(x - radius + dx, y - radius + dy, unit + 2 * radius, unit + 2 * radius, color)
    }
    border(4, 1, 3, k.black)
    border(4, 0, 0, k.black)
    border(3, 0, 0, k.grape)
    border(2, 0, 0, k.ink)
    border(1, 1, 2, k.plum)
    border(0, 0, locale === 'en' ? 2 : 1, k.brick)
    for (const { x, y, unit, row, order } of parts)
      p.rect(x, y, unit, unit, palette[row][Math.floor(order / 2)])
    const stars: Dot[] =
      locale === 'ja'
        ? [
            [36, 24],
            [53, 37],
            [183, 29],
            [199, 16],
          ]
        : locale === 'en'
          ? [
              [12, 67],
              [215, 77],
            ]
          : [
              [21, 81],
              [207, 75],
            ]
    for (const [i, [x, y]] of stars.entries()) {
      p.star(x, y, i % 2 ? 4 : 6, k.ink)
      p.star(x, y, i % 2 ? 3 : 5, k.honey)
      p.star(x, y, 2, k.paper)
    }
    needle(p, locale === 'en' ? 108 : 115)
  })
}
