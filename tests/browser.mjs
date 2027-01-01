import { checkPad } from './pad-browser.mjs'
import { hostedBrowser } from './hosted-browser.mjs'
import { checkFonts } from './fonts.mjs'
import { nextInputStep } from './input-step.mjs'
import { testWorkshop } from './workshop.mjs'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { openChrome } from '../tools/chrome.mjs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const html = await readFile(new URL('../index.html', import.meta.url))
const chapter = await readFile(new URL('../adventure.html', import.meta.url))
const debug = await readFile(new URL('../debug.html', import.meta.url))
assert.ok(debug.includes('sourceMappingURL=data:application/json') && debug.includes('id="inspector"'))
assert.ok(!chapter.includes('id="inspector"') && !chapter.includes('sourceMappingURL='))
const server = createServer((req, res) => {
  if (!['/', '/play', '/debug'].includes(req.url)) return res.writeHead(404).end()
  res
    .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    .end(req.url === '/play' ? chapter : req.url === '/debug' ? debug : html)
})
let browser
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  browser = await openChrome()
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(24000)
  const errors = [],
    requests = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => requests.push(r.url()))
  await page.goto(url)
  await page.context().setOffline(true)
  const state = async (prefix) =>
    page.waitForFunction(
      (value) => document.querySelector('#screen').dataset.state?.startsWith(value),
      prefix,
    )
  async function press(...keys) {
    for (const k of keys) {
      await page.keyboard.press(k)
      await page.evaluate(nextInputStep)
    }
  }
  const mode = async (m) => page.click('[data-mode="' + m + '"]')
  const room = async (id) =>
    page.waitForSelector(`#screen[data-state^="world/map/"][data-state$="/${id}"]`)
  async function exportProgress(slot) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')])
    assert.equal(download.suggestedFilename(), `ultra-slot-${slot}.json`)
    return JSON.parse(await readFile(await download.path(), 'utf8'))
  }
  async function importProgress(value) {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), page.click('#import')])
    await picker.setFiles({
      name: 'story.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    })
  }
  await state('battle/command')
  await checkFonts(page, ['.keygroup span', '#save', '#language', '#trial', '[data-mode=practice]'])
  assert.equal(
    await page.evaluate(() => {
      const c = document.querySelector('canvas').getContext('2d')
      return c.getImageData(1, 271, 1, 1).data[1]
    }),
    234,
  )
  await page.selectOption('#trial', 'twins')
  await page.selectOption('#trial', 'warden')
  await page.click('#options')
  await page.locator('#music').fill('31')
  await state('battle/command/true/true')
  // 同一事件循环内紧跟关闭命令的键也必须有效。随后浏览器异步派发 close 时不能再清空输入。
  assert.ok(
    await page.evaluate(() => {
      document.querySelector('#close').click()
      const event = new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true, cancelable: true })
      window.dispatchEvent(event)
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyP', bubbles: true }))
      return !document.querySelector('#settings').open && event.defaultPrevented
    }),
  )
  // 设置界面的上一帧本来就显示暂停。先让新按键被消费，防止两次 P 合并成一次。
  await page.evaluate(nextInputStep)
  assert.match(await page.getAttribute('#screen', 'data-state'), /^battle\/command\/true\/true\//)
  await press('p')
  await state('battle/command/false/true')
  await press('m')
  await state('battle/command/false/false')
  // 三人防御 → 计时弹幕 → 进入下一轮。
  for (let i = 0; i < 3; i++) await press('ArrowLeft', 'z')
  await state('battle/log')
  await press('z')
  await state('battle/wave')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(240)
  await page.keyboard.up('ArrowLeft')
  await state('battle/command')
  await mode('world')
  await state('world/map')
  await page.click('#bag')
  await state('world/bag')
  await press('ArrowRight')
  await state('world/gear')
  await press('x')
  await state('world/map')
  await page.click('#save')
  await page.click('#options')
  const pier = await exportProgress(1)
  assert.equal(pier.world.room, 'pier')
  await page.click('#close')
  await press('z')
  await state('world/dialogue')
  await press('x', 'z')
  await state('world/command')
  // 两次行动积累饶恕值，第三人饶恕。
  for (let i = 0; i < 2; i++) await press('ArrowRight', 'z', 'z', 'z')
  await press('ArrowLeft', 'ArrowLeft', 'z', 'z')
  await state('world/log')
  await press('z')
  await state('world/won')
  await press('z')
  await state('world/dialogue')
  await page.click('#load')
  await state('world/map')
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => document.querySelector('#screen').dataset.state.endsWith('/cape'))
  await page.keyboard.up('ArrowRight')
  // 第二槽保存海岬，第一槽仍是码头。导入只替换运行中的进度。
  await page.click('#options')
  await page.selectOption('#slot', '1')
  assert.match(await page.textContent('#result'), /暂无存档/)
  await page.click('#close')
  await page.click('#save')
  await page.click('#options')
  assert.match(await page.textContent('#result'), /海岬夜市/)
  await page.selectOption('#language', 'en')
  assert.equal(await page.textContent('#result'), 'Saved · Cape Market')
  await page.selectOption('#language', 'ja')
  assert.match(await page.textContent('#result'), /岬の夜市/)
  await page.selectOption('#language', 'zh-CN')
  const cape = await exportProgress(2)
  assert.equal(cape.world.room, 'cape')
  await importProgress({ ...pier, campaign: { ...pier.campaign, gold: -1 } })
  await page.locator('#result').filter({ hasText: '无效的存档' }).waitFor()
  assert.deepEqual(await exportProgress(2), cape, '拒绝无效 JSON 存档后必须保留完整进度')
  await importProgress(pier)
  await page.waitForSelector('#settings', { state: 'hidden' })
  await room('pier')
  await page.click('#load')
  await room('cape')
  await page.click('#options')
  await page.selectOption('#slot', '0')
  assert.match(await page.textContent('#result'), /星灯码头/)
  await page.click('#close')
  await page.click('#load')
  await room('pier')
  console.log('PASS JSON 导入导出、无效存档保护和双槽独立读写')
  const ending = new Game(project).save()
  const point = { x: 995, y: 303 }
  Object.assign(ending.world, {
    room: 'vault',
    hero: { ...point, dir: 'right' },
    trail: [point],
    flags: ['heard', 'finale', 'sunrise'],
    conversation: { npc: 'end', path: [[0, 0]], waiting: false },
  })
  await page.click('#options')
  await importProgress(ending)
  await state('world/scene')
  await press('x')
  await state('world/dialogue')
  await press('x', 'z')
  await room('vault')
  console.log('PASS 过场读档、跳过演出与继续剧情')
  await mode('practice')
  await press('x', 'x')
  await state('practice/practice/false/false/2/')
  await press('z')
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [url])
  console.log('PASS 离线单页、暂停、声音、三人防御、弹幕、剧情饶恕、存读档、切换地图、重力练习')
  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  touch.on('pageerror', (e) => errors.push(e.message))
  await page.close()
  await touch.goto(url)
  await touch.waitForSelector('#screen[data-state]')
  await checkPad(touch)
  for (const [width, height] of [
    [540, 540],
    [280, 540],
    [640, 360],
    [390, 844],
  ]) {
    await touch.setViewportSize({ width, height })
    await checkPad(touch)
    assert.ok(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    const pad = await touch.locator('#direction').boundingBox()
    assert.ok(pad.y >= 0 && pad.y + pad.height <= height + 1)
  }
  await touch.tap('#options')
  await touch.tap('#project-info summary')
  assert.match(await touch.textContent('#project-info'), /TypeScript.*RPG/)
  await touch.tap('#project-info summary')
  assert.equal(await touch.inputValue('#touch-layout'), 'dpad')
  await touch.selectOption('#touch-layout', 'joystick')
  await touch.tap('#close')
  await checkPad(touch, 'joystick')
  await touch.waitForSelector('canvas[aria-label*="摇杆"]')
  assert.match(await touch.textContent('[data-i18n="site.controls"]'), /摇杆移动/)
  await touch.reload()
  await touch.waitForSelector('#screen[data-state]')
  await checkPad(touch, 'joystick')
  await touch.tap('#options')
  await touch.selectOption('#touch-layout', 'dpad')
  await touch.tap('#close')
  await checkPad(touch)
  await touch.waitForSelector('canvas[aria-label*="十字键"]')
  assert.ok(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await touch.tap('[data-key=ok]')
  await touch.waitForSelector('[data-state^="battle/target"]')
  await touch.tap('[data-key=back]')
  await touch.waitForSelector('[data-state^="battle/command"]')
  assert.deepEqual(errors, [])
  await touch.setViewportSize({ width: 844, height: 390 })
  const dial = await touch.locator('#direction').boundingBox()
  const panel = await touch.locator('canvas').boundingBox()
  const confirm = await touch.locator('[data-key=ok]').boundingBox()
  assert.ok(dial.x + dial.width <= panel.x && confirm.x >= panel.x + panel.width)
  await touch.mouse.move(dial.x + dial.width * 0.85, dial.y + dial.height * 0.5)
  await touch.mouse.down()
  await touch.mouse.move(dial.x + 0.16 * dial.width, dial.y + 0.2 * dial.height)
  await touch.waitForSelector('[data-key=up][data-held]')
  await touch.waitForSelector('[data-key=left][data-held]')
  await touch.mouse.up()
  await touch.waitForSelector('[data-held]', { state: 'detached' })
  await touch.setViewportSize({ width: 390, height: 844 })
  console.log('PASS 手机竖屏确认与返回、横屏控件、滑动斜向输入与释放')
  await touch.goto(url + 'play')
  await touch.waitForSelector('#title')
  await checkFonts(touch, ['#begin', '#save', '#close', '#bag'])
  assert.equal(await touch.isVisible('nav'), false)
  await touch.tap('#begin')
  await touch.waitForSelector('[data-state^="world/map"]')
  await touch.tap('#bag')
  await touch.waitForSelector('[data-state^="world/bag"]')
  assert.ok(await touch.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  await touch.tap('#save')
  await touch.reload()
  await touch.tap('#continue')
  await touch.waitForSelector('[data-state^="world/map"]')
  assert.deepEqual(errors, [])
  console.log('PASS 独立剧情入口、触控背包、标题继续游戏')
  await touch.tap('#options')
  await touch.selectOption('#language', 'ja')
  assert.equal(await touch.title(), '借りものの明日')
  await touch.tap('#close')
  await touch.tap('[data-key=ok]')
  await touch.waitForSelector('[data-state^="world/dialogue"]')
  await touch.tap('[data-key=back]')
  const tapCanvas = async (x, y) => {
    const area = await touch.locator('#screen canvas').boundingBox()
    await touch.touchscreen.tap(area.x + (x * area.width) / 768, area.y + (y * area.height) / 432)
    await touch.evaluate(nextInputStep)
  }
  await tapCanvas(370, 265)
  assert.match(await touch.getAttribute('#screen', 'data-state'), /^world\/dialogue/)
  await tapCanvas(125, 170)
  assert.match(await touch.getAttribute('#screen', 'data-state'), /^world\/dialogue/)
  await tapCanvas(247, 170)
  await touch.waitForSelector('[data-state^="world/command"]')
  await touch.tap('[data-key=ok]')
  await touch.waitForSelector('[data-state^="world/target"]')
  await touch.tap('#options')
  await touch.selectOption('#language', 'en')
  assert.equal(await touch.title(), 'Borrowed Tomorrow')
  await touch.tap('#close')
  await touch.waitForSelector('[data-state^="world/target/false"]')
  await touch.tap('[data-key=back]')
  await touch.waitForSelector('[data-state^="world/command"]')
  assert.deepEqual(errors, [])
  console.log('PASS 日语触屏分支、空白误触防护和选敌时切换英语')
  await touch.close()
  const controller = await browser.newPage()
  controller.on('pageerror', (e) => errors.push(e.message))
  await controller.addInitScript(() => {
    window.pad = {
      mapping: 'standard',
      connected: true,
      buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
      axes: [0, 0],
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] })
  })
  async function button(index, pressed) {
    await controller.evaluate(
      ([n, held]) => {
        window.pad.buttons[n].pressed = held
      },
      [index, pressed],
    )
    await controller.evaluate(nextInputStep)
  }
  await controller.goto(url + 'play')
  await controller.waitForSelector('#begin')
  await button(0, true)
  await controller.waitForSelector('[data-state^="world/map"]')
  await button(0, false)
  await button(9, true)
  await controller.waitForSelector('[data-state^="world/map/true"]')
  await button(9, false)
  await button(9, true)
  await controller.waitForSelector('[data-state^="world/map/false"]')
  await button(9, false)
  await controller.click('#options')
  await button(2, true)
  await controller.click('#close')
  await button(2, false)
  await controller.waitForSelector('[data-state^="world/map/false"]')
  await button(2, true)
  await controller.waitForSelector('[data-state^="world/bag"]')
  assert.deepEqual(errors, [])
  console.log('PASS 标准手柄映射、长按暂停、设置焦点隔离、背包')
  await controller.close()
  await testWorkshop(browser, url + 'debug')
  await hostedBrowser(browser)
} finally {
  await browser?.close()
  server.close()
}
