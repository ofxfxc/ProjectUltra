/** @file 用带节拍的实测记录和有意修改的对照组验证离线报告。 */
import assert from 'node:assert/strict'
import { study } from '../tools/tour/study/analyze.ts'
import { report } from '../tools/tour/study/build.mjs'
import { digest } from '../tools/tour/runner.mjs'

/** @brief 控件切换不丢失选择。外来标题按文字渲染，三语窄屏仅允许滚动表格本身。 */
export async function studyBrowser(browser, measured) {
  const set = study()
  const unsafe = '</script><img src="invalid">月'.repeat(6)
  const extra = { ...measured, trace: digest('alternate'), title: unsafe, shots: [] }
  const altered = structuredClone(measured)
  altered.shots.find((s) => !s.replay).sha256 = digest('new panel')
  const html = digest('new page')
  for (const source of [measured, extra]) set.add('before', source, digest(JSON.stringify(source)))
  for (const item of [extra, altered]) {
    const source = { ...item, html }
    set.add('after', source, digest(JSON.stringify(source)))
  }
  const page = await browser.newPage({ viewport: { width: 1040, height: 790 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    const body = await report(set.finish())
    await page.context().setOffline(true)
    await page.route('**', (r) => {
      errors.push(r.request().url())
      return r.abort()
    })
    await page.setContent(body)
    await page.waitForSelector('#overview .data')
    assert.equal(await page.locator('#overview button').count(), 2)
    assert.equal(await page.inputValue('#kind'), 'all')
    assert.equal(await page.inputValue('#metric'), 'long')
    assert.equal(await page.locator('#evidence.attention').count(), 1)
    assert.equal(await page.locator('#runs tbody tr.after td:last-child').innerText(), '1')
    await page.locator('#overview button').last().press('Enter')
    assert.equal(await page.locator('#title').textContent(), unsafe)
    assert.equal(await page.locator('#evidence.attention').count(), 0)
    assert.equal(await page.locator('img').count(), 0)
    await page.selectOption('#kind', 'callback')
    await page.selectOption('#metric', 'over')
    await page.selectOption('#kind', 'inside')
    assert.equal(await page.inputValue('#metric'), 'long')
    await page.selectOption('#kind', 'cross')
    await page.selectOption('#metric', 'p99')
    await page.locator('main details summary').click()
    await page.setViewportSize({ width: 320, height: 780 })
    for (const [i, lang] of ['zh-CN', 'en', 'ja'].entries()) {
      await page.selectOption('#lang', String(i))
      assert.equal(await page.locator('html').getAttribute('lang'), lang)
      assert.equal(await page.inputValue('#metric'), 'p99')
      assert.equal(await page.locator('#title').textContent(), unsafe)
      assert.equal(await page.locator('#overview [aria-pressed=true]').count(), 1)
      assert.ok(await page.locator('#stages .data').count())
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    }
    assert.deepEqual(errors, [])
    console.log('PASS 复测报告、外来标题、逐次刷新分组、单键选择、三语窄屏')
  } finally {
    await page.close()
  }
}
