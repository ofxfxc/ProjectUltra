/** @file 地图的脸、发型和衣领，耳饰与眼睛在最后一层单独绘制。 */
export type Stamp = (x: number, y: number, rows: readonly string[]) => void

const hair = [
  [
    '.....#...#....',
    '..###W###W.#..',
    '.#WWWWWWWW#W#.',
    '.#PPWPWWWWWW#.',
    '#WWPWWPWPWWWP#',
    '.#PWPWPPWPWPP#',
    '#WPPPPSSPPWPS#',
    '.#PSPSaaSPPSP#',
    '#SSSaabbaaSSS#',
    '.#aSbmmmbba#.#',
    '..#aabaaa##...',
    '..#.#.#.#.....',
  ],
  [
    '....#....#....',
    '..##w#.##m##..',
    '.#mwwm#wmwmm#.',
    '.#mmmmwmmwm##.',
    '#wmwmmmmmmmmm#',
    '.#mmbmmbbbmm#.',
    '#mbbmabbbbmmb#',
    '.#bbaaabbbbba#',
    '#baabbbaaba##.',
    '.#bbaaabbbab#.',
    '..##baab#ba#..',
    '....#a#..#a#..',
  ],
  [
    '....#######...',
    '...#bmmmmmb#..',
    '..#mwwmwwmm#..',
    '..#bmwmmmbmb#.',
    '.#bmmbmmbmmm#.',
    '.#bmmmbbbmbb#.',
    '.#bmbmbmmbbb#.',
    '.#bmmbbbbbba#.',
    '.#bbbbbbabba#.',
    '.#bbaababbaa#.',
    '.#baa#aaaa#a#.',
    '.#aa#.#a#..ab#',
    '.#a#....#...##',
  ],
]
const bangs = [
  ['WWPWPWPPWW', 'PPWPPSWPPS', 'PSP.S..P.S', 'S...S.....'],
  ['wmwmmmwmmm', 'bmmbmmmbbm', 'mb..bm..bb', 'a...a....a'],
  ['bmmmwwmmmb', 'mmbbmmbbmm', 'mb.bb..b.m', 'b........b'],
]

/** @brief 独立头部可用于地图、肖像和演出。原点在眼睛之间。 */
export function head(
  draw: Stamp,
  i: number,
  side: boolean,
  back: boolean,
  blink: boolean,
  mouth: boolean,
  mood = 'normal',
) {
  draw(-7, -8, hair[i])
  const d = side ? 2 : 0
  if (!back) {
    if (side) draw(4, -5, ['###.', '..##', '..##', '..##', '..##', '..##', '..##', '.##.', '##..'])
    draw(-5 + d, -4, [
      'nbppppppbn',
      'npffffffpn',
      'pffffffffp',
      'pffffffffp',
      'nffffffffn',
      'npffffffpn',
      '#npffffpn#',
      '.#nppppn#.',
      '..######..',
    ])
    draw(d - 5, -5, bangs[i])
    if (side) {
      draw(-5, -4, [
        i === 0 ? 'WPPSSP' : i === 1 ? 'mmbbbm' : 'bmmmbb',
        i === 0 ? 'PPSaaS' : i === 1 ? 'bmaaba' : 'bbbbab',
        i === 0 ? 'SSSaab' : i === 1 ? 'babaaa' : 'bbaabb',
        'aaba#.',
        '#ab#..',
        '.#.#..',
      ])
    }
    for (const x of side ? [2] : [-3, 2]) {
      if (mood === 'smile') draw(d + x - 1, -1, ['.##.', '#..#'])
      else if (mood === 'shock') draw(d + x - 1, -2, ['.##.', '#WW#', '#W##', '.##.'])
      else if (mood === 'sad') draw(d + x - 1, -1, [x < 0 ? '..##' : '##..', '#..#', '.cc.'])
      else if (blink) draw(d + x, 0, ['##'])
      else draw(d + x, -1, ['##', 'W#', i === 0 ? 'zz' : i === 1 ? 'z#' : 'bb'])
      draw(d + x, 2, ['cc'])
    }
    if (mood === 'angry') {
      draw(-4, -3, ['##......##', '..#....#..'])
    }
    if (mouth) draw(d + (side ? 2 : -1), 2, ['##', 'nc'])
    else if (mood === 'smile') draw(-1, 2, ['nn'])
    else if (mood === 'shock') draw(-1, 2, ['#n'])
    else if (mood === 'sad') draw(-1, 2, ['pp'])
    if (i === 2) draw(-6 + d, 0, ['#Y#', '#G#', '.#.'])
  }
  if (i === 2) {
    draw(-10, -13, [
      '........####.........',
      '......##bmmw##.......',
      '.....#mmbaabwm#......',
      '....#b#aDBBBbmw#.....',
      '....#Y#aBBBBBbm#.....',
      '....##abbmmbbGYG#....',
      '...#bmmmmmmm#GYG#..#.',
      '.##wwwwwwmmmm###m##m#',
      '#mmmbbbbbbbbbmmwmmb#.',
      '.###aaaaaaaaabb###...',
      '....###########......',
    ])
  } else if (i === 0) draw(side ? -5 : -7, -2, ['.GG.', 'GYHG', '.GH.', '..G.'])
  else if (!back) draw(-7, -1, ['.#.#.', '#ppp#', '.nn#.'])
}
