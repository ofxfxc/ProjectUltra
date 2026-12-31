/** @file 从空白作品编写、预演并导出一份带碰撞因果的谱面，使用实测录像反查来源。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { encodePng, spritePixels } from '../src/author/index.ts'
import { WaveRun } from '../src/engine/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { inspectTake, recordingFile } from '../src/maker/recording.ts'
import { nextInputStep } from './input-step.mjs'
import { importFile } from '../src/maker/files.ts'

async function drag(p, key, x, y, dx, dy) {
  const ptr = p.locator(key)
  await ptr.scrollIntoViewIfNeeded()
  const rect = await ptr.boundingBox()
  const left = rect.x + x * rect.width,
    top = rect.y + y * rect.height
  await p.mouse.move(left, top)
  await p.mouse.down()
  await p.mouse.move(left + dx, top + dy, { steps: 4 })
  await p.mouse.up()
}

export async function authorChart(p, photo = async () => {}) {
  const hit = (id) => p.click('#' + id)
  const edit = (id) => hit('chart-' + id)
  const v = (k) => p.inputValue('#chart-' + k)
  const fill = (k, n) => p.fill('#chart-' + k, String(n))
  const set = (k, value) => p.selectOption('#chart-' + k, value)
  const tab = (key) => p.click('[data-ctab="' + key + '"]')
  const page = (key) => p.click('[data-tab="' + key + '"]')
  const frame = (n) => p.waitForSelector('#chart-view[aria-busy=false][data-frame="' + n + '"]')
  const cache = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const tracks = () => p.locator('.chart-track').count()
  const unique = async () =>
    assert.deepEqual(
      await p.evaluate(() => {
        const seen = new Set()
        return [...document.querySelectorAll('#chart-dialog [id]')]
          .map((node) => node.id)
          .filter((id) => seen.has(id) || !seen.add(id))
      }),
      [],
    )
  const select = (i) => p.locator('.track-title').nth(i).click()
  if (await p.isVisible('#close')) await hit('close')
  await hit('new')
  await p.setViewportSize({ width: 1388, height: 900 })
  await p.selectOption('#lang', 'zh-CN')
  await page('waves')
  await edit('open')
  await set('sketch', 'beam')
  assert.equal(await tracks(), 4)
  const previous = (await cache()).art
  await select(1)
  await tab('image')
  await p.click('[data-glint="bubble"]')
  await edit('cancel')
  assert.deepEqual((await cache()).art, previous)
  assert.equal((await cache()).waves[0].chart, undefined)
  await edit('open')
  assert.equal(await tracks(), 0)
  await edit('grid')
  await fill('span-ms', 2500)
  await edit('add-fire')
  await frame(1)
  const preview = '#chart-preview'
  const area = await p.locator(preview).boundingBox()
  await drag(p, preview, 0.5, 0.2, (area.width * 24) / 768, (area.height * 20) / 320)
  assert.equal(await v('x'), '60')
  assert.equal(await v('y'), '10')
  await edit('undo')
  assert.equal(await v('x'), '50')
  assert.equal(await v('y'), '0')
  await drag(p, '.track-span', 0.25, 0.5, 107, 0)
  await tab('timing')
  assert.ok(Number(await v('at')) >= 300)
  await edit('undo')
  assert.equal(await v('at'), '0')
  await p.locator('.track-span').press('ArrowRight')
  assert.equal(await v('at'), '50')
  await edit('undo')
  await fill('name', '回声 <a>')
  await tab('fire')
  await unique()
  await fill('count', 1)
  await fill('repeat', 1)
  await fill('y', 50)
  await tab('motion')
  await fill('speed', 0)
  await tab('body')
  await set('shape', 'capsule')
  await unique()
  await fill('length', 12)
  await fill('warning', 180)
  await photo('body')
  await tab('image')
  await p.setInputFiles('#chart-image-file', {
    name: 'oops.png',
    mimeType: 'image/png',
    buffer: Buffer.from([1, 2, 3]),
  })
  await p.waitForSelector('#chart-fields [role=alert]:not(:empty)')
  const png = await encodePng({ width: 6, height: 3, data: new Uint8Array(6 * 3 * 4).fill(250) })
  await p.setInputFiles('#chart-image-file', {
    name: '<x>.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png),
  })
  await p.waitForSelector('#chart-image-clip')
  assert.equal(await v('image-clip'), 'idle')
  assert.equal(await p.locator('#chart-fields x').count(), 0)
  await edit('undo')
  assert.equal(await v('image-source'), '')
  await edit('redo')
  assert.equal(await v('image-clip'), 'idle')
  await p.click('[data-glint="lantern"]')
  assert.equal(await v('image-clip'), 'lantern')
  await set('image-draw', 'over')
  await fill('image-rate', 150)
  await unique()
  await photo('art')
  await edit('chain')
  assert.equal(await v('source'), 'cue-1')
  await set('on', 'hit')
  await fill('at', 120)
  await tab('fire')
  assert.equal(await v('anchor'), 'contact')
  await fill('name', '裂片')
  await fill('count', 8)
  await tab('body')
  await set('rule', 'tp')
  await tab('image')
  await p.click('[data-glint="token"]')
  assert.equal(await p.inputValue('#chart-image-fit'), 'frame')
  await set('image-fit', 'contain')
  await set('image-turn', 'flight')
  await fill('image-scale', 145)
  await unique()
  await select(0)
  await edit('remove')
  assert.equal(await tracks(), 2)
  assert.match(await p.textContent('#chart-notice'), /裂片/)
  await edit('add-mark')
  await fill('name', '闸门')
  await set('sound', 'shutter')
  await set('channel', 'H')
  await set('write', 'toggle')
  await tab('timing')
  await set('source', 'cue-1')
  await set('on', 'hit')
  await fill('limit', 1)
  await edit('after')
  assert.equal(await tracks(), 3)
  await edit('begin')
  await frame(0)
  await edit('file')
  await fill('credit', '月灯 <a> · CC0')
  const [pattern] = await Promise.all([p.waitForEvent('download'), edit('save-file')])
  assert.ok(pattern.suggestedFilename().endsWith('.chart.json'))
  const bytes = await readFile(await pattern.path())
  const data = JSON.parse(bytes)
  assert.equal(data.backing, undefined)
  const mode = () => p.textContent('#chart-wave')
  const before = await mode()
  await edit('include')
  const [whole] = await Promise.all([p.waitForEvent('download'), edit('save-file')])
  const settings = JSON.parse(await readFile(await whole.path(), 'utf8')).backing
  assert.equal(settings.mode, 'free')
  assert.equal(settings.columns.length, 8)
  assert.equal(data.chart.credit, '月灯 <a> · CC0')
  assert.equal(data.sources.length, 1)
  assert.equal(data.sources[0].asset.clips.token.frames.length, 4)
  const upload = (buffer) =>
    p.setInputFiles('#chart-file-input', {
      name: '<x>.chart.json',
      mimeType: 'application/json',
      buffer,
    })
  await upload(Buffer.from('{"format":"ultra.chart/1"}'))
  // Checking… is also non-empty. Wait for a completed read and verify the actual diagnostic.
  await p.waitForSelector('#chart-pick:enabled')
  assert.match(await p.textContent('#chart-file-state'), /未能读取弹幕文件/)
  assert.ok(await p.isHidden('#chart-incoming'))
  // Reverse completion order deterministically. The superseded failure must leave the latest import alone.
  await p.evaluate(() => {
    const original = File.prototype.text
    File.prototype.text = async function () {
      File.prototype.text = original
      await new Promise((resolve) => {
        window.releaseChartRead = resolve
      })
      return 'null'
    }
  })
  await upload(Buffer.from('null'))
  await p.waitForSelector('#chart-pick:disabled')
  await upload(bytes)
  await p.waitForSelector('#chart-incoming')
  await p.evaluate(async () => {
    window.releaseChartRead()
    delete window.releaseChartRead
    await new Promise((resolve) => requestAnimationFrame(resolve))
  })
  assert.equal(await p.textContent('#chart-file-state'), '')
  assert.ok(await p.isVisible('#chart-incoming'))
  assert.ok(await p.isHidden('#chart-file-whole'))
  assert.equal(await p.textContent('#chart-ports'), 'H')
  assert.ok(!(await p.isChecked('#chart-connect')))
  assert.equal(await p.locator('#chart-transfer a, #chart-transfer x').count(), 0)
  await photo('file')
  await edit('file-join')
  assert.equal(await tracks(), 6)
  await select(5)
  assert.notEqual(await v('channel'), 'H')
  await edit('undo')
  assert.equal(await tracks(), 3)
  const other = Buffer.from(
    JSON.stringify({ ...data, backing: { ...settings, mode: 'guard', beat: 971 } }),
  )
  await edit('file')
  assert.ok(!(await p.isChecked('#chart-include')))
  await upload(other)
  await p.waitForSelector('#chart-file-whole')
  assert.match(await p.textContent('#chart-backing'), /举盾.*971 ms/)
  await edit('file-whole')
  assert.match(await mode(), /举盾/)
  assert.equal((await cache()).waves[0].mode, 'free')
  await edit('undo')
  assert.equal(await mode(), before)
  await edit('redo')
  assert.match(await mode(), /举盾/)
  await edit('undo')
  await edit('file')
  await upload(other)
  await p.waitForSelector('#chart-incoming')
  await edit('connect')
  await edit('file-replace')
  assert.equal(await mode(), before)
  assert.equal(await tracks(), 3)
  await select(2)
  assert.equal(await v('channel'), 'H')
  await edit('begin')
  await frame(0)
  await edit('next')
  await frame(1)
  await edit('back')
  await frame(0)
  await edit('play')
  await p.waitForFunction(() => Number(document.querySelector('#chart-view').dataset.frame) > 23)
  await edit('play')
  await photo('trigger')
  await edit('control')
  await edit('play')
  await p.waitForFunction(() => !document.querySelector('#chart-forget').disabled)
  await edit('play')
  await edit('control')
  await edit('forget')
  await frame(0)
  await edit('apply')
  const d = await cache(),
    chart = d.waves[0].chart
  assert.equal(chart.grid, false)
  assert.equal(chart.credit, '月灯 <a> · CC0')
  assert.deepEqual(
    chart.cues.map((c) => c.id),
    ['cue-1', 'cue-2', 'cue-3'],
  )
  assert.equal(chart.cues[1].when.on, 'hit')
  assert.equal(d.art.sources.length, 1)
  assert.equal(chart.cues[0].image.source, d.art.sources[0].id)
  assert.equal(chart.cues[0].image.rate, 150)
  assert.equal(chart.cues[0].image.draw, 'over')
  assert.equal(chart.cues[1].image.clip, 'token')
  assert.equal(chart.cues[1].image.fit, 'contain')
  assert.equal(chart.cues[1].image.turn, 'flight')
  assert.equal(chart.cues[1].image.scale, 145)
  assert.equal(chart.cues[2].send.write, 'toggle')
  assert.equal(chart.cues[0].title, '回声 <a>')
  assert.ok(await p.isHidden('#matrix'))
  await hit('undo')
  assert.ok(await p.isVisible('#matrix'))
  assert.deepEqual((await cache()).art, previous)
  await hit('redo')
  assert.deepEqual((await cache()).waves[0].chart, chart)
  const run = new WaveRun(makeGame(d), 'dusk', 0)
  while (run.step()) {}
  const take = inspectTake(d, 0, run.tape())
  run.dispose()
  assert.equal(take.status, 'hit')
  const at = take.cues.find((c) => c.kind === 'hit')
  assert.equal(at.cue, 'cue-1')
  await p.setInputFiles('#run-file', {
    name: 'take.json',
    mimeType: 'application/json',
    buffer: Buffer.from(recordingFile(take)),
  })
  await p.waitForSelector('#rehearsal[data-status=hit]')
  assert.match(await p.textContent('#run-cell'), /发射轨.*回声/)
  await hit('run-cell')
  await frame(at.frame)
  assert.equal(await v('name'), '回声 <a>')
  assert.match(await p.textContent('#chart-live'), /受击 1/)
  await edit('cancel')
  // 独立试躲同样应在接触后标记处暂停，记录中的帧与录像帧一致。
  await p.selectOption('#trace-watch', 'mark')
  await hit('try')
  await p.waitForSelector('#trace-result[data-hit]')
  const stopped = Number(await p.getAttribute('#trace-result', 'data-frame'))
  assert.ok(stopped >= at.frame)
  assert.equal(Number(await p.inputValue('#frame')), stopped)
  await hit('trace-open')
  assert.match(await p.textContent('#trace-text'), /闸门/)
  await hit('trace-visit')
  assert.equal(await v('name'), '闸门')
  await edit('cancel')
  await p.selectOption('#trace-watch', 'off')
  await page('map')
  if (await p.isHidden('#wire-open')) await hit('room-more')
  await hit('wire-open')
  await p.click('#wire-index button[data-circuit=H]')
  await p.click('#wire-sources button[data-kind=chart]')
  assert.equal(await v('name'), '闸门')
  assert.equal(await v('channel'), 'H')
  await photo('source')
  await edit('cancel')
  await page('waves')
  await p.selectOption('#lang', 'en')
  await edit('open')
  await edit('clear')
  assert.equal((await cache()).waves[0].chart, undefined)
  await hit('undo')
  await edit('open')
  await p.setViewportSize({ width: 390, height: 844 })
  await set('sketch', 'orbit')
  await p.waitForFunction(() => document.querySelector('#chart-preview').height > 320)
  await photo('mobile')
  await p.keyboard.press('Escape')
  await p.selectOption('#lang', 'ja')
  await edit('open')
  await select(1)
  await tab('timing')
  assert.equal(await v('on'), 'hit')
  await edit('cancel')
  await p.setViewportSize({ width: 1360, height: 877 })
  await hit('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const back = importFile(html)
  assert.deepEqual(back.waves[0].chart, chart)
  assert.equal(back.art.sources[0].asset.pixels, d.art.sources[0].asset.pixels)
  if (await p.isVisible('#close')) await hit('close')
  back.waves[0].chart.cues[1].image.clip = 'lost-tag'
  await p.setInputFiles('#file', {
    name: 'missing.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(back)),
  })
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('ultra:maker:pier:1')).waves[0].chart.cues[1].image.clip ===
      'lost-tag',
  )
  await hit('export')
  assert.match(await p.textContent('#invalid'), /cue-2/)
  assert.equal(await p.textContent('#talk-fix'), '発射トラックを開く')
  assert.ok(await p.isDisabled('dialog [data-download=html]'))
  assert.ok(await p.isEnabled('dialog [data-download=json]'))
  await hit('talk-fix')
  assert.equal(await v('name'), '裂片')
  assert.equal(await v('image-clip'), 'lost-tag')
  await set('image-clip', 'token')
  await edit('apply')
  assert.deepEqual((await cache()).waves[0].chart, chart)
  await hit('export')
  assert.ok(await p.isEnabled('dialog [data-download=html]'))
  await hit('close')
  await hit('new')
  console.log('PASS 拖动握点、吸附与撤销、母弹事件、帧定位、信号反查、三语切换和独立游戏回读')
  return html
}

/** @brief 发布的单页中确实发生受击，触发的标记随战果写入存档。 */
export async function playChart(browser, html) {
  const p = await browser.newPage({ viewport: { width: 1040, height: 780 } })
  const errors = []
  const url = 'https://chart.invalid/'
  try {
    p.setDefaultTimeout(30000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (r) => {
      if (r.request().url() === url)
        return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
      errors.push(r.request().url())
      return r.abort()
    })
    // 记录游戏实际提交给画布的铜钱帧，避免仅验证了数据、未挂载实战画笔。
    const item = importFile(html)
    const asset = item.art.sources[0].asset
    const { width, height, data } = spritePixels(asset)
    assert.equal(item.waves[0].chart.cues[1].image.fit, 'contain')
    // 独立逐像素取边界，检测实战是否画出了正确的裁片。不能用运行时自己的测量结果当预期。
    const rects = asset.clips.token.frames.map(({ value: { x, y, w, h } }) => {
      let left = x + w,
        right = x - 1,
        top = y + h,
        bottom = y - 1
      for (let row = y; row < y + h; row++)
        for (let col = x; col < x + w; col++) {
          if (!data[(row * width + col) * 4 + 3]) continue
          left = Math.min(left, col)
          right = Math.max(right, col)
          top = Math.min(top, row)
          bottom = Math.max(bottom, row)
        }
      assert.ok(right >= left && bottom >= top, 'each token frame has visible art')
      return [left, top, right - left + 1, bottom - top + 1]
    })
    await p.addInitScript(
      ({ width, height, rects }) => {
        const orig = CanvasRenderingContext2D.prototype.drawImage
        globalThis.tokenFrames = new Set()
        CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
          if (image.width === width && image.height === height && args.length === 8) {
            const index = rects.findIndex((rect) => rect.every((v, i) => args[i] === v))
            if (index !== -1) globalThis.tokenFrames.add(index)
          }
          return orig.call(this, image, ...args)
        }
      },
      { width, height, rects },
    )
    await p.goto(url)
    await p.context().setOffline(true)
    await p.bringToFront()
    const state = (v) => p.waitForSelector('canvas[data-state="' + v + '"]')
    const press = async (...keys) => {
      for (const k of keys) {
        await p.keyboard.press(k)
        await p.evaluate(nextInputStep)
      }
    }
    await state('map')
    await press('z')
    await state('dialogue')
    await press('x', 'z')
    await state('command')
    await press('ArrowRight', 'z', 'z', 'z', 'ArrowLeft', 'z')
    await state('log')
    await press('z')
    await state('wave')
    await state('command')
    assert.ok(
      await p.evaluate(() => globalThis.tokenFrames.size >= 2),
      'at least two different token frames',
    )
    await press('ArrowRight', 'z', 'z', 'ArrowDown', 'z', 'ArrowLeft', 'ArrowLeft', 'z', 'z')
    await state('log')
    await press('z')
    await state('won')
    await press('z')
    await state('dialogue')
    await p.click('[data-store=save]')
    const save = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('ultra:'))
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .find((v) => v?.world?.flags),
    )
    for (const flag of ['safe', 'done', 'pier.circuit.H'])
      assert.ok(save.world.flags.includes(flag), flag)
    assert.deepEqual(errors, [])
    console.log('PASS 导出的独立战斗按接触启动标记，经实际饶恕写回剧情档')
  } finally {
    await p.close()
  }
}
