import type { Glyph } from './typewriter.ts'

/** @brief 已排版字素，坐标相对于当前页正文起点。 */
export type Letter = Glyph & { x: number; y: number; index: number }

/** @brief 由宿主提供测量函数，逻辑层不依赖 DOM 或字体文件。 */
export interface TextArea {
  width: number
  lineHeight: number
  rows: number
  measure: (value: string) => number
  /** @brief 按作者手动断行分段，均衡页内短段的行宽。保留手动断点、页界和原有行数。 */
  balance?: boolean
  /** @brief 空行分隔的短段尽量整段翻页，页间不保留分隔空行。默认关闭。 */
  keepParagraphs?: boolean
}

const word = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Nd}'’_-]/u
const open = /^[（「『【“‘(《〈]$/u
const close = /^[，。？！、；：」』）】”》〉.,!?…:;%)」]$/u

const space = /^\s+$/u
const endMark = /^[。？！.!?]$/u
const pauseMark = /^[，、,；;：:]$/u
const join = (prev: string, next: string) =>
  open.test(prev) || close.test(next) || (word.test(prev) && word.test(next))

/**
 * 在普通排版确定的行数内最小化行宽方差。句末可容许少量不等宽。
 * 外层以手动换行分段，跨页旁白、超长词和作者手动指定的断点均保持原样。
 */
function balance(glyphs: readonly Glyph[], sizes: number[], lines: number, area: TextArea) {
  const n = glyphs.length
  const cuts = [0]
  const total = [0]
  for (let i = 0; i < n; i++) {
    total.push(total[i] + sizes[i])
    if (i && !space.test(glyphs[i].value) && !join(glyphs[i - 1].value, glyphs[i].value)) cuts.push(i)
  }
  cuts.push(n)
  const ideal = total[n] / lines
  const unit = total[n] / n || 1
  const scores = Array.from({ length: lines + 1 }, () => Array<number>(n + 1).fill(Infinity))
  const previous = Array.from({ length: lines + 1 }, () => Array<number>(n + 1).fill(-1))
  scores[0][0] = 0
  for (let k = 1; k <= lines; k++) {
    for (const to of cuts) {
      if (!to || (k === lines) !== (to === n)) continue
      let end = to
      while (end && space.test(glyphs[end - 1].value)) end--
      if (!end) continue
      const mark = glyphs[end - 1].value
      // 约一个半字的行宽偏差换取停顿处断句，仍不给长短悬殊的两行让路。
      const bonus = endMark.test(mark) ? 10 : pauseMark.test(mark) ? 6 : 0
      for (const from of cuts) {
        if (from >= end) break
        const width = total[end] - total[from]
        if (width > area.width) continue
        const score = scores[k - 1][from] + ((width - ideal) / unit) ** 2 - bonus
        if (score < scores[k][to]) {
          scores[k][to] = score
          previous[k][to] = from
        }
      }
    }
  }
  if (previous[lines][n] < 0) return
  const starts = [n]
  for (let k = lines; k > 0; k--) starts.unshift(previous[k][starts[0]])
  const page: Letter[] = []
  for (let row = 0; row < lines; row++) {
    let x = 0
    let end = starts[row + 1]
    while (end > starts[row] && space.test(glyphs[end - 1].value)) end--
    for (let i = starts[row]; i < end; i++) {
      if (!x && space.test(glyphs[i].value)) continue
      page.push({ ...glyphs[i], x, y: row * area.lineHeight, index: i })
      x += sizes[i]
    }
  }
  return page
}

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
  if (area.keepParagraphs && glyphs.some((g, i) => g.value === '\n' && glyphs[i + 1]?.value === '\n'))
    return paragraphs(glyphs, sizes, area)
  return flow(glyphs, sizes, area)
}

// 空行属于段间距，不在新页重复。单个硬换行、样式和作者的时间轴原样保留。
function paragraphs(glyphs: readonly Glyph[], sizes: number[], area: TextArea): Letter[][] {
  const pages: Letter[][] = []
  let start = 0
  while (start < glyphs.length) {
    let end = start
    while (end < glyphs.length && !(glyphs[end].value === '\n' && glyphs[end + 1]?.value === '\n')) end++
    const parts = flow(glyphs.slice(start, end), sizes.slice(start, end), area)
    const page = pages.at(-1)
    const last = page?.at(-1)
    const line = (g?: Letter) => (g ? Math.round(g.y / area.lineHeight) : 0)
    const shift = line(last) + 2
    const append = page && parts.length === 1 && line(parts[0].at(-1)) + shift < area.rows
    for (const part of parts) {
      if (!part.length) continue
      for (const letter of part) {
        letter.index += start
        if (append) {
          letter.y = (line(letter) + shift) * area.lineHeight
          page.push(letter)
        }
      }
      if (!append) pages.push(part)
    }
    start = end
    while (glyphs[start]?.value === '\n') start++
  }
  return pages.length ? pages : [[]]
}

function flow(glyphs: readonly Glyph[], sizes: number[], area: TextArea): Letter[][] {
  const { width, lineHeight, rows } = area
  const pages: Letter[][] = [[]]
  let x = 0,
    row = 0
  // 硬换行固定段落边界。只在同页、同行数内重排，字素序号仍指向整个原稿。
  let first = 0,
    firstRow = 0,
    firstPage = pages[0],
    offset = 0
  function finish(end: number) {
    const lines = row - firstRow + 1
    if (!area.balance || pages.at(-1) !== firstPage || lines < 2 || lines > 6 || end - first > 128)
      return
    const part = balance(glyphs.slice(first, end), sizes.slice(first, end), lines, area)
    if (!part) return
    firstPage.length = offset
    for (const letter of part) {
      letter.index += first
      letter.y += firstRow * lineHeight
      firstPage.push(letter)
    }
  }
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
      finish(i)
      newline()
      i++
      first = i
      firstRow = row
      firstPage = pages.at(-1)!
      offset = firstPage.length
      continue
    }
    if (space.test(g.value) && (!x || x + sizes[i] > width)) {
      i++
      continue
    }
    let end = i + 1
    let size = sizes[i]
    while (end < glyphs.length) {
      const prev = glyphs[end - 1].value,
        next = glyphs[end].value
      if (next === '\n' || !join(prev, next)) break
      size += sizes[end++]
    }
    if (x && x + size > width && size <= width) newline()
    for (; i < end; i++) {
      if (x && x + sizes[i] > width) newline()
      pages.at(-1)!.push({ ...glyphs[i], x, y: row * lineHeight, index: i })
      x += sizes[i]
    }
  }
  finish(glyphs.length)
  if (pages.length > 1 && !pages.at(-1)!.length) pages.pop()
  return pages
}
