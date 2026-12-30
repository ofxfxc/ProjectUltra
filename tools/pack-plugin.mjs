/** @file 用指定发行包编译第三方插件，并对实际将要分发的 ZIP 做一次完整的独立重建。 */
import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strToU8, unzipSync, zipSync } from 'fflate'
import { npm, packTo } from './npm.mjs'

async function materialize(folder, entries) {
  for (const [path, bytes] of Object.entries(entries)) {
    if (
      !/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/i.test(path) ||
      path.split('/').some((p) => p === '..' || p === '.')
    )
      throw new Error('插件文件名无效 ' + path)
    const dest = join(folder, path)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, bytes, { flag: 'wx' })
  }
}

/** @brief 从外部工程验证声明、测试与单文件构建。只有通过验证的内容会写到输出目录。 */
export async function packPlugin(output, tarball) {
  const temporary = await mkdtemp(join(tmpdir(), 'ultra-plugin-'))
  try {
    const pkg = JSON.parse(await readFile('package.json', 'utf8'))
    const { esbuild, typescript } = pkg.devDependencies
    const sdk = tarball ?? (await packTo(temporary))
    const local = 'vendor/' + basename(sdk)
    const config = {
      name: 'ultra-recall',
      type: 'module',
      version: '1.0.0',
      private: true,
      license: pkg.license,
      engines: pkg.engines,
      scripts: {
        check: 'tsc --noEmit',
        build: 'npm run check && node build.mjs',
        test: 'npm run build && node --test recall.test.mjs',
      },
      devDependencies: { [pkg.name]: 'file:' + local, typescript, esbuild },
    }
    const entries = {
      [local]: await readFile(sdk),
      LICENSE: await readFile('LICENSE'),
      '.gitignore': strToU8('node_modules/\ndist/\n*.log\n'),
      'package.json': strToU8(JSON.stringify(config, null, 2) + '\n'),
    }
    for (const path of [
      'README.md',
      'tsconfig.json',
      'src/main.ts',
      'src/recall.ts',
      'recall.test.mjs',
      'build.mjs',
    ])
      entries[path] = await readFile(join('addons/recall', path))
    const fixture = join(temporary, 'Build Plugin')
    await materialize(fixture, entries)
    npm(['install', '--package-lock', '--prefer-offline'], fixture)
    npm(['run', 'build'], fixture)
    const module = 'dist/recall.mjs'
    for (const path of [module, 'package-lock.json']) entries[path] = await readFile(join(fixture, path))
    const archive = zipSync(entries, { level: 6, mtime: new Date(2000, 0, 1) })
    const copy = join(temporary, 'Rebuild Plugin')
    await materialize(copy, unzipSync(archive))
    npm(['ci', '--prefer-offline'], copy)
    npm(['test'], copy)
    assert.deepEqual(await readFile(join(copy, module)), entries[module], '重建模块与 ZIP 中的成品不同')
    await mkdir(output, { recursive: true })
    const stem = join(output, 'ProjectUltra-v' + pkg.version)
    await writeFile(stem + '-recall.mjs', entries[module])
    await writeFile(stem + '-plugin-starter.zip', archive)
    console.log(
      'PASS 独立插件的类型检查、打包、解压、重新安装与行为测试 · ' + stem + '-plugin-starter.zip',
    )
  } finally {
    await rm(temporary, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await packPlugin(resolve('dist/plugins'))
