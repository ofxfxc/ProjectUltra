/** @file 对最终生成的桌面二进制做只读检查。与目标系统实机试玩分开。 */
import { open, readFile } from 'node:fs/promises'
import { getRawHeader } from '@electron/asar'
import { digest } from './source.ts'
import type { Identity, Target } from './settings.ts'

/** @brief Linux 运行时为小端 64 位 ELF。检查架构与目标名称一致。 */
export function elf(bytes: Buffer, arm: boolean) {
  if (
    bytes.length < 20 ||
    bytes.subarray(0, 6).toString('hex') !== '7f454c460201' ||
    bytes.readUInt16LE(18) !== (arm ? 183 : 62)
  )
    throw Error('Linux 可执行文件架构不符')
}

interface BinaryMetadata {
  game: Identity
  publisher?: string
  notice: string
  icon?: Buffer
}
/** @brief 校验 Windows 的资源表、程序图标、标题、版本、责任主体和内置的 ASAR 整体性标记。 */
export async function checkBinary(path: string, archive: string, tag: Target, meta: BinaryMetadata) {
  const arm = tag.endsWith('-arm64')
  if (tag.startsWith('linux-')) {
    const exe = await open(path, 'r')
    try {
      const bytes = Buffer.alloc(20)
      await exe.read(bytes)
      elf(bytes, arm)
    } finally {
      await exe.close()
    }
    return
  }
  const { NtExecutable, NtExecutableResource, Resource } = await import('resedit')
  const exe = NtExecutable.from(await readFile(path))
  if (exe.newHeader.fileHeader.machine !== (arm ? 0xaa64 : 0x8664))
    throw Error('Windows 可执行文件架构不符')
  const { entries } = NtExecutableResource.from(exe)
  const info = Resource.VersionInfo.fromEntries(entries)
  const locales = info[0]?.getAllLanguagesForStringValues()
  if (info.length !== 1 || locales?.length !== 1) throw Error('Windows 版本信息缺失或重复')
  const data = info[0].getStringValues(locales[0])
  const { game, publisher, notice, icon } = meta
  const expected = {
    CompanyName: publisher,
    ProductName: game.name,
    FileDescription: game.name,
    ProductVersion: game.version,
    FileVersion: game.version,
    OriginalFilename: game.executable + '.exe',
    LegalCopyright: notice,
  }
  for (const [key, value] of Object.entries(expected))
    if (data[key] !== value) throw Error('Windows 属性不一致 ' + key)
  if (icon && !entries.some((e) => e.type === 3 && Buffer.from(e.bin).equals(icon)))
    throw Error('Windows 图标不符')
  const hashes = entries.filter((e) => e.type === 'INTEGRITY' && e.id === 'ELECTRONASAR')
  if (hashes.length !== 1) throw Error('Windows 程序缺少唯一的 ASAR 校验信息')
  const records = JSON.parse(Buffer.from(hashes[0].bin).toString('utf8'))
  if (
    !Array.isArray(records) ||
    records.length !== 1 ||
    records[0]?.file !== 'resources\\app.asar' ||
    records[0]?.alg !== 'SHA256' ||
    records[0]?.value !== digest(getRawHeader(archive).headerString)
  )
    throw Error('Windows ASAR 校验信息不符')
}
