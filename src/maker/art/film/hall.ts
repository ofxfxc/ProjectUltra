/** @file 从观众席看放映窗，再从银幕前看试片的倒数七。 */
import {
  type Pixel,
  scene,
  ink,
  coal,
  navy,
  denim,
  port,
  plum,
  wine,
  tango,
  tomato,
  brown,
  gold,
  butter,
  blush,
  chalk,
  dust,
  fog,
  ice,
  random,
  disc,
  facet,
} from './light.ts'
import { curtains } from './curtains.ts'

function row(p: Pixel, y: number, front: boolean, offset: number) {
  for (let i = 0; i < 14; i++) {
    const x = 68 + i * 18 + offset
    if (Math.abs(x - 192) < 11) continue
    p.oval(x, y, 8, 7, ink)
    p.oval(x, y - 1, 7, 5, front ? tango : wine)
    p.oval(x, y, 7, 5, front ? wine : port)
    p.rect(x - 8, y, 17, 13, ink)
    p.rect(x - 7, y - 1, 15, 9, front ? wine : port)
    p.rect(x - 5, y, 11, 7, front ? port : plum)
    p.rect(x - 2, y, 5, 2, front ? brown : dust)
    p.rect(x - 5, y + 2, 1, 3, front ? wine : port)
    p.rect(x + 5, y + 3, 1, 4, plum)
    p.rect(x - 7, y + 9, 15, 1, front ? tango : wine)
    p.rect(x - 6, y + 10, 13, 1, front ? port : plum)
    p.rect(x - 9, y + 6, 3, 5, ink)
    p.rect(x - 9, y + 5, 3, 1, front ? gold : brown)
  }
}
export function audience() {
  return scene((p, n) => {
    p.rect(0, 0, 384, 108, ink)
    p.rect(76, 0, 232, 56, plum)
    for (let x = 78; x < 310; x += 10) {
      p.rect(x, 0, 4, 56, port)
      p.line(x, 3, x + 12, 38, wine)
    }
    p.rect(90, 18, 206, 27, coal)
    for (let j = 0; j < 5; j++) {
      const x = 96 + j * 40
      p.rect(x, 20, 32, 19, brown)
      p.rect(x + 1, 21, 30, 17, ink)
      p.rect(x + 1, 21, 30, 4, port)
      p.line(x + 6, 37, x + 16, 25, navy)
      p.line(x + 10, 37, x + 20, 25, navy)
      p.rect(x + 15, 21, 2, 17, port)
      if (j === 2) disc(p, 192, 31, 5, denim, fog, ice)
    }
    p.rect(68, 42, 248, 5, ink)
    p.rect(68, 43, 248, 1, brown)
    p.rect(68, 46, 248, 1, wine)
    facet(p, port, [186, 48], [198, 48], [215, 105], [169, 105])
    for (let y = 52; y < 105; y += 7) p.rect(184 - (y - 52) / 4, y, 17 + (y - 52) / 2, 1, plum)
    for (let i = 0; i < 4; i++) row(p, 56 + i * 13, i > 1, (i % 2) * 9)
    for (let j = 0; j < 24; j++) {
      const x = 190 + Math.round(Math.sin(j * 29 + (n * Math.PI) / 4) * j),
        y = 30 + ((j * 11 + n * 2) % 64)
      p.rect(x, y, 1, 1, j % 5 ? dust : blush)
    }
    p.star(192, 31, n === 2 ? 6 : 3, butter)
    curtains(p, n)
  }, 4)
}

function leader(p: Pixel, n: number) {
  p.rect(83, 17, 218, 78, ink)
  p.rect(92, 17, 200, 76, denim)
  p.rect(94, 18, 196, 74, ice)
  p.rect(96, 19, 192, 72, n === 4 ? '#ebdab3' : '#efdfb7')
  p.rect(192, 20, 1, 70, '#c9b791')
  p.rect(96, 55, 192, 1, '#c9b791')
  disc(p, 192, 55, 33, '#b29977', '#efdfb7', '#efdfb7', '#d6c49d', '#efdfb7')
  p.rect(191, 23, 1, 65, '#c9b791')
  p.rect(160, 55, 65, 1, '#c9b791')
  p.rect(179, 39, 27, 6, coal)
  p.rect(179, 44, 5, 5, coal)
  for (let i = 0; i < 7; i++) p.line(199 + i, 44, 184 + i, 72, coal)
  p.rect(184, 68, 8, 5, coal)
  p.rect(n === 2 ? 222 : 255, 21, 1, 67, '#dcccac')
  const roll = random(58)
  for (let i = 0; i < 52; i++) {
    const x = 101 + ~~(roll() * 181)
    const y = 23 + ((~~(roll() * 64) + 8 * n) % 64)
    p.rect(x, y, 1, 1, i % 3 ? '#cbbd9f' : chalk)
  }
  for (let i = 0; i < 9; i++) {
    const y = 19 + 8 * i
    for (const x of [86, 294]) p.rect(x, y, 4, 4, dust)
  }
}
export function silver() {
  return scene((p, n) => {
    p.rect(0, 0, 384, 108, ink)
    leader(p, n)
    for (let i = 0; i < 8; i++) {
      const x = 90 + i * 29
      p.rect(x, 98, 2, 7, brown)
      disc(p, x, 98, 3, port, tomato, butter)
      if ((i + n) % 8 === 0) p.star(x, 98, 3, gold)
    }
    curtains(p, n)
  }, 4)
}
