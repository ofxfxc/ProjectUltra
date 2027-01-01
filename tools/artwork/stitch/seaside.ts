/** @file 以台标角色为中心的横幅、竖幅和图标。人物继承玩家版的视向、衣褶和眼色。 */
import { poster, shadow } from '../../../src/maker/art/stitch/cover.ts'
import { skyline, glimmer } from '../../../src/maker/art/stitch/bight.ts'
import { parasol } from '../../../src/maker/art/stitch/parasol.ts'
import { cable, gas, wash } from '../../../src/maker/art/stitch/glow.ts'
import { k, at, disc, thread, random } from '../../../src/maker/art/stitch/ink.ts'
import { paper } from './paper.ts'

export function landscape() {
  return paper(384, 216, (p) => poster(p, 1))
}

export function portrait(tall: boolean) {
  const width = tall ? 192 : 213,
    height = tall ? 288 : 255
  return paper(width, height, (p) => {
    const gap = height - 216
    wash(p, 0, 0, width, gap, ['#08081d', '#16173b'])
    const r = random(411)
    for (let i = 0; i < 106; i++) p.rect(r() * width, r() * gap, 1, 1, i % 8 ? k.slate : k.lavender)
    at(p, width - 384, gap, () => poster(p, 1))
  })
}

/** @brief 让面孔保持在横幅正中。横幅独立绘制，不在近景预留固定字样。 */
export function panorama() {
  return paper(480, 155, (p) => {
    at(p, -107, 0, () => skyline(p))
    at(p, 277, 0, () => skyline(p))
    at(p, -107, 0, () => glimmer(p, 2))
    for (const x of [23, 312]) {
      cable(p, x, 2, x === 23 ? 94 : 150, 28)
      gas(p, x + 18, 31)
      p.c.light(x + 18, 44, 24, 29, [89, 35, 12])
    }
    wash(p, 0, 129, 480, 26, [k.slate, k.ink, k.black])
    for (let y = 129; y < 155; y += 8) {
      p.rect(0, y, 480, 1, k.black)
      p.rect(0, y + 1, 480, 1, y === 129 ? k.pink : k.night)
      for (let x = y % 11; x < 480; x += 63) p.line(x, y + 1, x - 7, y + 8, k.ink)
    }
    for (const x of [8, 80, 168, 312, 400, 472]) {
      p.rect(x - 5, 110, 11, 23, k.black)
      p.rect(x - 4, 111, 4, 21, k.plum)
      p.oval(x, 110, 5, 2, k.apricot)
      p.oval(x, 110, 3, 1, k.mauve)
      p.rect(x - 5, 112, 1, 16, k.pink)
    }
    for (const [a, b] of [
      [8, 80],
      [80, 168],
      [312, 400],
      [400, 472],
    ]) {
      thread(p, [a, 113], [(a + b) / 2, 139], [b, 113], k.black)
      thread(p, [a, 112], [(a + b) / 2, 138], [b, 112], k.mauve)
    }
    p.c.light(235, 106, 76, 57, [32, 17, 67])
    at(p, 241, 128, () => shadow(p, 2))
    at(p, 216, 18, () => parasol(p, 2))
    disc(p, 216, 97, 6, k.grape, k.iris, k.black)
    thread(p, [176, 33], [162, 44], [188, 82], k.sand)
    thread(p, [188, 82], [230, 123], [162, 138], k.honey)
    thread(p, [162, 138], [111, 148], [132, 130], k.peach)
    thread(p, [132, 130], [169, 172], [295, 110], k.honey)
    for (const [x, y] of [
      [169, 136],
      [188, 82],
      [237, 135],
      [295, 110],
      [184, 66],
    ])
      p.star(x, y, 3, k.sand)
  })
}

export function closeup() {
  return paper(192, 72, (p) => {
    at(p, -150, -19, () => skyline(p))
    p.c.light(159, 39, 39, 38, [28, 11, 40])
    at(p, 160, 89, () => shadow(p, 0))
    p.star(128, 21, 3, k.bone)
    p.star(183, 16, 4, k.honey)
  })
}

export function icon(free: boolean) {
  return paper(48, 48, (p) => {
    if (!free) {
      wash(p, 0, 0, 48, 48, [k.night, k.iris, k.pink, k.honey])
      p.star(4, 5, 2, k.sand)
      p.star(45, 13, 2, k.ice)
    }
    at(p, 25, 75, () => shadow(p, 0))
  })
}
