import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

/** @brief 内联入口脚本、授权、字体和样式，生成两个独立单页。 */
async function bundle(minify, adventure = false) {
  const { outputFiles } = await build({
    entryPoints: ['src/main.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.png': 'dataurl' },
    target: 'es2020',
    charset: 'utf8',
    minify,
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
  const page = adventure ? template.replace('data-edition="workshop"', 'data-edition="game"') : template
  return page.replace(
    '<!-- SCRIPT -->',
    () => '<script>' + outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
}

if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT ?? 5173)
  createServer(async (req, res) => {
    if (!['/', '/index.html', '/adventure.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404).end()
      return
    }
    try {
      const html = await bundle(false, req.url.split('?')[0] === '/adventure.html')
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(error))
    }
  }).listen(port, '0.0.0.0', () => console.log('ProjectUltra listening on port ' + port))
} else {
  const html = await bundle(true)
  await writeFile('index.html', html)
  const chapter = await bundle(true, true)
  await writeFile('adventure.html', chapter)
  console.log(
    'Built index.html (' +
      Buffer.byteLength(html) +
      ' bytes), adventure.html (' +
      Buffer.byteLength(chapter) +
      ' bytes)',
  )
}
