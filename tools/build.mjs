import { outputOptions, optimization, inlineScript, emitPage } from '../starter/output.mjs'
import { embedFont } from './notices.mjs'
import { build } from 'esbuild'
import { signals } from './signals.mjs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

const stories = { game: 'title', nightline: 'relay', tidefold: 'tide' }

/** @brief 发行页与工作台分别裁剪，只有供作者打包的副本需要模块加载器。 */
async function compile(edition, packed = false) {
  const adventure = Object.hasOwn(stories, edition)
  const debug = edition === 'debug'
  return build({
    entryPoints: ['src/main.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    loader: {
      '.png': 'dataurl',
      '.webp': 'dataurl',
      '.tmj': 'json',
      '.tsj': 'json',
      '.wav': 'binary',
      '.ogg': 'binary',
    },
    target: 'es2020',
    charset: 'utf8',
    ...optimization(profile, debug || (!packed && profile.serve)),
    define: {
      __WORKSHOP__: String(!adventure),
      __PACKED__: String(packed),
      __SIGNALS__: adventure ? '[]' : JSON.stringify(signals()),
    },
    sourcemap: debug ? 'inline' : false,
    legalComments: 'none',
  })
}

async function pageFor(edition, packed = false) {
  const adventure = Object.hasOwn(stories, edition)
  const key = adventure ? stories[edition] : 'title'
  const story = key !== 'title'
  const strings = JSON.parse(await readFile('src/example/locales/zh-CN.json', 'utf8'))
  const name = strings[key + (story ? '.title' : '.name')],
    subtitle = strings[key + '.subtitle']
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  const labels = {
    ULTRA_PAGE_TITLE: adventure ? name : 'Project ULTRA · 同人 RPG 引擎',
    ULTRA_GAME_NAME: name,
    ULTRA_SUBTITLE: subtitle,
    ULTRA_VERSION: version,
  }
  const pageTemplate = await embedFont(
    await readFile('src/page.html', 'utf8'),
    packed ? 'ULTRA_FONT_DATA' : undefined,
  )
  const template = pageTemplate.replace(/ULTRA_(?:PAGE_TITLE|GAME_NAME|SUBTITLE|VERSION)/g, (key) =>
    labels[key].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
  )
  const panel = adventure ? '' : await readFile('src/workshop/panel.html', 'utf8')
  const style = adventure ? '' : await readFile('src/workshop/panel.css', 'utf8')
  const page = template
    .replace(
      'data-edition="workshop"',
      story ? 'data-edition="game" data-scenario="' + edition + '"' : 'data-edition="' + edition + '"',
    )
    .replace('/* WORKSHOP_CSS */', () => style)
    .replace('<!-- PANEL -->', () => panel)
    .replace('<!-- INSPECT -->', () =>
      adventure
        ? ''
        : '<button id="inspect" aria-controls="inspector" aria-expanded="false" title="F3">F3</button>',
    )
  return page
}

/** @brief 单独编译无检查器的成品，各场景共享脚本和字库。导出时不复制工作台 DOM、存档或调试状态。 */
async function exportKit() {
  const [{ outputFiles }, game, nightline, tidefold] = await Promise.all([
    compile('game', true),
    pageFor('game', true),
    pageFor('nightline', true),
    pageFor('tidefold', true),
  ])
  const script = inlineScript(outputFiles[0].text, profile.inline)
  const data = JSON.stringify({ game, nightline, tidefold, script }).replaceAll('<', '\\u003c')
  return '<script type="application/json" id="ultra-export">' + data + '</script>'
}

async function bundle(edition = 'workshop') {
  const debug = edition === 'debug'
  const [{ outputFiles, metafile }, page, kit] = await Promise.all([
    compile(edition),
    pageFor(edition),
    edition === 'workshop' || debug ? exportKit() : '',
  ])
  return {
    html: page.replace(
      '<!-- SCRIPT -->',
      () => kit + inlineScript(outputFiles[0].text, debug ? 'plain' : profile.inline),
    ),
    metafile,
  }
}

const pages = {
  '/': 'workshop',
  '/index.html': 'workshop',
  '/adventure.html': 'game',
  '/debug.html': 'debug',
  '/nightline.html': 'nightline',
  '/tidefold.html': 'tidefold',
}
const profile = outputOptions(process.argv.slice(2), ['workshop', 'debug', ...Object.keys(stories)])
if (profile.validate) throw Error('校验根项目请使用 npm run validate')
if (profile.serve) {
  const port = Number(process.env.PORT ?? 5173)
  createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    if (url !== '/maker.html' && !Object.hasOwn(pages, url)) {
      res.writeHead(404).end()
      return
    }
    try {
      // 创作页含有整份发布库，需要 npm run maker 同步更新代码和模板。
      const html = url === '/maker.html' ? await readFile('maker.html') : (await bundle(pages[url])).html
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(error))
    }
  }).listen(port, '0.0.0.0', () => console.log('ProjectUltra listening on port ' + port))
} else {
  for (const [path, edition] of Object.entries(pages)) {
    if (path === '/' || (profile.edition && profile.edition !== edition)) continue
    const { html, metafile } = await bundle(edition)
    await emitPage(path.slice(1), html, profile, metafile)
  }
}
