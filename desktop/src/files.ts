/** @file 桌面包校验不执行任何归档代码，也不从清单提供的路径读取文件。 */
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { chmod, lstat, readFile, readdir, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

/** @brief 以流式读取核对二进制，避免将整个运行时读入 Node 的堆。 */
export async function fingerprint(file: string) {
  const hash = createHash('sha256')
  for await (const part of createReadStream(file)) hash.update(part)
  return hash.digest('hex')
}

/** @brief 仅在构建目录中整理读写权限。核验时以目录实际文件为准，拒绝符号链接与额外文件。 */
export async function inventory(dir: string, building = false) {
  const rows: string[] = []
  if (!(await lstat(dir)).isDirectory()) throw Error('请选择真实的 package 目录')
  if (building) await chmod(dir, 0o755)
  for (const file of await readdir(dir, { recursive: true, withFileTypes: true })) {
    const path = join(file.parentPath, file.name)
    if (file.isDirectory()) {
      if (building) await chmod(path, 0o755)
      continue
    }
    const name = relative(dir, path).split(sep).join('/')
    if (!file.isFile() || /[\r\n\\]/.test(name)) throw Error('桌面目录出现异常文件 ' + name)
    if (name === 'SHA256SUMS' && !building) continue
    if (building) {
      const executable = ((await stat(path)).mode & 0o111) !== 0
      await chmod(path, executable ? 0o755 : 0o644)
    }
    rows.push((await fingerprint(path)) + '  ' + name)
  }
  return rows.sort().join('\n') + '\n'
}

/** @brief 对照可信来源单独提供的清单摘要，可检测连同清单一起替换的文件。未指定时只检查本地一致性。 */
export async function verifyFolder(dir: string, pin?: string) {
  const path = join(dir, 'SHA256SUMS')
  const manifest = await lstat(path)
  if (!manifest.isFile() || manifest.size < 66 || manifest.size > 4 * 1024 * 1024)
    throw Error('缺少有效的 SHA256SUMS')
  const contents = await readFile(path)
  const sha256 = createHash('sha256').update(contents).digest('hex')
  if (pin !== undefined && pin !== sha256) throw Error('清单与指定的 SHA-256 不符')
  const expected = contents.toString('utf8')
  const actual = await inventory(dir)
  if (expected !== actual) {
    const seen = new Set(actual.trimEnd().split('\n'))
    const wanted = new Set(expected.trimEnd().split('\n'))
    const missing = [...wanted].find((s) => !seen.has(s))
    const extra = [...seen].find((s) => !wanted.has(s))
    const first = (missing ?? extra)?.slice(66, 230) ?? 'SHA256SUMS'
    throw Error('文件缺失、新增或已变化 ' + first)
  }
  return { sha256, count: actual.split('\n').length - 1 }
}
