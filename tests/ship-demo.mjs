/** @file 用 F3 实际安装、卸载和导出社区插件的组合。产物交给原有夜间回线流程继续测试。 */
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { file, offline } from './ship.mjs'

const inputs = []
for (const name of ['field-notes', 'afterglow', 'intercom']) {
  const path = name + '.mjs'
  inputs.push(file(path, await readFile('addons/' + path)))
}
const { outputFiles } = await build({
  absWorkingDir: resolve('addons/recall'),
  entryPoints: ['src/main.ts'],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
})
inputs.push(file('recall.mjs', outputFiles[0].contents))

await offline(async ({ page, open, download }) => {
  await open(await readFile('index.html'))
  await page.click('#inspect')
  await page.click('#addons summary')
  await page.setInputFiles('#addon-file', inputs)
  await page.waitForSelector('#addon-export:enabled')
  assert.equal(await page.locator('#addon-active code').count(), 4)
  await page.selectOption('#addon-edition', 'nightline')
  if (process.env.PACK_SHOT) await page.locator('#addons').screenshot({ path: process.env.PACK_SHOT })
  const data = await download('#addon-export')
  await mkdir('dist/web', { recursive: true })
  await writeFile('dist/web/nightline-plugins.html', data)
  console.log('已从工作台导出 dist/web/nightline-plugins.html', data.length, 'bytes')
})
