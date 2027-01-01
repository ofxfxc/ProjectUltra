/** @file 从浏览器实际下载的核对包打开独立工作表。验证本地 ZIP、隐私边界、往返和跨版本保护。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync, strFromU8 } from 'fflate'
import { fields } from '../src/maker/ledger/model.ts'

export async function ledgerBrowser(browser, { review, web, html }) {
  const files = unzipSync(review)
  const manifest = JSON.parse(strFromU8(files['manifest.json']))
  assert.ok(manifest.entries.some((r) => r.kind === 'art' && r.id === 'port'))
  assert.ok(!manifest.entries.some((r) => r.kind === 'art' && r.id === 'cover'))
  const source = strFromU8(files['Review.html'])
  assert.ok(!html.includes('ultra.ledger/1') && !html.includes('ULTRA_LEDGER_FONT'))
  assert.ok(!source.includes('ULTRA_LEDGER_FONT') && !source.includes('<!-- RECORD -->'))
  const page = await browser.newPage()
  const base = 'https://review.invalid/'
  page.setDefaultTimeout(11500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.context().setOffline(true)
  await page.route('**/*', (route) => {
    const url = route.request().url()
    if (url !== base) {
      errors.push(url.slice(0, 100))
      return route.abort()
    }
    return route.fulfill({ body: source, contentType: 'text/html;charset=utf-8' })
  })
  const pick = (x, buffer) =>
    page.setInputFiles('#' + x, {
      name: x === 'web' ? 'public.zip' : 'ledger.json',
      buffer,
      mimeType: x === 'web' ? 'application/zip' : 'application/json',
    })
  const receive = async (id) => {
    const [d] = await Promise.all([page.waitForEvent('download'), page.click('#' + id)])
    return readFile(await d.path(), 'utf8')
  }
  try {
    await page.goto(base)
    await page.waitForSelector('#records button')
    assert.equal(await page.locator('#records button').count(), manifest.entries.length)
    assert.ok(
      await page.evaluate(
        async () => (await document.fonts.load('18px UltraBackstop', '伞')).length > 0,
      ),
    )
    const corrupt = Buffer.from(web)
    corrupt[42] ^= 1
    await pick('web', corrupt)
    await page.waitForSelector('#checked.warn')
    await pick('web', web)
    await page.waitForSelector('#checked.good')
    await pick('archive', Buffer.from(files['manifest.json']))
    await page.waitForSelector('#delta')
    assert.ok(await page.isHidden('#restore'))
    assert.equal((await receive('changes')).trim().split('\n').length, manifest.entries.length + 1)
    for (const width of [320, 548, 910, 1275]) {
      await page.setViewportSize({ width, height: 792 })
      for (const tag of ['en', 'ja', 'zh-CN']) {
        await page.selectOption('#locale', tag)
        assert.equal(await page.getAttribute('html', 'lang'), tag)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      }
    }
    await page.fill('#scope', '录入示范')
    await page.fill('#find', 'art/port')
    await page.click('[data-record="art/port"]')
    await page.selectOption('#decision', 'recorded')
    assert.equal(await page.textContent('#state'), '资料不全')
    for (const field of fields)
      await page.fill('#answer-' + field, field === 'proof' ? '=sample A' : '手动记录')
    await page.selectOption('#decision', 'recorded')
    assert.equal(await page.textContent('#state'), '已记录')
    assert.equal(await page.textContent('#progress'), '1 / ' + manifest.entries.length)
    const data = await receive('save-work')
    assert.match(await receive('save-csv'), /"'=sample A"/)
    await page.fill('#scope', '不同的市场')
    assert.equal(await page.textContent('#state'), '待核实')
    await page.fill('#answer-proof', '临时记录')
    await pick('archive', Buffer.from(data))
    await page.click('#restore')
    await page.click('#cancel')
    assert.equal(await page.inputValue('#answer-proof'), '临时记录')
    await page.click('#restore')
    await page.click('#replace')
    await page.click('[data-record="art/port"]')
    assert.equal(await page.inputValue('#answer-proof'), '=sample A')
    assert.equal(await page.textContent('#state'), '已记录')
    await page.fill('#expiry', '2001-01-01')
    assert.equal(await page.textContent('#state'), '已到期')
    const fresh = JSON.parse(data)
    fresh.upload.sha256 = '0'.repeat(64)
    fresh.entries.find((r) => r.id === 'port').credit = 'New'
    await pick('archive', Buffer.from(JSON.stringify(fresh)))
    await page.waitForFunction(() => document.getElementById('counts').textContent.includes('有变化'))
    await page.selectOption('#filters', 'differences')
    assert.equal(await page.locator('#records button').count(), 1)
    assert.match(await page.textContent('#change'), /署名/)
    await page.click('#contrast summary')
    assert.match(await page.textContent('#editions'), /New/)
    assert.equal(await page.locator('#editions section').count(), 2)
    await page.setViewportSize({ width: 320, height: 760 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
    await page.setViewportSize({ width: 1275, height: 792 })
    await page.click('#restore')
    await page.click('#replace')
    await page.click('[data-record="art/port"]')
    assert.equal(await page.inputValue('#answer-proof'), '')
    assert.equal(await page.textContent('#state'), '待核实')
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [])
    assert.deepEqual(errors, [])
    console.log('PASS 离线工作表、三语排版、文件核对、变动表、到期、私有资料往返、跨地区与换版复核')
  } finally {
    await page.close()
  }
}
