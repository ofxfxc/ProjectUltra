/** @file 断网运行成品。只读页面状态和导出的存档，不向游戏注入角色位置、战斗结果或剧情数据。 */
import { openChrome } from '../tools/chrome.mjs'
import { firefox } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const browser = process.env.USE_FIREFOX ? await firefox.launch() : await openChrome()
const page = await browser.newPage({ viewport: { width: 1240, height: 844 }, hasTouch: true })
page.setDefaultTimeout(12000)
const packed = process.argv.includes('--plugins')
const pluginIds = ['example/recall', 'ultra/afterglow', 'ultra/field-notes', 'ultra/intercom']
const slotKey = 'ultra:ultra-nightline-1' + (packed ? '+plugins' + JSON.stringify(pluginIds) : '')
const requests = []
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const view = page.locator('#screen')
const attr = (key) => view.getAttribute('data-' + key)
const stage = () => attr('stage')
const check = async (name) => assert.equal(await stage(), name, await attr('state'))
// 用浏览器时钟推进动画，每帧最多 80ms，仍执行游戏的所有 60Hz 固定步。
async function advance(ms = 48) {
  while (ms > 0) {
    const dt = Math.min(ms, 80)
    await page.clock.fastForward(dt)
    ms -= dt
  }
}
async function press(key = 'z') {
  await page.keyboard.press(key)
  await advance()
}
async function touch(x, y) {
  const area = await page.locator('canvas').boundingBox()
  await page.touchscreen.tap(area.x + (area.width * x) / 768, area.y + (area.height * y) / 432)
  await advance()
}
async function walk(key, ms) {
  await page.keyboard.down(key)
  await advance(ms)
  await page.keyboard.up(key)
  await advance()
}
async function say() {
  await press('x')
  await press()
}
async function talk() {
  for (let i = 0; i < 16; i++) {
    const s = await stage()
    if (s === 'scene') await press('x')
    else if (s === 'dialogue') await say()
    else return
  }
  assert.fail('对话未结束')
}
async function slot() {
  await press('1')
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)), slotKey)
}
try {
  const url = new URL(
    packed
      ? '../dist/web/nightline-plugins.html'
      : process.argv.includes('--compact')
        ? '../dist/web/nightline.html'
        : '../nightline.html',
    import.meta.url,
  )
  url.searchParams.set('lang', 'zh-CN')
  if (!process.env.USE_FIREFOX) {
    const body = await readFile(url)
    url.href = 'http://127.0.0.1/nightline?lang=zh-CN'
    await page.route(url.href, (r) => r.fulfill({ body, contentType: 'text/html;charset=utf-8' }))
  }
  page.on('request', (r) => {
    if (r.url() !== url.href && !/^(blob:|data:)/.test(r.url())) requests.push(r.url())
  })
  const start = new Date('2026-07-01T00:00:00Z')
  await page.clock.install({ time: start })
  await page.clock.pauseAt(new Date(+start + 1000))
  await page.goto(url.href)
  await page.context().setOffline(true)
  await page.locator('#title').waitFor({ state: 'visible' })
  await advance(100)
  assert.equal(await page.title(), '夜间回线')
  await press()
  await advance(64)
  await check('scene')
  await talk()
  await check('map')
  await walk('ArrowRight', 800)
  assert.equal(await attr('nearby'), 'ledger')
  await press()
  await talk()
  assert.ok((await slot()).world.flags.includes('relay.read'))
  await walk('ArrowRight', 1680)
  assert.equal(await attr('nearby'), 'exchange')
  await press()
  await talk()
  await check('command')
  // 队长打开仁慈，动画结束后第二项应是调查解锁的分机。
  await touch(189, 305)
  assert.equal(await attr('activity'), 'nightline/unplug')
  await advance(1950)
  await check('branch')
  await press('ArrowDown')
  await press()
  await check('command')
  // 第二位选择仁慈 -> 饶恕 -> 索影。
  await touch(445, 305)
  await press()
  await check('target')
  await press('ArrowDown')
  await press()
  await check('command')
  // 第三位选择行动 -> 钟尾 -> 接线。第一拍用触屏，其余使用键盘。
  await touch(578, 305)
  await press()
  await check('detail')
  await press('ArrowDown')
  await press()
  assert.equal(await attr('activity'), 'nightline/sync')
  await advance(950)
  await touch(199, 210)
  for (let i = 0; i < 2; i++) {
    await advance(650)
    await press()
  }
  await advance(745)
  await check('log')
  await press()
  await check('speech')
  for (let i = 0; i < 12 && (await stage()) === 'speech'; i++) await press()
  await check('wave')
  for (let i = 0; i < 60 && (await stage()) === 'wave'; i++) await advance(160)
  await check('command')
  await touch(189, 305)
  await check('branch')
  await press()
  await check('target')
  await press()
  for (let i = 0; i < 2; i++) {
    await press('ArrowLeft')
    await press()
  }
  await check('log')
  await press()
  await check('won')
  await press()
  await talk()
  await check('map')
  const save = await slot()
  assert.equal(save.world.objects.find((o) => o.id === 'evidence').data, 'tape')
  assert.ok(save.world.flags.includes('relay.done'))
  // 在接线台前等邮差巡逻过来，中途读档；保持录音与现场实例。
  await walk('ArrowDown', 338)
  await press('2')
  await walk('ArrowDown', 338)
  for (let i = 0; i < 120 && (await attr('nearby')) !== 'courier'; i++) await advance(160)
  assert.equal(await attr('nearby'), 'courier')
  await press()
  await talk()
  await check('map')
  const final = await slot()
  for (const id of ['relay.seen', 'relay.heard', 'relay.final'])
    assert.ok(final.world.flags.includes(id), id)
  await walk('ArrowLeft', 3320)
  assert.equal((await slot()).world.room, 'pier')
  assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-demo-1')), null)
  if (packed) {
    assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-nightline-1')), null)
    assert.equal(final.project, slotKey.slice('ultra:'.length))
    console.log('PASS 四个独立插件共用成品页，原版存档未被改写')
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [])
  console.log(
    '夜间回线 · 单页离线通关。键盘、触摸、抢线、三拍接线、独立攻势、留物、恢复、邮差和回港通过',
  )
} catch (error) {
  console.error(await view.evaluate((el) => ({ ...el.dataset })).catch(() => ''), errors)
  if (process.env.SCREENSHOT) await page.screenshot({ path: process.env.SCREENSHOT })
  throw error
} finally {
  await browser.close()
}
