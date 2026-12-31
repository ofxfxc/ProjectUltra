/** @file 一次打包创作页、供导出的跳转入口和开发材料。只有作者使用的页面依赖 fflate。 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync, strToU8 } from 'fflate'
import { iris } from '../src/maker/art/iris/index.ts'
import { build } from 'esbuild'
import { createKit } from './maker/kit.mjs'

/** @brief 将各面板样式按声明顺序内联，生成的创作页无需外部样式表。 */
export async function makerStyles() {
  const { outputFiles } = await build({
    entryPoints: ['src/maker/maker.css'],
    bundle: true,
    minifyWhitespace: true,
    charset: 'utf8',
    legalComments: 'none',
    write: false,
  })
  if (outputFiles.length !== 1 || /@import\b/.test(outputFiles[0].text))
    throw Error('创作页样式必须全部内联')
  return outputFiles[0].text
}

/** @brief 使用刚打好的本地 TGZ 和同提交源码组装单页。 */
export async function buildMaker(tarball) {
  return makerPage(await createKit(tarball))
}

/** @brief 发行时与范例工程共用一份本地包、字体和游戏运行时。 */
export async function makerPage(kit) {
  const license = await readFile('node_modules/fflate/LICENSE', 'utf8')
  const { outputFiles } = await build({
    entryPoints: ['src/maker/main.ts'],
    // 样例离线预绘，只有首次选用时才展开。新建空剧本及其发行游戏不嵌入样例。
    define: {
      __IRIS__: JSON.stringify(
        Buffer.from(deflateSync(strToU8(JSON.stringify(iris())))).toString('base64'),
      ),
    },
    bundle: true,
    minify: true,
    target: 'es2020',
    charset: 'utf8',
    format: 'iife',
    legalComments: 'none',
    write: false,
  })
  const styles = await makerStyles()
  const backdrop = await readFile('src/maker/editor/backdrop/panel.html', 'utf8')
  const music = await readFile('src/maker/editor/music/panel.html', 'utf8')
  const art = await readFile('src/maker/editor/art/panel.html', 'utf8')
  const series = await readFile('src/maker/editor/series.html', 'utf8')
  const phases = await readFile('src/maker/editor/phases.html', 'utf8')
  const acts = await readFile('src/maker/editor/act-set.html', 'utf8')
  const lineups = await readFile('src/maker/editor/lineup.html', 'utf8')
  const storyboard = await readFile('src/maker/editor/reel/panel.html', 'utf8')
  const goods = await readFile('src/maker/editor/supplies/panel.html', 'utf8')
  const crew = await readFile('src/maker/editor/crew/panel.html', 'utf8')
  const motion = await readFile('src/maker/editor/motion/panel.html', 'utf8')
  const logic = await readFile('src/maker/editor/logic/panel.html', 'utf8')
  const chart = await readFile('src/maker/editor/chart/panel.html', 'utf8')
  const camera = await readFile('src/maker/editor/lens/panel.html', 'utf8')
  const speech = await readFile('src/maker/editor/speech/panel.html', 'utf8')
  const markup = (await readFile('src/maker/page.html', 'utf8'))
    .replace('<!-- RULE ORDER -->', () => series.replaceAll('@id', 'order-rule'))
    .replace('<!-- FALLBACK ORDER -->', () => series.replaceAll('@id', 'order-base'))
    .replace('<!-- ACTS -->', () => acts)
    .replace('<!-- PHASES -->', () => phases)
    .replace('<!-- LINEUPS -->', () => lineups)
    .replace('<!-- ART -->', () => art)
    .replace(
      '<!-- SPEECH -->',
      () => speech + storyboard + camera + logic + motion + crew + goods + chart + music + backdrop,
    )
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
