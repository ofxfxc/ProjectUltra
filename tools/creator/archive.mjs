/** @file 只组合发行流程刚刚验证过的文件，不拉取外部资源或打包本地工作目录。 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'
import { unzipSync, zipSync } from 'fflate'
import { starterScripts } from '../scaffold.mjs'
import { works } from '../maker/works.mjs'
import { handbook } from './handbook.mjs'

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
function add(files, path, bytes) {
  if (
    !path ||
    path.startsWith('/') ||
    posix.normalize(path) !== path ||
    path.split('/').some((s) => ['.', '..', '.git', 'node_modules'].includes(s)) ||
    /[\0\r\n\\:]/.test(path)
  )
    throw Error('不支持的文件路径 ' + path)
  if (files.has(path)) throw Error('重复的创作套件文件 ' + path)
  files.set(path, bytes)
}

/** @brief 需要 Git 源码 ZIP 内所有文件带同一个前缀。记录中只保留相对于套件根的路径。 */
export function unpack(files, bytes, folder, prefix = '') {
  for (const [file, data] of Object.entries(unzipSync(bytes))) {
    if (file.endsWith('/')) continue
    if (!file.startsWith(prefix)) throw Error('归档前缀不匹配 ' + file)
    add(files, folder + file.slice(prefix.length), data)
  }
}

export async function assemble(stage, version, commit) {
  const name = 'ProjectUltra-v' + version
  const files = new Map(),
    links = new Map()
  const read = (suffix) => readFile(join(stage, name + suffix))
  const include = async (suffix, page) => {
    add(files, page, await read(suffix))
    links.set(name + suffix, page)
  }
  unpack(files, await read('-source.zip'), 'Engine/', name + '/')
  for (const [part, dest] of [
    ['starter', 'MyGame'],
    ['plugin-starter', 'MyPlugin'],
    ['resources', 'Assets'],
  ]) {
    const suffix = '-' + part + '.zip'
    unpack(files, await read(suffix), dest + '/')
    links.set(name + suffix, 'Manual/' + dest + '.html')
  }
  for (const [suffix, page] of [
    ['', 'Play/Adventure'],
    ...works.map(({ title }) => ['-' + title, 'Play/' + title]),
    ['-tidefold', 'Play/Tidefold'],
    ['-tidefold-compact', 'Play/Tidefold-small'],
    ['-nightline', 'Play/Nightline'],
    ['-nightline-compact', 'Play/Nightline-small'],
    ['-nightline-plugins', 'Play/Nightline-plugins'],
    ['-debug', 'Tools/Debug'],
    ['-workshop', 'Tools/Workshop'],
    ['-maker', 'Tools/Maker'],
    ['-Intro', 'Intro'],
    ['-Recorder', 'Tools/Recorder'],
    ['-Recorder-Stitch', 'Tools/Recorder-Stitch'],
    ['-Planner', 'Tools/Planner'],
  ])
    await include(suffix + '.html', page + '.html')
  for (const base of ['Tools', 'Tools-Demo'])
    await include('-' + base + '.zip', 'Tools/' + base + '.zip')
  for (const { title, map, web } of works) {
    const suffix = '-' + title + '.zip'
    unpack(files, await read(suffix), title + '/')
    links.set(name + suffix, 'Manual/' + title + '.html')
    if (web) await include('-' + title + '-Web.zip', 'Play/' + title + '-Web.zip')
    if (map) {
      const file = '-' + title + '-Tiled.zip'
      await include(file, 'Maps/' + title + '-Tiled.zip')
      unpack(files, await read(file), 'Maps/' + title + '/')
    }
  }
  for (const base of [
    'Iris',
    'Theatre',
    'Weather',
    'Cinema',
    'Rooftop',
    'NightMarket',
    'Duskwing',
    'Needlework',
  ]) {
    await include('-' + base + '.zip', 'Sprites/' + base + '.zip')
    unpack(files, await read('-' + base + '.zip'), 'Sprites/' + base + '/')
  }
  for (const addon of ['recall', 'field-notes', 'intercom', 'afterglow', 'salute', 'rehearsal'])
    await include('-' + addon + '.mjs', 'Plugins/' + addon + '.mjs')
  const bundled = Buffer.from(files.get('Play/Nightline-plugins.html')).toString()
  const packed = JSON.parse(bundled.split('id="ultra-plugins">')[1]?.split('</script>')[0] ?? '[]')
  const plugins = ['field-notes.mjs', 'afterglow.mjs', 'intercom.mjs', 'recall.mjs']
  if (
    packed.length !== plugins.length ||
    plugins.some(
      (name, i) =>
        packed[i].name !== name ||
        digest(Buffer.from(packed[i].code)) !== digest(files.get('Plugins/' + name)),
    )
  )
    throw Error('四插件版与发行附件不一致')
  const pkg = JSON.parse(Buffer.from(files.get('Engine/package.json')).toString())
  if (pkg.version !== version) throw Error('源码版本不一致')
  for (const file of starterScripts) {
    const script = files.get('MyGame/' + file)
    if (!script || digest(script) !== digest(files.get('Engine/starter/' + file)))
      throw Error('模板缺少构建脚本或内容不一致 ' + file)
  }
  const tarball = 'vendor/project-ultra-' + version + '.tgz'
  for (const [a, b] of [
    ['MyGame/' + tarball, 'MyPlugin/' + tarball],
    ...works.flatMap(({ title }) => [
      ['MyGame/' + tarball, title + '/' + tarball],
      ['Play/' + title + '.html', title + '/index.html'],
    ]),
    ['MyPlugin/dist/recall.mjs', 'Plugins/recall.mjs'],
  ])
    if (digest(files.get(a)) !== digest(files.get(b))) throw Error('示例与配套附件不一致 ' + a)
  add(files, 'LICENSE.txt', files.get('Engine/LICENSE'))
  const first = await readFile(new URL('start.txt', import.meta.url), 'utf8')
  add(files, 'READ-FIRST.txt', Buffer.from(first.replace('VERSION', version).replace('COMMIT', commit)))
  const info = await handbook(files, { version, commit, links })
  return { files, info }
}

/** @brief 所有文件位于同一顶层目录。内层校验表覆盖除自己之外的文件。 */
export function pack(files, version) {
  const root = 'ProjectUltra-' + version + '/'
  const records = [],
    data = Object.create(null)
  for (const file of [...files.keys()].sort()) {
    const bytes = files.get(file)
    const level = /\.(?:woff2|mp4|webp|png|tgz|zip)$/.test(file) ? 0 : 6
    data[root + file] = [bytes, { level }]
    records.push(digest(bytes) + '  ' + file)
  }
  data[root + 'SHA256SUMS'] = Buffer.from(records.join('\n') + '\n')
  return zipSync(data, { mtime: new Date(2000, 0, 1) })
}
