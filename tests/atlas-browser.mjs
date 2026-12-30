/** @file 由作者添加两扇互通的门，独立页面穿门、存读档再原路返回。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { nextInputStep } from './input-step.mjs'

export async function authorAtlas(p) {
  if (await p.isVisible('dialog[open]')) await p.click('#close')
  const click = (s) => p.click('#' + s),
    choose = (s, v) => p.selectOption('#' + s, v)
  const value = (s) => p.inputValue('#' + s)
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  await choose('lang', 'zh-CN')
  await click('new')
  await p.click('[data-tab=map]')
  await click('room-add')
  const id = await value('room-list')
  assert.match(id, /^room-/)
  const d = await read()
  assert.equal(d.pieces[0].route.to, id)
  assert.equal(d.pieces[0].route.anchor, d.rooms[0].pieces[0].id)
  assert.equal(await value('door-to'), 'pier')
  await click('room-more')
  await p.fill('#room-place', '西岸 · 回声走廊')
  await p.locator('#room-place').blur()
  await choose('room-facing', 'left')
  await climate(p, read)
  await click('room-more')
  assert.equal((await read()).rooms[0].map.facing, 'left')
  await choose('door-effect', 'curtain')
  await p.fill('#door-stride', '73')
  await click('body-on')
  assert.equal(await value('body-w'), '24')
  await p.fill('#body-x', '-16')
  await p.fill('#body-w', '32')
  await p.fill('#body-y', '-8')
  await p.fill('#body-h', '16')
  await choose('door-require', 'D')
  await p.fill('#piece-text', '请先拉下门口的手柄。')
  await choose('door-unless', 'true')
  await click('door-open')
  assert.equal(await value('room-list'), 'pier')
  assert.equal(await value('door-to'), id)
  assert.equal(await value('door-require'), '')
  await click('door-open')
  assert.equal(await value('room-list'), id)
  assert.equal(await value('door-require'), 'D')
  await choose('door-require', '')
  await click('floor-tab')
  await p.click('#objects-tab')
  await choose('piece-template', 'save')
  await click('piece-add')
  await p.fill('#piece-label', '回声灯')
  await click('room-more')
  await click('room-copy')
  const clone = await read()
  assert.deepEqual(clone.rooms[0].climate, clone.rooms[1].climate)
  assert.notEqual((await read()).rooms[0].pieces[1].id, (await read()).rooms[1].pieces[1].id)
  const twin = await value('room-list')
  assert.notEqual(twin, id)
  assert.equal(await p.locator('#room-grid button').count(), 3)
  await click('room-remove')
  assert.equal(await p.locator('#room-grid button').count(), 2)
  await click('undo')
  assert.equal(await p.locator('#room-grid button').count(), 3)
  await click('redo')
  assert.equal(await p.locator('#room-grid button').count(), 2)
  await choose('room-list', id)
  await click('room-more')
  await click('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const draft = importFile(html)
  assert.equal(draft.rooms.length, 1)
  assert.equal(draft.rooms[0].place['zh-CN'], '西岸 · 回声走廊')
  assert.equal(draft.rooms[0].pieces[0].route.effect, 'curtain')
  assert.equal(draft.rooms[0].pieces[0].route.stride, 73)
  assert.deepEqual(draft.rooms[0].pieces[0].body, { x: -16, y: -8, w: 32, h: 16 })
  assert.equal(draft.rooms[0].pieces[1].act, 'save')
  assert.deepEqual(draft.rooms[0].climate, clone.rooms[0].climate)
  await roundTrip(p.context().browser(), html, id)
  console.log('PASS 地图册、锁门、撤销复制、发行、独立页面往返与跨房间读档')
}

/** @brief 每次重开均读取同一个发行文件，禁止请求其他资源，只有存档随同源页面保留。 */
async function roundTrip(browser, html, id) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 820 } })
  const url = 'https://atlas.invalid/'
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (route) => {
    if (route.request().url() === url)
      return route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
    errors.push(route.request().url())
    return route.abort()
  })
  const walk = async () => {
    await page.keyboard.down('ArrowLeft')
    try {
      // 门是实体。持续向左移动至门边，保持朝向，无需精确到某个动画帧。
      await page.evaluate(async () => {
        const tick = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const start = await tick()
        let frames = 0
        while ((await tick()) - start < 750 || frames < 12) frames++
      })
    } finally {
      await page.keyboard.up('ArrowLeft')
    }
    await page.evaluate(nextInputStep)
  }
  const enter = async () => {
    await page.keyboard.press('z')
    await page.evaluate(nextInputStep)
    await page.click('[data-store=save]')
    await page.evaluate(nextInputStep)
    return page.evaluate(
      () =>
        JSON.parse(
          localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('ultra:pier-'))),
        )?.world.room,
    )
  }
  try {
    await page.goto(url)
    await page.locator('canvas').first().waitFor()
    await page.context().setOffline(true)
    await walk()
    assert.equal(await enter(), id)
    await page.context().setOffline(false)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.context().setOffline(true)
    await page.click('[data-store=load]')
    await page.evaluate(nextInputStep)
    await walk()
    assert.equal(await enter(), 'pier')
    assert.deepEqual(errors, [])
  } finally {
    await page.close()
  }
}

/** @brief 真实输入、重排、试灯与删除保持相同条件，撤销与重新打开仍能选中规则。 */
async function climate(p, read) {
  const click = (s) => p.click('#' + s)
  const choose = (s, v) => p.selectOption('#' + s, v)
  const match = () => p.textContent('#sky-active')
  const rows = async () => (await read()).rooms[0].climate
  await p.click('#climate summary')
  await click('sky-add')
  await choose('sky-kind', 'rain')
  await p.fill('#sky-density', '72')
  await p.fill('#sky-wind', '-52')
  await p.fill('#sky-wash', '12')
  await p.evaluate(() => {
    const c = document.getElementById('sky-tint')
    c.value = '#123abc'
    c.dispatchEvent(new Event('input'))
  })
  await choose('sky-song', 'quiet')
  assert.deepEqual((await rows())[0], {
    kind: 'rain',
    density: 72,
    wind: -52,
    tint: '#123abc',
    wash: 12,
    song: 'quiet',
    fade: 800,
  })
  await click('sky-add')
  await choose('sky-kind', 'petals')
  assert.equal((await rows())[1].when, 'safe')
  assert.match(await match(), /雨/)
  const snapshot = await read()
  await click('sky-preview')
  assert.match(await match(), /花瓣/)
  assert.deepEqual(await read(), snapshot)
  await click('sky-up')
  assert.match(await match(), /雨/)
  await click('sky-down')
  await choose('sky-unless', 'true')
  assert.match(await match(), /雨/)
  await click('sky-preview')
  assert.match(await match(), /花瓣/)
  await choose('sky-gate', '')
  assert.equal((await rows())[1].unless, undefined)
  await click('sky-remove')
  assert.equal((await rows()).length, 1)
  await click('undo')
  assert.equal((await rows()).length, 2)
  await choose('sky-list', '1')
  await choose('sky-gate', 'H')
  await click('sky-preview')
  assert.match(await match(), /花瓣/)
  await p.click('#climate summary')
}
