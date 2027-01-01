/** @file 本地权属核对材料。按发布时文件计算摘要，不把合同、证件、插件源码写入核对表。 */
import { strToU8 } from 'fflate'
import type { Draft } from '../project/draft.ts'
import type { Kit } from '../files.ts'
import type { PluginSource } from '../../player/plugin-pack.ts'
import { details, type Entry } from './contents.ts'
import { publishing } from './messages.ts'
import { display } from './credits.ts'
import { pack, webPackage } from './web.ts'

type Translate = ReturnType<typeof publishing>
/** @brief 表格软件可能在 CSV 引号内识别公式。先消除控制字符，再给危险前缀添加文本标记。 */
function cell(raw: string) {
  const value = display(raw)
  const text = /^[=+@\-＝＋－＠]/u.test(value) ? "'" + value : value
  return '"' + text.replaceAll('"', '""') + '"'
}

type Digest = (data: Uint8Array) => Promise<string | null>
const sha256: Digest = async (data) => {
  const raw = await crypto.subtle.digest('SHA-256', data as Uint8Array<ArrayBuffer>)
  return Array.from(new Uint8Array(raw), (n) => n.toString(16).padStart(2, '0')).join('')
}
interface Row extends Omit<Entry, 'data'> {
  bytes: number
  sha256: string | null
}
function sheet(t: Translate, rows: Row[]) {
  const headers = [
    'kind',
    'id',
    'name',
    'credit',
    'owner',
    'original',
    'proof',
    'region',
    'term',
    'modify',
    'paid',
    'copies',
    'human',
    'reviewer',
    'status',
    'note',
  ] as const
  const lines: string[][] = [headers.map<string>((k) => t(`release.${k}`)).concat('SHA-256')]
  for (const r of rows)
    lines.push([
      t(`release.${r.kind}`),
      r.id,
      r.label,
      r.credit ?? '',
      ...Array<string>(10).fill(''),
      t('release.pending'),
      '',
      r.sha256 ?? '',
    ])
  return '\ufeff' + lines.map((cols) => cols.map(cell).join(',')).join('\r\n') + '\r\n'
}

/** @brief 生成与网页 ZIP 对应的内部包，浏览器缺少 Web Crypto 时明确标出缺失摘要。 */
export async function reviewPackage(
  d: Draft,
  kit: Kit,
  plugins: readonly PluginSource[] = [],
  digest: Digest | null = globalThis.crypto?.subtle ? sha256 : null,
) {
  const { data, files, rows, zip } = webPackage(d, kit, plugins)
  const t = publishing(data.locale)
  const identify = async (raw: string | Uint8Array) => {
    const bytes = typeof raw === 'string' ? strToU8(raw) : raw
    return { bytes: bytes.byteLength, sha256: digest ? await digest(bytes) : null }
  }
  const entries: Row[] = []
  for (const { data: raw, ...row } of rows) entries.push({ ...row, ...(await identify(raw)) })
  const web = []
  for (const [path, body] of Object.entries(files)) web.push({ path, ...(await identify(body)) })
  const upload = { path: data.id + '-web.zip', ...(await identify(zip)) }
  const missing = entries.filter((r) => (r.kind === 'art' || r.kind === 'chart') && !r.credit?.trim())
  const manifest = {
    format: 'ultra.review/1',
    ...details(data, kit),
    upload,
    web,
    entries,
    uncredited: missing.map(({ kind, id }) => ({ kind, id })),
  }
  const guide = [
    t('release.guide') + ' · ' + display(manifest.title),
    t('release.private'),
    t('release.missing') + '  ' + missing.length,
    t('release.ledger'),
    t('release.supplement'),
    t('release.scope'),
    digest ? t('release.compare') : t('release.noHash'),
    t('release.warning'),
    t('release.rules'),
    '',
  ]
  const out: Record<string, Uint8Array> = {
    'README.txt': strToU8(guide.join('\n\n')),
    'manifest.json': strToU8(JSON.stringify(manifest, null, 2) + '\n'),
    'rights.csv': strToU8(sheet(t, entries)),
    'CREDITS.txt': files['CREDITS.txt'],
    'NOTICES.txt': files['NOTICES.txt'],
  }
  if (digest) {
    out['SHA256SUMS'] = strToU8(upload.sha256 + '  ' + upload.path + '\n')
    out['web/SHA256SUMS'] = strToU8(web.map((row) => row.sha256 + '  ' + row.path + '\n').join(''))
  }
  return pack(out)
}
