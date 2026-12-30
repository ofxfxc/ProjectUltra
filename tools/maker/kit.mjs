/** @file 复用独立模板的浏览器入口和构建脚本，在创作页打包时提供固定版本的引擎。 */
import { build } from 'esbuild'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { scaffold, starterScripts } from '../scaffold.mjs'
import { packTo } from '../npm.mjs'

async function gameScript() {
  const { outputFiles } = await build({
    entryPoints: ['starter/src/main.ts'],
    bundle: true,
    format: 'iife',
    define: { __PACKED__: 'true' },
    minify: true,
    charset: 'utf8',
    target: 'es2020',
    write: false,
    alias: {
      'project-ultra/kit': './src/kit/index.ts',
      'project-ultra/player': './src/player/index.ts',
    },
    plugins: [
      {
        name: 'pier',
        setup(builder) {
          builder.onResolve({ filter: /^\.\/(project|map)\.ts$/ }, (args) => {
            if (args.importer === resolve('starter/src/main.ts'))
              return {
                path: resolve(
                  args.path === './map.ts' ? 'src/maker/project/map.ts' : 'src/maker/project/entry.ts',
                ),
              }
          })
        },
      },
    ],
  })
  return outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
}

/** @brief ZIP 仅装配固定模板，图片和声音由原有主题在本地绘制与合成。 */
export async function createKit(tarball) {
  const temp = await mkdtemp(join(tmpdir(), 'ultra-maker-'))
  try {
    const archive = tarball ?? (await packTo(temp))
    const folder = await scaffold(join(temp, 'My Pier'), archive)
    const files = {}
    for (const path of [
      'src/page.html',
      'src/main.ts',
      'src/messages.ts',
      'vendor/NOTICES.txt',
      'tsconfig.json',
      '.gitignore',
      ...starterScripts,
      'package.json',
      'package-lock.json',
    ]) {
      files[path] = await readFile(join(folder, path), 'utf8')
    }
    // 源工程收录玩法目录。entry.ts 负责单页读入，源工程有自己的 project.ts。
    for (const file of (await readdir('src/maker/project')).sort()) {
      if (file === 'entry.ts' || !/^[a-z][a-z0-9-]*\.ts$/.test(file)) continue
      const src = await readFile('src/maker/project/' + file, 'utf8')
      files['src/' + file] = src
        .replaceAll("'../../engine/index.ts'", "'project-ultra'")
        .replaceAll("'../../player/index.ts'", "'project-ultra/player'")
        .replaceAll("'../../author/index.ts'", "'project-ultra/author'")
        .replaceAll("'../../kit/index.ts'", "'project-ultra/kit'")
        .replaceAll("'../../../starter/src/messages.ts'", "'./messages.ts'")
    }
    files['src/project.ts'] = await readFile('tools/maker/project.template', 'utf8')
    // 仓库里这些文件尚未生成。只在工程目录里把相对路径变成可点击的本地链接。
    const help = await readFile('tools/maker/README.md', 'utf8')
    files['README.md'] = help.replace(/`(src\/[a-z-]+\.(?:ts|json|html))`/g, (label, path) => {
      if (!(path in files) && path !== 'src/draft.json') throw Error('独立工程缺少 ' + path)
      return '[' + label + '](' + path + ')'
    })
    files['LICENSE'] = await readFile('LICENSE', 'utf8')
    const { version } = JSON.parse(await readFile('package.json', 'utf8'))
    const font = await readFile(join(folder, 'vendor/pixel.woff2'), 'base64')
    const tgz = await readFile(archive, 'base64')
    return { files, library: basename(archive), font, tgz, script: await gameScript(), version }
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
