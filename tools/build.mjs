import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

/** @brief 内联入口脚本和样式，发布时只需复制 index.html。 */
async function bundle(minify) {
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
  const license = await readFile('LICENSE', 'utf8')
  const template = (await readFile('src/page.html', 'utf8')).replace(
    '<!-- LICENSE -->',
    () => '<!--\n' + license + '-->',
  )
  return template.replace(
    '<!-- SCRIPT -->',
    () => '<script>' + outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
}

if (process.argv.includes('--serve')) {
  const port = Number(process.env.PORT ?? 5173)
  createServer(async (req, res) => {
    if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
      res.writeHead(404).end()
      return
    }
    try {
      const html = await bundle(false)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(error))
    }
  }).listen(port, '0.0.0.0', () => console.log('ProjectUltra listening on port ' + port))
} else {
  const html = await bundle(true)
  await writeFile('index.html', html)
  console.log('Built index.html (' + Buffer.byteLength(html) + ' bytes)')
}
