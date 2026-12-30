/** @file 只清理引擎包自己生成的目录，避免旧模块混入下一次打包。 */
import { modules } from './modules.mjs'
import { lstat, rm } from 'node:fs/promises'

if (
  (
    await lstat('dist').catch((e) => {
      if (e.code !== 'ENOENT') throw e
    })
  )?.isSymbolicLink()
)
  throw Error('dist 不能是符号链接')
for (const name of modules) {
  await rm('dist/' + name, { recursive: true, force: true })
}
