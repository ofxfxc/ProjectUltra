/** @file 不安装 npm 依赖即可检查拷贝后的整个桌面目录。 */
import { resolve } from 'node:path'
import { verifyFolder } from './src/files.ts'
try {
  const [folder, sha256, ...extra] = process.argv.slice(2)
  if (!folder || extra.length) throw Error('node desktop/verify.ts <package 目录> [可信清单的 SHA-256]')
  const result = await verifyFolder(resolve(folder), sha256)
  console.log('PASS ' + result.count + ' files · SHA256SUMS ' + result.sha256)
  if (!sha256) console.log('本次只核对本地一致性。请在运行前确认来源和发布者。')
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
