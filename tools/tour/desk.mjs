/** @file 生成独立的路线录制页。没有打开文件时不执行任何玩家代码。 */
import { createHash } from 'node:crypto'
import { readTour } from './plan.ts'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const path = (n) => fileURLToPath(new URL('./desk/' + n, import.meta.url))
async function bundle(name, define = {}) {
  const { outputFiles } = await build({
    entryPoints: [path(name)],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    legalComments: 'inline',
    minify: true,
    define,
    supported: { 'inline-script': true },
  })
  const source = outputFiles[0].text
  if (/<\/script/i.test(source)) throw Error('Unexpected closing tag')
  return source
}
/** @brief 玩家侧与录制侧分别打包。模板的插槽替换不解析用户输入的美元符号。 */
export async function recorder({ game, routes = [] } = {}) {
  let sample = ''
  if (routes.length && !game) throw Error('含路线的录制页需要同一份玩家 HTML')
  if (game) {
    if (!game.length || game.length > 64 * 1024 ** 2) throw Error('玩家 HTML 最大 64 MiB')
    const version = createHash('sha256').update(game).digest('hex')
    const list = routes.map((raw) => {
      const route = readTour(raw)
      if (route.sha256 && route.sha256 !== version) throw Error('路线与玩家文件的 SHA-256 不符')
      return { ...route, sha256: version }
    })
    const value = JSON.stringify({ game: Buffer.from(game).toString('base64'), routes: list })
    sample =
      '<script type="application/json" id="included">' + value.replaceAll('<', '\\u003c') + '</script>'
  }
  const [guest, html, style, album, engine, archiver] = await Promise.all([
    bundle('guest.ts'),
    readFile(path('page.html'), 'utf8'),
    readFile(path('style.css'), 'utf8'),
    readFile(path('../album.css'), 'utf8'),
    readFile(path('../../../LICENSE'), 'utf8'),
    readFile(path('../../../node_modules/fflate/LICENSE'), 'utf8'),
  ])
  const main = await bundle('main.ts', {
    __GUEST__: JSON.stringify(guest),
    __ALBUM__: JSON.stringify(album),
  })
  return html
    .replace('/* STYLE */', () => style)
    .replace('<!-- LICENSE -->', () =>
      ('ProjectUltra\n\n' + engine + '\n\nfflate\n\n' + archiver)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;'),
    )
    .replace('<!-- SAMPLE -->', () => sample)
    .replace('<!-- ENTRY -->', () => '<script>' + main + '</script>')
}
