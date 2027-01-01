/** @file 五份公开路线都绑定在本次发行的同一网页版本。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { duration, readTour } from '../tools/tour/plan.ts'
import { attachments, lockRoutes, sampleRoutes } from '../tools/tour/attachments.mjs'

test('随附示例保留每一帧和截图标记，阻止错用其他网页的输入', async () => {
  const files = ['01-canopy', '02-frost', '03-scissors', '04-vow', '05-nightshift']
  const plans = []
  for (const name of files) {
    const raw = JSON.parse(await readFile('docs/tours/' + name + '.json', 'utf8'))
    const route = readTour(raw)
    assert.deepEqual(route, raw)
    assert.equal(route.locale, 'zh-CN')
    assert.equal(route.sha256, '6f836e05c7570ba053e534921c1d84ca306cd7232d1cc2c04eedb3d0570a90b8')
    const last = route.steps.at(-1).expect
    if (name === '05-nightshift') assert.deepEqual(last, { stage: 'won', room: 'room-mill' })
    else {
      const nearby =
        name === '01-canopy' ? undefined : name === '03-scissors' ? 'prop-leader' : 'prop-post'
      assert.deepEqual(last, { room: 'room-roof', stage: 'map', ...(nearby && { nearby }) })
    }
    plans.push(route)
  }
  const steps = plans.flatMap((r) => r.steps)
  assert.equal(steps.length, 1961)
  assert.equal(steps.filter((s) => s.shot).length, 184)
  assert.equal(steps.filter((s) => s.chapter).length, 60)
  assert.equal(steps.filter((s) => s.expect || s.until).length, 368)
  assert.equal(steps.filter((s) => s.until).length, 66)
  // 敌方对白结束与返回指令菜单都根据实际标记推进。此处只能算最坏等待上限，实跑时另核计帧数。
  assert.equal(
    steps.reduce((n, s) => n + duration(s), 0),
    79921,
  )
  assert.equal(
    plans
      .slice(0, 4)
      .flatMap((r) => r.steps)
      .reduce((n, s) => n + duration(s), 0),
    51418,
  )
  for (const [i, route] of plans.entries()) {
    const waits = route.steps.filter((step) => step.until)
    assert.equal(waits.length, [3, 7, 8, 4, 44][i])
    assert.ok(waits.every((s) => s.limit && ['wave', 'command', 'won'].includes(s.until.stage)))
  }
  assert.deepEqual(await sampleRoutes(), plans)
  await assert.rejects(() => attachments({ stitch: true }), /HTML/)
  await assert.rejects(() => attachments({ html: 'index.html', stitch: true }), /SHA-256/)
  await assert.rejects(() => attachments({ stitch: true, route: ['index.html'] }), /请选择/)
  assert.throws(() => lockRoutes(Buffer.from('fake'), plans), /SHA-256/)
  assert.throws(() => lockRoutes(null, new Array(25)), /24/)
  const open = { ...plans[0], sha256: undefined }
  const copy = lockRoutes(Buffer.from('example'), [open])
  assert.equal(copy[0].sha256.length, 64)
  assert.equal(open.sha256, undefined)
})
