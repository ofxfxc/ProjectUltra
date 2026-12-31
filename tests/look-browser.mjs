/** @file 用离线创作页真实编辑，取样游戏画布和下载内容。 */
import { readyLook } from './look-ready.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importLook } from '../src/maker/look-files.ts'
import { pluginKit } from '../src/player/index.ts'

/** @brief 在调用方的剧本上保留少量编辑，供后续导出、重编译和游玩验收。 */
export async function editLook(page) {
  const button = (key) => page.click('#look-' + key)
  const value = (key) => page.inputValue('#look-' + key)
  const fill = (key, text) => page.fill('#look-' + key, String(text))
  const select = (key, id) => page.selectOption('#look-' + key, id)
  const swatch = async (key, text) => {
    await fill(key + '-hex', text)
    await page.press('#look-' + key + '-hex', 'Enter')
  }
  const part = async (id) => {
    await page.click('[data-look="' + id + '"]')
    await readyLook(page, id)
  }
  const save = async (key, suffix) => {
    const [file] = await Promise.all([page.waitForEvent('download'), button(key)])
    assert.ok(file.suggestedFilename().endsWith(suffix))
    return readFile(await file.path(), 'utf8')
  }
  const load = async (raw) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), button('import')])
    await picker.setFiles({ name: 'style.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
  }
  const ink = async (hex) => {
    // 取样逻辑像素，断言预览已重绘，避免仅验证表单里的数值。
    return page.evaluate(async (hex) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const canvas = document.querySelector('#game')
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      const color = Number.parseInt(hex, 16)
      let n = 0
      for (let i = 0; i < data.length; i += 4)
        if (((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) === color) n++
      return n
    }, hex)
  }

  await page.click('[data-tab=battle]')
  const before = await page.inputValue('#edit-taunt')
  await page.fill('#edit-taunt', '风暴已经停了。别怕，沿着这道光，就能看见海岸。'.repeat(3))
  await page.click('[data-tab=look]')
  await part('gauge')
  assert.ok(await page.isDisabled('#look-plugin'))
  const sample = () => page.evaluate(() => localStorage.getItem('ultra:maker:pier:1'))
  const snapshot = await sample()
  await fill('at', 62)
  await page.selectOption('#gauge-plan', 'reserve')
  await page.fill('#gauge-price', '35')
  await page.waitForFunction(() => document.querySelector('#gauge-total').textContent.includes('27 TP'))
  assert.ok((await ink('bc76ff')) > 100)
  await page.selectOption('#gauge-light', 'dark')
  assert.ok((await ink('168aff')) > 0)
  await page.fill('#gauge-price', '16')
  await page.selectOption('#gauge-plan', 'none')
  await page.selectOption('#gauge-light', 'scene')
  assert.equal(await sample(), snapshot)
  await select('gauge-skills', 'team')
  await swatch('gauge-reached', 'a9ffd3')
  assert.ok((await ink('a9ffd3')) >= 10)
  await swatch('gauge-fill', '286fe3')
  assert.equal(await value('gauge-fill'), '#286fe3')
  assert.ok((await ink('286fe3')) > 900)
  await button('compare')
  assert.equal(await ink('286fe3'), 0)
  await button('compare')
  await fill('gauge-width', 34)
  assert.ok((await ink('286fe3')) > 1450)
  await fill('at', 100)
  assert.equal(await ink('286fe3'), 0)
  await fill('at', 0)
  assert.ok((await ink('fc294b')) > 0)
  await fill('at', 62)
  await page.click('#undo')
  assert.equal(await value('gauge-width'), '26')
  await page.click('#redo')
  assert.equal(await value('gauge-width'), '34')
  await page.locator('.look-field:has(#look-gauge-width) .revert').click()
  assert.equal(await value('gauge-width'), '26')
  assert.ok(await page.isDisabled('.look-field:has(#look-gauge-width) .revert'))
  await fill('gauge-fill-hex', 'invalid')
  assert.equal(await page.getAttribute('#look-gauge-fill-hex', 'aria-invalid'), 'true')
  await page.press('#look-gauge-fill-hex', 'Escape')
  assert.equal(await value('gauge-fill-hex'), '#286fe3')
  for (const flow of ['right', 'left', 'down', 'up']) {
    await select('gauge-flow', flow)
    await readyLook(page, 'gauge')
    assert.equal(await value('gauge-y'), flow === 'left' || flow === 'right' ? '12' : '30')
    assert.ok((await ink('286fe3')) > 900)
    const box = await page.evaluate(() => {
      const ctx = document.getElementById('game').getContext('2d')
      // 标题和槽体共用颜色。只测量可放置槽体的区域，不把两侧文字误当作进度。
      const pixels = ctx.getImageData(38, 0, 198, 271).data
      const x = [],
        y = []
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] === 40 && pixels[i + 1] === 111 && pixels[i + 2] === 227) {
          x.push(38 + ((i / 4) % 198))
          y.push(Math.floor(i / (198 * 4)))
        }
      return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) }
    })
    if (flow === 'up') assert.equal(box.bottom, 223)
    if (flow === 'down') assert.equal(box.top, 34)
    if (flow === 'right') assert.equal(box.left, 42)
    if (flow === 'left') assert.equal(box.right, 231)
  }
  await page.locator('.look-field:has(#look-gauge-flow) .revert').click()
  await part('target')
  const max = Number(await page.getAttribute('#look-health', 'max'))
  assert.ok(max > 1)
  const cache = () => page.evaluate(() => localStorage.getItem('ultra:maker:pier:1'))
  const prior = await cache()
  await fill('at', 100)
  assert.equal(await value('health'), String(max))
  assert.ok(!(await page.isChecked('#look-tired')))
  await page.check('#look-tired')
  assert.equal(await value('health'), String(max))
  await page.check('#look-sealed')
  assert.ok((await ink('ff8975')) > 10)
  await page.uncheck('#look-sealed')
  assert.equal(await ink('ff8975'), 0)
  await page.uncheck('#look-tired')
  await fill('health', Math.floor(max / 2))
  assert.ok((await page.isDisabled('#look-tired')) && (await page.isChecked('#look-tired')))
  await fill('at', 0)
  assert.ok(await page.isChecked('#look-tired'))
  await fill('health', max)
  assert.ok((await page.isEnabled('#look-tired')) && !(await page.isChecked('#look-tired')))
  assert.equal(await cache(), prior)
  await select('target-readout', 'hp')
  assert.equal(await ink('ff795d'), 0)
  for (const mode of ['focused', 'candidates']) {
    await select('target-forecast', mode)
    await readyLook(page, 'target')
    assert.ok((await ink('ff795d')) > 12)
    await select('target-readout', 'conceal')
    assert.equal(await ink('ff795d'), 0)
    await select('target-readout', 'hp')
  }
  await page.locator('.look-field:has(#look-target-forecast) .revert').click()
  assert.equal(await ink('ff795d'), 0)
  await swatch('target-hp', '84f4cc')
  assert.ok((await ink('84f4cc')) > 100)
  await select('target-readout', 'conceal')
  assert.equal(await ink('84f4cc'), 0)
  await select('target-readout', 'hp')
  await part('card')
  const untouched = await sample()
  await fill('at', 0)
  await readyLook(page, 'card')
  assert.equal(await sample(), untouched)
  await fill('card-segments', 8)
  await fill('card-lowAt', 33)
  await select('card-numbers', 'percent')
  await swatch('card-shield', 'affbfd')
  assert.ok((await ink('affbfd')) > 20)
  await part('strike')
  await select('strike-direction', 'odd')
  await fill('strike-goalPercent', 37)
  await fill('at', 100)
  await part('bubble')
  await swatch('bubble-color', 'fffefa')
  assert.ok(await page.isVisible('#look-alert'))
  await button('clear')
  assert.ok(await page.isHidden('#look-alert'))
  await fill('bubble-width', 136)
  await fill('bubble-rows', 2)
  await swatch('bubble-background', 'ebf0fe')
  assert.ok((await ink('ebf0fe')) > 500)
  const pages = Number(await page.getAttribute('#look-at', 'max'))
  assert.ok(pages > 2)
  await select('source', '1')
  await page.waitForFunction((n) => Number(document.querySelector('#look-at').max) < n, pages)
  await select('source', '0')
  await page.waitForFunction((n) => Number(document.querySelector('#look-at').max) === n, pages)
  await page.press('#look-at', 'End')
  await page.waitForFunction(
    (n) => document.querySelector('#at-result').textContent === n + ' / ' + n,
    pages,
  )
  assert.ok((await ink('ebf0fe')) > 100)
  await button('clear')
  assert.ok(await page.isDisabled('#look-clear'))
  await page.click('#undo')
  await button('compare')
  await button('compare')
  await page.click('#try')
  await page.waitForSelector('#game[data-state="battle/command/false"]')
  assert.ok(await page.isHidden('#look-preview'))
  await page.click('#stop')
  await part('bubble')
  const data = await save('export', '-look.json')
  const style = importLook(data)
  assert.deepEqual(style, {
    gauge: { fill: '#286fe3', skills: 'team', reached: '#a9ffd3' },
    card: { segments: 8, lowAt: 33, numbers: 'percent', shield: '#affbfd' },
    target: { readout: 'hp', hp: '#84f4cc' },
    strike: { direction: 'odd', goalPercent: 37 },
    bubble: { width: 136, rows: 2, background: '#ebf0fe' },
  })
  const plugin = await save('plugin', '-look.mjs')
  assert.ok(!plugin.includes('风暴') && !plugin.includes('十点的船'))
  const factory = (await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(plugin)))
    .default
  assert.match(factory(pluginKit()).id, /^look\/pier-/)
  await load('{"format":"ultra.look/1","look":{"gauge":{"width":-1}}}')
  await page.locator('#look-issue').filter({ hasText: 'look.gauge.width' }).waitFor()
  assert.equal(await value('bubble-width'), '136')
  await button('clear')
  await load(data)
  await page.waitForFunction(() => document.querySelector('#look-bubble-width').value === '136')
  assert.ok(await page.isHidden('#look-issue'))
  await page.click('#undo')
  assert.equal(await value('bubble-width'), '222')
  await page.click('#redo')
  assert.equal(await value('bubble-width'), '136')
  await page.click('[data-tab=battle]')
  await page.fill('#edit-taunt', before)
  console.log('PASS TP 消耗、选敌读数、判定方向、气泡分页、颜色对照、外观文件和插件导出')
  return style
}
