/** @file 从 F3 导出两种作品，检查冷启动、弹窗、失效文件和保存命名空间。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { offline, client, provider, triple, file } from './ship.mjs'

await offline(async ({ page, open, download, boot }) => {
  await open(await readFile('index.html'))
  await page.click('#inspect')
  await page.click('#addons summary')
  const visible = () => page.isVisible('#addon-pack')
  assert.ok(!(await visible()))
  const load = async (files) => {
    await page.setInputFiles('#addon-file', files)
    await page.waitForSelector('#addon-load:enabled')
  }
  await load([file('broken.mjs', 'export default {id:"not-installed",api:17,setup(){}}')])
  await page.waitForSelector('#addon-message[data-error]')
  assert.ok(!(await visible()))

  await load([client, provider, triple])
  await page.waitForSelector('#addon-export:enabled')
  const remove = page.locator('#addon-active button')
  assert.equal(await remove.count(), 5)
  await remove.last().click()
  assert.ok(await page.isDisabled('#addon-export'))
  assert.ok(await page.isVisible('#addon-partial'))
  await remove.last().click()
  await remove.last().click()
  assert.ok(!(await page.isVisible('#addon-partial')))
  assert.equal(await remove.count(), 2)
  assert.ok(await page.isEnabled('#addon-export'))
  const desk = page.locator('#addon-pack')
  for (const width of [1260, 390, 320]) {
    await page.setViewportSize({ width, height: 850 })
    const overflow = await desk.evaluate((box) => box.scrollWidth - box.clientWidth)
    assert.ok(overflow <= 1, 'overflow ' + width + ' ' + overflow)
  }
  await page.setViewportSize({ width: 1260, height: 850 })
  const take = async (value) => {
    await page.selectOption('#addon-edition', value)
    const data = await download('#addon-export')
    assert.ok(data.includes('Source notice.'))
    for (const needle of [
      'not-installed',
      'multi.mjs',
      'id="inspector"',
      'id="ultra-export"',
      'id="addon-load"',
      'ULTRA_FONT_DATA',
      'sourceMappingURL=',
    ])
      assert.ok(!data.includes(needle), needle)
    return data
  }
  const game = await take('game'),
    short = await take('nightline')
  await remove.first().click()
  await remove.first().click()
  assert.ok(!(await visible()))
  const main = await boot(game)
  assert.match(main, /ultra-demo-1/)
  assert.equal(await page.getAttribute('html', 'data-edition'), 'game')
  await page.click('#begin')
  await page.waitForSelector('#title', { state: 'hidden' })
  const night = await boot(short)
  assert.match(night, /ultra-nightline-1/)
  assert.notEqual(night, main)
  assert.equal(await page.getAttribute('html', 'data-scenario'), 'nightline')
  await page.click('#begin')
  await page.waitForSelector('#screen[data-stage="dialogue"]')
  console.log('PASS 从工作台导出主篇和短篇、冷启动、首场景、整组卸载与故障隔离')
})
