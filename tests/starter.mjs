/** @file 独立 HTML 的真实浏览器验收。除首次载入外，拒绝所有网络请求。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { downloadSave } from './transfer-browser.mjs'
import { checkPad } from './pad-browser.mjs'
import { nextInputStep } from './input-step.mjs'
import { openChrome } from '../tools/chrome.mjs'

/** @brief 通过完整的创建工程、安装、打包和游玩流程后才发行模板。 */
export async function playStarter(file, capture, resources = false, costumes = false) {
  const html = await readFile(file, 'utf8')
  assert.ok(
    html.includes('data:font/woff2;base64,') &&
      html.includes('MIT License') &&
      html.includes('SIL OPEN FONT LICENSE'),
  )
  const browser = await openChrome()
  try {
    const page = await browser.newPage({ viewport: { width: 990, height: 710 } })
    page.setDefaultTimeout(18000)
    const errors = [],
      traffic = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => {
      const url = r.request().url()
      traffic.push(url)
      return url === 'https://starter.invalid/'
        ? r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
        : r.abort()
    })
    if (costumes)
      await page.addInitScript(() => {
        const draw = CanvasRenderingContext2D.prototype.drawImage
        const states = (window.costumes = new Set())
        CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
          if (
            source instanceof HTMLCanvasElement &&
            source.width === 512 &&
            source.height === 832 &&
            args.length === 8
          ) {
            const slot = this.canvas.dataset.state
            if (slot) states.add(slot)
          }
          return draw.call(this, source, ...args)
        }
      })
    if (resources) {
      await page.addInitScript(() => {
        const counters = (window.mothFiles = { audio: 0, sprites: 0 })
        const draw = CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
          if (
            source instanceof HTMLImageElement &&
            source.src.startsWith('data:image/png') &&
            source.width >= 800
          )
            counters.sprites++
          return draw.call(this, source, ...args)
        }
        const decode = OfflineAudioContext.prototype.decodeAudioData
        OfflineAudioContext.prototype.decodeAudioData = async function (...args) {
          const result = await decode.apply(this, args)
          counters.audio++
          return result
        }
      })
    }
    await page.goto('https://starter.invalid/')
    await page.context().setOffline(true)
    const stage = (name) => page.waitForSelector('canvas[data-state="' + name + '"]')
    const key = async (...keys) => {
      for (const code of keys) {
        await page.keyboard.press(code)
        await page.evaluate(nextInputStep)
      }
    }
    const shot = async (id) => {
      if (capture) await page.screenshot({ path: capture + '-' + id + '.png' })
    }
    await stage('map')
    await page.evaluate(() => document.fonts.ready)
    await shot('opening')
    await checkPad(page)
    await page.selectOption('#touch-layout', 'joystick')
    await checkPad(page, 'joystick')
    await page.selectOption('header select', 'en')
    assert.equal(await page.textContent('#touch-layout option:checked'), 'Joystick')
    await page.selectOption('#touch-layout', 'dpad')
    await checkPad(page)
    assert.equal(await page.title(), 'Last Light at the Pier')
    await page.click('#about')
    await page.waitForSelector('#credits[open]')
    assert.equal(await page.textContent('#credits-title'), 'Credits')
    await page.waitForSelector('[data-key="pause"][aria-pressed="true"]')
    await page.click('#credits summary')
    assert.match(await page.textContent('#terms'), /SIL OPEN FONT LICENSE/)
    await key('z')
    assert.equal(await page.getAttribute('canvas', 'data-state'), 'map')
    await key('Escape')
    await page.waitForSelector('[data-key="pause"][aria-pressed="false"]')
    await page.locator('[data-store="save"]').click()
    await page.click('#migrate')
    assert.equal(await page.textContent('#file-heading'), 'Save files')
    const fileBackup = await downloadSave(page, 0)
    const initial = JSON.parse(fileBackup.toString('utf8'))
    assert.equal(initial.world.room, 'pier')
    // 同一个来源可能还有触屏偏好和其他作品，存储项的排列顺序不代表槽号。
    const slot = 'ultra:' + initial.project
    const read = (key) => page.evaluate((k) => localStorage.getItem(k), key)
    assert.deepEqual(JSON.parse(await read(slot)), initial)
    assert.equal(await read(slot + ':touch'), 'dpad')
    await key('Escape')
    await page.waitForSelector('[data-key="pause"][aria-pressed="false"]')
    await key('z')
    await stage('dialogue')
    await key('x')
    await shot('talk')
    await key('z')
    await stage('command')
    if (costumes)
      await page.waitForFunction(() =>
        ['map', 'dialogue', 'command'].every((s) => window.costumes.has(s)),
      )
    if (resources) {
      await page.waitForFunction(() => window.mothFiles.sprites > 0 && window.mothFiles.audio === 7)
      console.log('PASS 图集真正参与绘制，六个向导音节与擦弹 WAV 均已解码')
    }
    await page.selectOption('header select', 'ja')
    await key('ArrowRight', 'z', 'z', 'z', 'ArrowLeft', 'z')
    await stage('log')
    await key('z')
    await stage('wave')
    await page.waitForTimeout(1200)
    await shot('wave')
    await stage('command')
    await key('ArrowRight', 'z', 'z', 'ArrowDown', 'z', 'ArrowLeft', 'ArrowLeft', 'z', 'z')
    await stage('log')
    await key('z')
    await stage('won')
    await key('z')
    await stage('dialogue')
    await page.selectOption('header select', 'zh-CN')
    await page.locator('[data-store="save"]').click()
    const progress = await read(slot)
    const save = JSON.parse(progress)
    assert.equal(save.project, initial.project)
    assert.ok(save.world.flags.includes('safe') && save.world.flags.includes('done'))
    await page.selectOption('#touch-layout', 'joystick')
    await checkPad(page, 'joystick')
    assert.equal(await read(slot), progress)
    await key('x', 'z')
    await stage('map')
    await page.locator('[data-store="load"]').click()
    await stage('dialogue')
    await checkPad(page, 'joystick')
    assert.equal(await read(slot + ':touch'), 'joystick')
    assert.deepEqual(traffic, ['https://starter.invalid/'])
    assert.deepEqual(errors, [])
    console.log('PASS 独立 tgz 的离线游玩、三语切换、两人行动、饶恕、存读档')
  } finally {
    await browser.close()
  }
}
