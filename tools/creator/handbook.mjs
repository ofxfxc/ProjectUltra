/** @file 从当前提交的手册、声明和示例建立本地可跳转的阅读副本。只接受本项目已审阅的 Markdown。 */
import { marked, Renderer } from 'marked'
import { posix as path } from 'node:path'
import { readFile } from 'node:fs/promises'
import { works } from '../maker/works.mjs'
import { signals } from '../signals.mjs'
import { escape, relative, codeView } from './code.mjs'
import { layout } from './layout.mjs'
import { languages, phrases } from './contents.mjs'
import { home } from './home.mjs'

/** @brief 把目录型引用转到同一份快照里的 README 或可浏览的文件列表。 */
function directories(files) {
  const folders = new Map()
  for (const file of files.keys()) {
    let child = file
    for (let at = path.dirname(child); at !== '.'; at = path.dirname(at)) {
      if (!folders.has(at)) folders.set(at, new Set())
      folders.get(at).add(child)
      child = at
    }
  }
  return folders
}

/** @brief 为 Markdown 及其引用的源码建立稳定地址，避免直接打开 .ts 导致浏览器下载。 */
function routes(files, pages, options) {
  const source = new Map(),
    folders = directories(files),
    indexes = new Map()
  function pageFor(file) {
    if (pages.has(file)) return pages.get(file)
    if (folders.has(file)) {
      const introduction = pages.get(file + '/README.md')
      if (introduction) return introduction
      indexes.set(file, 'Manual/code/' + file + '/index.html')
      return indexes.get(file)
    }
    if (!files.has(file)) throw Error('找不到套件路径 ' + file)
    if (file === 'Engine/index.html') return 'Tools/Workshop.html'
    if (file === 'Engine/adventure.html') return 'Play/Adventure.html'
    if (
      /(?:\.(?:ts|mjs|js|css|json|yml|txt)|\/LICENSE)$/.test(file) &&
      files.get(file).length < 180000
    ) {
      source.set(file, 'Manual/code/' + file + '.html')
      return source.get(file)
    }
    return file
  }
  function target(origin, page, url) {
    if (!url || url.startsWith('#')) return url
    const u = new URL(url, 'https://archive.local/' + origin)
    const raw = decodeURIComponent(u.pathname).slice(1)
    let file
    if (u.host === 'archive.local') file = raw
    else if (u.host === 'github.com' && raw.startsWith('ofxfxc/ProjectUltra/')) {
      const [, , route, rev, ...tail] = raw.split('/')
      const fileName = tail.at(-1)
      if (route === 'releases' && rev === 'download' && options.links.has(fileName))
        return relative(page, options.links.get(fileName))
      if (
        (route === 'blob' || route === 'tree') &&
        ['main', 'v' + options.version, options.commit].includes(rev)
      )
        file = 'Engine/' + tail.join('/')
    }
    if (!file) {
      if (!['https:', 'http:', 'mailto:'].includes(u.protocol)) throw Error('未知的外部链接 ' + url)
      return url
    }
    return relative(page, pageFor(file.replace(/\/$/, ''))) + u.search + u.hash
  }
  function list(folder, page) {
    const items = [...folders.get(folder)].sort().map((item) => {
      const label = path.basename(item) + (folders.has(item) ? '/' : '')
      return `<li><a href="${relative(page, pageFor(item))}">${escape(label)}</a></li>`
    })
    return `<h1>${escape(folder)}</h1><ul>${items.join('\n')}</ul>`
  }
  return { target, source, indexes, list }
}

// 让 open、close、search 等成员名避开页面本身的控件，目录和页内检索继续使用同一个锚点。
const chromeIds = Array.from(
  layout('Manual/README.html', '', '', { version: '', commit: '' }).matchAll(/\sid="([^"]+)"/g),
  ([, id]) => id,
)

/** @brief 每份文档单独分配标题锚点，预留阅读器与作者显式声明的锚点。 */
export function markdown(source, page, body, route, record) {
  const renderer = new Renderer()
  let title = ''
  const used = new Set(chromeIds)
  for (const [, id] of body.matchAll(/<a\b[^>]*?\sid=["']([^"']+)["']/gi)) used.add(id)
  renderer.heading = function (token) {
    const text = this.parser.parseInline(token.tokens)
    const label = text
      .replace(/<[^>]+>/g, '')
      .replaceAll('&amp;', '&')
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
    if (!title && token.depth === 1) title = label
    const base =
      label
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .replace(/\s+/g, '-') || 'section'
    let id = base
    for (let n = 2; used.has(id); n++) id = base + '-' + n
    used.add(id)
    if (token.depth <= 3 && !/\/(?:API|SIGNALS)\.html$/.test(page))
      record(token.depth === 1 ? 'Guide' : path.basename(source, '.md'), label, page + '#' + id, title)
    return `<h${token.depth} id="${id}">${text}</h${token.depth}>\n`
  }
  renderer.table = function (token) {
    return '<div class="scroller">' + Renderer.prototype.table.call(this, token) + '</div>'
  }
  for (const tag of ['link', 'image']) {
    renderer[tag] = function (token) {
      const href = route.target(source, page, token.href)
      if (tag === 'image' && /^(?:https?:|\/\/)/.test(href))
        throw Error('离线手册不接受外部图片 ' + href)
      return Renderer.prototype[tag].call(this, { ...token, href })
    }
  }
  const output = marked.parse(body, { renderer, async: false, gfm: true })
  return { title: title || path.basename(source), output }
}

export async function handbook(files, options) {
  const pages = new Map(),
    records = []
  const record = (category, title, dest, extra = '') =>
    records.push([category, title, dest.slice('Manual/'.length), extra])
  for (const src of files.keys()) {
    if (src.startsWith('Engine/') && src.endsWith('.md')) {
      if (src.startsWith('Engine/docs/releases/') && !src.endsWith('/' + options.version + '.md'))
        continue
      pages.set(src, 'Manual/' + src.slice('Engine/'.length, -3) + '.html')
    }
  }
  for (const name of ['Assets', 'MyGame', 'MyPlugin', ...works.map((w) => w.title)])
    pages.set(name + '/README.md', 'Manual/' + name + '.html')
  const read = (file) => {
    if (!files.has(file)) throw Error('套件内缺少 ' + file)
    return Buffer.from(files.get(file)).toString()
  }
  const put = (file, content) => files.set(file, Buffer.from(content))
  const route = routes(files, pages, options)
  const entries = signals()
  const api = [...read('Engine/docs/API.md').matchAll(/<a id="([\w-]+?)\-([\w$]+)"><\/a>/g)]
  if (!api.length) throw Error('找不到 API 索引')
  for (const [, group, name] of api) record(group, name, 'Manual/docs/API.html#' + group + '-' + name)
  for (const item of entries)
    record(
      'Event',
      item.key,
      'Manual/docs/SIGNALS.html#signal-' + item.key.replace(':', '-'),
      [item.zh, item.en, item.ja, item.target, item.type].join(' '),
    )
  for (const [src, page] of pages) {
    const { title, output } = markdown(src, page, read(src), route, record)
    if (/\/(?:API|SIGNALS)\.html$/.test(page)) record('Guide', title, page)
    put(page, layout(page, title, output, options))
  }
  for (const [dir, page] of route.indexes) put(page, layout(page, dir, route.list(dir, page), options))
  for (const [src, page] of route.source) {
    record('Source', path.basename(src), page, src)
    put(page, layout(page, path.basename(src), codeView(page, src, read(src)), options, true))
  }
  const asset = (name) => readFile(new URL(name, import.meta.url), 'utf8')
  put('Manual/manual.css', await asset('manual.css'))
  const index = JSON.stringify({ records, languages, phrases })
  put(
    'Manual/manual.js',
    `const { records, languages, phrases } = ${index}\n` + (await asset('manual.js')),
  )
  put('index.html', await home(options.version, api.length, entries.length))
  return { pages: pages.size, code: route.source.size, records, api: api.length, events: entries.length }
}
