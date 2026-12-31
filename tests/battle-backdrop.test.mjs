/** @file 角色离场、换阶段、重复绘制和素材引用都通过与画面相同的编队数据。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { whalelight } from '../src/maker/examples/market.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { nextLayer } from '../src/maker/project/backdrop.ts'
import { backdropUse, releaseRole } from '../src/maker/casting.ts'
import { drawBackdrop, layers } from '../src/player/index.ts'
import { loadDraft } from './walk.mjs'

function setup(grid = 'off') {
  const d = whalelight()
  const a = nextLayer([], d.art.sources[0])
  a.scale = 200
  a.vx = -42
  a.repeat = 'x'
  const b = nextLayer([a], d.art.sources[1])
  b.during = 'target'
  b.tests = [{ fact: 'active', op: 'eq', who: 'enemy-1', value: 1 }]
  b.opacity = 64
  b.rest = 8
  d.lineups[0].backdrop = { grid, layers: [a, b] }
  return d
}
test('场景层检查裁片、角色、层号与运动范围，不能删掉仍受布景观察的对手', () => {
  const d = setup('under')
  assert.deepEqual(readDraft(d).lineups[0].backdrop, d.lineups[0].backdrop)
  const v = d.lineups[0].backdrop
  const [a, b] = v.layers
  for (const bad of [
    { source: 'missing' },
    { clip: 'toString' },
    { clip: '' },
    { vx: NaN },
    { id: b.id },
    { scale: 0 },
    { opacity: -1 },
    { repeat: 'stretch' },
    { blend: 'global' },
    { during: 'start' },
    { tests: [{ ...b.tests[0], who: 'enemy-9' }] },
  ]) {
    v.layers = [{ ...a, ...bad }, b]
    assert.throws(() => readDraft(d), bad.id ? /backdrop\.layers\.1\.id/ : /backdrop\.layers\.0\./)
  }
  v.layers = [a, b]
  assert.deepEqual(backdropUse(d, 'enemy-1'), { battle: 'dusk', layer: b.id })
  d.lineups[0].actors = ['enemy-0']
  delete d.lineups[0].mix
  delete d.tactics
  assert.equal(releaseRole(d, 'enemy-1'), false)
  assert.throws(
    () => drawBackdrop({}, d.art.sources[0].asset, { x: 10, y: 0, scale: Infinity, clip: a.clip }, 1),
    /backdrop.style/,
  )
})
test('每张图可由插件单独接管，条件和层序对重绘稳定，释放后撤销画笔', () => {
  for (const grid of ['off', 'under', 'over']) {
    const game = loadDraft(setup(grid)),
      battle = game.encounter('dusk')
    const out = []
    const restore = layers.backdrop.wrap(battle.scope, ({ id, style, asset }) => {
      assert.ok(asset.clips[style.clip])
      out.push([id, style.opacity])
    })
    const c = { save() {}, restore() {} }
    const paint = (value) => {
      out.length = 0
      layers.background.draw(game.events, { battle, c, time: 44 }, () => out.push('grid'))
      const expected = [
        ['layer-1', 1],
        ['layer-2', value],
      ]
      if (grid === 'over') expected.push('grid')
      if (grid === 'under') expected.unshift('grid')
      assert.deepEqual(out, expected)
    }
    paint(0.08)
    battle.stage = 'target'
    paint(0.64)
    paint(0.64)
    battle.combat.enemies[1].hp = 0
    paint(0.08)
    restore()
    assert.ok(!layers.backdrop.active(game.events))
  }
})
