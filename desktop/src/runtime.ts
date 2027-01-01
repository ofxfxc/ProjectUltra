/** @file 取得固定版本的 Electron，核对官方包内清单后才允许打包。保留可在离线环境执行的显式路径。 */
import { fingerprint } from './files.ts'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { downloadArtifact } from '@electron/get'
import {
  FuseV1Options as Option,
  FuseVersion,
  FuseState,
  flipFuses,
  getCurrentFuseWire,
} from '@electron/fuses'
import type { Target } from './settings.ts'

/** @brief --runtime 指定时只在该目录读取官方 ZIP。无论从网络还是磁盘取得，均在隔离的构建目录复核。 */
export async function runtime(target: Target, stage: string, local?: string) {
  const [platform, arch] = target.split('-')
  const module = resolve(import.meta.dirname, '../node_modules/electron')
  const { version } = JSON.parse(await readFile(join(module, 'package.json'), 'utf8')) as {
    version: string
  }
  const checksums = JSON.parse(await readFile(join(module, 'checksums.json'), 'utf8')) as Record<
    string,
    string
  >
  const archive = 'electron-v' + version + '-' + target + '.zip'
  const hash = checksums[archive]
  if (!hash?.match(/^[0-9a-f]{64}$/)) throw Error('当前 Electron 缺少这个目标的文件摘要')
  const file = local
    ? join(local, archive)
    : await downloadArtifact({ version, artifactName: 'electron', platform, arch, checksums })
  const zip = join(stage, 'runtime')
  await mkdir(zip)
  const dest = join(zip, archive)
  await copyFile(file, dest)
  if ((await fingerprint(dest)) !== hash) throw Error('运行时与固定版本不符，请重新获取 ' + archive)
  return { version, archive, hash, zip }
}

/** @brief 强制从 app.asar 启动。关闭 Node 环境变量、调试参数、入口复用和本地文件额外权限。 */
export async function harden(file: string, windows: boolean) {
  const switches = {
    [Option.RunAsNode]: false,
    [Option.EnableNodeOptionsEnvironmentVariable]: false,
    [Option.EnableNodeCliInspectArguments]: false,
    [Option.EnableEmbeddedAsarIntegrityValidation]: windows,
    [Option.OnlyLoadAppFromAsar]: true,
    [Option.GrantFileProtocolExtraPrivileges]: false,
  }
  await flipFuses(file, { version: FuseVersion.V1, ...switches })
  const settings = await getCurrentFuseWire(file)
  for (const [key, enabled] of Object.entries(switches)) {
    const value = settings[Number(key) as Option]
    if (value !== (enabled ? FuseState.ENABLE : FuseState.DISABLE))
      throw Error('运行时开关未按预期生效 ' + Option[Number(key)])
  }
}
