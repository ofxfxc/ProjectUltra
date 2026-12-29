/** @file 使用启动当前脚本的 npm，保留含空格的路径且不经过命令解释器。 */
import { execFileSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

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

/** @brief 将刚编译的库打成独立 tar 包，供模板和 GitHub Release 使用。 */
export async function packTo(dir) {
  await mkdir(dir, { recursive: true })
  const [info] = JSON.parse(
    npm(['pack', '--ignore-scripts', '--json', '--pack-destination', dir], process.cwd(), true),
  )
  for (const folder of ['engine', 'player', 'author', 'kit']) {
    if (!info.files.some((f) => f.path === 'dist/' + folder + '/index.d.ts'))
      throw Error('Missing declarations in ' + folder)
  }
  return join(dir, info.filename)
}
