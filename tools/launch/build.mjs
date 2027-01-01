/** @file 将提示和表单离线打包。生成的文件既不加载游戏也不读取仓库内容。 */
import { build } from 'esbuild'
import { freshTemplate } from './plan.ts'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const path = (name) => fileURLToPath(new URL(name, import.meta.url))
const read = (name) => readFile(path(name), 'utf8')

/** @brief 只嵌入校验并重新序列化的空白计划。避免把原始文件或记录带入网页。 */
export async function launchGuide(template) {
  const seed =
    template === undefined
      ? ''
      : '<script type="application/json" id="starting-plan">' +
        JSON.stringify(freshTemplate(template)).replaceAll('<', '\\u003c') +
        '</script>'
  const [page, theme, owner, dependency, { outputFiles }] = await Promise.all([
    read('page.html'),
    read('page.css'),
    read('../../LICENSE'),
    read('../../node_modules/fflate/LICENSE'),
    build({
      entryPoints: [path('main.ts')],
      platform: 'browser',
      format: 'iife',
      target: 'es2022',
      bundle: true,
      minify: true,
      charset: 'utf8',
      write: false,
      legalComments: 'inline',
      supported: { 'inline-script': true },
    }),
  ])
  const source = outputFiles[0].text
  if (/<\/script/i.test(source) || /<\/style/i.test(theme)) throw Error('页面包含非预期结束标签')
  const notices = ('ProjectUltra\n\n' + owner + '\n\nfflate\n\n' + dependency)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
  return page
    .replace('/* THEME */', () => theme)
    .replace('<!-- NOTICE -->', () => notices)
    .replace('<!-- CLIENT -->', () => seed + '<script>' + source + '</script>')
}
