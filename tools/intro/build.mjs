/** @file 制作一份无联网依赖的介绍页。只内嵌当前构建的示例游戏与一幕剧场。 */
import { readFile } from 'node:fs/promises'
import { deflateRawSync } from 'node:zlib'
import { build } from 'esbuild'
import { inflateSync } from 'fflate'
import { copy } from './text.ts'

const base = 'https://github.com/ofxfxc/ProjectUltra'
const image = (name) => readFile('docs/images/intro/' + name + '.png', 'base64')

/** @brief 分段写入安全的 Base64。一个过长的脚本节点会拖慢一些移动浏览器的首次排版。 */
function pack(id, file, raw) {
  const bytes = Buffer.from(raw)
  if (!bytes.length) throw Error('缺少 ' + file)
  const packed = deflateRawSync(bytes, { level: 9 })
  if (!bytes.equals(inflateSync(packed))) throw Error('无法无损还原 ' + file)
  const meta = { file, bytes: bytes.length, length: packed.length }
  const text = packed.toString('base64')
  const rows = [
    '<script type="application/json" data-entry="' + id + '">' + JSON.stringify(meta) + '</script>',
  ]
  for (let i = 0; i < text.length; i += 65536) {
    rows.push(
      '<script type="application/octet-stream" data-file="' +
        id +
        '">' +
        text.slice(i, i + 65536) +
        '</script>',
    )
  }
  return rows.join('\n')
}

/** @brief 按照当前三语文案收集配图。缺少任一语言或章节时立即停止打包。 */
async function screenshots() {
  const rows = []
  for (const [lang, t] of Object.entries(copy)) {
    for (const scene of Object.keys(t.chapters)) {
      const name = lang + '-' + scene
      rows.push(
        '<script type="application/octet-stream" id="' + name + '">' + (await image(name)) + '</script>',
      )
    }
  }
  return rows.join('\n')
}

/**
 * @brief 从同一版本的原始字节生成可分发的 HTML。
 * @param version 不含 v 前缀的发行版本。
 * @param game 《少了一寸的影子》的单页文件。
 * @param maker 一幕剧场编辑器的单页文件。
 */
export async function introPage(version, game, maker) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('无效的介绍页版本')
  const tag = 'v' + version
  const name = 'ProjectUltra-' + tag
  const [template, css, scripts, license, fflate, scene, pictures] = await Promise.all([
    readFile('tools/intro/index.html', 'utf8'),
    build({
      entryPoints: ['tools/intro/intro.css'],
      bundle: true,
      minifyWhitespace: true,
      write: false,
    }),
    build({
      entryPoints: ['tools/intro/main.ts'],
      bundle: true,
      format: 'iife',
      charset: 'utf8',
      target: 'es2020',
      minify: true,
      legalComments: 'none',
      write: false,
    }),
    readFile('LICENSE', 'utf8'),
    readFile('node_modules/fflate/LICENSE', 'utf8'),
    image('pier'),
    screenshots(),
  ])
  if (css.outputFiles.length !== 1 || scripts.outputFiles.length !== 1) throw Error('介绍页必须完全内联')
  const style = ':root{--scene:url(data:image/png;base64,' + scene + ')}' + css.outputFiles[0].text
  const files = [
    pictures,
    pack('game', name + '-AStitchShort.html', game),
    pack('maker', name + '-maker.html', maker),
  ].join('\n')
  const script =
    '/*! ProjectUltra\n' + license + '\nfflate\n' + fflate + '*/\n' + scripts.outputFiles[0].text
  if (/<\/script/i.test(script)) throw Error('无法安全嵌入介绍页脚本')
  const html = template
    .replaceAll('__RELEASE__', base + '/releases/download/' + tag + '/' + name)
    .replaceAll('__REPO__', base)
    .replaceAll('__TAG__', tag)
    .replace(/<link rel="stylesheet" href="intro\.css"\s*\/?>/, () => '<style>' + style + '</style>')
    .replace('<!-- ASSETS -->', () => files)
    .replace('<!-- CLIENT -->', () => '<script>' + script + '</script>')
  if (!html.includes(files) || !html.includes(script) || !html.includes(style))
    throw Error('导览模板缺少内嵌标记')
  return html
}
