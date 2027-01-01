/** @file 导出供内部复核的表格，所有用户字段作为文本，避免在电子表格中执行公式。 */
import type { Catalogue } from './catalogue.ts'
import { groupOf } from './filter.ts'
import { empty, fields, type Notes } from './sheet.ts'
export const cell = (s: string | number) => {
  let text = String(s)
  if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

/** @brief 对照整份程序清单，包含空白记录。不要把带私有资料的表格放入发行 ZIP。 */
export function table(c: Catalogue, notes: Notes, translate: (key: string) => string) {
  const header = [
    'scope',
    'version',
    ...(c.scope === 'game' ? ['gameKey', 'fileGroup', 'refHash'] : ['revision']),
    'path',
    'sha256',
    'bytes',
    'lines',
    'pages',
    'status',
    'origin',
    'ai',
    ...fields,
    'until',
    'proof',
  ]
  const rows = c.files.map((item) => {
    const note = notes.get(item.path) ?? empty
    return [
      translate(c.scope),
      c.version,
      ...(c.scope === 'game'
        ? [c.gameKey ?? '', translate(groupOf(item)), item.reference ?? '']
        : [c.revision?.head ?? '']),
      item.path,
      item.sha256,
      item.bytes,
      item.lines ?? '',
      item.pages.join(' / '),
      translate(note.status),
      translate(note.origin),
      translate(note.ai),
      ...fields.map((k) => note[k]),
      note.until,
      note.proof,
    ]
  })
  return (
    '\uFEFF' + [header.map(translate), ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
  )
}

export function save(name: string, mime: string, body: string) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(new Blob([body], { type: mime }))
  try {
    a.download = name
    a.href = url
    document.body.append(a)
    a.click()
  } finally {
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
}
