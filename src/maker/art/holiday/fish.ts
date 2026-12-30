/** @file 风向鱼戴着飞行帽。两根系绳和鱼尾随身躯受风，打到时会漏气。 */
import {
  type Pixel,
  at,
  disc,
  box,
  tile,
  facet,
  ink,
  navy,
  dark,
  slate,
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
import { foeActor, type EnemyBeat } from './foe.ts'

function vane(p: Pixel, a: EnemyBeat) {
  const { frame, hit, alone, reach } = a
  const q = Math.round(Math.sin((frame * Math.PI) / 4) * 4)
  for (let i = 0; i < 51; i++) {
    const u = i - 14
    const y = Math.round(((q - i / 9 + Math.sin(i * 0.18 + frame * 1.4) * 5 + alone * 3 + hit) * i) / 50)
    const h = Math.max(2, (i < 36 ? 15 - ~~(i * 0.32) : 4 + ~~((i - 36) * 0.83)) - Math.round(hit / 2))
    const gap = i < 43 ? -1 : Math.ceil((i - 43) * 1.24)
    for (let v = -h; v <= h; v++) {
      const r = Math.abs(v)
      if (r < gap) continue
      const stripe = Math.round(Math.cos(v * 0.38) * 2)
      const k = (i + stripe) % 8
      let color = v > 4 ? brick : v < -5 ? zest : coral
      if (i >= 7 && i < 31) {
        if (!k) color = bark
        if (k === 1) color = amber
        if (k === 2) color = peach
      }
      if (i >= 31 && i <= 35) color = i === 31 || i === 35 ? plum : i % 2 === 0 ? gold : amber
      if (i > 36) {
        color = r > h - 4 ? zest : brick
        if (i === 42) color = lamp
      }
      if (v === h - 2) color = plum
      if (v === -h + 1) color = gold
      if (r === h || r === gap || i === 50) color = ink
      p.rect(u, y + v, 1, 1, color)
    }
  }
  // 两段轻纱做胸鳍，前冲时向身后合拢。
  const x = 22 + Math.round(reach / 2),
    y = 14 + q + alone
  tile(
    p,
    teal,
    ink,
    [0, 7],
    [13, 6],
    [x + 5, y],
    [x - 2, y + 1],
    [x + 1, y + 6],
    [x - 8, y + 5],
    [x - 9, y + 10],
    [5, 16],
  )
  facet(p, lake, [0, 8], [13, 7], [x - 3, y], [x - 8, y - 1], [x - 2, y + 4], [7, 13])
  p.line(5, 10, x - 4, y, mint)
  p.line(6, 12, x - 11, y + 5, forest)
}
function wheel(p: Pixel, x: number, y: number, closed: boolean, ready: boolean) {
  disc(p, x, y, 11, ink, brick, amber, bark, ink)
  if (closed || ready) {
    disc(p, x, y, 6, ice, white)
    for (const s of [-1, 1]) {
      p.line(x + 4 * s, y + (ready ? 1 : -2), x, y + (ready ? -2 : 1), ink)
      p.line(x + 4 * s, y + (ready ? 2 : -1), x, y + (ready ? -1 : 2), ink)
    }
  } else {
    disc(p, x, y, 6, white, ice, white)
    disc(p, x - 2, y, 4, ink, forest, ocean)
    p.rect(x - 4, y - 3, 3, 2, lamp)
    p.rect(x, y + 2, 1, 1, teal)
  }
  for (const i of [-1, 1]) p.rect(x + i * 6, y - 7, 2, 1, lamp)
}
function pilot(p: Pixel, a: EnemyBeat) {
  // 头盔外沿的风速表。
  tile(p, ocean, ink, [-27, -7], [-26, -17], [-18, -24], [2, -23], [8, -14], [8, 1], [3, 7], [-7, 5])
  facet(p, lake, [-24, -13], [-19, -22], [-1, -22], [4, -18], [4, -10])
  p.rect(-19, -21, 17, 2, teal)
  tile(p, amber, ink, [-18, -23], [-21, -26], [-13, -28], [-11, -33], [-6, -29], [3, -28], [-3, -23])
  p.line(-14, -27, -11, -31, lamp)
  p.line(-11, -26, -3, -26, coral)
  box(p, -29, -14, 35, 7, ink, forest)
  p.rect(-27, -13, 30, 1, mint)
  disc(p, 4, -5, 8, ink, navy, slate, pearl, dark)
  disc(p, 4, -5, 3, ink, gold, lamp)
  p.rect(4, -6, 1, 3, bark)
  // 进风口与下巴
  const jaw = 5 + a.mouth + Math.max(0, Math.floor(-a.reach / 2))
  p.oval(-14, 2, 17, 16, ink)
  p.oval(-15, 2, 15, 15, brick)
  p.oval(-15, 0, 15, 14, coral)
  p.oval(-19, 6, 10, 8, zest)
  p.oval(-19, 11, 8, 4, peach)
  p.oval(-29, 5, 6, jaw + 2, ink)
  p.oval(-29, 5, 5, jaw + 1, amber)
  p.oval(-30, 5, 4, jaw, bark)
  p.oval(-31, 5, 3, Math.max(1, jaw - 1), ink)
  p.rect(-29, 3 - jaw, 2, 1, lamp)
  p.line(-25, 8, -21, 7, brick)
  p.line(-25, 9, -20, 8, lamp)
  wheel(p, -15, -4, a.narrow, !!a.offer)
  if (a.alone) {
    p.line(-20, -10, -10, -15, plum)
    p.rect(-16, 5, 2, 5, mint)
    disc(p, -16, 9 + a.alone, 2, teal, mint, lamp)
    p.line(-23, -12, -12, -8, plum)
    p.line(-23, -13, -12, -9, brick)
  }
  p.rect(-12, 9, 5, 2, bark)
  p.rect(-10, 6, 4, 2, brick)
}
function rope(p: Pixel, a: EnemyBeat) {
  const angle = a.frame * 1.57
  for (const s of [-1, 1]) {
    const y = 30 + Math.round(Math.sin(angle) * 4) - a.rest
    p.line(-6, 6, -12 * s, 23, plum)
    p.line(-12 * s, 23, 4, y, ink)
    p.line(-6, 5, -12 * s, 22, gold)
    p.line(-12 * s, 22, 4, y - 1, amber)
  }
  disc(p, 4, 30 + Math.round(Math.sin(angle) * 4) - a.rest, 4, ink, amber, coral, ink)
}
function swim(p: Pixel, a: EnemyBeat) {
  const x = a.reach + a.hit
  const y = a.lift + a.rest + (a.alone ? 4 + a.alone : 0)
  at(p, x, y, () => {
    rope(p, a)
    vane(p, a)
    pilot(p, a)
    if (a.hit || a.reach < 0) {
      const d = Math.abs(a.reach)
      for (let i = 0; i < 3; i++)
        p.line(-36, 4 + (i - 1) * 5, -38 - Math.floor(d / 8), 4 + (i - 1) * 8, i % 2 ? gold : mint)
    }
  })
}
export const windfin = () => foeActor(swim)
