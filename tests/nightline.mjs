/** @file 断网检查夜间回线、紧凑版本和内嵌插件版。 */
import assert from 'node:assert/strict'
import { offline } from './offline.mjs'
const packed = process.argv.includes('--plugins')
const pluginIds = ['example/recall', 'ultra/afterglow', 'ultra/field-notes', 'ultra/intercom']
const slotKey = 'ultra:ultra-nightline-1' + (packed ? '+plugins' + JSON.stringify(pluginIds) : '')
const url = new URL(
  packed
    ? '../dist/web/nightline-plugins.html'
    : process.argv.includes('--compact')
      ? '../dist/web/nightline.html'
      : '../nightline.html',
  import.meta.url,
)
await offline(
  url,
  slotKey,
  async ({ page, attr, stage, check, advance, press, touch, walk, talk, slot }) => {
    assert.equal(await page.title(), '夜间回线')
    await press()
    await advance(64)
    await check('scene')
    await talk()
    await check('map')
    await walk('ArrowRight', 800)
    assert.equal(await attr('nearby'), 'ledger')
    await press()
    await talk()
    assert.ok((await slot()).world.flags.includes('relay.read'))
    await walk('ArrowRight', 1680)
    assert.equal(await attr('nearby'), 'exchange')
    await press()
    await talk()
    await check('command')
    // 队长打开仁慈，动画结束后第二项应是调查解锁的分机。
    await touch(189, 305)
    assert.equal(await attr('activity'), 'nightline/unplug')
    await advance(1950)
    await check('branch')
    await press('ArrowDown')
    await press()
    await check('command')
    // 第二位选择仁慈 -> 饶恕 -> 索影。
    await touch(445, 305)
    await press()
    await check('target')
    await press('ArrowDown')
    await press()
    await check('command')
    // 第三位选择行动 -> 钟尾 -> 接线。第一拍用触屏，其余使用键盘。
    await touch(578, 305)
    await press()
    await check('detail')
    await press('ArrowDown')
    await press()
    assert.equal(await attr('activity'), 'nightline/sync')
    await advance(950)
    await touch(199, 210)
    for (let i = 0; i < 2; i++) {
      await advance(650)
      await press()
    }
    await advance(745)
    await check('log')
    await press()
    await check('speech')
    for (let i = 0; i < 12 && (await stage()) === 'speech'; i++) await press()
    await check('wave')
    for (let i = 0; i < 60 && (await stage()) === 'wave'; i++) await advance(160)
    await check('command')
    await touch(189, 305)
    await check('branch')
    await press()
    await check('target')
    await press()
    for (let i = 0; i < 2; i++) {
      await press('ArrowLeft')
      await press()
    }
    await check('log')
    await press()
    await check('won')
    await press()
    await talk()
    await check('map')
    const save = await slot()
    assert.equal(save.world.objects.find((o) => o.id === 'evidence').data, 'tape')
    assert.ok(save.world.flags.includes('relay.done'))
    // 在接线台前等邮差巡逻过来，中途读档；保持录音与现场实例。
    await walk('ArrowDown', 338)
    await press('2')
    await walk('ArrowDown', 338)
    for (let i = 0; i < 120 && (await attr('nearby')) !== 'courier'; i++) await advance(160)
    assert.equal(await attr('nearby'), 'courier')
    await press()
    await talk()
    await check('map')
    const final = await slot()
    for (const id of ['relay.seen', 'relay.heard', 'relay.final'])
      assert.ok(final.world.flags.includes(id), id)
    await walk('ArrowLeft', 3320)
    assert.equal((await slot()).world.room, 'pier')
    assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-demo-1')), null)
    if (packed) {
      assert.equal(await page.evaluate(() => localStorage.getItem('ultra:ultra-nightline-1')), null)
      assert.equal(final.project, slotKey.slice('ultra:'.length))
      console.log('PASS 四个独立插件共用成品页，原版存档未被改写')
    }
    console.log(
      '夜间回线 · 单页离线通关。键盘、触摸、抢线、三拍接线、独立攻势、留物、恢复、邮差和回港通过',
    )
  },
)
