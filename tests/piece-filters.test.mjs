/** @file 组合可见条件与旧式显示模式在引擎、物件检查器、信号表中指向同一组开关。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece, pieceTests } from '../src/maker/project/pieces.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { send } from '../src/maker/project/signals.ts'
import { makePiece, watches, link } from '../src/maker/editor/board.ts'
import { wiring } from '../src/maker/editor/wiring/catalog.ts'

function field(any = false) {
  const d = fresh()
  Object.assign(d.map, {
    ground: blankGround(),
    guide: false,
    behavior: 'absent',
    spawn: { x: 118, y: 312 },
  })
  d.pieces = [
    {
      ...newPiece('prop-window', { x: 192, y: 312 }, 'switch'),
      show: 'on',
      watch: 'B',
      tests: [{ key: 'C' }, { key: 'D', off: true }],
      any,
      channel: 'E',
    },
  ]
  return d
}
const off = new Set(),
  right = new Set(['right'])
function walk(g) {
  for (let i = 0; i < 48; i++) g.step(1 / 60, right, off)
}
const shown = (w) => w.npcs.some((n) => n.id === 'prop-window')

test('基础条件和附加条件同时生效。变更后立即阻挡或放行，读档恢复交互', () => {
  const d = readDraft(field())
  const g = new Game(makeGame(d))
  const w = g.world
  assert.equal(shown(w), false)
  send(w, 'C', 'on')
  assert.equal(shown(w), false)
  send(w, 'B', 'on')
  assert.equal(shown(w), true)
  walk(g)
  assert.ok(w.hero.x > 130 && w.hero.x < 190)
  const snap = g.save()
  send(w, 'D', 'on')
  assert.equal(shown(w), false)
  assert.equal(w.interact('prop-window'), false)
  walk(g)
  assert.ok(w.hero.x > 218)
  assert.ok(g.restore(snap))
  assert.ok(g.world.interact('prop-window'))
  assert.ok(g.world.has('pier.circuit.E'))
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('任意匹配只放宽附加条件，旧模式不受影响，终局标记也可以参与判断', () => {
  const d = field(true)
  d.pieces[0].tests.push({ key: 'safe' })
  const g = new Game(makeGame(readDraft(d))),
    w = g.world
  for (let mask = 0; mask < 16; mask++) {
    send(w, 'B', mask & 1 ? 'on' : 'off')
    send(w, 'C', mask & 2 ? 'on' : 'off')
    send(w, 'D', mask & 4 ? 'on' : 'off')
    w.record(mask & 8 ? { set: 'safe' } : { clear: 'safe' })
    assert.equal(shown(w), !!(mask & 1) && !!(mask & 2 || !(mask & 4) || mask & 8), String(mask))
  }
  g.dispose()
})
test('显示条件能独立复制，开关连线区分正反，编辑器与信号表可追踪', () => {
  const d = readDraft(field())
  const item = d.pieces[0],
    out = makePiece(d, 'switch', item)
  out.tests[0].key = 'P'
  assert.equal(item.tests[0].key, 'C')
  const all = wiring(d)
  for (const c of ['B', 'C', 'D']) {
    assert.equal(watches(item, c), true)
    assert.equal(link({ ...out, channel: c }, item), c)
    assert.deepEqual(
      all[c].inputs.filter((p) => p.at.kind === 'visible' && p.at.id === item.id).map((p) => p.match),
      [c !== 'D'],
    )
  }
})
test('拒绝损坏条件并给出字段位置，旧稿不增加字段', () => {
  const d = field()
  const p = d.pieces[0]
  for (const tests of [
    [],
    null,
    Array(pieceTests + 1).fill({ key: 'A' }),
    [{ key: 'Z' }],
    [{ key: 'C', off: 0 }],
  ]) {
    assert.throws(() => readDraft({ ...d, pieces: [{ ...p, tests }] }), /pieces\.0\.tests/)
  }
  assert.throws(() => readDraft({ ...d, pieces: [{ ...p, any: 'yes' }] }), /pieces\.0\.any/)
  delete p.tests
  delete p.any
  assert.deepEqual(readDraft(d).pieces[0], p)
})
