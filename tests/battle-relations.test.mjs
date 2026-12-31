import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'
import { SpriteDirector, battleSlots, fireBattleArt, pluginKit } from '../src/player/index.ts'
import { library } from './art-helper.mjs'

const hero = (id, extra) => ({ id, name: '船员', hp: 40, attack: 12, skills: [], ...extra })
const foe = (id, extra) => ({ id, name: '旅客', hp: 26, acts: [], ...extra })
const stage = () =>
  new Encounter(
    { enemies: [foe('east'), foe('south', { reserve: true }), foe('west')], waves: [() => ({})] },
    [hero('east'), hero('stay', { reserve: true }), hero('west'), hero('down', { maxHp: 40, hp: 0 })],
  )
const party = (id) => ['party/' + id, 'card/' + id, 'trail/' + id]
test('同名、跨队同 ID、倒地和换位均按原阵列选人。旁观者排除候补与倒地，群体动作不会选中彼此', () => {
  const b = stage()
  assert.deepEqual(battleSlots(b, 'party', 0), party('east'))
  assert.deepEqual(battleSlots(b, 'party', 3), party('down'))
  assert.deepEqual(battleSlots(b, 'party', [0, 0, 1], 'ally'), party('west'))
  assert.deepEqual(battleSlots(b, 'enemy', 2, 'opponent'), [...party('east'), ...party('west')])
  assert.deepEqual(battleSlots(b, 'party', [2, 0, 2], 'ally'), [])
  assert.deepEqual(battleSlots(b, 'party', 1, 'opponent'), [])
  assert.deepEqual(battleSlots(b, 'party', [1.2, NaN, 88], 'ally'), [])
  assert.deepEqual(battleSlots(b, 'party', 0, 'opponent'), ['enemy/east', 'enemy/west'])
  b.lineup.request({
    party: { withdraw: ['west'], enter: ['stay'] },
    enemy: { withdraw: ['west'], enter: ['south'] },
  })
  b.step(0, new Set(), new Set())
  assert.deepEqual(battleSlots(b, 'party', 0, 'ally'), party('stay'))
  assert.deepEqual(battleSlots(b, 'enemy', 0, 'ally'), ['enemy/south'])
})
test('相同命名的原创输入从不同视角到达。只有结束条件也能收到，不用另建空动画', () => {
  const b = stage(),
    book = library()
  const clip = Object.keys(book.sources[0].asset.clips)[0]
  const bind = (rel) => ({
    source: 'art-1',
    routes: [{ input: rel + '/signal', clip, until: rel + '/leave' }],
  })
  book.bindings = {
    'card/east': bind('self'),
    'party/west': bind('ally'),
    'enemy/west': bind('opponent'),
    'enemy/south': bind('opponent'),
  }
  const d = new SpriteDirector(b.scope, book, { id: 'test' })
  assert.ok(d.listens('ally/leave'))
  assert.equal(pluginKit().fireBattleArt(d, b, 'party', [0, 0], 'signal'), 3)
  for (const name of ['card/east', 'party/west', 'enemy/west']) assert.ok(d.at(name))
  assert.ok(!d.at('enemy/south'))
  fireBattleArt(d, b, 'party', 2, 'leave')
  assert.ok(d.at('card/east') && d.at('party/west') && !d.at('enemy/west'))
  fireBattleArt(d, b, 'party', 0, 'leave')
  assert.ok(!d.at('card/east') && !d.at('party/west'))
  b.dispose()
  assert.equal(d.listens('self/signal'), false)
  assert.equal(fireBattleArt(d, b, 'party', 0, 'signal'), 0)
})
