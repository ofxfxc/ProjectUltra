/** @file 审阅用的源程序样稿。每个区间使用原文件的连续物理行，不插入虚构代码、分隔注释或行号。 */

/** @brief 按原顺序分页，均摊余行，保留源程序所有空行。文档的排版另行处理。 */
export function sourcePages(files, edge = 30) {
  if (edge !== Infinity && (!Number.isSafeInteger(edge) || edge < 1)) throw RangeError('无效的样稿页数')
  const lines = []
  for (const { path, body } of files) {
    const rows = body.replaceAll('\r\n', '\n').split('\n')
    if (rows.at(-1) === '') rows.pop()
    rows.forEach((text, i) => lines.push({ path, line: i + 1, text }))
  }
  const count = lines.filter((l) => l.text.trim()).length
  if (!count) throw new Error('没有可审阅的源程序')
  const pages = Math.max(1, Math.floor(count / 52))
  let start = 0,
    taken = 0
  const all = []
  for (let i = 0; i < pages; i++) {
    let end = start
    // 空行照常排版，但不用于凑足每页行数。
    const target = Math.floor(((i + 1) * count) / pages)
    while (taken < target) if (lines[end++].text.trim()) taken++
    if (i === pages - 1) end = lines.length
    all.push({ original: i + 1, start: start + 1, end, lines: lines.slice(start, end) })
    start = end
  }
  const entries = pages <= 2 * edge ? all : [...all.slice(0, edge), ...all.slice(-edge)]
  return { entries, pages, total: lines.length, nonempty: count }
}

/** @brief 记录每一页在原目录中的所有位置，支持回到指定文件检查交界。 */
export function ranges(page) {
  const parts = []
  for (const { path, line } of page.lines) {
    const last = parts.at(-1)
    if (last?.path === path) last.to = line
    else parts.push({ path, from: line, to: line })
  }
  return { original: page.original, start: page.start, end: page.end, parts }
}
