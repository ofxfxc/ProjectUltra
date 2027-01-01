/** @file 回归定位须保留短暂的变化、帧偏移与双方独立的停止位置。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { firstDifference, pairs, status } from '../tools/tour/compare/flow.ts'
import { compareWalks, sheet, changed } from '../tools/tour/compare/report.ts'
import { page } from '../tools/tour/compare/build.mjs'
import { fields } from '../tools/tour/plan.ts'

const empty = Object.fromEntries(fields.map((field) => [field, '']))
const scene = (focus) => ({ ...empty, focus })
function walk() {
  const state = scene('menu')
  return {
    frame: 10,
    title: '=1</script><img id="bad">\u202e',
    locale: 'ja',
    steps: [
      { index: 1, from: 1, to: 4, step: { keys: ['Up'] }, state },
      { index: 2, from: 5, to: 10, step: { keys: ['Z'] }, state },
    ],
    changes: [{ frame: 0, state }],
    shots: [{ index: 2, frame: 10, file: '001.png', title: '+S', sha256: '00' }],
  }
}

test('短暂变化即使步尾恢复也能定位。启动、持续时间与停止时刻分别记录', () => {
  const a = walk(),
    b = walk()
  assert.equal(firstDifference(a, b), undefined)
  b.changes.push({ frame: 6, state: scene('sword') }, { frame: 7, state: scene('menu') })
  assert.deepEqual(firstDifference(a, b), {
    frame: 6,
    step: 2,
    key: 'focus',
    before: 'menu',
    after: 'sword',
  })
  assert.equal(firstDifference(b, a).before, 'sword')
  b.changes[0].state = scene('start')
  assert.equal(firstDifference(a, b).frame, 0)
  b.changes = structuredClone(a.changes)
  b.steps[0].to = 3
  assert.deepEqual(firstDifference(a, b), {
    frame: 4,
    step: 1,
    key: 'duration',
    before: '4',
    after: '3',
  })
  b.steps[0].to = 4
  b.steps[1].error = 'unavailable'
  b.steps[1].to = 4
  assert.equal(firstDifference(b, a).key, 'error')
  assert.equal(firstDifference(b, b).key, 'error')
  b.steps.length = 1
  b.frame = 4
  assert.equal(firstDifference(a, b).step, 2)
  b.steps[0].step.keys = ['Down']
  assert.equal(firstDifference(a, b).key, 'input')
})
test('诊断截图不和别的步骤配对。时间线分歧优先于画面与文件差异', () => {
  const a = walk(),
    b = walk()
  assert.equal(status(undefined, pairs(a, b)), 'same')
  assert.equal(changed(pairs(a, b)[0]), false)
  b.shots[0].sha256 = '11'
  const list = pairs(a, b)
  assert.equal(changed(list[0]), true)
  assert.equal(status(undefined, list), 'encoding')
  list[0].change = { pixels: 1 }
  assert.equal(status(undefined, list), 'pixels')
  assert.equal(status({ step: 1 }, list), 'flow')
  b.shots[0].index = 1
  assert.deepEqual(
    pairs(a, b).map((s) => [s.step, !!s.before, !!s.after]),
    [
      [1, false, true],
      [2, true, false],
    ],
  )
  assert.equal(status(undefined, pairs(a, b)), 'flow')
})
test('标题、说明和公式前缀只以文本出现。无截图记录也保留摘要', async () => {
  const a = walk()
  const create = () => compareWalks('01', 2, a, walk(), async () => {})
  const report = {
    format: 'ultra.compare/1',
    before: '00',
    after: '00',
    browser: 'Chrome',
    comparisons: [await create()],
  }
  const html = await page(report)
  assert.ok(!html.includes('<img id="bad">'))
  assert.ok(!html.includes('SCRIPT_HASH'))
  const data = JSON.parse(html.match(/id="data" type="application\/json">(.+?)<\/script>/s)[1])
  assert.equal(data.comparisons[0].title, a.title)
  assert.ok(!sheet(report).includes('\u202e'))
  assert.match(sheet(report), /"'=1/)
  assert.match(sheet(report), /"'\+S"/)
  report.comparisons[0].shots = []
  assert.equal(sheet(report).trim().split('\r\n').length, 2)
})
