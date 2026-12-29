/** @file 独立 HTML 的真实浏览器验收。除首次载入外，拒绝所有网络请求。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { openChrome } from '../tools/chrome.mjs'

/** @brief 通过完整的创建工程、安装、打包和游玩流程后才发行模板。 */
export async function playStarter(file, capture) {
  const html = await readFile(file, 'utf8')
  assert.ok(
    html.includes('data:font/woff2;base64,') &&
      html.includes('MIT License') &&
      html.includes('SIL OPEN FONT LICENSE'),
  )
  const browser = await openChrome()
  try {
    const page = await browser.newPage({ viewport: { width: 990, height: 710 } })
    page.setDefaultTimeout(18000)
    const errors = [],
      traffic = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => {
      const url = r.request().url()
      traffic.push(url)
      return url === 'https://starter.invalid/'
        ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
        : r.abort()
    })
    await page.goto('https://starter.invalid/')
    await page.context().setOffline(true)
    const stage = (name) => page.waitForSelector('canvas[data-state="' + name + '"]')
    const key = async (...keys) => {
      for (const code of keys) {
        await page.keyboard.press(code)
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
        )
      }
    }
    const shot = async (id) => {
      if (capture) await page.screenshot({ path: capture + '-' + id + '.png' })
    }
    await stage('map')
    await page.evaluate(() => document.fonts.ready)
    await shot('opening')
    await page.selectOption('select', 'en')
    assert.equal(await page.title(), 'Last Light at the Pier')
    await page.locator('[data-store="save"]').click()
    await key('z')
    await stage('dialogue')
    await key('x')
    await shot('talk')
    await key('z')
    await stage('command')
    await page.selectOption('select', 'ja')
    await key('ArrowRight', 'z', 'z', 'z', 'ArrowLeft', 'z')
    await stage('log')
    await key('z')
    await stage('wave')
    await page.waitForTimeout(1200)
    await shot('wave')
    await stage('command')
    await key('ArrowRight', 'z', 'z', 'ArrowDown', 'z', 'ArrowLeft', 'ArrowLeft', 'z', 'z')
    await stage('log')
    await key('z')
    await stage('won')
    await key('z')
    await stage('dialogue')
    await page.selectOption('select', 'zh-CN')
    await page.locator('[data-store="save"]').click()
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem(localStorage.key(0))))
    assert.ok(save.world.flags.includes('safe') && save.world.flags.includes('done'))
    await key('x', 'z')
    await stage('map')
    await page.locator('[data-store="load"]').click()
    await stage('dialogue')
    assert.deepEqual(traffic, ['https://starter.invalid/'])
    assert.deepEqual(errors, [])
    console.log('PASS 独立 tgz 的离线游玩、三语切换、两人行动、饶恕、存读档')
  } finally {
    await browser.close()
  }
}
