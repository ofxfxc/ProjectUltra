/** @file 真实隔离页面共用同一个来源。损坏的草稿可导出，两页修改互不覆盖。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function draftRecovery(browser, html, photo = async () => {}) {
  const context = await browser.newContext({
    viewport: { width: 1190, height: 790 },
    acceptDownloads: true,
  })
  const key = 'ultra:maker:pier:1'
  const raw = '{"format":"old","value":"<img src=x>","中":'
  const home = 'https://recovery.invalid/'
  const errors = []
  try {
    context.on('page', (p) => {
      p.setDefaultTimeout(30000)
      p.on('pageerror', (e) => errors.push(e.message))
    })
    await context.route('**/*', (route) => {
      if (route.request().url() === home)
        return route.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
      errors.push(route.request().url())
      return route.abort()
    })
    const a = await context.newPage()
    await a.goto(home)
    await a.evaluate(([k, txt]) => localStorage.setItem(k, txt), [key, raw])
    await a.reload()
    const value = () => a.evaluate((k) => localStorage.getItem(k), key)
    const fetchCopy = async (id) => {
      const [file] = await Promise.all([a.waitForEvent('download'), a.click('#cache-' + id)])
      return readFile(await file.path(), 'utf8')
    }
    await a.waitForSelector('#cache-raw')
    await a.selectOption('#lang', 'zh-CN')
    await a.fill('#edit-title', '手里的稿子')
    assert.equal(await value(), raw)
    assert.equal(await fetchCopy('raw'), raw)
    assert.equal(JSON.parse(await fetchCopy('current')).lines['zh-CN'].title, '手里的稿子')
    await a.click('#cache-ask')
    await a.click('#cache-no')
    assert.equal(await value(), raw)
    await a.click('#cache-ask')
    await a.click('#cache-yes')
    assert.ok(await a.isHidden('#cache-rescue'))
    const b = await context.newPage()
    await b.goto(home)
    await context.setOffline(true)
    assert.equal(await b.inputValue('#edit-title'), '手里的稿子')
    await b.fill('#edit-title', '另一页的版本')
    await a.waitForSelector('#cache-ask')
    await a.fill('#edit-title', '这一页的版本')
    assert.equal(JSON.parse(await value()).lines['zh-CN'].title, '另一页的版本')
    await a.click('#cache-ask')
    await photo(a, 'conflict')
    await b.fill('#edit-title', '又改了一次')
    await a.waitForSelector('#cache-yes', { state: 'hidden' })
    assert.equal(JSON.parse(await fetchCopy('raw')).lines['zh-CN'].title, '又改了一次')
    await a.setViewportSize({ width: 320, height: 700 })
    for (const lang of ['ja', 'en', 'zh-CN']) {
      await a.selectOption('#lang', lang)
      await a.click('#cache-ask')
      assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await a.click('#cache-no')
    }
    await a.click('#cache-ask')
    await a.click('#cache-yes')
    await b.waitForSelector('#cache-ask')
    assert.equal(JSON.parse(await value()).lines['zh-CN'].title, '这一页的版本')
    assert.equal(await b.inputValue('#edit-title'), '又改了一次')
    assert.deepEqual(errors, [])
    console.log('PASS 保护损坏的原文、分别下载两稿、跨页变更、复核后替换及三语窄屏')
  } finally {
    await context.close()
  }
}
