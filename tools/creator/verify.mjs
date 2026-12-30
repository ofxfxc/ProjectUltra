/** @file 验收最终的套件 ZIP。内层摘要、静态引用与脚本生成的导航均针对实际解压内容检查。 */
import assert from 'node:assert/strict'
import { digest, unpack } from './archive.mjs'

export function readKit(bytes, version) {
  const files = new Map()
  unpack(files, bytes, '', 'ProjectUltra-' + version + '/')
  const sums = Buffer.from(files.get('SHA256SUMS')).toString().trimEnd().split('\n')
  const seen = new Set()
  for (const row of sums) {
    const [, expected, file] = /^([0-9a-f]{64})  (.+)$/.exec(row) ?? []
    if (!file || file === 'SHA256SUMS' || seen.has(file) || !files.has(file))
      throw Error('套件校验清单错误 ' + row)
    assert.equal(digest(files.get(file)), expected, file)
    seen.add(file)
  }
  assert.equal(seen.size, files.size - 1, '套件内有未校验的文件')
  return files
}

/** @brief 逐页检查文档、插图、脚本、目录和检索结果引用。外链只能由读者点击打开。 */
export function audit(files, records) {
  const base = 'https://local.invalid/'
  const ids = new Map(),
    links = []
  const check = (page, link, external) => {
    const url = new URL(link, base + page)
    if (url.origin !== 'https://local.invalid') {
      if (external && /^(?:https?|mailto):$/.test(url.protocol)) return
      throw Error('不允许依赖外部资源 ' + page + ' ' + link.slice(0, 80))
    }
    const file = decodeURIComponent(url.pathname.slice(1))
    if (!files.has(file)) throw Error('套件缺少目标 ' + page + ' → ' + file)
    links.push([page, file, decodeURIComponent(url.hash.slice(1))])
  }
  for (const [page, bytes] of files) {
    if (page !== 'index.html' && !(page.startsWith('Manual/') && page.endsWith('.html'))) continue
    const text = Buffer.from(bytes).toString()
    const anchors = new Set()
    for (const [, id] of text.matchAll(/<[^>]*?\sid="([^"]+)"/g)) {
      if (anchors.has(id)) throw Error('重复锚点 ' + page + ' #' + id)
      anchors.add(id)
    }
    ids.set(page, anchors)
    for (const [, tag, url] of text.matchAll(
      /<(a|link|script|img|video|source)\b[^>]*?\s(?:href|src)="([^"]+)"/gi,
    )) {
      check(page, url.replaceAll('&amp;', '&'), tag === 'a')
    }
  }
  for (const [, , dest] of records) check('Manual/manual.js', dest, false)
  for (const [page, file, id] of links)
    if (id && !ids.get(file)?.has(id)) throw Error('套件锚点失效 ' + page + ' → ' + file + ' #' + id)
  return { pages: ids.size, links: links.length }
}
