/** @file 一次打包创作页、供导出的跳转入口和开发材料。只有作者使用的页面依赖 fflate。 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { createKit } from './maker/kit.mjs'

/** @brief 使用刚打好的本地 TGZ 和同提交源码组装单页。 */
export async function buildMaker(tarball) {
  const kit = await createKit(tarball)
  const license = await readFile('node_modules/fflate/LICENSE', 'utf8')
  const { outputFiles } = await build({
    entryPoints: ['src/maker/main.ts'],
    bundle: true,
    minify: true,
    target: 'es2020',
    charset: 'utf8',
    format: 'iife',
    legalComments: 'none',
    write: false,
  })
  const styles = await readFile('src/maker/maker.css', 'utf8')
  const markup = await readFile('src/maker/page.html', 'utf8')
  const page = markup
    .replace(
      '<!-- LICENSE -->',
      () => '<!--\n' + kit.files['vendor/NOTICES.txt'] + '\nfflate\n' + license + '\n-->',
    )
    .replace('/* CSS */', () => styles)
    .replace('__KIT__', () => JSON.stringify(kit).replaceAll('<', '\\u003c'))
    .replace(
      '<!-- MAKER -->',
      () => '<script>' + outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
  return page
}
if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  const html = await buildMaker(process.argv[2])
  await writeFile('maker.html', html)
  console.log('Built maker.html (' + Buffer.byteLength(html) + ' bytes)')
}
