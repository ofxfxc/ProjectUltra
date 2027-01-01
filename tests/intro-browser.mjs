/** @file 断网阅读三语介绍、启动两个子页、逐字节核对独立下载。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { preview } from '../tools/intro.mjs'

/** @brief 导览首屏入口在手机横竖屏内可见，三组图片与文本同步切换。 */
async function visit(page) {
  for (const lang of ['zh-CN', 'ja', 'en']) {
    await page.locator('[data-lang="' + lang + '"]').click()
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [1280, 800],
    ]) {
      await page.setViewportSize({ width, height })
      const ok = await page.evaluate(() => {
        window.scrollTo(0, 0)
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          Array.from(document.querySelectorAll('[data-open]')).every((node) => {
            const r = node.getBoundingClientRect()
            return (
              r.height >= 40 &&
              r.top >= 0 &&
              r.bottom <= innerHeight &&
              r.width > 0 &&
              r.left >= 0 &&
              r.right <= innerWidth
            )
          })
        )
      })
      assert.ok(ok, lang + ' ' + width + '×' + height)
    }
    for (const name of ['bridge', 'battle', 'thread']) {
      const tab = page.locator('[data-tab="' + name + '"]')
      await tab.click()
      assert.equal(await tab.getAttribute('aria-pressed'), 'true')
      const id = lang + '-' + name
      assert.ok(
        await page.locator('figure img').evaluate(async (img, id) => {
          await img.decode()
          return (
            img.naturalWidth === 768 &&
            img.naturalHeight === 432 &&
            !!img.alt &&
            img.src === 'data:image/png;base64,' + document.getElementById(id).textContent
          )
        }, id),
        id,
      )
    }
  }
}

/** @brief 只用导览里保存的文件。编辑器的布局偏好不覆盖成品的十字键。 */
export async function checkIntro(browser, maker) {
  const { version, game, html } = await preview(maker)
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  })
  const errors = []
  const url = 'https://overview.invalid/'
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    const target = new URL(route.request().url())
    if (target.origin + target.pathname === url)
      return route.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
    errors.push(route.request().url().slice(0, 100))
    return route.abort()
  })
  try {
    await page.context().setOffline(true)
    for (const [search, language] of [
      ['?lang=ja', 'ja'],
      ['?lang=constructor', 'zh-CN'],
      ['', 'zh-CN'],
    ]) {
      await page.goto(url + search)
      assert.equal(await page.locator('html').getAttribute('lang'), language)
      assert.equal(
        await page.locator('[data-lang][aria-pressed=true]').getAttribute('data-lang'),
        language,
      )
    }
    await visit(page)
    await page.setViewportSize({ width: 844, height: 390 })
    for (const [id, file, original] of [
      ['maker', 'maker', maker],
      ['game', 'AStitchShort', game],
    ]) {
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.click('[data-download="' + id + '"]'),
      ])
      assert.equal(dl.suggestedFilename(), 'ProjectUltra-v' + version + '-' + file + '.html')
      assert.ok((await readFile(await dl.path())).equals(Buffer.from(original)), file)
      await page.click('[data-open="' + id + '"]')
      const child = page.frameLocator('dialog iframe')
      if (id === 'maker') {
        await child.locator('#play').waitFor()
        assert.equal(await child.locator('#lang').inputValue(), 'en')
        await child.locator('#play').click()
        await child.locator('#touch select').selectOption('joystick')
        await child.locator('[data-move-pad][data-layout=joystick]').waitFor()
        await child.locator('#stop').click()
      } else {
        await child.locator('html[lang=en] main[data-focus=new]').waitFor()
        await child.locator('[data-move-pad][data-layout=dpad]').waitFor()
        await page.keyboard.press('ArrowDown')
        await child.locator('main[data-focus=continue]').waitFor()
        await child.locator('[data-key=up]').tap()
        await child.locator('main[data-focus=new]').waitFor()
        await child.locator('[data-key=ok]').tap()
        await child.locator('canvas[data-stage=dialogue]').waitFor()
      }
      await page.click('#back')
      await page.locator('iframe').waitFor({ state: 'detached' })
    }
    assert.deepEqual(errors, [])
    console.log('PASS 三语离线介绍、手机入口、示例与编辑器逐字节下载、试玩和返回')
  } finally {
    await page.close()
  }
}
