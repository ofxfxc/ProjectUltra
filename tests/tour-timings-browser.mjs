/** @file 复走同一玩家版的已知路线。计时不能改变原始步骤、状态、时钟和画面。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { studyBrowser } from './tour-study-browser.mjs'
import { record } from '../tools/tour/output.mjs'
import { digest } from '../tools/tour/runner.mjs'

/** @brief 离线核对精确补拍、截图链接、三语布局、对照导入、错误中止与校验表。 */
export async function profileBrowser(browser, packed, locked, reference) {
  const root = await mkdtemp(join(tmpdir(), 'ultra-profile-'))
  const page = await browser.newPage({ viewport: { width: 1100, height: 780 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.context().setOffline(true)
  const origin = 'https://stats.invalid/'
  try {
    const { dir, run, summary, stills } = await record(browser, packed, locked, root, { peaks: 3 })
    assert.deepEqual(run, reference)
    assert.equal(summary.count, reference.frame)
    assert.ok(!stills.diverged)
    const paced = await record(browser, packed, locked, root, { pace: true, peaks: 1 })
    assert.deepEqual(paced.run, reference)
    assert.equal(paced.summary.count, reference.frame)
    assert.equal(paced.intervals.all.count, reference.frame - 1)
    assert.equal(paced.intervals.cross.count, reference.steps.length - 1)
    assert.equal(paced.intervals.inside.count, reference.frame - reference.steps.length)
    assert.ok(!paced.stills.diverged)
    await studyBrowser(browser, JSON.parse(await readFile(join(paced.dir, 'timings.json'), 'utf8')))
    let active = dir
    const file = (n) => join(active, n)
    const read = (n) => readFile(file(n), 'utf8')
    for (const row of (await read('SHA256SUMS')).trim().split('\n')) {
      const [hash, name] = row.split('  ')
      assert.equal(digest(await readFile(file(name))), hash)
    }
    const data = JSON.parse(await read('timings.json'))
    assert.equal(data.sampleUs.length, run.frame)
    assert.deepEqual(data.summary, summary)
    assert.equal((await read('frames.csv')).split('\r\n').length, run.frame + 2)
    assert.match(await read('index.html'), /href="timings.html"/)
    const peak = data.sampleUs.indexOf(summary.maxUs) + 1
    assert.ok(data.shots.find((s) => s.frame === peak))
    await page.route('**', (r) => {
      const url = r.request().url()
      if (url.startsWith(origin)) {
        const path = url.slice(origin.length)
        if (/^(?:timings\.html|screens\/(?:at-)?\d+\.png)$/.test(path))
          return r.fulfill({ path: file(path) })
      }
      errors.push(url)
      return r.abort()
    })
    await page.goto(origin + 'timings.html')
    await page.waitForSelector('#rows tr')
    assert.equal(await page.isVisible('#cadence'), false)
    assert.equal(await page.inputValue('#slider'), String(peak))
    await page.locator('#image').evaluate((img) => img.decode())
    await page.locator('#slider').press('End')
    assert.equal(await page.inputValue('#slider'), String(run.frame))
    await page.locator('#slider').press('Home')
    assert.equal(await page.inputValue('#slider'), '1')
    await page.locator('#jump').click()
    assert.equal(await page.inputValue('#slider'), String(peak))
    await page.locator('#file').setInputFiles(file('timings.json'))
    await page.waitForSelector('#metrics small:last-child:text("Δ")')
    assert.match(await page.textContent('#compared'), /Chromium/)
    await page.selectOption('#group', 'step')
    await page.selectOption('#sort', 'count')
    await page.locator('#rows tr:first-child button').click()
    assert.ok(await page.locator('#slider').evaluate((e) => e === document.activeElement))
    await page.click('.license summary')
    assert.match(await page.textContent('.license pre'), /Permission is hereby granted/)
    for (const [lang, width] of [
      ['en', 1120],
      ['ja', 390],
      ['zh-CN', 320],
    ]) {
      await page.setViewportSize({ width, height: 720 })
      await page.selectOption('#lang', lang)
      assert.equal(await page.getAttribute('html', 'lang'), lang)
      assert.equal(await page.inputValue('#group'), 'step')
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    }
    const unsafe = '</script><img src=foo onerror=alert(1)>'
    await page.locator('#file').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ ...data, trace: unsafe })),
    })
    await page.waitForSelector('#compared:text("无法对照")')
    assert.ok(!(await page.textContent('#head')).includes('Δ'))
    active = paced.dir
    await page.reload()
    const refresh = JSON.parse(await read('timings.json'))
    assert.notEqual(refresh.trace, data.trace)
    assert.equal(refresh.cadence.gapUs[0], 0)
    assert.deepEqual(
      refresh.cadence.boundaries,
      run.steps.map((step) => step.from),
    )
    await page.selectOption('#lang', 'zh-CN')
    await page.locator('#intervals button').first().click()
    assert.equal(await page.inputValue('#slider'), String(paced.intervals.all.peak))
    await page.locator('#slider').press('Home')
    assert.match(await page.textContent('#gap'), /到本帧 —/)
    assert.equal(await page.locator('#earlier').isDisabled(), true)
    if (paced.intervals.all.slow.length) {
      await page.click('#later')
      assert.equal(await page.inputValue('#slider'), String(paced.intervals.all.slow[0]))
    }
    await page.locator('#slider').press('End')
    assert.match(await page.textContent('#gap'), /到下帧 —/)
    assert.equal(await page.locator('#later').isDisabled(), true)
    await page.locator('#file').setInputFiles(join(dir, 'timings.json'))
    await page.waitForSelector('#compared:text("无法对照")')
    await page.locator('#file').setInputFiles(file('timings.json'))
    await page.waitForSelector('#intervals small:text("Δ")')
    for (const lang of ['en', 'ja', 'zh-CN']) {
      await page.selectOption('#lang', lang)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
      assert.equal(await page.locator('#intervals button').count(), 3)
      assert.ok(!(await page.textContent('#intervals')).includes('undefined'))
    }
    const stopped = await record(
      browser,
      packed,
      { ...locked, title: unsafe, steps: [{ until: { room: 'never' }, limit: 2 }] },
      root,
      { profile: true },
    )
    assert.equal(stopped.summary.count, 2)
    assert.match(stopped.run.error, /等待超时/)
    const empty = await record(
      browser,
      packed,
      { ...locked, title: unsafe, steps: [{ button: 'save' }] },
      root,
      { profile: true },
    )
    assert.equal(empty.summary, null)
    await page.unroute('**')
    await page.route('**', (r) =>
      r.request().url() === origin + 'empty'
        ? r.fulfill({ path: join(empty.dir, 'timings.html') })
        : r.abort(),
    )
    await page.goto(origin + 'empty')
    assert.equal(await page.textContent('#name'), unsafe)
    assert.ok(await page.isVisible('#empty'))
    assert.ok(await page.isVisible('#error'))
    assert.deepEqual(errors, [])
    console.log('PASS 帧耗时、刷新间隔、热点重演、分组跳帧、三语小屏、对照、零帧停止与校验表')
  } finally {
    await page.close()
    await rm(root, { recursive: true, force: true })
  }
}
