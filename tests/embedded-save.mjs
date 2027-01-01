/** @file 商店试玩家页在第三方框架内，只有脚本许可。用纯文本收发存档，不给框架存储或下载权限。 */
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'

/** @brief 同一网页包在不同来源中恢复同一段进度。只用游戏公开的键盘、表单和状态标记。 */
export async function embeddedSave(browser, html, doc) {
  const host = 'https://store.invalid/'
  const url = 'https://game.invalid/play?lang=zh-CN'
  const embed = `<!doctype html><html><body style="margin:0"><iframe name="demo" title="Demo"
      style="width:100%;height:100dvh;display:block;border:none" sandbox="allow-scripts"
      src="${url}"></iframe></body></html>`
  const c = await browser.newContext({ viewport: { width: 320, height: 540 }, acceptDownloads: false })
  const page = await c.newPage()
  page.setDefaultTimeout(15_000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('download', () => errors.push('Unexpected download'))
  await c.route('**/*', (route) => {
    const target = route.request().url()
    if (target !== host && target !== url) {
      errors.push(target.slice(0, 64))
      return route.abort()
    }
    return route.fulfill({
      body: target === host ? embed : html,
      contentType: 'text/html;charset=utf-8',
    })
  })
  const json = doc.toString('utf8')
  const save = JSON.parse(json)
  try {
    await page.goto(host)
    const f = page.frame('demo')
    const keys = async (...seq) => {
      for (const k of seq) {
        await page.keyboard.press(k)
        await f.evaluate(nextInputStep)
      }
    }
    const area = f.locator('#carry-save')
    const value = () => area.inputValue()
    const fits = async () =>
      assert.ok(await f.locator('#files').evaluate((el) => el.scrollWidth === el.clientWidth))
    await f.waitForSelector('main[data-focus="new"]')
    assert.equal(
      await f.evaluate(() => {
        try {
          return localStorage.length
        } catch (error) {
          return error.name
        }
      }),
      'SecurityError',
    )
    await f.locator('header').click({ position: { x: 4, y: 4 } })
    await keys('ArrowDown', 'z', 'ArrowUp', 'z')
    await f.click('#use-text')
    assert.equal(await value(), '')
    assert.ok(await f.isDisabled('#check-text'))
    await area.fill(JSON.stringify({ ...save, project: 'wrong' }))
    await f.click('#check-text')
    assert.match(await f.textContent('#file-status'), /其他作品/)
    await area.fill(json)
    await f.click('#check-text')
    await f.waitForSelector('#file-card')
    await fits()
    assert.ok(await f.locator('#keep-game').evaluate((e) => document.activeElement === e))
    // 已显示的摘要只能确认这一份。编辑、清空、取消、切回文件都须销毁临时确认。
    await area.fill('no longer the same')
    assert.ok(await f.isHidden('#file-card'))
    await f.click('#check-text')
    assert.match(await f.textContent('#file-status'), /损坏/)
    for (const reset of ['#clear-text', '#keep-game', '#use-file']) {
      await area.fill(json)
      await f.click('#check-text')
      await f.click(reset)
      assert.equal(await value(), '')
      assert.ok(await f.isHidden('#file-card'))
      assert.ok(await f.isVisible('main[data-cover]'))
    }
    await f.click('#use-text')
    await area.fill(json)
    await f.click('#check-text')
    await f.click('#load-file')
    await f.waitForSelector('main:not([data-cover]) canvas[data-stage=map]')
    await f.waitForFunction(() => document.querySelector('#carry-save').value === '')
    assert.equal(await f.getAttribute('canvas', 'data-room'), save.world.room)
    await f.click('[data-store=load]')
    await f.waitForSelector('main[data-focus="file/0"]')
    await keys('ArrowUp', 'z')
    await f.click('#use-text')
    await f.click('[data-backup=current]')
    await fits()
    const selected = () =>
      area.evaluate(
        (e) =>
          e.readOnly &&
          e.value.length &&
          document.activeElement === e &&
          e.selectionStart === 0 &&
          e.selectionEnd === e.value.length,
      )
    assert.ok(await selected())
    await f.click('#select-text')
    assert.ok(await selected())
    const again = JSON.parse(await value())
    for (const key of ['project', 'hp', 'items', 'campaign']) assert.deepEqual(again[key], save[key])
    assert.deepEqual(again.world.flags, save.world.flags)
    await f.click('#files [data-dismiss]')
    await f.waitForSelector('#files', { state: 'hidden' })
    await f.waitForFunction(() => document.querySelector('#carry-save').value === '')
    await f.click('#about')
    await f.click('#credits [data-dismiss]')
    await f.waitForSelector('#credits', { state: 'hidden' })
    await f.evaluate(nextInputStep)
    await keys('x')
    await f.waitForSelector('main:not([data-cover]) canvas[data-stage=map]')
    assert.deepEqual(errors, [])
    console.log('PASS 跨站嵌入、无存储与下载许可、存档文本、编辑作废、确认与重新备份')
  } finally {
    await c.close()
  }
}
