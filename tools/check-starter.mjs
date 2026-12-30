/** @file 使用独立目录和实际 tar 包验收新项目。 */
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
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
    npm(['install', '--package-lock', '--prefer-offline', '--no-audit', '--no-fund'], target)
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
