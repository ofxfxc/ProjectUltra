/** @file 用编辑器输出的实际多层地图做一次批量修改。遇到错误能回到原稿，修复后可以一次撤销。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'

export async function authorWorld(page) {
  const hit = (id) => page.click('#' + id)
  const choose = (id, value) => page.selectOption('#' + id, value)
  const value = (id) => page.inputValue('#' + id)
  const key = (m, name) =>
    m.layers
      .find((l) => l.name === 'anchors')
      .objects.find((o) => o.properties.some((p) => p.name === 'key' && p.value === name))
  const download = async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), hit('tmj-world')])
    const files = unzipSync(await readFile(await dl.path()))
    const read = (name) => JSON.parse(strFromU8(files[name]))
    const maps = read('atlas.world').maps.map((r) => read(r.fileName))
    assert.equal(maps.length, 4)
    const [first, hall] = maps
    const spawn = key(first, 'spawn'),
      west = key(hall, 'prop-west1')
    return { files: [first, hall], spawn, west, pair: [spawn.x, west.x] }
  }
  const title = await value('edit-title')
  await hit('weather-open')
  await page.click('[data-tab="map"]')
  await hit('floor-tab')
  if (!(await page.locator('#tmj').evaluate((e) => e.open))) await page.click('#tmj summary')
  const d = await download()
  assert.deepEqual(d.pair, [384, 84])
  const upload = async (bad) => {
    await page.setInputFiles(
      '#tmj-files',
      d.files.map((m, i) => ({
        name: i + '.tmj',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(m)),
      })),
    )
    await page.waitForFunction(() => !document.getElementById('tmj-world').disabled)
    const result = page.locator('#tmj-result')
    assert.ok(await result.isVisible())
    assert.equal(
      await result.evaluate((e) => e.hasAttribute('data-error')),
      bad,
      await result.textContent(),
    )
    return result.textContent()
  }
  d.spawn.x = 350
  d.west.x = 136
  assert.match(await upload(true), /room-gallery · prop-west1 · \(136, 300\)/)
  await hit('tmj-locate')
  assert.equal(await value('room-list'), 'room-gallery')
  assert.equal(await value('piece-list'), 'prop-west1')
  assert.equal(await value('piece-x'), '84')
  await hit('floor-tab')
  assert.deepEqual((await download()).pair, d.pair)
  d.west.x = 100
  assert.match(await upload(false), /2/)
  assert.ok(await page.locator('#tmj-locate').isHidden())
  assert.deepEqual((await download()).pair, [350, 100])
  await hit('undo')
  assert.deepEqual((await download()).pair, d.pair)
  await page.click('#tmj summary')
  await choose('room-list', 'room-laundry')
  await hit('objects-tab')
  await choose('piece-list', 'prop-carry')
  assert.equal(await value('pin-to'), 'leader')
  assert.ok(await page.isChecked('#pin-across'))
  await page.click('[data-wire=D]')
  await page.click('[data-wire=E]')
  const dx = await value('pin-dx')
  await page.locator('#game').press('ArrowRight')
  assert.equal(Number(await value('pin-dx')), Number(dx) + 1)
  await hit('undo')
  assert.equal(await value('pin-dx'), dx)
  await choose('pin-to', 'prop-peg')
  assert.ok(await page.isDisabled('#pin-across'))
  await choose('piece-list', 'prop-peg')
  await hit('piece-delete')
  await choose('piece-list', 'prop-carry')
  assert.equal(await value('pin-to'), '')
  await hit('undo')
  await choose('piece-list', 'prop-carry')
  assert.equal(await value('pin-to'), 'prop-peg')
  await hit('undo')
  await page.click('[data-tab="story"]')
  await hit('sample-back')
  assert.equal(await value('edit-title'), title)
  console.log('PASS 多图批量导入失败定位、修复、整组回滚；随身物偏移、拆除与恢复')
}
