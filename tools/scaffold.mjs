/** @file 将本地引擎包和最小项目放入一个新目录。不会覆盖已有目录。 */
import { access, copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { notices, fontPath } from './notices.mjs'
import { starterLock } from './starter-lock.mjs'
import { packTo } from './npm.mjs'

/** @brief 源工程、浏览器导出和发行 ZIP 共用同一份构建脚本清单。 */
export const starterScripts = ['build.mjs', 'modules.mjs', 'output.mjs']

/** @brief 生成项目。可传入已打包的引擎，保证独立工程与对应发行版使用同一份库。 */
export async function scaffold(target, tarball) {
  const root = resolve(target)
  const name =
    basename(root)
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^[-_]+|[-_]+$/g, '')
      .slice(0, 76) || 'my-rpg'
  const pkg = JSON.parse(await readFile('package.json', 'utf8'))
  const { esbuild, typescript } = pkg.devDependencies
  await access('dist/engine/index.js')
  await mkdir(dirname(root), { recursive: true })
  await mkdir(root)
  const vendor = join(root, 'vendor')
  await mkdir(vendor)
  const archive = tarball ?? (await packTo(vendor))
  if (tarball) await copyFile(tarball, join(vendor, basename(tarball)))
  for (const file of ['src', 'tsconfig.json', ...starterScripts, 'README.md'])
    await cp(join('starter', file), join(root, file), { recursive: true })
  const page = join(root, 'src', 'page.html')
  const touch = await readFile('src/player/controls/touch.css', 'utf8')
  await writeFile(
    page,
    (await readFile(page, 'utf8')).replace('/* TOUCH_CSS */', () => touch),
  )
  const file = join(root, 'src', 'project.ts')
  const source = await readFile(file, 'utf8')
  await writeFile(file, source.replace("'ultra-starter'", "'ultra-" + name + "'"))
  await copyFile(fontPath, join(vendor, 'pixel.woff2'))
  await writeFile(join(vendor, 'NOTICES.txt'), await notices())
  await writeFile(join(root, '.gitignore'), 'node_modules/\n*.log\n/dist/\n')
  const config = {
    name: 'game-' + name,
    version: '0.1.0',
    private: true,
    type: 'module',
    engines: pkg.engines,
    scripts: {
      dev: 'node build.mjs --serve',
      check: 'tsc --noEmit',
      validate: 'node build.mjs --validate',
      build: 'npm run check && node build.mjs',
    },
    dependencies: { [pkg.name]: 'file:vendor/' + basename(archive) },
    devDependencies: { esbuild, typescript },
  }
  await writeFile(join(root, 'package.json'), JSON.stringify(config, null, 2) + '\n')
  const lock = await starterLock(config, pkg, archive)
  await writeFile(join(root, 'package-lock.json'), JSON.stringify(lock, null, 2) + '\n')
  return root
}
