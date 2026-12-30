/** @file 第四名起的默认旅人。风帽上的金属扣和面罩灯与战斗立绘保持一致。 */
import type { Stamp } from './heads.ts'

const front = [
  '.......##.......',
  '......#YW#......',
  '....###GG###....',
  '...#mwwwwmmmb#..',
  '..#wmmmmbbbbba#.',
  '.#wmbbbbbbaaaaa#',
  '.#mb##########a#',
  '#mb#DDDDDDDDDD#b',
  '#mb#DDDDDDDDDD#a',
  '#ba#DDDDDDDDDD#a',
  '.#a#DDDDDDDDDD#.',
  '..#ab########b#.',
  '...#abbbbbbbb#..',
  '...#mmwwwwmmm#..',
  '....#bbGGbbb#...',
  '.....##HG###....',
]
const right = [
  '.......##.......',
  '......#YW#......',
  '.....##GG###....',
  '...#wwwwmmmm##..',
  '..#wwmmmmmbbba#.',
  '.#wmmmbbbbbaaaa#',
  '.#mbm###########',
  '#mbab#DDDDDDDDD#',
  '#mbb#DDDDDDDDDD#',
  '#baa#DDDDDDDDDD#',
  '.#aa#DDDDDDDDDD#',
  '..#aa##########.',
  '...#abbbbbbbb#..',
  '....#mwwwwmmm#..',
  '.....#bbGGbb#...',
  '......##HG##....',
]
const hood = [
  '.......##.......',
  '......#YW#......',
  '....###GG###....',
  '...#wwwwmmmm#...',
  '..#wmmmbbbbbb#..',
  '.#wmmbbbbbbbba#.',
  '.#mmbbbaabbbaa#.',
  '#mbbbbbaabbbbaa#',
  '#bbbbbbaabbbbaa#',
  '#bbaaaabbbaaaaa#',
  '.#baaaaabaaaaa#.',
  '..#baaaaaaaaab#.',
  '...#abbbbbbbb#..',
  '...#mmwwwwmmm#..',
  '....#bbbbbbb#...',
  '.....#######....',
]

/** @brief 口型、眨眼和五种情绪用面罩指示灯表达。 */
export function lantern(
  draw: Stamp,
  side: boolean,
  back: boolean,
  blink: boolean,
  talking = false,
  mood?: string,
) {
  draw(-8, -10, back ? hood : side ? right : front)
  if (back) return
  const x = side ? 2 : 0
  for (const s of [-1, 1]) {
    const dx = x + (s < 0 ? -3 : 2)
    if (blink) draw(dx, -1, ['mm'])
    else if (mood === 'smile') draw(dx, -2, ['ww', 'W.'])
    else if (mood === 'angry') draw(dx, -2, s < 0 ? ['Y.', '.G'] : ['.Y', 'G.'])
    else if (mood === 'sad') draw(dx, -2, s < 0 ? ['.m', 'mw'] : ['m.', 'wm'])
    else if (mood === 'shock') draw(dx, -3, ['YY', 'WW', 'YY'])
    else draw(dx, -3, ['mm', 'wW', 'ww'])
  }
  if (talking) draw(x - 1, 0, ['YY'])
}
