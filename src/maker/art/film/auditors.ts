/** @file 阿晚和阿剪的对白近景。头发、围巾、目光和发卡各用独立的像素层。 */
import {
  type Pixel,
  tile,
  facet,
  local,
  disc,
  ink,
  port,
  wine,
  ice,
  chalk,
  aqua,
  pool,
  gold,
  butter,
  blush,
} from './light.ts'
import { type CloseUp, closeUp, eye, mouth } from './portrait.ts'
const lilac = '#ced7ff',
  corn = '#7773bb',
  indigo = '#383675',
  cheek = '#ea9569',
  sand = '#ffd4a4',
  pearl = '#fff1c7',
  berry = '#b72973',
  pink = '#f34f87',
  rose = '#ff91b1'

function collar(p: Pixel, red: boolean) {
  tile(
    p,
    red ? port : indigo,
    ink,
    [3, 43],
    [5, 37],
    [11, 33],
    [15, 30],
    [29, 30],
    [36, 35],
    [40, 37],
    [42, 43],
  )
  tile(p, cheek, ink, [16, 28], [28, 29], [29, 35], [23, 40], [16, 35])
  tile(
    p,
    red ? berry : pool,
    ink,
    [6, 31],
    [21, 35],
    [36, 30],
    [37, 35],
    [29, 42],
    [23, 43],
    [13, 42],
    [9, 39],
  )
  facet(p, red ? pink : aqua, [9, 33], [20, 36], [34, 32], [32, 35], [17, 39], [11, 37])
  p.line(20, 40, 31, 38, red ? rose : ice)
  p.rect(32, 39, 3, 4, ink)
  p.rect(33, 39, 1, 3, red ? butter : ice)
}

function profile(p: Pixel, a: CloseUp, red: boolean) {
  // 侧脸看向台词，眼睛略微错开。脸颊和耳朵保留一圈冷反光。
  tile(
    p,
    cheek,
    ink,
    [7, 25],
    [9, 11],
    [19, 6],
    [33, 10],
    [36, 17],
    [34, 27],
    [31, 31],
    [26, 34],
    [21, 34],
    [14, 31],
  )
  facet(
    p,
    sand,
    [12, 14],
    [21, 12],
    [31, 10],
    [34, 16],
    [33, 27],
    [29, 31],
    [26, 32],
    [21, 32],
    [16, 29],
  )
  facet(p, pearl, [20, 21], [29, 16], [33, 17], [33, 25], [31, 28], [29, 31], [19, 28])
  p.oval(9, 24, 5, 5, ink)
  p.oval(9, 24, 4, 4, cheek)
  p.line(6, 23, 9, 22, sand)
  p.line(8, 24, 10, 26, wine)
  p.rect(8, 28, 2, 3, gold)
  p.rect(8, 29, 1, 1, butter)
  const x = red ? 24 : 23
  eye(p, x - 5, 22, a, true, red ? berry : pool)
  eye(p, x + 6, 22, a, false, red ? berry : pool)
  p.rect(x + 2, 25, 1, 1, cheek)
  mouth(p, x + 1, 29, a)
}

function moonCut(p: Pixel) {
  tile(
    p,
    corn,
    ink,
    [4, 24],
    [1, 19],
    [5, 15],
    [2, 11],
    [8, 11],
    [6, 7],
    [12, 7],
    [14, 2],
    [17, 5],
    [28, 2],
    [32, 6],
    [39, 5],
    [37, 11],
    [42, 13],
    [36, 16],
    [38, 22],
    [31, 18],
    [29, 14],
    [25, 21],
    [23, 15],
    [17, 18],
    [13, 23],
    [11, 20],
    [10, 26],
    [7, 21],
  )
  facet(
    p,
    lilac,
    [3, 18],
    [7, 14],
    [5, 12],
    [11, 13],
    [8, 8],
    [13, 9],
    [15, 4],
    [17, 7],
    [27, 3],
    [31, 8],
    [37, 7],
    [34, 12],
    [39, 13],
    [34, 15],
    [36, 19],
    [29, 12],
    [25, 18],
    [24, 12],
    [17, 16],
    [13, 19],
    [12, 16],
    [7, 20],
  )
  facet(
    p,
    chalk,
    [8, 13],
    [14, 11],
    [13, 8],
    [18, 9],
    [18, 7],
    [28, 4],
    [26, 8],
    [30, 7],
    [31, 10],
    [35, 9],
    [32, 12],
    [27, 11],
    [26, 14],
    [23, 9],
    [19, 13],
    [15, 13],
    [15, 15],
    [12, 14],
  )
  p.line(14, 8, 17, 6, ice)
  p.line(17, 16, 21, 12, corn)
  p.line(27, 8, 30, 6, lilac)
  p.rect(5, 17, 4, 1, aqua)
  p.rect(8, 15, 4, 1, aqua)
  p.rect(5, 16, 2, 1, chalk)
}

function foxCut(p: Pixel) {
  tile(
    p,
    berry,
    ink,
    [2, 24],
    [4, 18],
    [1, 14],
    [7, 13],
    [5, 4],
    [12, 8],
    [17, 5],
    [22, 6],
    [27, 2],
    [30, 6],
    [38, 4],
    [36, 11],
    [42, 10],
    [37, 16],
    [39, 21],
    [33, 18],
    [31, 14],
    [25, 19],
    [22, 15],
    [16, 22],
    [14, 18],
    [10, 26],
    [8, 21],
  )
  facet(
    p,
    pink,
    [3, 15],
    [9, 14],
    [6, 7],
    [13, 11],
    [17, 6],
    [21, 8],
    [26, 4],
    [28, 9],
    [36, 5],
    [35, 13],
    [39, 12],
    [35, 16],
    [36, 18],
    [30, 12],
    [26, 16],
    [22, 12],
    [17, 19],
    [13, 15],
    [11, 21],
    [8, 18],
  )
  facet(
    p,
    rose,
    [10, 12],
    [16, 12],
    [19, 8],
    [23, 10],
    [27, 6],
    [27, 11],
    [34, 8],
    [31, 12],
    [26, 13],
    [22, 11],
    [19, 15],
    [18, 12],
    [13, 14],
  )
  p.line(14, 13, 16, 10, blush)
  p.line(31, 9, 34, 6, blush)
  p.line(23, 9, 26, 6, butter)
  p.line(8, 11, 13, 19, port)
  for (const [x, y] of [
    [6, 15],
    [7, 19],
  ])
    disc(p, x, y, 2, ink, butter, wine)
  p.line(8, 15, 14, 21, butter)
  p.line(8, 19, 13, 14, gold)
  p.rect(10, 17, 2, 1, chalk)
}
function visitor(p: Pixel, a: CloseUp, red: boolean) {
  tile(
    p,
    red ? port : indigo,
    ink,
    [6, 18],
    [37, 14],
    [36, 22],
    [40, 31],
    [34, 30],
    [35, 37],
    [22, 33],
    [7, 36],
    [8, 32],
    [2, 33],
    [7, 24],
  )
  for (const [i, x] of [3, 7, 33, 38].entries())
    p.line(x, 29, x + (i < 2 ? 2 : -2), 26, red ? berry : corn)
  collar(p, red)
  local(p, 0, a.tilt, false, () => {
    profile(p, a, red)
    if (red) foxCut(p)
    else moonCut(p)
  })
}

export function wanFace() {
  return closeUp((p, a) => visitor(p, a, false))
}
export function kipFace() {
  return closeUp((p, a) => visitor(p, a, true))
}
