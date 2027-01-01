/** @file 以物资验收导出的普通商店为起点，添加店景、话题、配方，在试用队伍中实际加工。 */
import { nextInputStep } from './input-step.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { importFile } from '../src/maker/files.ts'
/** @brief 三种语言的表单和试用均不需要联网。 */
export async function authorStore(p, shot = async () => {}) {
  const unique = async () => {
    assert.deepEqual(
      await p
        .locator('#goods-dialog [id]')
        .evaluateAll((nodes) =>
          nodes
            .map((n) => n.id)
            .filter((id) => document.querySelectorAll('#' + CSS.escape(id)).length > 1),
        ),
      [],
    )
  }
  const hit = (id) => p.click('#goods-' + id)
  const fill = (id, t) => p.fill('#goods-' + id, String(t))
  const pick = (id, v) => p.selectOption('#goods-' + id, String(v))
  const go = async (...keys) => {
    for (const k of keys) await p.click('[data-go="' + k + '"]')
  }
  const stats = () => p.locator('#goods-stats b').allTextContents()
  const value = (id) => p.inputValue('#goods-' + id)
  const translation = async (id, zh, en, ja) => {
    for (const [locale, text] of [
      ['en', en],
      ['ja', ja],
      ['zh-CN', zh],
    ]) {
      await pick('locale', locale)
      await fill(id, text)
    }
  }
  await hit('open')
  await hit('shops')
  await translation('name', '灯芯裁缝铺', 'Lantern Tailors', '灯芯仕立店')
  await hit('front')
  await fill('rate', 9)
  await pick('voice', 1)
  await fill('hello', '请按')
  await pick('hello-key', 'menu')
  assert.equal(await value('hello'), '请按{bind:key.menu=C}')
  await translation(
    'hello',
    '补袖口，补灯芯。影子的事，得问清楚再动针。',
    'I mend cuffs and wicks. Shadows take a little more care.',
    '袖口も灯芯も直すよ。影は訳を聞いてからだ。',
  )
  await hit('keep')
  await hit('tab-stock')
  await hit('limit-1')
  await fill('supply-1', 2)
  await hit('returns-1')
  await hit('tab-tales')
  await hit('new')
  await translation('caption', '少的一寸', 'One Inch Short', '一寸のずれ')
  await translation(
    'talk',
    '你往前走一步。瞧，影子还在门外呢。',
    'Take a step. See how your shadow stays outside?',
    '一歩前へ。ほら、影はまだ外にいる。',
  )
  await fill('signal', '量好尺寸')
  await hit('once')
  await unique()
  await hit('clone')
  await fill('caption', '第二针')
  await pick('after', 'topic-1')
  await pick('rule', 'topic-1')
  assert.deepEqual(await p.locator('#goods-after option').allTextContents(), ['无前置条件'])
  assert.ok(await p.isDisabled('#goods-drop'))
  await pick('rule', 'topic-2')
  await hit('drop')
  await hit('tab-formulas')
  await hit('new')
  await translation('caption', '替影子锁边', 'Hem the Shadow', '影の縁かがり')
  await pick('after', 'topic-1')
  await fill('signal', '完成 缝补')
  assert.ok(await p.isDisabled('#goods-apply'))
  await fill('signal', '完成缝补')
  await fill('pay-0-n', 5)
  await hit('more-pay')
  await pick('pay-1', 'tea')
  await pick('receive-0', 'gear-2')
  await hit('defer')
  await hit('front')
  assert.ok(!(await p.isVisible('#goods-tab-tales')))
  await hit('undo')
  await hit('tab-formulas')
  assert.equal(await value('signal'), '完成缝补')
  await unique()
  await shot('plan', p)
  await go('down', 'down', 'ok', 'ok')
  await shot('shop-talk', p)
  await go('ok', 'ok', 'back', 'ok', 'ok')
  await shot('make', p)
  assert.deepEqual(await stats(), ['2 / 6', '0 / 10', '0', '0'])
  await go('ok')
  assert.deepEqual(await stats(), ['1 / 6', '0 / 10', '0', '1'])
  await hit('apply')
  for (const [lang, width] of [
    ['en', 320],
    ['ja', 390],
    ['zh-CN', 841],
  ]) {
    await p.setViewportSize({ width, height: 788 })
    await p.selectOption('#lang', lang)
    await hit('open')
    await hit('shops')
    for (const k of ['stock', 'keeper', 'tales', 'formulas']) {
      await hit('tab-' + k)
      const issues = await p
        .locator(
          '#goods-dialog, .goods-work,.goods-desk,.goods-test,#goods-form,.goods-grid,.goods-picker,.goods-head,.goods-sheets,.goods-selector,#goods-manage,.goods-flag,.goods-field>span,.goods-material,.goods-line-actions',
        )
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => n.scrollWidth > n.clientWidth + 2)
            .map((n) => [n.id || n.className, n.scrollWidth, n.clientWidth]),
        )
      assert.deepEqual(issues, [], lang + ' ' + width + ' ' + k + ' ' + JSON.stringify(issues))
    }
    await shot('plan-' + lang, p)
    await hit('cancel')
  }
  await p.setViewportSize({ width: 1340, height: 875 })
  await p.selectOption('#lang', 'zh-CN')
  await p.click('#export')
  await p.check('#multi')
  const download = async (ext) => {
    if (await p.isHidden('#close')) await p.click('#export')
    const [file] = await Promise.all([
      p.waitForEvent('download'),
      p.click('dialog [data-download=' + ext + ']'),
    ])
    return readFile(await file.path())
  }
  const html = (await download('html')).toString('utf8')
  const copy = importFile(html),
    shop = copy.supplies.shops[0]
  assert.equal(shop.front.formulas[0].after, 'topic-1')
  assert.equal(shop.stock[1].limit, 2)
  assert.equal(shop.stock[1].returns, true)
  assert.equal(copy.supplies.items[0].count, 2)
  assert.equal(copy.supplies.gear[0].count, 0)
  const zip = await download('zip')
  if (await p.isVisible('#close')) await p.click('#close')
  console.log('PASS 店主、三语话题、配方依赖与试制、库存、撤销与窄屏')
  return { html, zip }
}

/** @brief 从导出的独立页面重开游戏。解锁应跨存档保留，取消确认不扣费。 */
export async function playStore(browser, html, shot = async () => {}) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const urls = [],
    errors = []
  try {
    p.setDefaultTimeout(13500)
    p.on('pageerror', (e) => errors.push(e.message))
    const url = 'https://tailor.invalid/'
    await p.route('**/*', (r) => {
      if (r.request().url() === url)
        return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' })
      urls.push(r.request().url().slice(0, 60))
      return r.abort()
    })
    await p.goto(url)
    await p.bringToFront()
    await p.context().setOffline(true)
    const keys = async (...seq) => {
      for (const key of seq) {
        await p.keyboard.press(key)
        await p.evaluate(nextInputStep)
      }
    }
    const save = async () => {
      await p.click('[data-store=save]')
      return p.evaluate(() =>
        Object.keys(localStorage)
          .map((k) => JSON.parse(localStorage.getItem(k)))
          .find((v) => v?.world && Array.isArray(v.hp)),
      )
    }
    const store = () => p.waitForSelector('canvas[data-activity^="store/"]')
    await p.waitForSelector('canvas[data-state=map]')
    await keys('z', 'x', 'z')
    await store()
    await p.selectOption('select', 'en')
    await keys('ArrowDown', 'ArrowDown', 'z', 'z', 'x')
    assert.equal(
      (await save()).world.flags.some((k) => k.startsWith('store/')),
      false,
    )
    await keys('z', 'z', 'z', 'x')
    const seen = await save()
    assert.ok(seen.world.flags.includes('store/shop-3/topic-1'))
    assert.equal(seen.campaign.gold, 130)
    await p.click('[data-store=load]')
    await store()
    await p.selectOption('select', 'ja')
    await keys('ArrowDown', 'ArrowDown', 'z', 'z', 'x')
    assert.equal((await save()).campaign.gold, 130)
    await p.selectOption('select', 'zh-CN')
    await keys('z')
    await shot('confirm', p)
    await keys('z', 'x', 'x')
    await p.waitForSelector('canvas[data-state=map][data-activity=""]')
    const result = await save()
    assert.equal(result.campaign.gold, 125)
    assert.deepEqual(result.items, [1, 1])
    assert.deepEqual(result.campaign.gear, [1])
    assert.deepEqual(urls, [])
    assert.deepEqual(errors, [])
    console.log('PASS 单页三语店铺中断阅读、学习配方、店内存读、取消付款、加工与保存')
  } finally {
    await p.close()
  }
}
