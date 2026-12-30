/** @file 创作页自定义波次的录像、接触定位、半秒前接手和核验失败处理。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { WaveRun } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { inspectTake, recordingFile } from '../src/maker/recording.ts'

export async function recordWave(page, shot) {
  const hit = (id) => page.click('#' + id)
  const state = (id) => page.waitForSelector('#game[data-state="' + id + '"]')
  const expect = (name) => page.waitForSelector('#rehearsal[data-status=' + name + ']')
  const frame = (f) =>
    page.waitForFunction((n) => Number(document.querySelector('#frame').value) === n, f)
  const cache = () => page.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const load = (json) =>
    page.setInputFiles('#run-file', {
      name: 'wave.json',
      mimeType: 'application/json',
      buffer: Buffer.from(json),
    })
  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent('download'), hit('run-save')])
    return JSON.parse(await readFile(await file.path(), 'utf8'))
  }
  await hit('sample-open')
  await page.click('[data-tab=waves]')
  await hit('demo')
  await state('practice/practice/false')
  await page.locator('#frame').evaluate((el) => {
    el.value = el.max
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await expect('clear')
  assert.ok((await page.locator('#run-cue option').count()) >= 3)
  await hit('run-keep')
  assert.ok(await page.isDisabled('#run-keep'))
  await hit('stop')
  assert.ok(await page.isVisible('#run-replay'))
  await hit('sample-back')
  await page.click('[data-tab=waves]')
  await expect('none')
  await page.fill('#edit-damage', '13')
  assert.ok(await page.isHidden('#demo'))
  const d = await cache()
  const r = new WaveRun(makeGame(d), 'dusk', 0)
  while (r.step()) {}
  const missed = inspectTake(d, 0, r.tape())
  r.dispose()
  assert.equal(missed.status, 'hit')
  const first = missed.cues.find((c) => c.kind === 'hit').frame
  await load(recordingFile(missed))
  await expect('hit')
  await hit('run-lead')
  await state('practice/practice/true')
  await frame(first - 30)
  assert.ok(await page.isDisabled('#run-keep'))
  await hit('run-jump')
  await frame(first)
  assert.match(await page.textContent('#run-cell'), /发射格/)
  await hit('run-cell')
  assert.equal(await page.locator('#matrix [data-origin]:focus').count(), 1)
  const index = missed.cues.find((c) => c.kind === 'hit').cell
  assert.equal(await page.getAttribute('#matrix [data-origin]', 'data-cell'), String(index))
  assert.notEqual(await page.getAttribute('#matrix [data-origin]', 'data-ink'), '.')
  assert.ok(!(await page.locator('#matrix .beat[data-origin]').count()))
  await shot?.('hit')
  await hit('run-lead')
  await frame(first - 30)
  await hit('take')
  await state('practice/practice/false')
  await hit('pause')
  await expect('clip')
  await hit('run-keep')
  await hit('stop')
  await expect('clip')
  const [route] = await Promise.all([page.waitForEvent('download'), hit('run-route')])
  assert.ok(route.suggestedFilename().endsWith('.route.json'))
  const path = await readFile(await route.path(), 'utf8')
  assert.ok(!path.includes(d.id))
  assert.equal(inspectTake(d, 0, JSON.parse(path)).status, 'clip')
  await hit('run-remove')
  await expect('none')
  await load(path)
  await expect('clip')
  const file = await download()
  assert.equal(inspectTake(d, 0, file).status, 'clip')
  assert.deepEqual(await cache(), d)
  await hit('run-remove')
  await expect('none')
  await load(JSON.stringify(file))
  await expect('clip')
  const altered = { ...file, result: { ...file.result, hits: 222 } }
  await load(JSON.stringify(altered))
  await page.waitForSelector('#run-error')
  assert.ok((await page.textContent('#run-error')).includes('不符'))
  assert.deepEqual(await download(), file)
  await page.fill('#edit-damage', '14')
  await expect('none')
  await load(JSON.stringify(file))
  await page.waitForSelector('#run-error')
  assert.ok((await page.textContent('#run-error')).includes('数值'))
  await hit('undo')
  await expect('clip')
  await hit('run-replay')
  await state('practice/practice/true')
  await frame(file.frames)
  assert.ok(await page.isEnabled('#take'))
  await hit('stop')
  // 在自己的新谱上从头到尾录一次。没有危险弹也必须等到自然结束。
  await hit('clear')
  await page.fill('#edit-speed', '300')
  await page.fill('#edit-beat', '300')
  await hit('try')
  await state('practice/practice/true')
  await expect('clear')
  await hit('run-keep')
  await hit('stop')
  assert.ok(await page.isVisible('#run-replay'))
  assert.ok(await page.isHidden('#run-events'))
  await hit('new')
  await state('edit/story')
  console.log('PASS 实测自制谱、示范和短片段，读回、受击前半秒接手、下载、拒绝伪造摘要与过期图样')
}
