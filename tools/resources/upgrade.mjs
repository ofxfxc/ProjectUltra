/** @file 只在临时模板已经验收后，按素材包 README 中的接入步骤改造临时副本。 */
import { readFile, writeFile, cp } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { npm } from '../npm.mjs'
import { playStarter } from '../../tests/starter.mjs'

/** @brief 验证真正的模板可以同时读取内联图集、JSON 和 WAV。不会修改已封装的 ZIP。 */
export async function tryResources(project, assets) {
  const file = join(project, 'src', 'main.ts')
  const main = await readFile(file, 'utf8')
  const prefix = 'createTheme({ drawMap })'
  assert.ok(main.includes(prefix))
  await cp(assets, join(project, 'src', 'assets'), { recursive: true, errorOnExist: true, force: false })
  await writeFile(
    file,
    "import { moth } from './assets/moth.ts'\n" +
      main.replace(prefix, 'createTheme({ drawMap, drawEnemy: moth })'),
  )
  npm(['run', 'build'], project)
  await playStarter(join(project, 'index.html'), undefined, true)
}
