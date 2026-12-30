/** @file 室外斑驳倒影和三种室内地面。由地图物件放在负层，通行性仍由格子与碰撞体决定。 */
import {
  type Pixel,
  sheet,
  random,
  sway,
  ink,
  coal,
  navy,
  denim,
  port,
  plum,
  brown,
  wine,
  tango,
  tomato,
  gold,
  ice,
  fog,
} from './light.ts'

function street(p: Pixel, n: number) {
  const roll = random(201)
  p.rect(0, 0, 384, 88, navy)
  for (let i = 0; i < 240; i++) {
    const x = ~~(roll() * 356) + 2,
      y = ~~(roll() * 83)
    p.rect(x, y, ~~(roll() * 22) + 1, 1, i % 4 ? coal : denim)
  }
  for (let y = 0; y < 88; y += 11) {
    p.rect(0, y, 384, 1, coal)
    for (let x = y % 2 ? 14 : 28; x < 383; x += 28) p.rect(x, y, 1, 11, coal)
  }
  for (const [x, w, c1, c2] of [
    [38, 5, fog, denim],
    [78, 7, plum, port],
    [111, 14, port, brown],
    [143, 25, wine, port],
    [190, 32, plum, port],
    [235, 20, wine, brown],
    [274, 12, port, plum],
    [322, 6, denim, fog],
    [351, 3, ice, denim],
  ] as const) {
    for (let y = 2; y < 82; y += 2) {
      const strength = 1 - y / 82
      const k = roll()
      const len = Math.floor((k * 0.85 + 0.15) * w * strength)
      if (len < 1) continue
      const center = x + Math.floor((roll() - 0.5) * w * (1 - strength * 0.2)) + sway[(n + y) % 8] - 2
      p.rect(center - len, y, len * 2, 1, k < 0.6 || y > 36 ? c1 : c2)
      if (k > 0.71 && x > 80 && x < 290)
        p.rect(center, y, Math.max(1, Math.floor(len / 2)), 1, y < 13 ? tomato : y < 24 ? tango : wine)
    }
  }
  p.rect(0, 0, 384, 3, ink)
  for (let i = 1; i < 24; i++) {
    const x = i * 16
    p.rect(x, 0, 13, 1, denim)
    p.rect(x, 0, 2, 1, i % 4 ? fog : ice)
  }
  for (const y of [76, 82]) {
    p.rect(0, y, 384, 3, ink)
    p.rect(0, y, 384, 1, denim)
    for (let i = 0; i < 25; i++) p.rect(~~(roll() * 358), y, 3 + ~~(roll() * 18), 1, i % 3 ? fog : port)
  }
}
export function pavement() {
  return sheet({ w: 384, h: 88, count: 4, paint: street }, { idle: [[0, 1, 2, 3, 2, 1], 6] })
}

/** @brief 大厅、剪辑室和银幕前的地面共用一份图集。 */
export function carpet() {
  return sheet(
    {
      w: 384,
      h: 88,
      count: 3,
      paint(p, n) {
        const roll = random(41)
        const base = n === 1 ? coal : plum
        p.rect(0, 0, 384, 88, base)
        for (let y = 0; y < 88; y += 8) {
          p.rect(0, y, 384, 1, ink)
          for (let x = y % 3 ? 9 : 22; x < 384; x += 40) p.rect(x, y, 1, 8, ink)
          for (let j = 0; j < 50; j++)
            p.rect(
              Math.floor(roll() * 363),
              y + 2 + Math.floor(roll() * 5),
              Math.floor(roll() * 16) + 1,
              1,
              n === 1 ? navy : port,
            )
        }
        p.rect(0, 5, 384, 4, ink)
        p.rect(0, 5, 384, 1, n === 1 ? denim : brown)
        p.rect(0, 77, 384, 11, ink)
        p.rect(0, 78, 384, 1, n === 1 ? denim : port)
        if (n === 1) {
          for (let x = 0; x < 382; x += 12)
            for (const y of [19, 64]) p.rect(x, y, 6, 1, x % 7 ? denim : fog)
          return
        }
        p.rect(0, 19, 384, 46, ink)
        p.rect(0, 20, 384, 44, port)
        p.rect(0, 25, 384, 34, '#601934')
        for (let i = 0; i < 950; i++)
          p.rect(Math.floor(roll() * 384), 25 + Math.floor(roll() * 34), 1, 1, i % 3 ? '#671b34' : port)
        for (const y of [21, 24, 59, 62]) p.rect(0, y, 384, 1, y === 21 || y === 62 ? brown : wine)
        for (let x = 8; x < 384; x += 16)
          for (const y of [23, 60]) {
            p.oval(x, y, 2, 2, brown)
            p.rect(x - 1, y, 3, 1, gold)
          }
        for (let x = 0; x < 384; x += 12)
          for (const y of [8, 71]) {
            p.rect(x, y, 12, 5, ink)
            p.rect(x + 1, y + 1, 10, 1, x % 48 ? navy : wine)
            if (x % 48 === 0) p.rect(x + 4, y + 1, 4, 1, gold)
          }
        if (n === 2)
          for (let y = 0; y < 73; y += 3) {
            const span = 28 + Math.floor(y * 0.62)
            for (let x = 192 - span; x < 192 + span; x += 2)
              if (roll() > 0.45) p.rect(x, y, 1, 1, y < 18 ? brown : wine)
          }
      },
    },
    { idle: [[0], 1], booth: [[1], 1], screen: [[2], 1] },
  )
}
