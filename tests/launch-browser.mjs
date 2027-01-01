/** @file 在断网环境选择产品，试算、导出、换版和恢复。除本页外不应产生其他网络访问。 */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import { launchGuide } from '../tools/launch/build.mjs'
import { load } from '../tools/launch/plan.ts'

export async function guideBrowser(browser) {
  let body = await launchGuide()
  assert.match(body, /connect-src 'none'/)
  assert.match(body, /fflate\n\nMIT License/)
  const context = await browser.newContext({
    offline: true,
    locale: 'zh-CN',
    acceptDownloads: true,
    serviceWorkers: 'block',
  })
  // Firefox 的断网模式会在路由接管前拒绝远程页面，直接测试下载到磁盘的成品。
  const folder =
    browser.browserType().name() === 'firefox'
      ? await mkdtemp(join(tmpdir(), 'ultra-launch-'))
      : undefined
  const file = folder ? join(folder, 'plan.html') : undefined
  const url = file ? pathToFileURL(file).href : 'https://planning.invalid/'
  try {
    if (file) await writeFile(file, body)
    const attempts = []
    const p = await context.newPage()
    p.on('pageerror', (e) => attempts.push(e.message))
    await context.route('**/*', (r) => {
      if (r.request().url() === url && r.request().isNavigationRequest())
        return r.fulfill({ body, contentType: 'text/html;charset=utf-8' })
      attempts.push(r.request().url())
      return r.abort()
    })
    const click = (sel) => p.locator(sel).click()
    const get = (sel) => p.locator(sel).textContent()
    const download = async (sel) => {
      const [d] = await Promise.all([p.waitForEvent('download'), click(sel)])
      return readFile(await d.path())
    }
    const loadFile = async (buffer) => {
      const [pick] = await Promise.all([p.waitForEvent('filechooser'), click('#import')])
      await pick.setFiles({ name: 'plan.json', mimeType: 'application/json', buffer })
    }
    const layout = async () => {
      for (const width of [1180, 820, 390, 320]) {
        await p.setViewportSize({ width, height: 880 })
        assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      }
    }
    await p.goto(url)
    await layout()
    await click('#create')
    assert.equal(await p.locator('[data-item="cn-license"]').count(), 0)
    await click('#change')
    await click('[data-preset="story"]')
    await p.selectOption('#rights', 'fan')
    await p.fill('#name', '<img src=sample>')
    await click('#features-random')
    assert.ok(await p.isChecked('#features-paid'))
    await click('#features-paid')
    assert.equal(await p.isChecked('#features-random'), false)
    await click('#create')
    assert.equal(await p.locator('#project img').count(), 0)
    await click('[data-item="cn-license"]')
    await click('#states [data-state="ask"]')
    await p.fill('#note', '=NOT-PUBLIC')
    await layout()
    await p.fill('#search', '软件登记')
    assert.ok(await p.locator('[data-item="cn-file"]').count())
    await click('[data-tab="costs"]')
    await click('[data-add="cn"]')
    await p.fill('[data-key="count"]', '2')
    await p.fill('[data-key="items"]', '11')
    assert.match(await get('#cny'), /594/)
    await click('[data-add="us"]')
    await p.fill('[data-key="classes"]', '3')
    assert.match(await get('#usd'), /1,050/)
    for (const key of ['eu', 'uk', 'jp', 'jpGrant', 'usUse', 'usExtend', 'cnPaper'])
      await click('[data-add="' + key + '"]')
    await p.fill('[data-fee="eu"] [data-key="classes"]', '3')
    await p.fill('[data-fee="uk"] [data-key="classes"]', '2')
    await p.fill('[data-fee="jp"] [data-key="classes"]', '2')
    await p.fill('[data-fee="cnPaper"] [data-key="items"]', '11')
    assert.match(await get('#eur'), /1,050/)
    assert.match(await get('#gbp'), /265/)
    assert.match(await get('#jpy'), /53,500/)
    assert.match(await get('#cny'), /924/)
    assert.match(await get('#usd'), /1,325/)
    assert.equal(
      await p.locator('#madrid-price a').getAttribute('href'),
      'https://madrid.wipo.int/feecalcapp/',
    )
    await p.locator('[data-fee="cnPaper"] button').click()
    assert.match(await get('#cny'), /594/)
    await layout()
    await click('[data-tab="letters"]')
    assert.doesNotMatch(await get('#text'), /NOT-PUBLIC/)
    assert.match(await get('#text'), /ICP/)
    const files = unzipSync(await download('#pack'))
    const data = Buffer.from(files['plan.json'])
    const parsed = load(JSON.parse(data))
    assert.equal(parsed.entries['cn-license'].note, '=NOT-PUBLIC')
    assert.deepEqual(JSON.parse(await download('#save')), parsed)
    if (browser.browserType().name() === 'chromium') {
      const bytes = await p.pdf({ format: 'A4' })
      assert.ok(bytes.length > 20000)
      assert.equal(
        await p.locator('#paper article').count(),
        (await p.locator('#progress').evaluate((e) => e.max)) + parsed.budget.length,
      )
    }
    assert.equal(parsed.budget.length, 8)
    await click('#change')
    await p.fill('#version', '2')
    p.once('dialog', (d) => d.dismiss())
    await click('#create')
    await p.waitForSelector('#setup')
    p.once('dialog', (d) => d.accept())
    await click('#create')
    assert.match(await get('#counter'), /0 项需咨询/)
    p.once('dialog', (d) => d.accept())
    await loadFile(data)
    await p.waitForFunction(() => document.getElementById('counter').textContent.includes('1 项需咨询'))
    await loadFile(Buffer.from(JSON.stringify({ ...parsed, links: [] })))
    await p.locator('#notice.bad').waitFor()
    assert.deepEqual(JSON.parse(await download('#save')), parsed)
    const preset = load({
      ...parsed,
      entries: {},
      budget: [],
      name: '剧场 A</script> & B',
      profile: { ...parsed.profile, rights: 'unknown' },
    })
    body = await launchGuide(preset)
    if (file) await writeFile(file, body)
    await p.reload()
    await p.waitForSelector('#workspace')
    assert.ok((await get('#project')).includes(preset.name))
    assert.match(await get('#notice'), /空白模板/)
    assert.deepEqual(JSON.parse(await download('#save')), preset)
    await click('#change')
    assert.equal(await p.locator('#version').inputValue(), preset.version)
    await click('#create')
    assert.deepEqual(JSON.parse(await download('#save')), preset)
    assert.deepEqual(attempts, [])
    console.log('PASS 离线发行准备页、变化条件、费用、私有索引隔离、换版和读回')
  } finally {
    await context.close()
    if (folder) await rm(folder, { force: true, recursive: true })
  }
}
