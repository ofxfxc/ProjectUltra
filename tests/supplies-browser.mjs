/** @file 从新建作品编辑名录，试买后用导出的离线单页重新购买，确认两次交易互不影响。 */
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
import { languages } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { assertProject } from '../src/author/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { nextInputStep } from './input-step.mjs'

export async function authorSupplies(p, shot = async () => {}) {
  const hit = (id) => p.click('#' + id)
  const press = (id) => hit('goods-' + id)
  const pick = (id, v) => p.selectOption('#' + id, String(v))
  const choose = (id, v) => pick('goods-' + id, v)
  const fill = (id, v) => p.fill('#goods-' + id, String(v))
  const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('ultra:maker:pier:1')))
  const stats = () => p.locator('#goods-stats b').allTextContents()
  const go = (k) => p.click('[data-go="' + k + '"]')
  if (await p.isVisible('#close')) await hit('close')
  await p.setViewportSize({ width: 1340, height: 875 })
  await hit('new')
  await pick('lang', 'zh-CN')
  await p.click('[data-tab=story]')
  await press('open')
  await fill('gold', 130)
  await press('limit')
  await fill('pocket', 1)
  assert.ok(await p.isDisabled('#goods-apply'))
  await fill('pocket', 6)
  await fill('storage', 10)
  await choose('slots', 2)
  await press('items')
  await press('add')
  await choose('kind', 'material')
  assert.equal(await p.locator('#goods-heal').count(), 0)
  await press('pocketOnly')
  await choose('kind', 'supply')
  assert.equal(await p.inputValue('#goods-heal'), '12')
  await fill('name', '晾干的夜行车票')
  await choose('kind', 'key')
  await fill('count', 1)
  await fill('hint', '背面用蓝铅笔写着「最后一个离开的人记得关灯」。')
  await press('gear')
  await press('add')
  await fill('name', '分针护符')
  await fill('reach', 35)
  await press('seat-0')
  await press('copy')
  await press('undo')
  assert.equal(await p.inputValue('#goods-pick'), 'gear-2')
  await press('shops')
  await press('add')
  await fill('name', '站台边的旧货铺')
  await press('list')
  await fill('price-0', 8)
  await choose('product', 'gear-2')
  await press('list')
  await fill('price-1', 22)
  await press('rest')
  await shot('shop', p)
  await go('ok')
  await go('down')
  await go('ok')
  assert.deepEqual(await stats(), ['2 / 6', '0 / 10', '0', '1'])
  await choose('view', 'gear')
  await go('ok')
  await go('ok')
  await choose('view', 'storage')
  await go('ok')
  assert.deepEqual(await stats(), ['1 / 6', '1 / 10', '0', '3'])
  await choose('grant', 'tea')
  await fill('units', 17)
  await press('give')
  assert.deepEqual(await stats(), ['6 / 6', '10 / 10', '3', '4'])
  await press('reset')
  assert.deepEqual(await stats(), ['2 / 6', '0 / 10', '0', '0'])
  await press('gear')
  assert.ok(await p.isDisabled('#goods-remove'))
  await press('apply')
  const book = (await draft()).supplies
  assert.equal(book.gear[0].count, 0)
  assert.equal(book.gear[0].reach, 35)
  assert.equal(book.shops[0].stock[1].price, 22)
  await hit('undo')
  assert.equal((await draft()).supplies, undefined)
  await hit('redo')
  await p.click('[data-tab=map]')
  await hit('objects-tab')
  const add = async (act) => {
    await pick('piece-template', act)
    await hit('piece-add')
  }
  await add('shop')
  await pick('piece-counter', book.shops[0].id)
  await p.fill('#piece-y', '295')
  await p.fill('#piece-x', '288')
  await add('take')
  await pick('piece-gift', 'item-1')
  await p.fill('#piece-x', '130')
  await add('storage')
  await p.fill('#piece-x', '480')
  const d = await draft()
  assert.deepEqual(
    d.pieces.map((v) => v.act),
    ['shop', 'take', 'storage'],
  )
  assert.deepEqual([d.pieces[0].x, d.pieces[0].y], [288, 295])
  assert.equal(d.pieces[1].gift, 'item-1')
  await p.click('[data-tab=story]')
  await p.setViewportSize({ width: 320, height: 760 })
  await pick('lang', 'en')
  await press('open')
  await press('shops')
  assert.ok(await p.isDisabled('#goods-remove'))
  for (const sheet of ['gear', 'items', 'settings', 'shops']) {
    await press(sheet)
    assert.deepEqual(
      await p
        .locator(
          '#goods-dialog, .goods-work,.goods-desk,.goods-test, #goods-form, .goods-grid,.goods-picker,.goods-head,.goods-sheets,.goods-selector, #goods-manage, .goods-flag, .goods-field>span',
        )
        .evaluateAll((nodes) =>
          nodes.filter((n) => n.scrollWidth > n.clientWidth + 2).map((n) => n.id || n.className),
        ),
      [],
    )
  }
  await press('cancel')
  await p.setViewportSize({ width: 1340, height: 875 })
  await pick('lang', 'zh-CN')
  assert.deepEqual((await draft()).supplies, book)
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
  assert.deepEqual(copy.supplies, book)
  assert.equal(copy.pieces[0].shop, book.shops[0].id)
  if (await p.isHidden('#close')) await hit('export')
  const zip = await download('zip')
  if (await p.isVisible('#close')) await hit('close')
  console.log('PASS 物资编辑、试交易、换装、补领、物件引用、撤销、320 宽布局与三语导出')
  return { html, zip }
}

export async function playSupplies(browser, html, shot = async () => {}) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const url = 'https://supply.invalid/'
  const errors = []
  try {
    p.setDefaultTimeout(18000)
    p.on('pageerror', (e) => errors.push(String(e)))
    await p.route('**/*', (r) =>
      r.request().url() === url
        ? r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
        : r.abort(),
    )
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
    await keys('z')
    await state('dialogue')
    await keys('x', 'z')
    await state('shop')
    await p.selectOption('select', 'ja')
    await keys('z')
    await state('buy')
    await keys('ArrowDown', 'z')
    await shot('paid', p)
    await keys('x', 'x')
    await state('map')
    await keys('c', 'ArrowRight')
    await state('gear')
    await keys('z', 'z')
    await state('gear')
    await p.selectOption('select', 'zh-CN')
    await shot('worn', p)
    await keys('x')
    await state('map')
    await p.click('[data-store=save]')
    const save = await p.evaluate(() =>
      Object.keys(localStorage)
        .map((k) => JSON.parse(localStorage.getItem(k)))
        .find((v) => v?.world && Array.isArray(v.hp)),
    )
    assert.equal(save.campaign.gold, 108)
    assert.deepEqual(save.campaign.gear, [0])
    assert.equal(save.campaign.equipped[0].armor, 0)
    assert.deepEqual(save.items, [2, 1])
    assert.deepEqual(errors, [])
    console.log('PASS 单页进入商店、切换语言、购买、双槽换装并保存实际库存')
  } finally {
    await p.close()
  }
}
