/** @file 四份公开路线都绑定在本次发行的同一网页版本。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { readTour } from '../tools/tour/plan.ts'
import { attachments, lockRoutes } from '../tools/tour/attachments.mjs'

test('随附示例保留每一帧和截图标记，阻止错用其他网页的输入', async () => {
  const files = ['01-canopy', '02-frost', '03-scissors', '04-vow']
  const plans = []
  for (const name of files) {
    const raw = JSON.parse(await readFile('docs/tours/' + name + '.json', 'utf8'))
    const route = readTour(raw)
    assert.deepEqual(route, raw)
    assert.equal(route.locale, 'zh-CN')
    assert.equal(route.sha256, 'fa44da91a6b1c3f62e3c9ecf32211e9d13a52cec3c337e28f39bb8b5c89d6390')
    assert.equal(route.steps.at(-1).expect.room, 'room-roof')
    plans.push(route)
  }
  const steps = plans.flatMap((r) => r.steps)
  assert.equal(steps.length, 1016)
  assert.equal(steps.filter((s) => s.shot).length, 126)
  assert.equal(steps.filter((s) => s.chapter).length, 34)
  assert.equal(
    steps.reduce((n, s) => n + (s.frames ?? 1), 0),
    42718,
  )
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
