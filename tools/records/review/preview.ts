/** @file 只在当前核对页显示相符素材。切换工程或清除检查时释放预览与署名，不将其导出。 */
import { decodeQoi } from '../../../src/author/qoi.ts'
import { button, el, node } from './dom.ts'
import type { Item } from './catalogue.ts'
import { localTitle, outcomes, type Checked, type Verification } from './local.ts'
type Translate = (id: string) => string

function image(text: string, name: string) {
  const s = atob(text)
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  const { width, height, data } = decodeQoi(bytes, 1024 * 1024)
  if (width > 4096 || height > 4096) throw Error('size')
  const c = node('canvas')
  c.width = width
  c.height = height
  c.setAttribute('role', 'img')
  c.setAttribute('aria-label', name)
  const context = c.getContext('2d')!
  context.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
  return c
}
let last: Checked | undefined
let language: Translate | undefined
/** @brief 只解码当前项。摘要和解析是两项独立检查。 */
function preview(row: Checked | undefined, t: Translate) {
  if (row === last && t === language) return
  last = row
  language = t
  const v = el('fingerprints')
  v.replaceChildren()
  v.hidden = !row
  if (!row) return
  const p = row.preview
  v.classList.toggle('notice', row.state !== 'localOk')
  v.append(node('b', t(row.state)))
  if (!p) return
  const name = localTitle(row, document.documentElement.lang)
  if (name) v.append(node('strong', name))
  if (p.pixels) {
    try {
      v.append(image(p.pixels, name ?? t('illustrations')))
    } catch {
      v.append(node('span', t('invalidPixels')))
    }
  }
  if (p.credit) v.append(node('span', t('creditLine') + '  ' + p.credit))
}
export function showLocal(files: Verification | undefined, item: Item | undefined, t: Translate) {
  button('remove-scan').hidden = !files
  el('local-count').textContent = files
    ? outcomes
        .map((key) => {
          let n = 0
          for (const row of files.values()) if (row.state === key) n++
          return t(key) + ' ' + n
        })
        .join('   ·   ')
    : ''
  preview(item ? files?.get(item.path) : undefined, t)
}
