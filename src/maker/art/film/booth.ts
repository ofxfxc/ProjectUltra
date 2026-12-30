/** @file 剪辑室。计量表、纸盒、磁带和限制电流的灯泡从同一侧受光。 */
import {
  type Pixel,
  scene,
  local,
  wheel,
  random,
  disc,
  ink,
  navy,
  coal,
  denim,
  fog,
  ice,
  plum,
  port,
  brown,
  tomato,
  gold,
  butter,
  chalk,
  pool,
  lake,
  aqua,
} from './light.ts'

function shelves(p: Pixel, flip: boolean) {
  const roll = random(flip ? 2177 : 99)
  local(p, flip ? 383 : 0, 0, flip, () => {
    p.rect(0, 0, 88, 108, ink)
    for (let y = 8; y < 84; y += 24) {
      p.rect(5, y, 78, 21, coal)
      for (let j = 0; j < 5; j++) {
        const x = j * 15 + 7
        const k = 1 + Math.floor(roll() * 5)
        const color = [denim, plum, port, navy, denim][j]
        for (let i = 0; i < k; i++) {
          const v = y + 18 - i * 4
          p.rect(x, v - 2, 13, 5, ink)
          p.rect(x + 1, v - 1, 11, 3, color)
          p.rect(x + 1, v - 1, 11, 1, j === 2 ? brown : fog)
          p.rect(x + 3, v, 3, 2, i % 3 ? ice : gold)
        }
        if (roll() > 0.5) p.line(x + 12, y + 18, x + 14, y + 4, denim)
      }
      p.rect(0, y + 22, 87, 1, denim)
      p.rect(0, y + 23, 87, 1, navy)
    }
    p.rect(2, 0, 2, 108, navy)
    p.rect(84, 0, 3, 108, denim)
    p.rect(79, 0, 3, 108, navy)
    p.rect(5, 81, 78, 27, coal)
    for (let x = 7; x < 82; x += 15) {
      p.rect(x, 82, 12, 22, navy)
      p.rect(x, 83, 11, 1, denim)
      p.rect(x + 4, 86, 4, 1, fog)
    }
  })
}
function deck(p: Pixel, n: number) {
  p.rect(150, 21, 84, 55, ink)
  p.rect(152, 22, 80, 50, navy)
  p.rect(154, 24, 76, 46, denim)
  p.rect(155, 25, 74, 43, coal)
  for (const x of [174, 210]) {
    wheel(p, x, 42, 17, n)
    p.line(x - 12, 52, x + 1, 64, port)
    disc(p, x, 63, 4, ink, ice, navy)
  }
  p.rect(175, 66, 35, 1, brown)
  for (let i = 0; i < 11; i++) p.rect(177 + i * 3, 66, 1, 1, (i + n) % 6 === 0 ? gold : port)
  p.rect(183, 61, 19, 4, ink)
  p.rect(185, 62, 15, 1, pool)
  p.rect(191, 62, 3, 1, aqua)
  p.rect(152, 71, 80, 2, pool)
  p.rect(175, 72, 34, 1, aqua)
}
function scope(p: Pixel, n: number) {
  p.rect(91, 43, 54, 36, ink)
  p.rect(92, 44, 52, 32, denim)
  p.rect(93, 45, 50, 29, navy)
  p.rect(94, 46, 48, 27, ink)
  p.rect(96, 48, 44, 23, '#0f2b37')
  for (let y = 51; y < 71; y += 6) p.rect(96, y, 44, 1, navy)
  for (let x = 99; x < 140; x += 6) p.rect(x, 48, 1, 23, lake)
  for (let j = 0; j < 42; j++) {
    const u = 2 + ((j + n * 2) % 16)
    const y = 60 + Math.round(Math.sin(u * 0.8) * (u > 6 && u < 12 ? 8 : 1))
    p.rect(97 + j, y, 1, 3, pool)
    p.rect(97 + j, y, 1, 1, j === 20 ? chalk : aqua)
  }
  p.rect(94, 75, 17, 2, ink)
  p.rect(119, 75, 5, 1, ice)
  p.rect(127, 75, 5, 1, ice)
  p.rect(135, 75, 5, 1, tomato)
}
export function booth() {
  return scene((p, n) => {
    p.rect(0, 0, 384, 108, navy)
    for (let x = 85; x < 308; x += 12) p.rect(x, 0, 3, 78, coal)
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 200; i++) {
        const y = 6 * k + 8 + Math.round(Math.sin((Math.PI * (i + k * 72)) / 99) * 6)
        p.rect(92 + i, y, 1, 3, ink)
        p.rect(92 + i, y, 1, 1, k === 3 ? brown : denim)
      }
    }
    for (const flip of [false, true]) shelves(p, flip)
    p.rect(89, 78, 206, 30, ink)
    p.rect(89, 78, 206, 4, denim)
    p.rect(89, 78, 206, 1, ice)
    for (let x = 91; x < 291; x += 21) {
      p.rect(x, 85, 18, 19, coal)
      p.rect(x + 1, 86, 16, 6, navy)
      p.rect(x + 6, 87, 5, 1, denim)
    }
    deck(p, n)
    scope(p, n)
    p.rect(238, 31, 52, 47, ink)
    p.rect(240, 33, 48, 44, denim)
    p.rect(241, 34, 46, 42, navy)
    for (let x = 243; x <= 270; x += 22) {
      p.rect(x, 36, 19, 12, ink)
      p.rect(x + 1, 37, 17, 10, brown)
      p.rect(x + 2, 38, 15, 8, butter)
      p.line(x + 9, 45, x + 7 + (x === 243 ? n : 5), 38, port)
      p.rect(x + 7, 45, 5, 2, ink)
    }
    for (let k = 0; k < 6; k++) {
      const x = 245 + 7 * k
      p.rect(x, 51, 2, 16, ink)
      p.rect(x - 1, 53 + ((k * 3) % 13), 4, 2, ice)
      disc(p, x, 71, 3, ink, k % 3 === 0 ? tomato : denim)
      p.rect(x, 70, 1, 1, butter)
    }
    p.rect(166, 0, 52, 9, ink)
    p.rect(165, 8, 54, 2, pool)
    p.rect(169, 10, 46, 2, aqua)
    p.rect(170, 10, 42, 1, chalk)
    p.rect(80, 104, 220, 4, ink)
  }, 4)
}
