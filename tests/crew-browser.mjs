/** @file 从空稿编队、修改共享法术和地图引用，用实际按键验证导出的单页。 */
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { languages } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { nextInputStep } from './input-step.mjs'
export async function authorCrew(p, shot = async () => {}) {
  const hit = (id) => p.click('#' + id)
  const set = (id, v) => p.selectOption('#' + id, String(v))
  const val = (id) => p.inputValue('#' + id)
  const crew = (id) => hit('crew-' + id)
  const change = (id, v) => set('crew-' + id, v)
  const fill = (id, v) => p.fill('#crew-' + id, String(v))
  const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  if (await p.isVisible('#close')) await hit('close')
  await p.setViewportSize({ width: 1366, height: 875 })
  await hit('new')
  await set('lang', 'zh-CN')
  await p.click('[data-tab=story]')
  await crew('open')
  await change('count', 4)
  await crew('seat-3')
  await fill('name', '北辰')
  await fill('hp', 153)
  await fill('reach', 16)
  await crew('create')
  await fill('name', '晚钟')
  await change('side', 'party')
  await crew('all')
  await crew('make-status')
  await fill('name', '钟声')
  await fill('shield', 21)
  await crew('spell')
  await change('ref-apply', 1)
  await crew('learn-2')
  await change('test-hp', 50)
  await p.waitForFunction(() => document.querySelector('#crew-report').textContent.includes('钟声 +21'))
  await shot('spell')
  await crew('play')
  await p.waitForSelector('#crew-play:disabled')
  await p.waitForSelector('#crew-play:enabled')
  await crew('status')
  assert.ok(await p.isDisabled('#crew-remove'))
  await crew('link-1')
  await change('locale', 'en')
  await fill('name', 'Night Bell')
  await change('locale', 'zh-CN')
  assert.equal(await val('crew-name'), '晚钟')
  await crew('seat-0')
  await crew('member')
  await crew('create')
  await fill('name', '夜雪')
  await fill('hint', '把露珠封进雪里。')
  await fill('cost', 0)
  await crew('freeze')
  await fill('damage', 0)
  assert.ok(await p.isDisabled('#crew-apply'))
  assert.match(await p.textContent('#crew-error'), /冰封/)
  await fill('damage', 999)
  assert.ok(await p.isEnabled('#crew-apply'))
  await crew('copy')
  await crew('remove')
  await crew('undo')
  assert.equal(await val('crew-pick'), '3')
  await crew('redo')
  assert.equal(await val('crew-pick'), '2')
  await crew('member')
  await change('learn', 1)
  await crew('up-1')
  await crew('down-1')
  await crew('seat-3')
  assert.equal(await val('crew-hp'), '153')
  await change('count', 1)
  await change('count', 4)
  await crew('seat-3')
  assert.equal(await val('crew-name'), '北辰')
  await crew('apply')
  const d = await draft()
  assert.deepEqual(
    d.crew.members.map((m) => m.spells),
    [[2, 1], [], [1], [1]],
  )
  assert.equal(d.crew.spells[0].name.en, 'Night Bell')
  assert.equal(d.crew.members[3].reach, 16)
  assert.equal(d.locale, 'zh-CN')
  await hit('undo')
  assert.equal((await draft()).crew, undefined)
  await hit('redo')
  await p.click('[data-tab=battle]')
  await crew('combat')
  await change('count', 6)
  await crew('seat-5')
  await fill('name', '长长长长长长长长长长长长长长')
  await crew('spell')
  await change('pick', 1)
  await change('test-hp', 50)
  await change('test-tp', 40)
  await crew('test-aim')
  await p.waitForFunction(() => document.querySelector('#crew-report').textContent.includes('临时试用'))
  await shot('six')
  await crew('cancel')
  assert.deepEqual((await draft()).crew, d.crew)
  await p.click('[data-tab=map]')
  if (await p.isHidden('#logic-open')) await hit('room-more')
  await hit('logic-open')
  await hit('logic-add')
  await set('logic-test-0-type', 'escort')
  await set('logic-test-0-ally', 3)
  await set('logic-test-0-state', 'holding')
  await set('logic-action-0-type', 'depart')
  await set('logic-action-0-ally', 2)
  if (await p.isHidden('#logic-try-escort3')) await p.click('summary[data-t="logic.probe"]')
  await set('logic-try-escort3', 'holding')
  assert.equal(await p.getAttribute('#logic-test-0-result', 'data-pass'), 'true')
  await set('logic-try-escort3', 'trail')
  assert.equal(await p.getAttribute('#logic-test-0-result', 'data-pass'), 'false')
  await hit('logic-apply')
  const r = (await draft()).logic[0]
  assert.equal(r.actions[0].ally, 2)
  assert.equal(r.tests[0].ally, 3)
  for (const [tag, w] of [
    ['en', 320],
    ['ja', 390],
    ['zh-CN', 965],
  ]) {
    await p.click('[data-tab=story]')
    await set('lang', tag)
    await p.setViewportSize({ width: w, height: 768 })
    await crew('open')
    await change('count', 6)
    for (const k of ['member', 'spell', 'status']) {
      await crew(k)
      assert.deepEqual(
        await p
          .locator(
            '#crew-dialog,.crew-head,.crew-work,.crew-studio,.crew-trial,.crew-right,#crew-scroll,#crew-form',
          )
          .evaluateAll((nodes) =>
            nodes.filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.id || n.className),
          ),
        [],
        tag + ' ' + k,
      )
    }
    await crew('cancel')
  }
  await p.setViewportSize({ width: 1360, height: 900 })
  await hit('export')
  await p.check('#multi')
  const download = async (ext) => {
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      p.click('dialog [data-download=' + ext + ']'),
    ])
    return readFile(await file.path())
  }
  const html = (await download('html')).toString('utf8')
  const copy = importFile(html)
  assertProject(makeGame(copy), { player: true, catalogs: { player: playerMessages }, languages })
  assert.deepEqual(copy.crew, d.crew)
  assert.equal(copy.logic[0].actions[0].ally, 2)
  if (await p.isHidden('#close')) await hit('export')
  const zip = await download('zip')
  if (await p.isVisible('#close')) await hit('close')
  console.log('PASS 编队、缩编还原、施法、共享状态、撤销、按人分派、三语布局和发布')
  return { html, zip, draft: copy }
}

export async function playCrew(browser, html, shot = async () => {}) {
  const p = await browser.newPage({ viewport: { width: 1216, height: 844 } })
  const url = 'https://crew.invalid/'
  const errors = []
  try {
    p.setDefaultTimeout(18000)
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.route('**/*', (r) => {
      if (r.request().url() === url)
        return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
      errors.push(r.request().url())
      return r.abort()
    })
    await p.goto(url)
    await p.bringToFront()
    await p.context().setOffline(true)
    const state = (name) => p.waitForSelector('canvas[data-state=' + name + ']')
    const keys = async (...seq) => {
      for (const key of seq) {
        await p.keyboard.press(key)
        await p.evaluate(nextInputStep)
      }
    }
    await state('map')
    await p.click('[data-store=save]')
    const save = await p.evaluate(() =>
      Object.keys(localStorage)
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .find((v) => v?.world && Array.isArray(v.hp)),
    )
    assert.deepEqual(save.hp, [82, 70, 76, 153])
    await p.selectOption('select', 'en')
    await keys('z')
    await state('dialogue')
    await keys('x', 'z')
    await state('command')
    await p.selectOption('select', 'ja')
    await keys('ArrowRight', 'ArrowRight', 'z')
    await state('detail')
    await p.selectOption('select', 'zh-CN')
    await shot('menu', p)
    await keys('z')
    await state('target')
    await shot('aim', p)
    await keys('z')
    for (let i = 0; i < 3; i++) await keys('ArrowLeft', 'z')
    await state('log')
    await shot('log', p)
    await keys('z')
    await state('won')
    assert.deepEqual(errors, [])
    console.log('PASS 单页四人队存档、战斗中切换三种语言和实际冰封终结')
  } finally {
    await p.close()
  }
}
