/** @file 接收者在禁用本地存储的窄屏页面上继续。拒绝异作、损坏的 UTF-8 和无效数据，不写回来源。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { nextInputStep } from './input-step.mjs'

/** @brief 只从文件窗口发起真实的浏览器下载。 */
export async function downloadSave(p, button) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-backup="' + button + '"]')])
  assert.match(d.suggestedFilename(), /^Save-[\w-]+-(current|\d+)\.json$/)
  return readFile(await d.path())
}

export async function portable(browser, html, doc) {
  const p = await browser.newPage({ viewport: { width: 320, height: 642 } })
  p.setDefaultTimeout(10000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
  })
  const url = 'https://elsewhere.invalid/'
  const keys = async (...seq) => {
    for (const k of seq) {
      await p.keyboard.press(k)
      await p.evaluate(nextInputStep)
    }
  }
  const show = async (buffer) =>
    p.setInputFiles('#pick-save', { name: 'carry.json', mimeType: 'application/json', buffer })
  const state = JSON.parse(doc.toString('utf8'))
  const wrong = (change) => Buffer.from(JSON.stringify({ ...state, ...change }))
  try {
    await p.context().setOffline(true)
    await p.route('**/*', (r) => {
      if (r.request().url() !== url) {
        errors.push(r.request().url())
        return r.abort()
      }
      return r.fulfill({ body: html, contentType: 'text/html;charset=utf-8' })
    })
    await p.goto(url)
    await p.waitForSelector('main[data-focus="new"]')
    await keys('ArrowDown', 'z', 'ArrowUp', 'z')
    await p.waitForSelector('#files[open]')
    assert.equal(await p.locator('[data-backup]').count(), 0)
    await show(wrong({ project: 'other' }))
    await p.waitForSelector('#file-status.error')
    assert.match(await p.textContent('#file-status'), /其他作品/)
    assert.ok(await p.isHidden('#file-card'))
    await show(Buffer.from([0xc3, 0x28]))
    await p.waitForSelector('#file-status.error')
    assert.match(await p.textContent('#file-status'), /损坏/)
    await show(wrong({ hp: [-7] }))
    await p.click('#load-file')
    await p.waitForSelector('#file-status.error')
    assert.match(await p.textContent('#file-status'), /损坏/)
    assert.ok(await p.isVisible('main[data-cover]'))
    await show(doc)
    await p.waitForSelector('#file-card')
    assert.ok(await p.locator('#keep-game').evaluate((b) => b === document.activeElement))
    assert.ok(await p.locator('#files').evaluate((d) => d.scrollWidth === d.clientWidth))
    await p.click('#keep-game')
    assert.ok(await p.isHidden('#file-card'))
    await show(doc)
    await p.click('#load-file')
    await p.waitForSelector('main:not([data-cover]) canvas[data-stage=map]')
    assert.equal(await p.getAttribute('canvas', 'data-room'), state.world.room)
    await p.click('[data-store=load]')
    await p.waitForSelector('main[data-focus="file/0"]')
    await keys('ArrowUp', 'z')
    const again = JSON.parse((await downloadSave(p, 'current')).toString('utf8'))
    for (const key of ['project', 'hp', 'items', 'campaign']) assert.deepEqual(again[key], state[key])
    assert.deepEqual(again.world.flags, state.world.flags)
    assert.deepEqual(errors, [])
    console.log('PASS 存档下载、跨设备、禁止本地存储、损坏与取消保护、继续游戏和再次备份')
  } finally {
    await p.close()
  }
}
