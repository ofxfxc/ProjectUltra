import { test } from 'node:test'
import assert from 'node:assert/strict'
import { History, paint } from '../src/maker/editor/history.ts'
import { fresh } from '../src/maker/defaults.ts'
import { fields, languages, modes, menus, brushes, delivery } from '../src/maker/project/draft.ts'
import { paths, targets } from '../src/maker/project/placement.ts'
import { translator } from '../src/maker/editor/labels.ts'

test('涂抹、连打、打开工程均可一次撤回，多次重做后继续分支', () => {
  const first = fresh(),
    h = new History(first)
  for (let i = 0; i < 8; i++) h.edit((d) => paint(d.waves[0], i, 0, '+'), 'paint')
  assert.ok(h.draft.waves[0].columns.every((c) => c.startsWith('+')))
  h.split()
  h.edit((d) => paint(d.waves[0], 1, 1, 'b'), 'paint')
  h.move(false)
  assert.ok(h.draft.waves[0].columns.every((c) => c.startsWith('+')))
  assert.equal(h.draft.waves[0].columns[1][1], 'o')
  h.move(false)
  assert.deepEqual(h.draft, first)
  h.move(true)
  h.move(true)
  assert.equal(h.draft.waves[0].columns[1][1], 'b')
  h.edit((d) => {
    d.lines.ja.title = '物'
  }, 'title')
  h.edit((d) => {
    d.lines.ja.title = '物語'
  }, 'title')
  h.replace(fresh('ja'))
  assert.notEqual(h.draft.id, first.id)
  h.move(false)
  assert.equal(h.draft.lines.ja.title, '物語')
  h.move(false)
  assert.equal(h.draft.lines.ja.title, first.lines.ja.title)
  h.edit((d) => {
    d.hp++
  })
  assert.ok(!h.canRedo)
  assert.throws(() =>
    h.edit((d) => {
      d.hp = 0
    }),
  )
  assert.equal(h.draft.hp, first.hp + 1)
})
test('所有脚本字段、心形、特效、指令与笔刷都有三语标题', () => {
  for (const lang of languages) {
    for (const k of [...fields, ...modes, ...menus, ...delivery, ...brushes, ...paths, ...targets])
      assert.ok(translator(lang)(k).trim())
  }
})
