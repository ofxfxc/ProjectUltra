/** @file 检验作者能把同一张地图交给 Tiled 编辑，再带回当前剧本。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import { gardenId } from '../src/kit/index.ts'

/** @brief 调用时已进入月池模板，返回时还原原草稿和地面。 */
export async function exchangeFloor(page) {
  const snapshot = () => page.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const original = await snapshot()
  await page.click('#tmj summary')
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#tmj-export')])
  assert.equal(download.suggestedFilename(), original.id + '-Tiled.zip')
  const files = unzipSync(await readFile(await download.path()))
  assert.deepEqual(Object.keys(files).sort(), ['README.txt', 'garden.png', 'ground.tmj'])
  const instructions = strFromU8(files['README.txt'])
  for (const token of ['简体中文', 'English', '日本語', 'ground.tmj', 'plates'])
    assert.ok(instructions.includes(token))
  const png = Buffer.from(files['garden.png'])
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  assert.equal(png.readUInt32BE(16), 192)
  assert.equal(png.readUInt32BE(20), 96)
  const map = JSON.parse(strFromU8(files['ground.tmj']))
  const result = page.locator('#tmj-result')
  async function upload(value, error) {
    const buffer = Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))
    await page.setInputFiles('#tmj-picker', { name: 'ground.tmj', mimeType: 'application/json', buffer })
    await page.waitForFunction(() => !document.getElementById('tmj-import').disabled)
    assert.equal(await result.isVisible(), true)
    assert.equal(
      await result.evaluate((el) => el.hasAttribute('data-error')),
      error,
      await result.textContent(),
    )
    if (error) assert.deepEqual(await snapshot(), original)
  }
  await upload('oops', true)
  await upload(' '.repeat(512 * 1024), true)
  const ground = map.layers.find((l) => l.name === 'base')
  const spawn = original.map.spawn
  const i = Math.floor(spawn.y / 24) * 32 + Math.floor(spawn.x / 24)
  const saved = ground.data[i]
  ground.data[i] = 17
  await upload(map, true)
  ground.data[i] = saved
  ground.data[0] = 0
  await upload(map, true)
  assert.match(await result.textContent(), /base \(0, 0\)/)
  ground.data[0] = 14
  const plate = map.layers.find((l) => l.name === 'plates').objects[0]
  plate.name = 'G'
  plate.properties.find((p) => p.name === 'edge').value = 'leave'
  const expected = structuredClone(original)
  expected.map.ground.base[0] = gardenId('petals')
  Object.assign(expected.map.ground.plates[0], { channel: 'G', edge: 'leave' })
  await upload(map, false)
  assert.deepEqual(await snapshot(), expected)
  await page.click('#undo')
  assert.deepEqual(await snapshot(), original)
  await page.click('#tmj summary')
  console.log('PASS Tiled 地面、图集及三语说明，拒绝非法或冲突文件，保留剧本和站位，编辑踏板后可撤销')
}
