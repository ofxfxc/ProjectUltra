/** @file 三种约定的片尾、读档和回放。日出前后的地图由剧情开关建立，正常播放和跳过产生相同的世界。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fitting, truce, up } from './stitch.mjs'
import { move, tick, has, score, tap, reload, visible } from './walk.mjs'
import { watchScene } from './watch-scene.mjs'
import { parting } from '../src/maker/examples/stitch/dawn.ts'

function decide(g, pick) {
  tap(g)
  let choices = 0
  for (let i = 0; g.world.speaking && !g.world.dialogue.scene && i < 18; i++) {
    const n = g.world.dialogue.choices.length
    if (n) {
      choices++
      assert.equal(n, has(g, 'B') ? 3 : 2)
      assert.ok(g.world.selectChoice(pick))
    }
    tap(g)
  }
  assert.equal(choices, 1)
  assert.ok(g.world.dialogue?.scene)
  assert.ok(!has(g, 'P'))
}

const objects = ['post', 'leader', 'rain', 'double']
const actors = (g) => objects.filter((key) => visible(g, key))
for (const [locale, ending, expected] of [
  ['zh-CN', 'I', ['post']],
  ['en', 'J', ['leader']],
  ['ja', 'O', ['rain', 'double']],
]) {
  test('一寸的约定 ' + locale + ' ' + ending, (t) => {
    const g = fitting(locale, ending === 'O')
    t.after(() => g.dispose())
    truce(g)
    up(g)
    const before = JSON.parse(JSON.stringify(g.save()))
    let after
    for (const skip of [false, true]) {
      if (skip) assert.ok(g.restore(before))
      assert.equal(score(g).mix.answer, 0)
      decide(g, 'IJO'.indexOf(ending))
      assert.equal(g.i18n.resolve(g.world.dialogue.text), '{face:smile}' + parting(ending)[locale])
      const { next, notes } = watchScene(g, skip)
      if (!skip)
        assert.deepEqual(notes, [
          'dawn',
          'star',
          'first',
          ...(ending === 'O' ? ['small'] : ending === 'J' ? ['step'] : []),
          'morning',
        ])
      assert.ok(!has(g, 'P'))
      next('ok')
      next('ok')
      tick(g, 92)
      assert.ok(!g.world.speaking)
      assert.ok(has(g, 'P'))
      assert.equal([...'IJO'].filter((k) => has(g, k)).join(''), ending)
      assert.equal(score(g), 'firstlight')
      assert.deepEqual(actors(g), expected)
      const snapshot = JSON.parse(JSON.stringify(g.save()))
      assert.ok(snapshot.world.flags)
      if (!after) after = snapshot
      else assert.deepEqual(snapshot.world.flags, after.world.flags)
    }
    reload(g)
    tick(g, 28)
    assert.deepEqual(actors(g), expected)
    move(g, 583)
    assert.equal(g.world.nearby?.id, 'prop-loom')
    tap(g)
    assert.ok(g.world.dialogue?.scene)
    const replay = watchScene(g)
    assert.equal(replay.notes.includes('small'), ending === 'O')
    replay.next('ok')
    replay.next('ok')
    tick(g, 90)
    assert.ok(!g.world.speaking)
    assert.deepEqual(actors(g), expected)
    assert.deepEqual(JSON.parse(JSON.stringify(g.save())).world.flags, after.world.flags)
    move(g, 100)
    move(g, 291, 'y')
    tick(g, 45)
    assert.equal(g.world.nearby?.id, 'prop-loft')
    tap(g)
    tick(g, 80)
    assert.equal(g.world.room.id, 'room-mill')
    assert.ok(visible(g, 'spoolafter') && visible(g, 'finafter'))
    assert.deepEqual(g.events.diagnostics.issues, [])
  })
}
