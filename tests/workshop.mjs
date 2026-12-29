/** @file 测试真实打包后的调试版，不通过全局变量读取私有实例。 */
import assert from 'node:assert/strict'

export async function testWorkshop(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 780 } })
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => requests.push(r.url()))
  await page.goto(url)
  await page.context().setOffline(true)
  const state = (s) => page.waitForSelector('#screen[data-state^="' + s + '"]')
  const inRoom = (s) => page.waitForSelector('#screen[data-state$="/' + s + '"]')
  await page.waitForSelector('#inspector')
  await state('battle/command')
  await page.selectOption('#tools-encounter', 'maestro')
  await page.selectOption('#tools-wave', '9')
  await page.click('#tools-play')
  await state('practice/practice/false/true/9/')
  await page.click('#tools-pause')
  await state('practice/practice/true')
  await page.waitForFunction(
    () => document.querySelector('[data-metric="scene"]')?.textContent === 'dash',
  )
  const count = async () => Number((await page.textContent('[data-metric=fps]')).split(' · ')[1])
  await page.waitForTimeout(350)
  const from = await count()
  await page.keyboard.press('n')
  await page.keyboard.press('n')
  await page.click('#tools-step')
  await page.waitForFunction(
    (n) => Number(document.querySelector('[data-metric=fps]').textContent.split(' · ')[1]) >= n,
    from + 3,
  )
  assert.equal(await count(), from + 3)
  await page.uncheck('#tools-hit')
  await page.selectOption('#tools-rate', '0.5')
  await page.click('[data-mode=world]')
  await state('world/map')
  await page.keyboard.press('z')
  await state('world/dialogue')
  await page.selectOption('#tools-room', 'station')
  await page.click('#tools-jump')
  await inRoom('station')
  assert.ok(await page.isDisabled('#save'))
  await page.keyboard.press('1')
  assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-demo-1')), null)
  await page.click('#inspector summary')
  await page.fill('#tools-flag', 'progress.test')
  await page.click('#tools-set')
  await page.locator('#tools-state').filter({ hasText: 'progress.test' }).waitFor()
  await page.click('#tools-restore')
  await state('world/dialogue')
  assert.ok(await page.isEnabled('#save'))
  await page.waitForFunction(
    () => !document.querySelector('#tools-state').textContent.includes('progress.test'),
  )
  await page.keyboard.press('F3')
  assert.ok(await page.isHidden('#inspector'))
  await page.keyboard.press('x')
  await page.waitForTimeout(180)
  await page.keyboard.press('z')
  await state('world/command')
  await page.keyboard.press('F3')
  await page.selectOption('#tools-room', 'coach')
  await page.click('#tools-jump')
  await inRoom('coach')
  await page.click('#tools-close')
  await state('world/command')
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url])
  await page.close()
  console.log('PASS 离线调试、逐帧、清除试跑标记、保护存档、恢复原对话和战斗')
}
