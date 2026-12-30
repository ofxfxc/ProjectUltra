/** @file 编好竹骨的鲸灯。依次绘制远鳍、旗绳、灯身、神情与近侧胸鳍。 */
import {
  type Pixel,
  at,
  disc,
  tile,
  facet,
  sheet,
  swing,
  octave,
  ink,
  pool,
  jade,
  mint,
  sky,
  ice,
  light,
  white,
  butter,
  gold,
  peach,
  navy,
  blue,
  azure,
} from './ink.ts'
import { fluke, paddle, tassel } from './fluke.ts'
import { beacon, string, sash } from './mast.ts'
import { lantern, jaw, pupil } from './paper.ts'

function fin(p: Pixel, s: number) {
  tile(
    p,
    blue,
    ink,
    [-38, 15],
    [-49, 26 + s],
    [-55, 29 + s],
    [-51, 31 + s],
    [-41, 31 + s],
    [-30, 28 + s],
    [-20, 18],
  )
  facet(p, pool, [-34, 18], [-48, 27 + s], [-52, 29 + s], [-40, 29 + s], [-32, 25 + s], [-26, 18])
  p.line(-51, 29 + s, -40, 29 + s, jade)
  p.line(-48, 27 + s, -37, 26 + s, sky)
  p.line(-53, 29 + s, -47, 26 + s, mint)
}

function breath(p: Pixel, k: number) {
  const x = -62
  const y = 4
  for (let i = 0; i < 3; i++) {
    const a = (i * 3 + k) % 8
    const u = x - 3 - a
    const v = y + 4 - i * 5 - a * 2
    disc(p, u, v, i + 1, jade, pool)
    p.rect(u - 1, v - i, 1, 1, ice)
  }
}

function glow(p: Pixel, k: number) {
  for (const [i, x] of [-54, -34, -9, 14, 34, 52].entries()) {
    const y = (i % 2 ? 18 : -22) + swing[(k + i) % 8] * 2
    p.star(x, y, 1 + ((k + i) % 3), i % 2 ? mint : butter)
  }
}

function paint(p: Pixel, n: number) {
  const k = n % 8
  const cast = n >= 8 && n < 16
  const call = cast && (k === 4 || k === 5)
  const hurt = n >= 16 && n < 20
  const rest = n >= 20 && n < 24
  const shown = (n >= 24 && n < 28) || n >= 37
  const dusk = n >= 28 && n < 32
  const lit = shown || call
  const mouth = call
    ? 5
    : n === 33 || n === 35 || n === 38
      ? 2
      : n === 32 || n === 34 || n === 37
        ? 4
        : 0
  const y = cast ? [0, 1, 3, 4, -5, -4, -3, -1][k] : rest ? 5 : hurt ? 3 : swing[k] * 2
  const x = cast ? [0, 2, 3, 4, -3, -2, 0, 1][k] : hurt ? 5 - k : 0
  const flap = cast ? [0, -2, -5, -8, 5, 6, 7, 3][k] : rest ? 7 : swing[(k + 2) % 8] * 3
  const h = cast ? [-12, -15, -17, -20, -6, -7, -9, -11][k] : -14 + swing[k] * 2
  const blink = n === 36 || rest || dusk
  const face = hurt ? 'hurt' : shown ? 'happy' : blink ? 'asleep' : call ? 'lit' : 'look'
  at(p, 76 + x, 54 + y, () => {
    fin(p, -swing[k])
    string(p, h, k)
    fluke(p, h, swing[(k + 6) % 8], swing[k])
    lantern(p, k)
    jaw(p, mouth, lit)
    at(p, -38, -4, () => pupil(p, face, k))
    tassel(p, -27, 23, swing[(k + 2) % 8], true)
    tassel(p, 22, 10, swing[(k + 3) % 8])
    sash(p, lit)
    at(p, -7, 8, () => paddle(p, flap))
    beacon(p, k, lit)
    if (mouth > 0 && !call) breath(p, k)
    if (call) {
      p.star(-64, 7, 6, white)
      p.star(-58, -9, 3, light)
      p.star(-47, 20, 3, gold)
    }
    if (hurt) {
      p.star(-61, -8, 6, peach)
      p.star(-52, 10, 3, white)
      p.star(-69, 8, 2, butter)
    }
    if (lit) glow(p, k)
    if (dusk) disc(p, -20, -34, 5, navy, blue, azure, pool)
  })
}

/** @brief 侧游、说话以及浮上水面。 */
export function whale() {
  return sheet(
    { w: 152, h: 108, count: 40, columns: 8, paint },
    {
      idle: [[...octave, 0, 1, 2, 3, 36, 5, 6, 7], 7],
      walk: [octave, 9],
      talk: [[32, 33, 34, 35, 34, 33, 0], 10],
      'face.smile.talk': [[37, 38, 39, 38, 37, 39], 11],
      'face.smile': [[24, 25, 26, 27, 39, 25], 7],
      speak: [[32, 33, 34, 35], 10],
      alert: [[0, 8, 9, 10, 11, 10, 9, 1], 8],
      bow: [[0, 1, 2, 3, 20, 21, 22, 8, 1], 12, false, { 4: 'nod' }],
      cast: [octave.map((i) => i + 8), 10, false, { 4: 'strike' }],
      'cast.prepare': [[8, 9, 10], 11, false],
      'cast.hold': [[11], 7, false],
      'cast.release': [[12, 13], 13, false, { 0: 'strike' }],
      'cast.recover': [[14, 15], 12, false],
      volley: [[9, 10, 11, 12, 13, 14, 15], 16, false, { 3: 'strike' }],
      hurt: [[16, 17, 16, 18, 19, 0], 18, false],
      tired: [[20, 21, 22, 23], 5],
      defeated: [[16, 17, 18, 19, 20, 28, 29, 30, 31], 9, false],
      ready: [[24, 25, 26, 27, 26, 25], 7],
      alone: [[28, 29, 30, 31, 30, 29], 5],
      frozen: [[17], 1],
      pacified: [[18, 19, 20, 21, 22], 8, false],
      spared: [[24, 25, 26, 27], 8, false],
    },
  )
}
