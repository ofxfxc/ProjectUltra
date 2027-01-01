import { outputOptions, optimization, inlineScript, emitPage } from './output.mjs'
/** @file 独立小游戏构建器。只输出自包含的 index.html。 */
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { assertProject } from 'project-ultra/author'
import { playerMessages, pluginTag } from 'project-ultra/player'
import { readModules } from './modules.mjs'

const options = {
  write: false,
  bundle: true,
  target: 'es2020',
  charset: 'utf8',
  loader: {
    '.png': 'dataurl',
    '.webp': 'dataurl',
    '.wav': 'binary',
    '.ogg': 'binary',
    '.tmj': 'json',
    '.tsj': 'json',
  },
}
const profile = outputOptions(process.argv.slice(2))
const dev = !!profile.serve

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
async function bundle(modules) {
  const tag = pluginTag(modules ?? (await readModules()))
  const source = await build({
    ...options,
    entryPoints: ['src/main.ts'],
    format: 'iife',
    define: { __PACKED__: String(!!tag) },
    ...optimization(profile, dev),
    sourcemap: dev ? 'inline' : false,
  })
  const script = inlineScript(source.outputFiles[0].text, profile.inline)
  const template = await readFile('src/page.html', 'utf8')
  const font = await readFile('vendor/pixel.woff2', 'base64')
  const notices = await readFile('vendor/NOTICES.txt', 'utf8')
  const optional = (name) =>
    readFile(name, 'utf8').catch((error) => {
      if (error.code === 'ENOENT') return ''
      throw error
    })
  const escaped = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const credits = await optional('CREDITS.txt')
  const languages = []
  for (const lang of ['zh-CN', 'en', 'ja']) {
    const notes = await optional('CREDITS.' + lang + '.txt')
    if (notes) languages.push('<pre lang="' + lang + '" hidden>' + escaped(notes) + '</pre>')
  }
  const html = template
    .replace('ULTRA_FONT', () => font)
    .replace('<!-- NOTICES -->', () => escaped(notices))
    .replace('<!-- CREDITS -->', () => escaped(credits))
    .replace('<!-- TRANSLATED -->', () => languages.join(''))
    .replace('<!-- SCRIPT -->', () => tag + script)
  return { html, metafile: source.metafile }
}
if (dev) {
  const port = Number(process.env.PORT ?? 5174)
  createServer(async (request, response) => {
    if (!['/', '/index.html'].includes(request.url.split('?')[0])) return response.writeHead(404).end()
    try {
      const { html } = await bundle()
      response
        .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        .end(html)
    } catch (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.message)
    }
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
} else {
  const modules = await readModules()
  await validate()
  if (modules.length) console.log('Plugins ' + modules.map((f) => f.name).join(' · '))
  if (!profile.validate) {
    const { html, metafile } = await bundle(modules)
    await emitPage('index.html', html, profile, metafile)
  }
}
