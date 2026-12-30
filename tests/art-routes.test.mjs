import test from 'node:test'
import assert from 'node:assert/strict'
import { readArtBook, copyBinding } from '../src/author/index.ts'
import { applyArt, lookupArt } from '../src/player/index.ts'
import { EventBus, EventScope } from '../src/engine/index.ts'
import { Workspace } from '../src/maker/editor/art/workspace.ts'
import { fresh } from '../src/maker/defaults.ts'
import { library } from './art-helper.mjs'

const route = { input: 'arrive', clip: '高兴', outputs: [{ cue: 'chime', signal: 'sound/door' }] }
const key = 'walker/lan'
function book(routes) {
  const art = library()
  art.bindings[key].routes = routes
  return art
}

test('输入、标签与输出有边界，未知输出只是普通名字，不能直接成为脚本', () => {
  assert.deepEqual(readArtBook(book([route])).bindings[key].routes, [route])
  assert.equal(readArtBook(book([])).bindings[key].routes, undefined)
  for (const bad of [
    null,
    {},
    [route, route],
    Array.from({ length: 17 }, (_, i) => ({ ...route, input: String(i) })),
    new Array(2),
    ...[
      { follow: 3 },
      { input: ' ' },
      { clip: '__proto__' },
      { outputs: [].concat(new Array(9).fill(route.outputs[0])) },
      { outputs: [{ cue: 'a', signal: 3 }] },
      { input: 'a\u0000b' },
    ].map((f) => [{ ...route, ...f }]),
  ]) {
    assert.throws(() => readArtBook(book(bad)), /routes/)
  }
})
test('查询、复制和编辑保留独立接线，移除被引用的标签不破坏原画或历史', () => {
  const original = readArtBook(book([route]))
  const owner = new EventScope(new EventBus(), 'art')
  applyArt(owner, original)
  for (const b of [copyBinding(original.bindings[key]), lookupArt(owner.events, key).binding]) {
    b.routes[0].input = 'enter'
    b.routes[0].outputs[0].signal = 'other'
    assert.deepEqual(original.bindings[key].routes, [route])
    assert.deepEqual(lookupArt(owner.events, key).binding.routes, [route])
  }
  owner.dispose()
  const w = new Workspace({ ...fresh(), art: original }, key)
  assert.throws(() => w.removeTag('高兴'), /art.clip/)
  assert.equal(w.history.canUndo, false)
  assert.ok(w.current.row.asset.clips.高兴)
  w.change((b) => delete b.routes)
  w.removeTag('高兴')
  assert.equal(w.current.row.asset.clips.高兴, undefined)
  w.undo()
  w.undo()
  assert.deepEqual(w.current.binding.routes, [route])
})
