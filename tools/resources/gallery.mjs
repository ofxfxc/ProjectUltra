/** @file 把动作坐标和文件路径写入 HTML，在 file:// 下不必请求本地 JSON。 */
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { embedFont } from '../notices.mjs'

/** @brief 包装纯数据，避免翻译键中的保留字符结束内联标签。二进制素材仍作为独立文件保存。 */
export async function gallery(root, manifest) {
  const markup = await embedFont(await readFile('tools/resources/gallery.html', 'utf8'))
  const sheets = {}
  for (const { name, path } of manifest.sprites)
    sheets[name] = JSON.parse(await readFile(join(root, path), 'utf8'))
  const jsonFiles = {}
  for (const { src } of [...manifest.waves, ...manifest.locales])
    jsonFiles[src] = (await readFile(join(root, src))).toString('base64')
  const json = JSON.stringify({ ...manifest, sheets, jsonFiles }).replaceAll('<', '\\u003c')
  const { outputFiles } = await build({
    entryPoints: ['tools/resources/gallery.ts'],
    bundle: true,
    minify: true,
    write: false,
    platform: 'browser',
    target: 'es2022',
  })
  const html = markup
    .replace('/* GALLERY */', () => outputFiles[0].text)
    .replace('__MANIFEST__', () => json)
  await writeFile(join(root, 'index.html'), html, 'utf8')
}
