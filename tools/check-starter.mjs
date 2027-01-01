/** @file 使用独立目录和实际 tar 包验收新项目。 */
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { styleFiles } from './modules.mjs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { playStarter } from '../tests/starter.mjs'
import { npm } from './npm.mjs'
import { scaffold } from './scaffold.mjs'

/** @brief 只向回调交付通过编译、断网通关和存档验收的模板。在回调结束后移除临时目录。 */
export async function checkStarter(tarball, onReady) {
  const temp = await mkdtemp(join(tmpdir(), 'ultra-'))
  try {
    const target = await scaffold(join(temp, 'My Game'), tarball)
    await assert.rejects(scaffold(target), { code: 'EEXIST' })
    assert.match(await readFile(join(target, 'src/project.ts'), 'utf8'), /'ultra-my-game'/)
    npm(['ci', '--prefer-offline', '--no-audit', '--no-fund'], target)
    // 从作者工程真正安装的包解析，防止样式只出现在本地 dist。
    const installed = createRequire(join(target, 'package.json'))
    for (const [name, path] of Object.entries(styleFiles)) {
      const source = await readFile(join('src', path), 'utf8')
      assert.equal(await readFile(installed.resolve(name), 'utf8'), source)
      assert.ok((await readFile(join(target, 'src/page.html'), 'utf8')).includes(source))
    }
    npm(['run', 'build'], target)
    await playStarter(join(target, 'index.html'))
    npm(
      ['run', 'build', '--', '--outdir=dist/web', '--minify=safe', '--inline=auto', '--report'],
      target,
    )
    const packed = join(target, 'dist/web/index.html')
    const report = JSON.parse(await readFile(packed + '.report.json', 'utf8'))
    assert.equal(report.inline, 'gzip')
    assert.ok(Object.keys(report.included).some((k) => k.endsWith('src/main.ts')))
    await playStarter(packed)
    if (onReady) await onReady(target)
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
