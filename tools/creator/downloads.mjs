/** @file 报告本次发行手册中无法从本次附件集合下载的文件。历史标签使用自己的清单。 */
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

/** @brief 只核对仓库内明确指向该版本的下载链接。返回本次手册实际引用的附件集合。 */
export function downloads(tag, sources, available) {
  const expected = new Set(available)
  const referenced = new Set()
  const missing = []
  for (const [file, body] of sources) {
    for (const link of body.matchAll(
      /\]\((https:\/\/github\.com\/ofxfxc\/ProjectUltra\/releases\/download\/[^\s)]+)\)/g,
    )) {
      const path = new URL(link[1]).pathname
      const prefix = '/ofxfxc/ProjectUltra/releases/download/' + tag + '/'
      if (!path.startsWith(prefix)) continue
      const name = decodeURIComponent(path.slice(prefix.length))
      if (!expected.has(name))
        missing.push(file + ':' + body.slice(0, link.index).split('\n').length + ' → ' + name)
      referenced.add(name)
    }
  }
  if (missing.length) throw Error('发行文档指向了本版本没有的附件\n' + missing.join('\n'))
  return referenced
}

/** @brief 此时发布目录仍在准备区，确认手册、首页与发行说明的链接有效后再交付。 */
export async function checkDownloads(tag, available) {
  const files = [
    'README.md',
    'CONTRIBUTING.md',
    ...(await readdir('docs', { recursive: true }))
      .filter((f) => f.endsWith('.md'))
      .map((f) => join('docs', f)),
  ]
  const documents = await Promise.all(files.map(async (f) => [f, await readFile(f, 'utf8')]))
  const names = downloads(tag, documents, [...available, 'SHA256SUMS'])
  console.log('本版本的文档引用了 ' + names.size + ' 个发行附件，已按文件名核对。')
}
