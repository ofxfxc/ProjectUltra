/** @file 原创夜柜。横向木架、药瓶与灯芯在两倍网格绘制，掌柜在四倍网格眨眼、转头与说话。 */
import { glint, type Ink } from '../paint.ts'
import type { StoreView } from './model.ts'
const coal = '#130d21',
  wine = '#492039',
  berry = '#813246',
  red = '#ce484e',
  copper = '#bd6241',
  gold = '#ffab51',
  cream = '#fff1ae',
  ink = '#291737',
  violet = '#482650',
  peach = '#ff9870',
  blue = '#384969',
  mint = '#67c5b8'
type Box = (color: string, x: number, y: number, w?: number, h?: number) => void

function glass(b: Box, x: number, y: number, h: number, k: number) {
  const [shade, light] = [
    [berry, red],
    [blue, mint],
    [violet, '#b77198'],
    ['#72402e', copper],
  ][k % 4]
  b(coal, x - 5, y - h, 11, h)
  b(coal, x - 3, y - h - 4, 7, 5)
  b(shade, x - 4, y - h, 9, h - 1)
  b(shade, x - 2, y - h - 3, 5, 4)
  b(light, x - 4, y - h, 3, h - 2)
  b(light, x - 2, y - h - 3, 2, 4)
  b(copper, x - 3, y - h - 5, 7, 2)
  b(gold, x - 3, y - h - 5, 4)
  b('#fdb993', x - 3, y - h + 1, 2, 2)
  if (k % 3 !== 2) {
    b(ink, x - 4, y - 8, 9, 5)
    b(copper, x - 1, y - 7, 3, 3)
  }
}
function shelves(b: Box) {
  b(coal, 0, 0, 384, 84)
  for (let j = 0; j < 3; j++) {
    const y = 12 + j * 28
    for (let i = 0; i < 27; i++) {
      const x = i * 15 + (j % 2) * 6
      const id = (i * 7 + j * 3) % 11
      if (id < 3) {
        for (let a = 0; a < 3; a++) {
          const h = 11 + ((i + j * 7 + a * 3) % 8),
            u = x + 5 * a
          b([wine, blue, berry, violet][(i + a + j) % 4], u, y - h, 4, h)
          b(copper, u, y - h + 2, 4)
          b(copper, u, y - 4, 4)
        }
      } else if (id !== 10) glass(b, x + 6, y, 10 + ((id * 7 + i * j) % 7), id)
    }
    b(wine, 0, y, 384, 5)
    b(berry, 0, y, 384, 2)
    b(coal, 0, y + 5, 384, 3)
    for (const x of [0, 40, 119, 238, 306, 378]) {
      b(copper, x, y, 38)
      b(berry, x + 4, y + 5, 6, 2)
    }
  }
  for (const x of [12, 108, 271, 364]) {
    b(coal, x - 2, 0, 15, 80)
    b(wine, x, 0, 10, 80)
    b(berry, x + 2, 0, 4, 80)
    b(copper, x + 1, 0, 1, 80)
    for (const y of [4, 30, 62]) {
      b(ink, x - 1, y, 12, 6)
      b(copper, x, y, 10)
      b(berry, x + 3, y + 2, 3, 3)
    }
  }
  b(ink, 128, 0, 128, 70)
  b(violet, 133, 0, 118, 67)
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 11; j++) {
      const x = i ? 235 + j : 130
      b(wine, x, j * 5, 20 - j, 5)
      b(berry, i ? x : x + 18 - j, j * 5, 3, 5)
      b(red, i ? x : x + 18 - j, j * 5)
    }
}
function lamp(c: Ink, b: Box, x: number, y: number, t: number) {
  b(coal, x - 1, 0, 3, y)
  b(copper, x, 0, 1, y)
  b(coal, x - 6, y - 1, 13, 8)
  b(gold, x - 4, y, 9, 3)
  b(berry, x - 4, y + 2, 9, 2)
  for (let i = 0; i < 4; i++) {
    b(coal, x - 7 - i, y + 4 + i, 15 + i * 2, 20 - 2 * i)
    b([copper, gold, gold, cream][i], x - 6 - i, y + 5 + i, 13 + i * 2, 18 - 2 * i)
  }
  b(berry, x - 10, y + 7, 3, 14)
  b(copper, x + 7, y + 7, 3, 14)
  for (let i = 0; i < 3; i++) b(peach, x - 7, y + 10 + i * 4, 14)
  b(coal, x - 6, y + 23, 13, 4)
  b(gold, x - 4, y + 23, 9, 2)
  b(copper, x - 2, y + 26, 5, 2)
  b(red, x - 1, y + 28, 3, 7)
  b(gold, x - 1, y + 28, 3)
  c.fillStyle = '#fffadc'
  c.fillRect(x - 4, y + 8 + Math.round(Math.sin(t * 6)), 5, 8)
  const halo = c.createRadialGradient(x, y + 14, 2, x, y + 14, 34)
  halo.addColorStop(0, '#ff95484f')
  halo.addColorStop(1, '#ff543400')
  c.fillStyle = halo
  c.fillRect(x - 34, y - 20, 68, 68)
}

const fur = [
  // 从左翅尖到鼻梁。眼睛、金框、嘴和袖口独立运动。
  '...KKK................',
  '..KwwpK...............',
  '..KwwppK..............',
  '..KpwwppK.............',
  '...KpwrrpK.....KKKKKKK',
  '....KprbrrK..KKwppwwww',
  '.....KrbbrpKKwwpppwwww',
  '......Krrppwwwppwwwpww',
  '......Kpwwwwpppwwppppw',
  '.....Kwpwwppppwwprrrpp',
  '....Kpwpppppppwprrbbrr',
  '...KppppprrrrpprrbbbbB',
  '..KrppprrBBBBBBBBBBBBB',
  '....KprrBKKKKKKKKKKKKK',
  '...KpprBKKKKKKKKKKKKKK',
  '..KprrrBKKKKKKKKKKKKKK',
  '.KrrbrBKKKKKKKKKKKKKKK',
  '...KbrBKKKKKKKKKKKKKKK',
  '..KrrrBKKKKKKKKKKKKKKK',
  '.KrbbrBKKKKKKKKKKKKKKK',
  'KrbbrpBKKKKKKKKKKKKKKK',
  '..KrrrpBKKKKKKKKKKKKKK',
  '..KrprrpBKKKKKKKKKKKKK',
  '.KrKrpprrBKKKKKKKKKKKK',
  '..KbrppprrrBBBBBBBBBBB',
  '..Kbbrrpwwprrrbbrrpppp',
  '.Kbbrrpwwwwpprrrppwwww',
  'Kbbrrrppwwwwpppppwwwpp',
]
const dye: Record<string, string> = { K: coal, w: cream, p: peach, r: red, b: berry, B: wine }
function keeper(c: Ink, b: Box, v: StoreView) {
  const t = v.time,
    bob = Math.round(Math.sin(t * 2.4))
  const eyes = t % 4.2 > 4.02 || v.face === 'happy' || v.face === 'blink'
  b(coal, 128, 62, 128, 13)
  b(coal, 137, 57, 110, 11)
  b(wine, 131, 64, 122, 11)
  b(berry, 139, 60, 106, 13)
  b(red, 141, 59, 99, 3)
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(192, 9 + bob)
    c.scale(sign * 2, 2)
    for (const [y, row] of fur.entries()) {
      for (let x = 0; x < row.length; ) {
        const start = x,
          color = dye[row[x]]
        while (++x < row.length && row[start] === row[x]) {}
        if (color) b(color, start - 22, y - 2, x - start)
      }
    }
    b(cream, -12, 12, 9)
    b(peach, -13, 13)
    b(peach, -3, 13)
    b(gold, -14, 14, 1, 5)
    b(gold, -2, 14, 1, 5)
    b(copper, -13, 19)
    b(copper, -3, 19)
    b(gold, -12, 20, 9)
    b(copper, -18, 14, 5)
    b(gold, -2, 14, 2)
    b(cream, -14, 14, 2, 2)
    b(cream, -10, 14, 3)
    if (!eyes) {
      b(mint, -9, 14, 3, 5)
      b('#fffdf1', -8, 14, 2, 4)
    } else b(mint, -10, 15, 5)
    b(peach, -17, 19, 2, 3)
    b(cream, -17, 20, 2)
    b(gold, -18, 22, 4)
    b(cream, -17, 23, 2)
    b(v.speaking ? peach : gold, -2, 19, 2, v.speaking ? 2 : 1)
    b(cream, -1, 19, 1)
    b(wine, -1, 21, 1)
    c.restore()
  }
  for (let i = 0; i < 3; i++) {
    b(wine, 176 + i * 4, 59 + i * 3, 32 - 8 * i, 5)
    b(gold, 178 + i * 4, 59 + i * 3, 28 - 8 * i, 2)
  }
  b(cream, 189, 61, 6, 6)
  b(mint, 191, 62, 3, 4)
  for (const x of [149, 216]) {
    b(coal, x, 61, 18, 10)
    b(coal, x + 3, 58, 12, 6)
    b(peach, x + 2, 63, 14, 6)
    b(cream, x + 4, 60, 10, 6)
    b(copper, x + 6, 65, 2, 4)
    b(copper, x + 11, 65, 2, 4)
  }
  if (t % 5 < 0.45) glint(c, 215, 34, 3, cream)
}
/** @brief 自带的原绘掌柜，可在选项 scene 中先绘制再叠加装饰。原点为全画布左上角。 */
export function nightCounter(c: Ink, v: StoreView) {
  const r = v.layout.scene,
    t = v.time
  c.save()
  c.translate(r.x, r.y)
  c.scale(r.w / 384, r.h / 84)
  const b: Box = (color, x, y, w = 1, h = 1) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  shelves(b)
  b('#1a0b25a6', 0, 0, 384, 80)
  lamp(c, b, 80, 10, t)
  lamp(c, b, 302, 6, t + 1)
  b(coal, 0, 64, 384, 20)
  b('#6d3240', 0, 66, 384, 14)
  b(copper, 0, 66, 384, 2)
  b('#a5443e', 0, 71, 384, 6)
  b(peach, 0, 76, 384)
  b(berry, 0, 79, 384, 3)
  for (let i = 0; i < 38; i++)
    b(i % 2 ? wine : copper, (i * 73) % 380, 68 + (i % 4) * 2, 3 + (i % 5) * 3)
  keeper(c, b, v)
  for (const x of [8, 39, 95, 273, 351]) glass(b, x, 74, (x % 15) + 12, x)
  for (let i = 0; i < 4; i++) {
    const x = 301 + i * 6
    b(wine, x, 69 - i * 5, 39, 6)
    b([blue, red, berry, blue][i], x, 69 - i * 5, 38, 4)
    b('#dda56e', x + 6, 70 - i * 5, 31, 2)
  }
  for (const [x, n] of [
    [107, 2],
    [118, 5],
    [126, 1],
    [251, 3],
    [260, 1],
  ])
    for (let j = 0; j < n; j++) {
      b(coal, x - 1, 71 - 3 * j, 12, 4)
      b(gold, x, 71 - 3 * j, 10, 2)
      b(cream, x + 1, 71 - 3 * j, 5)
      b(copper, x + 6, 72 - 3 * j, 3)
    }
  for (let i = 0; i < 12; i++)
    b(
      '#ffdb988c',
      Math.floor(95 + ((i * 67) % 200) + Math.sin(t + i) * 4),
      64 - Math.floor((t * 7 + 31 * i) % 64),
    )
  c.restore()
}
