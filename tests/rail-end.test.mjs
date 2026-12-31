/** @file 从等车、检票一路到片尾。播放和跳过都由正式剧情时钟执行，进度只写入一次。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { StoryUI } from '../src/player/story.ts'
import { inspect, peace, round, at, magic, leave } from './rail-combat.mjs'
import { visible, score } from './rail.mjs'
import { tick, move, use, reload, tap, say, has, eye } from './walk.mjs'
import { off, attack, defend } from './one-act.mjs'

function arrive(g) {
  assert.equal(g.world.nearby?.id, 'prop-nine')
  tap(g)
  tick(g, 81)
  assert.equal(g.world.room.id, 'room-nine')
}
function signal(g, pick) {
  move(g, 438)
  assert.equal(g.world.nearby?.id, 'prop-lens')
  tap(g)
  const heard = []
  for (let i = 0; i < 18 && g.world.dialogue && !g.world.dialogue.scene; i++) {
    const d = g.world.dialogue
    heard.push(d.text)
    if (d.choices.length) assert.ok(g.world.selectChoice(pick))
    tap(g)
  }
  assert.ok(g.world.dialogue?.scene)
  return heard.join('\n')
}
const lit = (g) => has(g, 'I')
function movie(g, skip) {
  const notes = []
  const ui = new StoryUI(
    {
      save() {},
      restore() {},
      measureText(value) {
        return { width: value.length * 9 }
      },
    },
    {},
  )
  const next = (key) => ui.step(g, 1 / 60, off, key ? new Set([key]) : off)
  g.scope.on('scene:cue', ({ data }) => notes.push(data.cue))
  next()
  assert.ok(ui.playing)
  if (skip) next('back')
  for (let i = 0; i < 660 && ui.playing; i++) next()
  assert.equal(ui.playing, false)
  assert.ok(g.world.dialogue)
  assert.equal(has(g, 'P'), false)
  assert.equal(lit(g), false)
  next('ok')
  next('ok')
  tick(g, 88)
  assert.ok(!g.world.dialogue)
  assert.ok(has(g, 'P'))
  assert.ok(visible(g, 'nest'))
  assert.deepEqual(g.events.diagnostics.issues, [])
  assert.equal(eye(g), skip ? 'plan' : 'turn')
  if (!skip)
    assert.deepEqual(
      notes.filter((n) => /^swoop|^home$|^nine$/.test(n)),
      ['swoop0', 'swoop1', 'swoop2', 'swoop3', 'home', 'nine'],
    )
  return notes
}
const routes = [
  ['zh-CN', true, 0],
  ['en', false, 0],
  ['ja', false, 1],
]
for (const [locale, wait, pick] of routes)
  for (const skip of [true, false]) {
    test('车灯、接力与下车铃，回到尾厢再下车 ' + locale + (skip ? ' 快进' : ' 看完'), () => {
      const g = inspect(locale, wait)
      peace(g)
      assert.ok(has(g, 'J'))
      const song = score(g)
      assert.equal(song.mix.answer, 0)
      assert.equal(song.bpm, 82)
      arrive(g)
      assert.equal(score(g).lines, song.lines)
      assert.ok(!visible(g, 'nest'))
      assert.equal(!!visible(g, 'oiler'), wait)
      assert.equal(use(g, 'bench').length, wait ? 5 : 3)
      const lines = signal(g, pick)
      assert.match(lines, /衣袖|cuff|袖/)
      const notes = movie(g, skip)
      assert.equal(notes.includes('light'), !skip && pick === 0)
      assert.equal(notes.includes('echo'), !skip && pick === 1)
      assert.equal(has(g, 'O'), !wait && !pick)
      assert.equal(lit(g), pick === 0)
      assert.equal(score(g), 'homebound')
      reload(g)
      assert.equal(score(g), 'homebound')
      const after = use(g, 'lens')
      assert.equal(after.length, 1)
      move(g, 68)
      move(g, 290, 'y')
      assert.equal(g.world.nearby?.id, 'prop-return')
      tap(g)
      tick(g, 79)
      assert.equal(g.world.room.id, 'room-cabin')
      assert.ok(visible(g, 'clockoff') && visible(g, 'punchoff'))
      move(g, 384)
      move(g, 285, 'y')
      arrive(g)
      move(g, 438)
      assert.ok(visible(g, 'nest'))
      assert.deepEqual(use(g, 'lens'), after)
      assert.equal(lit(g), pick === 0)
      g.dispose()
    })
  }
test('冰封两人的记录进入终点对白，分镜之前仍可存档恢复', () => {
  const g = inspect()
  round(g, at(attack), defend, magic(0, 1))
  round(g, attack, defend, magic(0, 0))
  if (g.battle?.stage === 'command') round(g, defend, defend, magic(0, 0))
  leave(g)
  arrive(g)
  const heard = signal(g, 0)
  assert.match(heard, /一分钟/)
  assert.match(heard, /剪四张/)
  reload(g)
  assert.ok(g.world.dialogue.scene)
  assert.equal(say(g).length, 1)
  tick(g, 2)
  assert.ok(lit(g) && has(g, 'P'))
  g.dispose()
})
