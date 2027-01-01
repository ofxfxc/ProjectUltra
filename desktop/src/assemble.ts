/** @file 构建独立的离线桌面目录。临时区只收录指定的发布文件，不复制作者的开发工作区。 */
import { packager } from '@electron/packager'
import { build } from 'esbuild'
import { extractFile, listPackage, uncache } from '@electron/asar'
import { chmod, copyFile, access, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { identity, label, target, type Identity } from './settings.ts'
import { digest, load } from './source.ts'
import { checkBinary } from './binary.ts'
import { instructions } from './help.ts'
import { readIcon } from './icon.ts'
import { fingerprint, inventory } from './files.ts'
import { runtime, harden } from './runtime.ts'

export interface DesktopOptions {
  html?: string
  web?: string
  id: string
  version: string
  target: string
  name?: string
  publisher?: string
  notice?: string
  executable?: string
  runtime?: string
  icon?: string
  out: string
}

/** @brief 固定相对路径基准。独立工具、仓库命令和长驻构建进程都生成相同的宿主注释。 */
export async function bundleHost() {
  const { outputFiles } = await build({
    absWorkingDir: resolve(import.meta.dirname, '..'),
    entryPoints: ['host/main.ts'],
    platform: 'node',
    format: 'cjs',
    external: ['electron'],
    target: 'node22',
    bundle: true,
    legalComments: 'inline',
    write: false,
  })
  return outputFiles[0].contents
}

/** @brief 主进程与渲染器隔离。脚本摘要保存在独立清单，标题不参与任何代码拼接。 */
async function application(
  dir: string,
  game: Identity,
  source: Awaited<ReturnType<typeof load>>,
  icon?: Buffer,
) {
  await mkdir(dir)
  const manifest = { ...game, sha256: source.info.sha256, scripts: source.info.scripts, icon: !!icon }
  const files = new Map(source.files)
  files.set('game.json', Buffer.from(JSON.stringify(manifest)))
  files.set('main.cjs', await bundleHost())
  files.set(
    'package.json',
    Buffer.from(
      JSON.stringify({
        name: game.executable.toLowerCase(),
        version: game.version,
        main: 'main.cjs',
        private: true,
      }),
    ),
  )
  if (icon) files.set('game.png', icon)
  for (const [name, raw] of files) await writeFile(join(dir, name), raw, { flag: 'wx' })
  return files
}

function checkContents(archive: string, files: Map<string, Uint8Array>) {
  try {
    const names = listPackage(archive, { isPack: false }).map((file) => file.replace(/^[/\\]/, ''))
    if (names.length !== files.size || names.some((name) => !files.has(name)))
      throw Error('应用归档中存在未声明的文件')
    for (const [name, raw] of files) {
      const actual = extractFile(archive, name)
      if (name === 'package.json') {
        const pkg = JSON.parse(actual.toString())
        if (pkg.main !== 'main.cjs' || pkg.version !== JSON.parse(Buffer.from(raw).toString()).version)
          throw Error('应用入口不一致')
      } else if (digest(actual) !== digest(raw)) throw Error('归档内的文件与源文件不符 ' + name)
    }
  } finally {
    uncache(archive)
  }
}

/** @brief 输出文件夹中的 Game 可独立拷贝。应用 ID 和游戏存档编号均须在更新中保持稳定。 */
export async function assemble(opts: DesktopOptions) {
  const tag = target(opts.target)
  const platform = tag.startsWith('win32-') ? 'win32' : 'linux'
  const arch = tag.endsWith('-x64') ? 'x64' : 'arm64'
  const windows = platform === 'win32'
  if (windows && !opts.publisher)
    throw Error('为 Windows 导出时，请用 --publisher= 填写你有权使用的发布者名称')
  const publisher = opts.publisher !== undefined ? label(opts.publisher, '发布者') : undefined
  const notice = label(opts.notice ?? 'See game credits and included license files.', '版权说明')
  const source = await load(opts.html, opts.web)
  const game = identity({
    id: opts.id,
    name: opts.name ?? source.info.title,
    executable: opts.executable ?? opts.id.split('.').at(-1)!,
    version: opts.version,
  })
  const icon = opts.icon ? await readIcon(opts.icon) : undefined
  const out = resolve(opts.out)
  await mkdir(out, { recursive: true })
  const temp = await mkdtemp(join(out, '.stage-'))
  try {
    const engine = await runtime(tag, temp, opts.runtime)
    const dir = join(temp, 'app')
    const files = await application(dir, game, source, icon?.png)
    const ico = icon && windows ? join(temp, 'game.ico') : undefined
    if (icon && ico) await writeFile(ico, icon.ico)
    const result = await packager({
      dir,
      out: join(temp, 'build'),
      platform,
      arch,
      asar: true,
      prune: false,
      name: game.executable,
      appVersion: game.version,
      appCopyright: notice,
      executableName: game.executable,
      appBundleId: game.id,
      electronVersion: engine.version,
      electronZipDir: engine.zip,
      icon: ico,
      win32metadata: { CompanyName: publisher, FileDescription: game.name, ProductName: game.name },
    })
    if (result.length !== 1) throw Error('打包没有得到唯一应用')
    const root = result[0],
      exe = game.executable + (windows ? '.exe' : '')
    const binary = join(root, exe)
    const archive = join(root, 'resources', 'app.asar')
    checkContents(archive, files)
    await harden(binary, windows)
    await checkBinary(binary, archive, tag, { game, publisher, notice, icon: icon?.png })
    for (const file of ['LICENSE', 'LICENSES.chromium.html']) await access(join(root, file))
    await copyFile(resolve(import.meta.dirname, '../LICENSE'), join(root, 'ProjectUltra-LICENSE.txt'))
    for (const [name, bytes] of source.files)
      if (name.endsWith('.txt')) await writeFile(join(root, name), bytes, { flag: 'wx' })
    const info = {
      format: 'project-ultra.desktop/1',
      ...game,
      target: tag,
      publisher: publisher ?? null,
      notice,
      entry: 'Game/' + exe,
      player: source.info.sha256,
      source: source.source,
      electron: { version: engine.version, zip: engine.archive, sha256: engine.hash },
      archive: await fingerprint(archive),
      icon: icon ? digest(icon.png) : null,
      signed: false,
    }
    const ready = join(temp, 'result')
    await mkdir(ready)
    await rename(root, join(ready, 'Game'))
    await writeFile(join(ready, 'Play.txt'), instructions(game, exe, source.files.has('CREDITS.txt')))
    await writeFile(join(ready, 'build.json'), JSON.stringify(info, null, 2) + '\n')
    await writeFile(join(ready, 'SHA256SUMS'), await inventory(ready, true))
    await chmod(join(ready, 'SHA256SUMS'), 0o644)
    const dest = await mkdtemp(join(out, [game.executable, game.version, tag, ''].join('-')))
    await rename(ready, join(dest, 'package'))
    return { folder: join(dest, 'package'), info }
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
