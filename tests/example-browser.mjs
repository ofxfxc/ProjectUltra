/** @file 从创作页打开可编辑范例，原稿的历史、附件与浏览器缓存须独立。 */
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { importFile } from '../src/maker/files.ts'
import { bowlOfMoonlight } from '../src/maker/examples/moon.ts'
import { applauseForTwo } from '../src/maker/examples/duet.ts'
import { returnPost } from '../src/maker/examples/post.ts'
import { eighthBell } from '../src/maker/examples/bell.ts'

export async function exampleCopy(page) {
  const hit = (id) => page.click('#' + id)
  const tab = (name) => page.click('[data-tab="' + name + '"]')
  const state = (name) => page.waitForSelector('#game[data-state="' + name + '"]')
  const cache = () => page.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const title = () => page.inputValue('#edit-title')
  const original = await title()
  await page.fill('#edit-title', '晴天修船')
  const main = await cache()
  await hit('export')
  await page.click('#modules summary')
  await page.setInputFiles('#modules-file', {
    name: 'primary.mjs',
    mimeType: 'text/javascript',
    buffer: Buffer.from('export default { id: "test.primary", setup(){} }'),
  })
  await page.waitForSelector('#modules-list code')
  await hit('close')

  await hit('duet-open')
  await state('edit/story')
  const show = applauseForTwo()
  assert.equal(await title(), show.lines['zh-CN'].title)
  await tab('battle')
  await hit('rule-base')
  await page.selectOption('#foe', 'enemy-1')
  assert.equal(await page.inputValue('#edit-moth'), show.foes[0].lines['zh-CN'].moth)
  await hit('rule-tab')
  assert.equal(await page.inputValue('#who-0'), 'enemy-0')
  await tab('story')
  await hit('sample-back')
  assert.deepEqual(await cache(), main)
  await hit('post-open')
  await state('edit/story')
  assert.equal(await title(), returnPost().lines['zh-CN'].title)
  await hit('art-open')
  await hit('art-event-mode')
  assert.equal(await page.inputValue('#art-action'), 'targetAttack')
  assert.equal(await page.inputValue('#art-until'), 'targetExit')
  assert.equal(await page.inputValue('#art-output-1'), 'switch/F/on')
  await page.locator('#art-frame').press('Home')
  assert.equal(await page.textContent('#art-play'), '▶')
  await hit('art-next')
  await hit('art-next')
  assert.equal(await page.inputValue('#art-frame'), '3')
  assert.equal(await page.textContent('#art-flag'), '◆ address')
  await page.selectOption('#art-role', 'npc/prop-station')
  await hit('art-actual')
  await hit('art-actual')
  await hit('art-cancel')
  await hit('sample-back')
  assert.deepEqual(await cache(), main)
  await hit('sample-open')
  await state('edit/map')
  assert.ok(await page.isVisible('#sample-bar'))
  assert.equal(await page.inputValue('#piece-list'), 'prop-hail')
  assert.equal(await page.inputValue('#piece-icon'), 'lever')
  assert.equal(await page.textContent('#piece-count'), '10')
  assert.match(await page.textContent('#piece-rules'), /· 1$/)
  assert.ok(await page.isDisabled('#undo'))
  await hit('try')
  await state('world/world/false')
  await hit('stop')
  await tab('battle')
  await hit('rule-tab')
  await page.selectOption('#rule', '3')
  assert.equal(await page.inputValue('#rule-channel'), 'D')
  await page.selectOption('#rule-channel', 'B')
  await hit('rule-base')
  await tab('map')
  await page.selectOption('#piece-list', 'prop-glint')
  assert.ok(await page.isVisible('#piece-unwired'))
  assert.match(await page.textContent('#piece-unwired'), /^D/)
  await hit('undo')
  assert.ok(await page.isHidden('#piece-unwired'))
  await tab('story')
  const sample = await title()
  assert.equal(sample, eighthBell().lines['zh-CN'].title)
  await page.fill('#edit-title', '九声')
  await hit('undo')
  assert.equal(await title(), sample)
  await hit('redo')
  assert.equal(await title(), '九声')
  assert.deepEqual(await cache(), main)
  await hit('export')
  assert.equal(await page.locator('#modules-list code').count(), 0)
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.click('dialog [data-download=html]'),
  ])
  const html = await readFile(await file.path(), 'utf8')
  const draft = importFile(html)
  assert.notEqual(draft.id, main.id)
  const expected = eighthBell('zh-CN', draft.id)
  expected.lines['zh-CN'].title = '九声'
  assert.deepEqual(draft, expected)
  assert.ok(!html.includes('primary.mjs'))
  await hit('sample-back')
  await state('edit/story')
  assert.equal(await title(), '晴天修船')
  assert.equal(await page.textContent('#sample-name'), '九声')
  assert.equal(await page.textContent('#modules-list code'), 'primary.mjs')

  // 从第二部作品落笔、导出再还原，不串用主稿或另一副本的附件和撤销记录。
  await hit('moon-open')
  await state('edit/map')
  assert.ok(await page.isVisible('#floor-studio'))
  assert.equal(await page.locator('#modules-list code').count(), 0)
  await hit('export')
  const [moon] = await Promise.all([
    page.waitForEvent('download'),
    page.click('dialog [data-download=html]'),
  ])
  const second = importFile(await readFile(await moon.path(), 'utf8'))
  assert.notEqual(second.id, draft.id)
  assert.deepEqual(second, bowlOfMoonlight('zh-CN', second.id))
  await tab('story')
  await page.fill('#edit-title', '汤摊')
  await hit('sample-back')
  assert.equal(await page.textContent('#moon-name'), '汤摊')
  assert.equal(await page.textContent('#sample-name'), '九声')
  await hit('moon-open')
  await hit('sample-reset')
  await state('edit/story')
  assert.equal(await title(), second.lines['zh-CN'].title)
  await hit('undo')
  assert.equal(await title(), '汤摊')
  await hit('sample-back')
  assert.deepEqual(await cache(), main)
  assert.equal(await page.textContent('#modules-list code'), 'primary.mjs')
  await hit('undo')
  assert.equal(await title(), original)
  await hit('sample-open')
  await state('edit/map')
  await hit('sample-reset')
  await state('edit/story')
  assert.equal(await title(), sample)
  await hit('undo')
  assert.equal(await title(), '九声')
  await hit('sample-back')
  await hit('redo')
  assert.equal(await title(), '晴天修船')
  await hit('new')
  assert.equal(await page.locator('#modules-list code').count(), 0)
  // 直接将导出的页面拖回窗口。重读数据，不插入附件或执行脚本。
  const drop = (files) =>
    page.evaluate((files) => {
      const dataTransfer = new DataTransfer()
      for (const [name, text] of files) dataTransfer.items.add(new File([text], name))
      const dispatch = (kind) =>
        document.body.dispatchEvent(
          new DragEvent(kind, { dataTransfer, bubbles: true, cancelable: true }),
        )
      const over = dispatch('dragover')
      const hint = document.getElementById('drop-draft')
      const visible = !hint.hidden
      const dropped = dispatch('drop')
      return [over, visible, dropped, hint.hidden]
    }, files)
  const base = await cache()
  const poisoned = '<script>document.title="injected"</script>' + html
  assert.deepEqual(
    await drop([
      ['x.html', poisoned],
      ['y.json', '{}'],
    ]),
    [false, true, false, true],
  )
  assert.deepEqual(await cache(), base)
  await hit('export')
  assert.deepEqual(await drop([['x.html', poisoned]]), [false, false, false, true])
  await hit('close')
  assert.deepEqual(await cache(), base)
  assert.deepEqual(await drop([['x.html', poisoned]]), [false, true, false, true])
  await page.waitForFunction(() => document.getElementById('edit-title').value === '九声')
  assert.deepEqual(await cache(), draft)
  assert.notEqual(await page.title(), 'injected')
  await hit('undo')
  assert.deepEqual(await cache(), base)
  console.log('PASS 拖回成品页只提取草稿。导出窗口、多个文件与脚本均无法替换页面')
  console.log('PASS 原稿与范例分别编辑、撤销、重做、重置与导出，附件和缓存隔离')
}
