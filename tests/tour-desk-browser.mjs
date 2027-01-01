/** @file 通过录制器的可见按钮和下载文件，核对与命令行使用相同的作品、输入和图像。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { recorder } from '../tools/tour/desk.mjs'
import { digest, walk } from '../tools/tour/runner.mjs'

/** @brief 页面只能请求录制器自己。先导出原路线，验证失败保留，再从第一张图接手。 */
export async function recorderBrowser(browser, game, route, reference) {
  const url = 'https://recorder.invalid/'
  const body = await recorder({ game, routes: [route] })
  const context = await browser.newContext({
    acceptDownloads: true,
    locale: 'zh-CN',
    viewport: { width: 1100, height: 830 },
    // 子页没有同源权限。Playwright 的 serviceWorkers 选项会在这里触发跨域异常。
    // 外页 CSP 与断网环境仍限制所有连接，任何额外请求也会被记录。
  })
  try {
    const errors = []
    await context.setOffline(true)
    await context.route('**/*', (r) => {
      if (r.request().url() === url && r.request().isNavigationRequest())
        return r.fulfill({ body, contentType: 'text/html;charset=utf-8' })
      errors.push(r.request().url().slice(0, 80))
      return r.abort()
    })
    const p = await context.newPage()
    p.on('pageerror', (e) => errors.push(e.message))
    const text = (s) => p.textContent('#' + s)
    const tap = (id) => p.locator('#' + id).click()
    const download = async (id) => {
      const [piece] = await Promise.all([p.waitForEvent('download'), tap(id)])
      return readFile(await piece.path())
    }
    const idle = () =>
      p.waitForFunction(
        () =>
          document.body.getAttribute('aria-busy') !== 'true' && !document.querySelector('dialog[open]'),
      )
    const load = async (steps) => {
      const [box] = await Promise.all([p.waitForEvent('filechooser'), tap('read')])
      await box.setFiles({
        name: 'test.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ ...route, steps })),
      })
    }
    await p.goto(url)
    assert.equal(p.frames().length, 1)
    await tap('sample')
    await p.locator('#deck').waitFor()
    assert.equal(await p.getAttribute('iframe', 'sandbox'), 'allow-scripts')
    await tap('inspect')
    await tap('confirm')
    await idle()
    assert.match(await text('message'), /F7/)
    const zip = unzipSync(await download('book'))
    const data = JSON.parse(Buffer.from(zip['walk.json']))
    assert.equal(data.html, digest(game))
    assert.deepEqual(data.changes, reference.changes)
    assert.deepEqual(data.shots, reference.shots)
    for (const shot of data.shots) assert.equal(digest(zip['screens/' + shot.file]), shot.sha256)
    const position = await text('ticks')
    await load([{ frames: 2, expect: { room: 'nowhere' } }])
    await tap('confirm')
    await idle()
    assert.match(await text('message'), /nowhere/)
    assert.equal(await text('ticks'), position)
    await load([{ frames: 6000 }])
    await tap('confirm')
    await tap('abort')
    await idle()
    assert.equal(await text('ticks'), position)
    await p.locator('.photo .actions button:nth-child(2)').last().click()
    await tap('confirm')
    await idle()
    assert.match(await text('scene'), /title.*new/)
    assert.match(await text('ticks'), /^2f/)
    assert.equal(await text('time'), await p.locator('.photo time').first().textContent())
    assert.deepEqual(JSON.parse(await download('backup')), JSON.parse(Buffer.from(zip['route.json'])))
    assert.equal(p.frames().length, 2)
    await p.click('#positions summary')
    assert.equal(await text('enabled'), '')
    for (const k of ['J', '7']) await p.click('#extra-keys [data-code="' + k + '"]')
    assert.equal(await text('enabled'), 'J 7')
    await p.keyboard.press('F7')
    await p.locator('body.live').waitFor()
    assert.ok(await p.locator('[data-game=save]').isDisabled())
    assert.ok(await p.locator('#extra-keys [data-code="J"]').isDisabled())
    for (const k of ['j', 'k', '7', '8', 'Backspace']) await p.keyboard.press(k)
    // 返回和向下同帧时，游戏会优先返回。先经过独立采样再操作。
    await p.waitForFunction(
      (n) => Number.parseInt(document.querySelector('#ticks').textContent) > n + 4,
      Number.parseInt(await text('ticks')),
    )
    await p.keyboard.press('ArrowDown')
    await p.waitForFunction(() => document.querySelector('#scene').textContent.includes('continue'))
    await p.keyboard.press('F8')
    await p.fill('#label', '=1+1')
    await p.fill('#note', '<img src=example>')
    await p.click('#shot-form button[type=submit]')
    await idle()
    for (const [language, width] of [
      ['en', 320],
      ['ja', 390],
      ['zh-CN', 985],
    ]) {
      await p.selectOption('#ui', language)
      await p.setViewportSize({ width, height: 740 })
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      assert.equal(await p.getAttribute('html', 'lang'), language)
    }
    const take = JSON.parse(await download('save'))
    const edited = unzipSync(await download('book'))
    assert.equal(take.locale, route.locale)
    assert.deepEqual(JSON.parse(Buffer.from(edited['route.json'])), take)
    const recorded = new Set(take.steps.flatMap((step) => step.keys ?? []))
    for (const k of ['Down', 'J', '7', 'Backspace']) assert.ok(recorded.has(k), k)
    for (const k of ['K', '8', 'X']) assert.ok(!recorded.has(k), k)
    assert.equal(take.steps.at(-1).shot, '=1+1')
    assert.match(Buffer.from(edited['steps.csv']).toString(), /'=1\+1/)
    assert.ok(!Buffer.from(edited['index.html']).toString().includes('<img src=example>'))
    const played = await walk(browser, game, take)
    assert.equal(played.error, undefined)
    assert.deepEqual(played.shots, JSON.parse(Buffer.from(edited['walk.json'])).shots)
    // 一条外部路线可以模拟数字和字母，录制者依然只授权了 J 和 7。
    const key = (k, focus) => ({ keys: [k], ...(focus && { expect: { focus } }) })
    const remap = [
      { frames: 2, expect: { focus: 'new' } },
      key('S', 'continue'),
      key('Down', 'rehearsal'),
      key('Down', 'options'),
      key('Z', 'language'),
      key('W', 'controls'),
      key('Z', 'keyboard'),
      key('Z', 'keyboard/ok'),
      key('Z'),
      key('3', 'keyboard/ok'),
      key('Backspace', 'keyboard'),
      key('Z', 'keyboard'),
      key('3', 'keyboard/ok'),
      key('3'),
      key('L'),
      key('X', 'keyboard'),
      key('L', 'keyboard/ok'),
      { frames: 4, shot: '変更' },
    ]
    const check = await walk(browser, game, { ...route, steps: remap })
    assert.equal(check.error, undefined)
    await load(remap)
    await tap('confirm')
    await idle()
    assert.match(await text('scene'), /keyboard\/ok/)
    const after = unzipSync(await download('book'))
    assert.deepEqual(JSON.parse(Buffer.from(after['walk.json'])).shots, check.shots)
    assert.equal(await text('enabled'), 'J 7')
    const [newGame] = await Promise.all([p.waitForEvent('filechooser'), tap('other')])
    await newGame.setFiles({ name: 'new.html', mimeType: 'text/html', buffer: game })
    await p.waitForFunction(() => !document.querySelector('#enabled').textContent)
    assert.equal(await p.locator('#extra-keys [aria-pressed=true]').count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS 录制器独立窗口、插件重演、取消和分支接手、跨工具相册核验')
  } finally {
    await context.close()
  }
}
