/** @file 给已有的双敌遭遇设布景。实际操作层序与试映，导出后核对两场的独立性。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'

export async function authorScene(p, photo = async () => {}, locale = 'zh-CN') {
  const hit = (id) => p.click('#' + id),
    op = (id) => hit('scene-' + id),
    set = (id, v) => p.selectOption('#scene-' + id, v),
    value = (id) => p.inputValue('#scene-' + id)
  const number = (id, v) => p.fill('#scene-' + id, String(v))
  const cache = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  if (await p.isVisible('#close')) await hit('close')
  await p.setViewportSize({ width: 1380, height: 895 })
  await hit('new')
  await p.selectOption('#lang', locale)
  await p.click('[data-tab=story]')
  await hit('market-open')
  await p.click('[data-tab=battle]')
  await hit('rule-base')
  if (!(await p.isVisible('#lineup-editor'))) await p.click('#lineups>summary')
  await p.selectOption('#lineup', 'dusk')
  const original = await cache()
  const draft = async () => {
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      p.locator('button[data-download=json]:visible').first().click(),
    ])
    return importFile(await readFile(await file.path(), 'utf8'))
  }
  const before = await draft()
  await hit('lineup-backdrop')
  await op('new')
  await op('cancel')
  assert.deepEqual((await draft()).lineups, before.lineups)
  await hit('lineup-backdrop')
  await set('palette', 'evening')
  await op('new')
  await number('scale', 200)
  await number('y', 216)
  await number('opacity', 56)
  await set('palette', 'veils')
  await op('new')
  await number('scale', 200)
  await number('y', 80)
  await number('vx', -23)
  await set('repeat', 'x')
  await set('blend', 'screen')
  await op('copy')
  await op('back')
  await set('source', 'garlands')
  await number('y', 55)
  await op('ahead')
  assert.equal(await value('source'), 'garlands')
  await op('undo')
  await op('redo')
  assert.equal(await value('source'), 'garlands')
  await number('vx', 0)
  await op('add')
  await p.selectOption('#who-scene-0', 'enemy-1')
  await op('add')
  await p.selectOption('#fact-scene-1', 'wireB')
  await set('during', 'target')
  await number('rest', 15)
  await set('preview', 'pass')
  await op('play')
  await p.waitForFunction(() => +document.getElementById('scene-seek').value > 0)
  await op('play')
  const canvas = p.locator('#scene-view')
  await canvas.focus()
  await p.keyboard.press('Shift+ArrowRight')
  assert.equal(await value('x'), '394')
  await op('undo')
  assert.equal(await value('x'), '384')
  const rect = await canvas.boundingBox()
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + rect.width / 8, y + rect.height / 8, { steps: 4 })
  await p.mouse.up()
  assert.ok(Math.abs(Number(await value('x')) - 480) < 2)
  assert.ok(Math.abs(Number(await value('y')) - 109) < 2)
  await op('undo')
  assert.equal(await value('y'), '55')
  assert.equal(await value('x'), '384')
  await photo('stack')
  for (const width of [320, 768, 1280]) {
    await p.setViewportSize({ width, height: width === 320 ? 768 : 872 })
    const gaps = await p
      .locator('#scene-dialog')
      .evaluate((root) =>
        [
          root,
          ...root.querySelectorAll(
            '.scene-editor,.scene-line,#scene-fields,#scene-numbers,#scene-tests,.scene-left,.scene-right',
          ),
        ]
          .filter((n) => n.scrollWidth > n.clientWidth + 1)
          .map((n) => [n.id, n.className, n.scrollWidth, n.clientWidth]),
      )
    assert.deepEqual(gaps, [])
    if (width === 320) await photo('narrow')
  }
  await op('apply')
  await hit('lineup-backdrop')
  assert.equal(await p.locator('#scene-list button:visible').count(), 3)
  await op('layer-2')
  assert.equal(await value('during'), 'target')
  assert.equal(await p.inputValue('#fact-scene-1'), 'wireB')
  await op('cancel')
  const d = await draft()
  assert.deepEqual(await cache(), original)
  assert.equal(d.lineups[0].backdrop.layers[2].tests.length, 2)
  assert.deepEqual(d.lineups[1], before.lineups[1])
  await hit('export')
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('dialog [data-download=html]')])
  const html = await readFile(await file.path(), 'utf8')
  const pub = importFile(html)
  assert.deepEqual(pub.lineups[0].backdrop, d.lineups[0].backdrop)
  assert.ok(pub.art.sources.some((s) => s.id === 'garlands'))
  if (await p.isVisible('#close')) await hit('close')
  await p.click('[data-tab=story]')
  await hit('sample-back')
  assert.equal(await p.isVisible('#film-open'), true)
  assert.deepEqual(await cache(), original)
  console.log('PASS 战斗布景换层、动画、条件、拖动撤销、小屏和离线回读')
  return html
}
