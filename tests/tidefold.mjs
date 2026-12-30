/** @file 折潮岬单页实机路线。所有进度在游戏运行时通过按键或触屏取得，存档仅用于核对结果。 */
import assert from 'node:assert/strict'
import { offline } from './offline.mjs'
const compact = process.argv.includes('--compact')
await offline(
  compact ? '../dist/web/tidefold.html' : '../tidefold.html',
  'ultra:ultra-tidefold-1',
  async ({ page, attr, stage, check, advance, press, touch, walk, say, talk, slot, read }) => {
    const nearby = async (id) => assert.equal(await attr('nearby'), id, await attr('state'))
    const jump = async (ms) => {
      await page.keyboard.down('ArrowRight')
      await page.keyboard.down('ArrowUp')
      await advance(ms)
      await page.keyboard.up('ArrowRight')
      await page.keyboard.up('ArrowUp')
      await advance(1030 - ms)
    }
    // 标题起步、键盘切侧视、触屏进入透视并复原。拾取之前还原一次半程存档。
    assert.equal(await page.title(), '折潮岬')
    await press()
    await advance(104)
    await check('map')
    await press('v')
    await advance(824)
    assert.ok((await slot()).world.flags.includes('tide.side'))
    await touch(426, 28)
    await advance(824)
    assert.ok(!(await slot()).world.flags.includes('tide.side'))
    await touch(340, 28)
    await advance(824)
    await walk('ArrowRight', 580)
    await advance(1360)
    const start = await slot()
    assert.ok(start.world.flags.includes('tide.rung'))
    await jump(550)
    assert.equal((await slot()).world.hero.y, 294)
    await jump(640)
    assert.equal((await slot()).world.hero.y, 234)
    await press('2')
    await jump(550)
    await advance(1600)
    const picked = await slot()
    assert.ok(picked.world.flags.includes('tide.mail'))
    assert.ok(!picked.world.flags.includes('tide.side'))
    assert.equal(picked.campaign.gold, start.campaign.gold + 7)
    await walk('ArrowRight', 930)
    await nearby('keeper')
    await press()
    for (let i = 0; i < 4; i++) await say()
    await check('command')

    const action = async (member, index) => {
      await check('command')
      await touch(25 + 41 * index + 256 * member, 302)
    }
    const enemy = async (i) => {
      await check('target')
      await touch(140, 357 + 26 * i)
    }
    const detail = async (i) => {
      await check('detail')
      await touch(110, 348 + 30 * i)
    }
    const wave = async () => {
      await check('log')
      for (let i = 0; i < 18 && (await stage()) === 'log'; i++) await press()
      await check('speech')
      for (let i = 0; i < 12 && (await stage()) === 'speech'; i++) await press()
      await check('wave')
      for (let i = 0; i < 72 && (await stage()) === 'wave'; i++) await advance(160)
      await check('command')
    }
    // 先在表盘上试校时，撤销后做双人承诺。援军入场后选中第二个敌人，再触摸表头返回。
    await action(0, 1)
    await enemy(0)
    await detail(1)
    assert.equal(await attr('activity'), 'tidefold/watch')
    await touch(203, 176)
    await touch(572, 204)
    await touch(233, 351)
    await detail(2)
    await action(2, 5)
    await wave()
    await action(0, 0)
    await press('ArrowDown')
    await check('target')
    await touch(47, 339)
    for (const i of [0, 1, 2]) await action(i, 5)
    await wave()

    // 单独对退件戳校时并放行，避过折痕之后给邮差写回信。
    await action(0, 1)
    await enemy(1)
    await detail(1)
    assert.equal(await attr('activity'), 'tidefold/watch')
    for (const k of [
      'ArrowLeft',
      'ArrowLeft',
      'ArrowLeft',
      'ArrowDown',
      'ArrowRight',
      'ArrowRight',
      'ArrowRight',
    ])
      await press(k)
    await touch(500, 351)
    await action(1, 4)
    await enemy(1)
    await action(2, 5)
    await wave()
    for (const i of [0, 1]) {
      await action(i, 1)
      await enemy(0)
      await detail(0)
    }
    await action(2, 4)
    await enemy(0)
    await check('log')
    await press()
    await check('won')
    await press()
    await advance(2420)
    await check('scene')
    await talk()
    await check('map')
    const result = await slot()
    for (const flag of ['done', 'sent', 'tock.spared', 'return.spared'])
      assert.ok(result.world.flags.includes('tide.' + flag))
    assert.equal(result.world.objects.find((n) => n.id === 'postmark')?.data, 'spared')
    await walk('ArrowLeft', 955)
    await walk('ArrowDown', 729)
    await nearby('postmark')
    await press()
    await check('dialogue')
    await talk()

    // 灯星将第二槽设为当前槽。返航后快速保存也写入第二槽，不能覆盖最初的第一槽。
    await walk('ArrowLeft', 3120)
    await walk('ArrowUp', 568)
    await nearby('tide-star')
    await press()
    assert.equal(await attr('activity'), 'save/tide-star')
    await press('ArrowDown')
    await press()
    await advance(125)
    const saved = await read(1)
    assert.ok(saved.world.flags.includes('tide.sent'))
    await press('x')
    await check('map')
    await walk('ArrowLeft', 482)
    await walk('ArrowDown', 605)
    await nearby('boat')
    await press()
    await check('dialogue')
    await say()
    await check('map')
    assert.match(await attr('state'), /\/pier$/)
    assert.equal(saved.world.room, 'tidefold')
    assert.equal(await page.inputValue('#slot'), '1')
    assert.deepEqual(await read(1), saved)
    await press('1')
    assert.equal((await read(1)).world.room, 'pier')
    assert.deepEqual(await read(0), result)
    await press('2')
    assert.match(await attr('state'), /\/pier$/)
    assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-demo-1')), null)
    console.log(
      '折潮岬 · 断网通关。双输入切视角、半程读档、援军合击、表盘、折纸重力、物件回访、海星灯和返航通过',
    )
  },
)
