/** @file 使用启动当前脚本的 npm，保留含空格的路径且不经过命令解释器。 */
import { execFileSync } from 'node:child_process'
import { chmod, copyFile, lstat, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

/** @brief 在独立工作目录安装、编译或打包。 */
export function npm(args, cwd = process.cwd(), quiet = false) {
  const cli = process.env.npm_execpath
  return execFileSync(cli ? process.execPath : 'npm', cli ? [cli, ...args] : args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', quiet ? 'pipe' : 'inherit', 'inherit'],
    env: { ...process.env, npm_config_fund: 'false', npm_config_audit: 'false' },
  })
}

const modules = ['engine', 'player', 'author', 'kit']

// npm pack 会把原文件的权限写进 tar，进而改变嵌入模板的 integrity。
// 只在私有临时目录规范化副本，不修改检出目录、进程 umask 和最终附件权限。
async function stage(source, target) {
  const stat = await lstat(source)
  if (stat.isDirectory()) {
    await mkdir(target, { recursive: true })
    const names = await readdir(source)
    await Promise.all(names.map((name) => stage(join(source, name), join(target, name))))
  } else if (stat.isFile()) {
    await copyFile(source, target)
    await chmod(target, 0o644)
  } else throw new Error('Invalid package entry: ' + source)
}

/** @brief 将四个编译模块、许可、说明和包清单打成独立 tar 包。 */
export async function packTo(dir) {
  await mkdir(dir, { recursive: true })
  const base = await mkdtemp(join(tmpdir(), 'ultra-package-'))
  try {
    await mkdir(join(base, 'dist'))
    for (const name of ['package.json', 'README.md', 'LICENSE', ...modules.map((k) => 'dist/' + k)])
      await stage(name, join(base, name))
    const [info] = JSON.parse(
      npm(['pack', '--ignore-scripts', '--json', '--pack-destination', resolve(dir)], base, true),
    )
    for (const folder of modules) {
      for (const suffix of ['.d.ts', '.js']) {
        const file = 'dist/' + folder + '/index' + suffix
        if (!info.files.some((f) => f.path === file)) throw Error('Missing ' + file)
      }
    }
    return join(dir, info.filename)
  } finally {
    await rm(base, { recursive: true, force: true })
  }
}
