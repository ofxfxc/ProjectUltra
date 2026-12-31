/** @file 用真实文件走通图集读写、贴图分配和独立撤销。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { unzipSync } from 'fflate'
import { iris } from '../src/maker/art/iris/index.ts'
import { readArtBook } from '../src/author/index.ts'

export async function artBrowser(page) {
  const get = (id) => page.locator('#art-' + id)
  const choose = (id, value) => get(id).selectOption(value)
  const click = (id) => get(id).click()
  const save = async (id) => {
    const [download] = await Promise.all([page.waitForEvent('download'), click(id)])
    return readFile(await download.path())
  }
  const load = async (...files) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), click('load')])
    await picker.setFiles(files)
    await page.waitForFunction(
      () => document.querySelector('#art-dialog').getAttribute('aria-busy') === 'false',
    )
  }
  const send = (name, buffer) => ({
    name,
    mimeType: name.endsWith('.png') ? 'image/png' : 'application/json',
    buffer: Buffer.from(buffer),
  })
  await page.click('[data-tab=story]')
  await click('open')
  assert.equal(await get('role').inputValue(), 'enemy/enemy-0')
  await click('iris')
  await choose('action', 'cast.release')
  assert.equal(await get('frame').getAttribute('max'), '2')
  await click('next')
  const n = await get('frame').inputValue()
  await click('prev')
  assert.notEqual(n, await get('frame').inputValue())
  await get('manage').locator('summary').click()
  const files = unzipSync(await save('package'))
  assert.equal(
    JSON.stringify(JSON.parse(Buffer.from(files['Sprite.sprite.json']).toString())),
    JSON.stringify(iris()),
  )
  await page.keyboard.press('Escape')
  await click('open')
  assert.equal(await get('source').inputValue(), '')
  const png = send('Iris.png', files['Sprite.png'])
  const meta = send('Iris.json', files['Sprite.json'])
  await load(meta)
  assert.ok(await get('message').evaluate((e) => e.hasAttribute('data-error')))
  await load(png, meta)
  assert.equal(await get('source').inputValue(), 'art-1')
  await choose('action', 'hurt')
  await choose('clip', 'ready')
  await get('rate').fill('135')
  await get('rate').press('Tab')
  await get('flip').check()
  await get('cut').locator('summary').click()
  await get('tag').fill('salute')
  await click('clear-cells')
  await click('pick-cells')
  const screen = await get('canvas').boundingBox()
  const cell = async (x, y) =>
    page.mouse.click(
      screen.x + (screen.width * (118 + ((x + 0.5) * 148) / 8)) / 384,
      screen.y + (screen.height * (8 + ((y + 0.5) * 240) / 13)) / 256,
    )
  await cell(0, 0)
  await cell(1, 0)
  await cell(7, 12)
  assert.equal(await get('order').inputValue(), '1,2,104')
  await click('back-cell')
  assert.equal(await get('order').inputValue(), '1,2')
  await click('apply')
  assert.ok(await get('discard').isVisible())
  await choose('role', 'walker/lan')
  assert.equal(await get('role').inputValue(), 'enemy/enemy-0')
  assert.equal(await get('tag').inputValue(), 'salute')
  await click('discard')
  assert.equal(await get('tag').inputValue(), 'ready')
  await get('tag').fill('salute')
  await get('order').fill('1-99999')
  await click('write')
  assert.ok(await get('message').evaluate((e) => e.hasAttribute('data-error')))
  await get('order').fill('1-4,3,2')
  await click('write')
  assert.equal(await get('clip').inputValue(), 'salute')
  assert.equal(await get('frame').getAttribute('max'), '6')
  await click('undo')
  assert.equal(await get('clip').inputValue(), 'ready')
  await click('redo')
  await get('cut').locator('summary').click()
  await get('keys').locator('summary').click()
  await choose('key-index', '2')
  assert.equal(await get('frame').inputValue(), '2')
  await get('ms').fill('75')
  // details 的 toggle 作为单独任务到达，可能晚于选帧和首个输入。不能冲掉尚未 blur 的改动。
  await get('keys').evaluate((panel) => panel.dispatchEvent(new Event('toggle')))
  assert.equal(await get('ms').inputValue(), '75')
  await get('ms').press('Tab')
  assert.equal(await get('ms').inputValue(), '75')
  await get('cue').fill('doorbell')
  await get('cue').press('Tab')
  await choose('ease', 'out')
  await choose('follow', 'ready')
  assert.equal(await get('cycles').inputValue(), '1')
  await get('key-ping').check()
  await click('prev')
  await click('prev')
  assert.equal(await get('key-index').inputValue(), '2')
  assert.equal(await get('frame').inputValue(), '10')
  assert.equal(await get('cue').inputValue(), 'doorbell')
  await get('keys').locator('summary').click()
  await click('event-mode')
  const inputs = await get('action')
    .locator('option')
    .evaluateAll((nodes) => nodes.map((o) => o.value))
  for (const name of ['self/wound', 'ally/wound', 'opponent/wound', 'self/cast', 'opponent/assist'])
    assert.ok(inputs.includes(name))
  assert.ok(!inputs.includes('self/assist'))
  await choose('action', 'targetAttack')
  await choose('clip', 'salute')
  await click('next')
  assert.equal(await get('flag').innerText(), '◆ doorbell')
  await choose('until', 'targetExit')
  await choose('stance', '/ready')
  await choose('stance', 'reset')
  await click('undo')
  assert.equal(await get('stance').inputValue(), '/ready')
  await choose('output-0', 'sound/bellLow')
  await choose('output-1', 'switch/F/toggle')
  await choose('clip', 'idle')
  assert.ok(await get('event-tip').evaluate((e) => e.hasAttribute('data-missing')))
  await click('undo')
  assert.equal(await get('output-0').inputValue(), 'sound/bellLow')
  await click('auto-mode')
  assert.equal(await get('clip').inputValue(), 'salute')
  await choose('role', 'walker/lan')
  await choose('source', 'art-1')
  await choose('action', 'walk.right')
  assert.equal(await get('current').innerText(), 'walk.right → walk.left')
  await get('walkCycle').fill('48')
  await get('walkCycle').press('Tab')
  await get('runCycle').fill('64')
  await get('runCycle').press('Tab')
  await choose('role', 'portrait/guide')
  await choose('source', 'art-1')
  await choose('action', 'talk')
  await get('dy').fill('-3')
  await get('dy').press('Tab')
  const bytes = await save('save')
  const book = readArtBook(JSON.parse(bytes))
  assert.equal(book.sources.length, 1)
  const salute = book.sources[0].asset.clips.salute
  assert.equal(salute.frames[1].duration, 0.075)
  assert.equal(salute.frames[1].cue, 'doorbell')
  assert.equal(salute.frames[1].ease, 'out')
  assert.equal(salute.next, 'ready')
  assert.equal(book.bindings['enemy/enemy-0'].aliases.hurt, 'salute')
  assert.deepEqual(book.bindings['enemy/enemy-0'].routes, [
    {
      input: 'targetAttack',
      until: 'targetExit',
      stance: 'ready',
      clip: 'salute',
      outputs: [
        { cue: 'doorbell', signal: 'sound/bellLow' },
        { cue: 'doorbell', signal: 'switch/F/toggle' },
      ],
    },
  ])
  assert.equal(book.bindings['enemy/enemy-0'].rate, 135)
  assert.equal(book.bindings['enemy/enemy-0'].flip, true)
  assert.equal(book.bindings['portrait/guide'].dy, -3)
  assert.equal(book.bindings['walker/lan'].walkCycle, 48)
  assert.equal(book.bindings['walker/lan'].runCycle, 64)
  await click('cancel')
  await page.click('[data-tab=look]')
  await page.click('#look-art')
  await load(send('star.art.json', bytes))
  await click('apply')
  await page.click('#undo')
  await page.click('#look-art')
  assert.equal(await get('source').inputValue(), '')
  await click('cancel')
  await page.click('#redo')
  await page.click('#look-art')
  assert.equal(await get('source').inputValue(), 'art-1')
  await click('cancel')
  console.log('PASS 原画 · 读写 PNG、标签与画册，动作编排、镜像、独立撤销及整稿重做')
  return book
}
