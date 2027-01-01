/** @file 直接测量打包单页。包含队伍、敌人、触控、HUD、文本与用户手势后的音频调度。 */
import { launch } from './bench-frame.mjs'
import { args } from './bench-output.mjs'
import assert from 'node:assert/strict'
import { openChrome } from './chrome.mjs'

const browser = await openChrome()
try {
  const { page, press, sample, report } = await launch(browser, args[0] ?? 'index.html')
  await page.waitForSelector('[data-state^="battle/command"]')
  await page.click('[data-mode=battle]')
  await sample('warden')
  await page.selectOption('#trial', 'maestro')
  await sample('maestro')
  await page.selectOption('#trial', 'relay')
  await sample('relay duo')
  await press('z')
  await page.waitForSelector('[data-state^="battle/target"]')
  await sample('relay targets')
  await press('x')
  await page.waitForSelector('[data-state^="battle/command"]')
  // 在正片里由三人连续防御触发协同波次。测量时保留演员、弹体、音效和完整 HUD。
  for (let i = 0; i < 3; i++) {
    await press('ArrowLeft')
    await press('z')
  }
  for (let i = 0; i < 14 && !(await page.locator('[data-state^="battle/wave"]').count()); i++)
    await press('z')
  await page.waitForSelector('[data-state^="battle/wave"]', { timeout: 3000 })
  await sample('relay wave')
  assert.equal(await page.locator('[data-state^="battle/wave"]').count(), 1)
  await page.selectOption('#trial', 'maestro')
  await page.click('[data-mode=practice]')
  await sample('practice')
  await page.click('[data-mode=world]')
  await sample('pier')
  await page.keyboard.press('z')
  await page.waitForSelector('[data-state^="world/dialogue"]')
  await page.keyboard.press('x')
  await sample('dialogue')
  await page.keyboard.press('F3')
  await page.selectOption('#tools-room', 'station')
  await page.click('#tools-jump')
  await page.waitForSelector('[data-state$="/station"]')
  await sample('station + debug')
  await page.selectOption('#tools-room', 'relay')
  await page.click('#tools-jump')
  await page.waitForSelector('[data-state$="/relay"]')
  await page.keyboard.press('x')
  await page.waitForSelector('[data-state^="world/dialogue"]')
  await sample('relay + debug')
  report()
} finally {
  await browser.close()
}
