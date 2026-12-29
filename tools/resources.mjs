/** @file 独立创作素材包的命令行入口，浏览器游戏不包含这些工具。 */
import { resolve, join, dirname } from 'node:path'
import { mkdir, mkdtemp, copyFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import pkg from '../package.json' with { type: 'json' }
import { render } from './resources/render.mjs'
import { catalog } from './resources/catalog.mjs'
import { gallery } from './resources/gallery.mjs'
import { checkGallery } from './resources/check.mjs'

/** @brief 仅向新建目录导出。已有文件、目录或符号链接一律保留。 */
export async function makeResources(root) {
  await mkdir(root)
  async function save(name, data) {
    if (!/^[a-z]+\/[a-zA-Z0-9_-]+\.(png|json|wav)$/.test(name)) throw RangeError('素材路径无效 ' + name)
    const output = join(root, name)
    await mkdir(dirname(output), { recursive: true })
    await writeFile(output, Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n', {
      flag: 'wx',
    })
  }
  const scripts = await catalog(save)
  const media = await render(save)
  const manifest = { format: 'ultra.resources/1', version: pkg.version, ...scripts, ...media }
  await copyFile('tools/resources/starter/moth.ts', join(root, 'moth.ts'))
  await copyFile('LICENSE', join(root, 'LICENSE'))
  await copyFile('tools/resources/README.md', join(root, 'README.md'))
  await writeFile(join(root, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  await gallery(root, manifest)
  await checkGallery(root, manifest)
  console.log(
    'PASS 创作素材目录与断网索引 · ' +
      media.sprites.length +
      ' PNG / ' +
      media.audio.length +
      ' WAV / ' +
      scripts.waves.length +
      ' 录像 / ' +
      scripts.locales.length +
      ' 词典',
  )
}

/** @brief 在临时目录完整演练，与打包步骤共用同一套验收。 */
export async function withResources(consume) {
  const temp = await mkdtemp(join(tmpdir(), 'ultra-resources-'))
  const root = join(temp, 'assets')
  try {
    await makeResources(root)
    await consume(root)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const value = process.argv[2]
  if (value === '--check') await withResources(() => {})
  else if (value && process.argv.length === 3) await makeResources(resolve(value))
  else throw Error('请指定一个新目录，例如 npm run resources -- "../My Resources"')
}
