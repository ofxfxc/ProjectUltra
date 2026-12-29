import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

/** @brief 内联入口脚本、授权、字体和样式。游戏剔除开发工具，调试版额外嵌入源码映射。 */
async function bundle(minify, edition = 'workshop') {
  const adventure = edition === 'game',
    debug = edition === 'debug'
  const { outputFiles } = await build({
    entryPoints: ['src/main.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.png': 'dataurl' },
    target: 'es2020',
    charset: 'utf8',
    minify: minify && !debug,
    define: { __WORKSHOP__: String(!adventure) },
    sourcemap: debug ? 'inline' : false,
    legalComments: 'none',
  })
  const notices = [
    'LICENSE',
    'src/fonts/OFL.txt',
    'src/fonts/LICENSES/ark-pixel/OFL.txt',
    'src/fonts/LICENSES/cubic-11/OFL.txt',
    'src/fonts/LICENSES/galmuri/LICENSE.txt',
  ]
  const license = (await Promise.all(notices.map((path) => readFile(path, 'utf8'))))
    .join('\n')
    .replace(/[ \t]+$/gm, '')
  const font = await readFile('src/fonts/fusion-pixel-12px-proportional-zh_hans.otf.woff2', 'base64')
  const { name, subtitle } = JSON.parse(await readFile('src/example/title.json', 'utf8'))
  const { version } = JSON.parse(await readFile('package.json', 'utf8'))
  const labels = {
    ULTRA_PAGE_TITLE: adventure ? name : 'Project ULTRA · 同人 RPG 引擎',
    ULTRA_GAME_NAME: name,
    ULTRA_SUBTITLE: subtitle,
    ULTRA_VERSION: version,
  }
  const template = (await readFile('src/page.html', 'utf8'))
    .replace(/ULTRA_(?:PAGE_TITLE|GAME_NAME|SUBTITLE|VERSION)/g, (key) =>
      labels[key].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'),
    )
    .replace('ULTRA_FONT_DATA', () => font)
    .replace('<!-- LICENSE -->', () => '<!--\n' + license + '-->')
  const panel = adventure ? '' : await readFile('src/workshop/panel.html', 'utf8')
  const style = adventure ? '' : await readFile('src/workshop/panel.css', 'utf8')
  const page = template
    .replace('data-edition="workshop"', 'data-edition="' + edition + '"')
    .replace('/* WORKSHOP_CSS */', () => style)
    .replace('<!-- PANEL -->', () => panel)
    .replace('<!-- INSPECT -->', () =>
      adventure
        ? ''
        : '<button id="inspect" aria-controls="inspector" aria-expanded="false" title="F3">F3</button>',
    )
  return page.replace(
    '<!-- SCRIPT -->',
    () => '<script>' + outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
}

const pages = {
  '/': 'workshop',
  '/index.html': 'workshop',
  '/adventure.html': 'game',
  '/debug.html': 'debug',
}
if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT ?? 5173)
  createServer(async (req, res) => {
    const url = req.url.split('?')[0]
    if (!Object.hasOwn(pages, url)) {
      res.writeHead(404).end()
      return
    }
    try {
      const html = await bundle(false, pages[url])
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(error))
    }
  }).listen(port, '0.0.0.0', () => console.log('ProjectUltra listening on port ' + port))
} else {
  for (const [path, edition] of Object.entries(pages)) {
    if (path === '/') continue
    const html = await bundle(true, edition)
    await writeFile(path.slice(1), html)
    console.log('Built ' + path.slice(1) + ' (' + Buffer.byteLength(html) + ' bytes)')
  }
}
