/** @file 只用创作页公开的导出路径打包成品，保证读者可以在创作页还原并修改。 */
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eighthBell } from '../../src/maker/examples/bell.ts'
import { gameArchive, gamePage, importFile } from '../../src/maker/files.ts'

/** @brief 正式样例在各语言、下载页与离线套件间共享稳定的存档编号。 */
export async function packBell(stage, name, kit) {
  const story = eighthBell('zh-CN', 'pier-0800000000000008')
  const page = gamePage(story, kit)
  assert.deepEqual(importFile(page), story)
  const path = join(stage, name + '-EighthBell')
  await writeFile(path + '.html', page)
  await writeFile(path + '.zip', gameArchive(story, kit))
}
