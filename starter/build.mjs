/** @file 独立小游戏构建器。只输出自包含的 index.html。 */
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { assertProject } from 'project-ultra/author'
import { playerMessages } from 'project-ultra/player'

const options = {
  write: false,
  bundle: true,
  target: 'es2020',
  charset: 'utf8',
  loader: {
    '.png': 'dataurl',
    '.webp': 'dataurl',
    '.wav': 'dataurl',
    '.ogg': 'dataurl',
    '.tmj': 'json',
    '.tsj': 'json',
  },
}
const dev = process.argv.includes('--serve')

async function validate() {
  const result = await build({
    ...options,
    entryPoints: ['src/project.ts'],
    format: 'esm',
    platform: 'node',
  })
  const { project } = await import(
    'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
  )
  const report = assertProject(project, {
    player: true,
    catalogs: { player: playerMessages },
    languages: Object.keys(project.locales ?? {}),
    simulate: 12,
  })
  console.log(
    'Rooms ' + report.rooms + ' / Encounters ' + report.encounters + ' / Waves ' + report.waves,
  )
}
async function bundle() {
  const source = await build({
    ...options,
    entryPoints: ['src/main.ts'],
    format: 'iife',
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
  })
  const code = source.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  const template = await readFile('src/page.html', 'utf8')
  const font = await readFile('vendor/pixel.woff2', 'base64')
  const notices = await readFile('vendor/NOTICES.txt', 'utf8')
  return template
    .replace('ULTRA_FONT', () => font)
    .replace('<!-- NOTICES -->', () => '<!--\n' + notices + '\n-->')
    .replace('<!-- SCRIPT -->', () => '<script>' + code + '</script>')
}
if (dev) {
  const port = Number(process.env.PORT ?? 5174)
  createServer(async (request, response) => {
    if (!['/', '/index.html'].includes(request.url.split('?')[0])) return response.writeHead(404).end()
    try {
      const html = await bundle()
      response
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        .end(html)
    } catch (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.message)
    }
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
} else {
  await validate()
  if (!process.argv.includes('--validate')) await writeFile('index.html', await bundle())
}
