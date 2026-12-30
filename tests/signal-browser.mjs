/** @file 通过实际工作台搜索、导出、安装、触发、查看因果链和卸载计数器。 */
import { openChrome } from '../tools/chrome.mjs'
import { firefox } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { signals } from '../tools/signals.mjs'
import { counterPlugin } from '../src/workshop/probe.ts'

const browser = process.env.USE_FIREFOX ? await firefox.launch() : await openChrome()
const entries = signals()
const fileURL = new URL('../index.html', import.meta.url)
const content = await readFile(fileURL)
const problems = []
try {
  const page = await browser.newPage({ viewport: { width: 1330, height: 812 } })
  page.setDefaultTimeout(9500)
  const url = process.env.USE_FIREFOX ? fileURL.href : 'http://127.0.0.1/studio'
  if (!process.env.USE_FIREFOX)
    await page.route(url + '*', (r) =>
      r.fulfill({ contentType: 'text/html;charset=utf-8', body: content }),
    )
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(url) && !r.url().startsWith('blob:') && !r.url().startsWith('data:'))
      problems.push(r.url())
  })
  await page.context().setOffline(true)
  const find = async (text) => page.fill('#signal-search', text)
  const trace = page.locator('#trace-chain')
  const pick = page.locator('#signal-select')
  const example = entries.find((e) => e.key === 'menu:open')
  for (const [lang, width] of [
    ['en', 1070],
    ['ja', 412],
    ['zh-CN', 320],
  ]) {
    await page.setViewportSize({ width, height: 785 })
    await page.goto(url + '?debug=1&lang=' + lang)
    await page.click('#signals summary')
    assert.equal(await page.locator('#signal-select option').count(), entries.length)
    await page.check('#signal-veto')
    assert.equal(
      await page.locator('#signal-select option').count(),
      entries.filter((e) => e.cancel).length,
    )
    await find('父命令')
    assert.equal(await pick.inputValue(), 'menu:open')
    assert.equal(await page.textContent('#signal-caption'), example[lang === 'zh-CN' ? 'zh' : lang])
    assert.match(await page.textContent('#signal-types'), /MenuSelection/)
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('#signals').scrollWidth <=
          document.querySelector('#signals').clientWidth + 1,
      ),
    )
    if (process.env.SIGNAL_PREVIEW)
      await page.locator('#signals').screenshot({ path: process.env.SIGNAL_PREVIEW + lang + '.png' })
    await find('noSuchInput133')
    assert.ok(await page.isDisabled('#signal-export'))
    await page.uncheck('#signal-veto')
    await find('bullet:tick')
    assert.equal(await pick.inputValue(), 'bullet:tick')
    assert.ok(await page.isVisible('#signal-direct'))
  }
  await page.setViewportSize({ width: 1330, height: 840 })
  await find('menu:open')
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#signal-export')])
  assert.equal(file.suggestedFilename(), 'counter-menu-open.mjs')
  const buffer = await readFile(await file.path())
  assert.equal(buffer.toString(), counterPlugin('menu:open'))
  await page.click('#signal-trace')
  assert.equal(await page.inputValue('#trace-filter'), 'menu:open')
  assert.ok(await page.isChecked('#trace-run'))
  await page.click('#addons summary')
  await page.setInputFiles('#addon-file', {
    name: file.suggestedFilename(),
    mimeType: 'text/javascript',
    buffer,
  })
  await page.locator('#addon-active').filter({ hasText: 'counter/menu-open' }).waitFor()
  await page.click('#tools-close')
  await page.keyboard.press('z')
  await page.waitForSelector('#screen[data-state^="battle/target/"]')
  await page.waitForFunction(() => {
    const pixels = document
      .querySelector('#screen canvas')
      .getContext('2d')
      .getImageData(305, 5, 158, 22).data
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i] === 129 && pixels[i + 1] === 245 && pixels[i + 2] === 218) return true
    return false
  })
  if (process.env.SIGNAL_PREVIEW)
    await page.locator('#screen canvas').screenshot({ path: process.env.SIGNAL_PREVIEW + 'count.png' })
  await page.keyboard.press('F3')
  await trace.filter({ hasText: 'menu:open' }).waitFor()
  assert.match(await trace.textContent(), /menu:before[\s\S]*menu:open/)
  await find('wave')
  await page.click('#trace-doc')
  assert.equal(await pick.inputValue(), 'menu:open')
  await page.click('#addon-active button')
  assert.equal(await page.locator('#addon-active button').count(), 0)
  assert.deepEqual(problems, [])
  console.log('PASS 事件查询、三语排版、计数插件、真实按键、触发链和卸载')
} finally {
  await browser.close()
}
