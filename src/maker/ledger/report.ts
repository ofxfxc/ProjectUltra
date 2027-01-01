/** @file 仅在用户点击后生成可交换的 CSV。界面文本与表格公式字符分别处理。 */
import { display } from '../publish/credits.ts'
import { csv } from '../publish/csv.ts'
import { fields, status, type Ledger, type Material } from './model.ts'
import { compare, differences } from './compare.ts'
import type { Translate } from './language.ts'

const description = (m: Material | undefined) => [
  m?.label ?? '',
  m?.credit ?? '',
  m ? String(m.bytes) : '',
  m?.sha256 ?? '',
]

/** @brief 旧文件移除也保留一行，便于核对哪些合同和署名需要重新处理。 */
export function changesCsv(t: Translate, book: Ledger, prior: Ledger) {
  const fields = ['release.name', 'release.credit', 'byteCount', 'SHA-256'] as const
  return csv([
    [
      t('change'),
      t('reasons'),
      t('release.kind'),
      t('release.id'),
      ...(['before', 'after'] as const).flatMap((h) =>
        fields.map((f) => t(h) + ' · ' + (f === 'SHA-256' ? f : t(f))),
      ),
    ],
    ...compare(book, prior).items.map(({ kind, then, now }) => {
      const m = now ?? then!
      return [
        t(kind),
        differences({ then, now }).map(t).join(' · '),
        t(`release.${m.kind}`),
        m.id,
        ...description(then),
        ...description(now),
      ]
    }),
  ])
}

/** @brief 在数据表中分列记录用户的决定和可验证的填写状态，不以摘要充当授权。 */
export function recordRows(t: Translate, book: Ledger) {
  const keys = ['release.kind', 'release.id', 'release.name', 'release.credit'] as const
  return [
    [
      t('scope'),
      ...keys.map(t),
      ...fields.map((f) => t(`release.${f}`)),
      t('expires'),
      t('mark'),
      t('effective'),
      'SHA-256',
    ],
    ...book.entries.map((m) => [
      book.scope,
      t(`release.${m.kind}`),
      m.id,
      m.label,
      m.credit,
      ...fields.map((f) => m.note.details[f]),
      m.note.expires,
      t(m.note.state),
      t(status(book, m)),
      m.sha256 ?? '',
    ]),
  ]
}

/** @brief 供浏览器打印对话框使用。以文本节点逐条生成，打印结束后释放整个副本。 */
export function paper(t: Translate, book: Ledger) {
  const page = document.createElement('section')
  page.id = 'print'
  function write(el: HTMLElement, tag: string, text: string) {
    const line = document.createElement(tag)
    line.textContent = display(text)
    el.append(line)
    return line
  }
  write(page, 'h1', t('app') + ' · ' + book.title + ' ' + book.version)
  write(page, 'p', t('scope') + ' · ' + book.scope)
  write(page, 'p', t('limit'))
  write(page, 'code', book.project + ' · SHA-256 ' + (book.upload.sha256 ?? t('noHash')))
  const [names, ...rows] = recordRows(t, book)
  for (const [i, row] of rows.entries()) {
    const article = document.createElement('article')
    page.append(article)
    write(
      article,
      'h2',
      i + 1 + ' · ' + row[1] + ' ' + row[2] + ' · ' + row[3] + ' · ' + t(status(book, book.entries[i])),
    )
    const block = write(article, 'dl', '')
    for (let j = 4; j < names.length; j++) {
      write(block, 'dt', names[j])
      write(block, 'dd', row[j] || '—')
    }
  }
  return page
}
