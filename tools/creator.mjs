/** @file 将同一提交的游戏、工具、模板与手册打成可离线解压的目录。 */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { assemble, pack } from './creator/archive.mjs'
import { readKit, audit } from './creator/verify.mjs'
import { checkReader } from './creator/browser.mjs'

/** @brief 所有检查都在待上传 ZIP 上进行，任一步失败就不交付该套件。 */
export async function packCreator(stage, version, commit) {
  const { files, info } = await assemble(stage, version, commit)
  const archive = pack(files, version)
  files.clear()
  const copy = readKit(archive, version)
  const verified = audit(copy, info.records)
  await checkReader(copy)
  await writeFile(join(stage, `ProjectUltra-v${version}-CreatorKit.zip`), archive)
  console.log(
    'PASS 创作套件 ·',
    copy.size,
    '文件 /',
    verified.pages,
    '页 /',
    verified.links,
    '处跳转 /',
    info.api,
    '个接口 /',
    info.events,
    '个事件',
  )
}
