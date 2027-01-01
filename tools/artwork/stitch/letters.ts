/** @file 英文标题用 11 行方格字。中文与日文字从创作器的内置字体取点阵，保留汉字内部的空白。 */
const alphabet: Record<string, string[]> = {
  A: [
    '...###...',
    '...###...',
    '..##.##..',
    '..##.##..',
    '.##...##.',
    '.##...##.',
    '.#######.',
    '##.....##',
    '##.....##',
    '##.....##',
    '###...###',
  ],
  S: [
    '.######.',
    '########',
    '##....##',
    '##......',
    '.####...',
    '..#####.',
    '....####',
    '......##',
    '##....##',
    '########',
    '.######.',
  ],
  T: [
    '########',
    '########',
    '#..##..#',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '...##...',
    '..####..',
  ],
  I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '.##.', '####'],
  C: [
    '..#####.',
    '.#######',
    '###...##',
    '##......',
    '##......',
    '##......',
    '##......',
    '##......',
    '###...##',
    '.#######',
    '..#####.',
  ],
  H: [
    '###..###',
    '##....##',
    '##....##',
    '##....##',
    '########',
    '########',
    '##....##',
    '##....##',
    '##....##',
    '##....##',
    '###..###',
  ],
  O: [
    '..#####..',
    '.#######.',
    '###...###',
    '##.....##',
    '##.....##',
    '##.....##',
    '##.....##',
    '##.....##',
    '###...###',
    '.#######.',
    '..#####..',
  ],
  R: [
    '#######.',
    '########',
    '##....##',
    '##....##',
    '##....##',
    '#######.',
    '######..',
    '##..###.',
    '##...##.',
    '##....##',
    '###...##',
  ],
}
// 「縫」要同时看清绞丝旁、走之和里面的三横，额外给它留四行。
// 两个字的收笔都在第十六行，缩到小胶囊的尺寸时保留黑色间隙。
const fine: Record<string, string[]> = {
  縫: [
    '...#...#.....#......',
    '..#....##...######..',
    '.#..#...#..##...#...',
    '#..#......#.##.#....',
    '.##..........##.....',
    '..#........##..##...',
    '.#..#..###....#..##.',
    '####.#...#.#######..',
    '...#.##..#....#.....',
    '.#.#.#..#..#######..',
    '.#.#.#..#.....#.....',
    '#..#..#..##########.',
    '#..#.....#....#.....',
    '...#...##.....#.....',
    '...#..#..##.........',
    '...#.......#########',
  ],
  影: [
    '.########....##.',
    '.#......#...##..',
    '.########..##...',
    '.#......#.##....',
    '.########.....#.',
    '....##.......##.',
    '##########..##..',
    '...........##...',
    '.########.##....',
    '.#......#......#',
    '.########.....##',
    '....##.......##.',
    '.##.##.##...##..',
    '.#..##..#..##...',
    '#...##...###....',
    '...###....#.....',
  ],
}
type Row = { line: string; unit: number; gap: number }
export const text: Record<string, Row[]> = {
  en: [
    { line: 'A STITCH', unit: 3, gap: 5 },
    { line: 'SHORT', unit: 4, gap: 6 },
  ],
  'zh-CN': [
    { line: '少了一寸', unit: 4, gap: 6 },
    { line: '的影子', unit: 4, gap: 8 },
  ],
  ja: [
    { line: '影を', unit: 4, gap: 8 },
    { line: 'ひと縫い', unit: 4, gap: 6 },
  ],
}

function glyph(c: string) {
  if (c === ' ') return ['..']
  if (alphabet[c]) return alphabet[c]
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 18
  const ctx = canvas.getContext('2d')!
  ctx.font = '12px UltraPixel'
  ctx.fillText(c, 1, 13)
  const mask = ctx.getImageData(0, 0, 18, 18).data
  const lines = Array.from({ length: 18 }, (_, y) =>
    Array.from({ length: 18 }, (_, x) => (mask[(y * 18 + x) * 4 + 3] > 124 ? '#' : '.')).join(''),
  )
  const start = Math.min(...lines.map((row) => row.indexOf('#')).filter((n) => n !== -1))
  const end = Math.max(...lines.map((row) => row.lastIndexOf('#')))
  if (end < start) throw Error('缺少标题字形 ' + c)
  return lines.slice(2, 14).map((row) => row.slice(start, end + 1))
}

/** @brief 同一行共享基线。字号和字距以标题画板的像素为单位。 */
export function lettering(
  locale: string,
  draw: (x: number, y: number, w: number, row: number, baseline: number) => void,
) {
  text[locale].forEach(({ line, unit, gap }, row) => {
    const letters = [...line].map((c) => {
      const rows = fine[c] ?? glyph(c)
      return { rows, step: fine[c] ? 3 : unit }
    })
    const span = letters.reduce((total, { rows, step }) => total + rows[0].length * step + gap, -gap)
    const top = locale === 'en' ? (row ? 50 : 8) : row ? 57 : 5
    let left = Math.round((228 - span) / 2)
    for (const { rows, step } of letters) {
      rows.forEach((chars, y) => {
        for (const [x, c] of Array.from(chars).entries())
          if (c === '#') draw(left + x * step, top + y * step, step, row, Math.floor((y * step) / unit))
      })
      left += rows[0].length * step + gap
    }
  })
}
