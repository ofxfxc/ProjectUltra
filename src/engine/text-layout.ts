import type { Glyph } from './typewriter.ts'

/** @brief 已排版字素，坐标相对于当前页正文起点。 */
export type Letter = Glyph & { x: number; y: number; index: number }

/** @brief 由宿主提供测量函数，逻辑层不依赖 DOM 或字体文件。 */
export interface TextArea {
  width: number
  lineHeight: number
  rows: number
  measure: (value: string) => number
}

const word = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}'’_-]/u
const open = /^[（「『【“‘(《〈]$/u
const close = /^[，。？！、；：」』）】”》〉.,!?…:;%)」]$/u

/**
 * @brief 自动换行和分页，不改变字素样式、时间或声线。
 * @details 西文单词尽量不拆开，中日文避开行首标点和行尾开括号。超长单词按字素折行。
 */
export function paginate(glyphs: readonly Glyph[], area: TextArea): Letter[][] {
  const { width, lineHeight, rows } = area
  if (
    !Number.isSafeInteger(rows) ||
    rows < 1 ||
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(lineHeight) ||
    lineHeight <= 0
  )
    throw new RangeError('无效的文本区域')
  const sizes = glyphs.map((g) => {
    const w = g.value === '\n' ? 0 : area.measure(g.value)
    if (!Number.isFinite(w) || w < 0) throw new RangeError('无效的字素宽度')
    return w
  })
  const pages: Letter[][] = [[]]
  let x = 0,
    row = 0
  function newline() {
    x = 0
    row++
    if (row === rows) {
      row = 0
      pages.push([])
    }
  }
  for (let i = 0; i < glyphs.length; ) {
    const g = glyphs[i]
    if (g.value === '\n') {
      newline()
      i++
      continue
    }
    if (/^\s+$/u.test(g.value) && (!x || x + sizes[i] > width)) {
      i++
      continue
    }
    let end = i + 1
    let size = sizes[i]
    while (end < glyphs.length) {
      const prev = glyphs[end - 1].value,
        next = glyphs[end].value
      if (
        next === '\n' ||
        !(open.test(prev) || close.test(next) || (word.test(prev) && word.test(next)))
      )
        break
      size += sizes[end++]
    }
    if (x && x + size > width && size <= width) newline()
    for (; i < end; i++) {
      if (x && x + sizes[i] > width) newline()
      pages.at(-1)!.push({ ...glyphs[i], x, y: row * lineHeight, index: i })
      x += sizes[i]
    }
  }
  if (pages.length > 1 && !pages.at(-1)!.length) pages.pop()
  return pages
}
