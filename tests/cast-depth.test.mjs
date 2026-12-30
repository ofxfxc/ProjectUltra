import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { styles } from '../src/player/styles.ts'
import { drawCast } from '../src/kit/cast.ts'
import { fresh } from '../src/maker/defaults.ts'
import { originalMap } from '../src/maker/project/placement.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { pickPiece } from '../src/maker/editor/board.ts'

function draft() {
  const d = fresh()
  d.map = { ...originalMap(), guide: false, behavior: 'absent' }
  const obj = (name, props) => ({
    ...newPiece('prop-' + name, { x: 288, y: 360 }, 'idle'),
    solid: false,
    ...props,
  })
  const door = (name, to, anchor) => ({
    ...newPiece('prop-' + name, { x: 650, y: 332 }, 'door'),
    route: { to, anchor: 'prop-' + anchor, effect: 'instant', facing: 'left' },
  })
  d.pieces = [
    obj('glass', { plane: 'front', opacity: 65 }),
    obj('lamp', {}),
    obj('pool', { plane: 'floor' }),
    obj('near', { offset: -200, dim: false }),
    obj('hidden', { opacity: 0 }),
    door('step', 'room-r', 'back'),
  ]
  d.rooms = [
    {
      id: 'room-r',
      map: d.map,
      pieces: [obj('other', { plane: 'front', opacity: 70 }), door('back', 'pier', 'step')],
    },
  ]
  return d
}
function sample(g) {
  const stack = [],
    log = []
  const c = {
    globalAlpha: 1,
    save() {
      stack.push(this.globalAlpha)
    },
    restore() {
      this.globalAlpha = stack.pop()
    },
  }
  drawCast(c, g, 10, {
    objects: (c, npc) => log.push([npc.id, c.globalAlpha]),
    walker: (c, i) => log.push([i, c.globalAlpha]),
    props: (c, _, items) =>
      items.push({
        id: 'rain',
        plane: 2,
        y: -200,
        alpha: 0.5,
        draw: () => log.push(['rain', c.globalAlpha]),
      }),
  })
  assert.equal(c.globalAlpha, 1)
  return log
}
test('前后层、脚底偏移、遮挡半透明和自定义画笔共用同一次排序，换房与读档不残留旧规则', () => {
  const d = readDraft(draft())
  const g = new Game(makeGame(d))
  const first = sample(g)
  assert.deepEqual(first.slice(0, 2), [
    ['prop-pool', 1],
    ['prop-near', 1],
  ])
  assert.deepEqual(first.slice(-2), [
    ['prop-glass', 0.65],
    ['rain', 0.5],
  ])
  assert.deepEqual(
    first.find(([id]) => id === 'prop-lamp'),
    ['prop-lamp', 0.45],
  )
  assert.ok(!first.some(([id]) => id === 'prop-hidden'))
  assert.ok(g.world.npcs.some((n) => n.id === 'prop-hidden'))
  const snapshot = g.save()
  const off = styles.depth.patch(g.scope, (a, v) =>
    v.kind === 'walker' && v.index === 0 ? { ...a, plane: 4, alpha: 0.3 } : a,
  )
  assert.deepEqual(sample(g).at(-1), [0, 0.3])
  off()
  assert.deepEqual(sample(g), first)
  assert.ok(g.world.interact('prop-step'))
  assert.deepEqual(sample(g).at(-2), ['prop-other', 0.7])
  assert.ok(g.restore(snapshot))
  assert.deepEqual(sample(g), first)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('编辑点选遵守图层顺序，越界设置被拒绝并指向物件，插件提供非法值时保留原层', () => {
  const d = draft()
  assert.equal(pickPiece(d.pieces, { x: 288, y: 360 }).id, 'prop-glass')
  for (const bad of [{ plane: 'never' }, { opacity: -7 }, { offset: 9999 }, { dim: '0' }]) {
    const x = draft()
    Object.assign(x.pieces[0], bad)
    assert.throws(() => readDraft(x), new RegExp('pieces.0.' + Object.keys(bad)[0]))
  }
  const g = new Game(makeGame(readDraft(d)))
  const base = sample(g)
  styles.depth.patch(g.scope, (s, v) => (v.kind === 'prop' ? { ...s, y: NaN } : s))
  assert.deepEqual(sample(g), base)
  assert.ok(g.diagnostics.issues.length > 0)
})

test('透明度为零仍阻止角色穿过机关并接收交互。改为无碰撞才可以穿过', () => {
  for (const solid of [true, false]) {
    const d = draft()
    const lever = {
      ...newPiece('prop-light', { x: 218, y: 334 }, 'switch'),
      write: 'on',
      channel: 'D',
      plane: 'floor',
      opacity: 0,
      solid,
    }
    d.pieces.push(lever)
    const g = new Game(makeGame(readDraft(d)))
    assert.ok(!sample(g).some(([id]) => id === lever.id))
    for (let i = 0; i < 54; i++) g.step(1 / 60, new Set(['left']), new Set())
    assert.equal(g.world.hero.x > lever.x, solid)
    assert.ok(g.world.interact(lever.id))
    assert.ok(g.world.has('pier.circuit.D'))
    g.dispose()
  }
})
