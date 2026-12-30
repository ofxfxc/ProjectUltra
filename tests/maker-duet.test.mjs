/** @file 日月剧团实玩。三语分别先送走两名木偶，检查舞台、赠票、碰撞、开关与载入。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { styles } from '../src/player/index.ts'
import { Game } from '../src/engine/index.ts'
import { assertProject } from '../src/author/index.ts'
import { issue } from '../src/maker/files.ts'
import { languages, readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { wire } from '../src/maker/project/signals.ts'
import { applauseForTwo } from '../src/maker/examples/duet.ts'
import { duetText } from '../src/maker/examples/duet-lines.ts'
import { defend, attack, act, spare, off, ok, readEnding, turn } from './one-act.mjs'

function walk(g, direction, until) {
  const held = new Set([direction])
  for (let t = 0; t < 330; t++) {
    if (until(g.world.hero)) return
    g.step(1 / 60, held, off)
  }
  assert.fail(direction + JSON.stringify(g.world.hero))
}

function house(lang, ring = false) {
  const d = applauseForTwo(lang)
  assert.equal(issue(d), undefined)
  const project = makeGame(readDraft(JSON.parse(JSON.stringify(d))))
  assertProject(project)
  const g = new Game(project)
  walk(g, 'up', (p) => p.y <= 253)
  if (ring) {
    walk(g, 'left', (p) => p.x <= 158)
    assert.equal(g.world.nearby?.id, 'prop-bell')
    g.step(1 / 60, off, ok)
    assert.equal(g.world.dialogue.text, duetText.ring[lang])
    g.step(1 / 60, off, ok)
    assert.ok(g.world.has(wire('B')))
    walk(g, 'right', (p) => p.x >= 352)
  }
  assert.equal(g.world.nearby?.id, 'guide')
  g.step(1 / 60, off, ok)
  for (let i = 0; i < 8 && !g.battle; i++) g.step(1 / 60, off, ok)
  const b = g.battle
  assert.equal(b?.stage, 'command')
  const modes = [],
    moves = [],
    voices = []
  b.scope.on('wave:start', ({ data }) => modes.push(data.arena.mode))
  b.scope.on('team:ready', ({ data }) => {
    moves.push(data.accepted.map((row) => row.source))
  })
  b.scope.on('team:intents', ({ data }) => {
    voices.push(data.intents.map((row) => g.i18n.resolve(row.lines[0].text)))
  })
  return { g, b, modes, moves, voices }
}

function notice(b, index) {
  const target = { index, id: b.combat.agents[index].id, side: 'enemy' }
  const style = styles.target.resolve(b.events, {}, { battle: b, target })
  return style.badges?.find((mark) => mark.id === 'notice')?.text
}
function close(g, peace, lang, channel = peace ? 'E' : 'G') {
  assert.equal(g.battle.stage, 'won')
  g.step(1 / 60, off, ok)
  readEnding(g, peace ? 'safe' : 'quiet')
  const signal = wire(channel)
  assert.equal(g.world.has(signal), true)
  const id = peace ? 'prop-pair' : 'prop-lost'
  walk(g, 'right', (p) => p.x > 514)
  walk(g, 'up', (p) => p.y < 245)
  assert.equal(g.world.nearby?.id, id)
  assert.ok(g.restore(g.save()))
  assert.ok(g.world.has(signal))
  assert.equal(g.world.nearby?.id, id)
  g.step(1 / 60, off, ok)
  assert.equal(g.world.dialogue.text, (peace ? duetText.back : duetText.missing)[lang])
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
}
for (const lang of languages) {
  test(lang + ' · 两种谢幕次序、留场者的台词、独奏与存档后的赠票', () => {
    for (const first of [0, 1]) {
      const { g, b, moves, voices, modes } = house(lang)
      for (const target of [first, 1 - first]) {
        turn(g, { ...act(0), target }, defend)
        turn(g, { ...act(1), target }, { ...spare, target })
        assert.equal(b.combat.enemies[target].outcome, 'spared')
        if (target === first) {
          assert.equal(g.world.has(wire('E')), false)
          assert.equal(notice(b, 1 - first), duetText.applause[lang])
          assert.equal(notice(b, first), undefined)
          assert.deepEqual(voices[1], [(first ? duetText.dayRelief : duetText.moonRelief)[lang]])
        }
      }
      assert.deepEqual(moves, [[0, 1], [1 - first], [1 - first]])
      assert.deepEqual(modes, ['free', 'light', 'free'])
      close(g, true, lang)
    }
  })
}
test('先按开场铃会换成射击。搭档被击败时反转选令并暂时封住攻击，下一轮恢复', () => {
  const { g, b, modes, voices } = house('zh-CN', true)
  turn(g, defend, defend)
  assert.equal(modes[0], 'shot')
  assert.equal(notice(b, 0), duetText.counting['zh-CN'])
  assert.equal(notice(b, 1), duetText.counting['zh-CN'])
  for (let i = 0; i < 4 && b.combat.agents[0].active; i++) turn(g, attack, attack)
  assert.equal(b.combat.enemies[0].outcome, 'defeated')
  assert.deepEqual(voices.at(-1), [duetText.moonLoss['zh-CN']])
  assert.equal(modes.at(-1), 'dash')
  assert.equal(b.menu.reverse, true)
  assert.deepEqual(b.menu.locked, ['attack'])
  assert.equal(g.i18n.resolve(b.menu.hint), duetText.missingBeat['zh-CN'])
  assert.equal(g.i18n.resolve(b.options[0].lockHint), duetText.waitBeat['zh-CN'])
  g.i18n.use('ja')
  assert.equal(g.i18n.resolve(b.menu.hint), duetText.missingBeat.ja)
  assert.equal(g.i18n.resolve(b.options[0].lockHint), duetText.waitBeat.ja)
  g.i18n.use('zh-CN')
  assert.equal(notice(b, 1), duetText.oneBow['zh-CN'])
  turn(g, defend, defend)
  assert.equal(b.menu.locked, undefined)
  assert.equal(b.options[0].lockHint, undefined)
  assert.equal(g.i18n.resolve(b.menu.hint), duetText.soloLine['zh-CN'])
  assert.equal(notice(b, 1), undefined)
  const hit = { ...attack, target: 1 }
  for (let i = 0; i < 4 && b.combat.agents[1].active; i++) turn(g, hit, hit)
  close(g, false, 'zh-CN')
})

test('先请昼先生离场再击败弦小姐。保留鼓掌时点亮的过道，票根和最终结果一致', () => {
  const { g, b } = house('zh-CN')
  turn(g, act(0), defend)
  turn(g, act(1), spare)
  const hit = { ...attack, target: 1 }
  for (let i = 0; i < 4 && b.combat.agents[1].active; i++) turn(g, hit, hit)
  assert.deepEqual(
    b.combat.enemies.map((e) => e.outcome),
    ['spared', 'defeated'],
  )
  close(g, false, 'zh-CN', 'E')
})

test('同轮先选饶恕、后选行动。先击伤弦小姐再用安眠魔法也能触发另一人的鼓掌体态', () => {
  const { g, b, voices } = house('ja')
  const hit = { ...attack, target: 1 }
  turn(g, hit, hit)
  assert.equal(b.combat.enemies[1].tired, true)
  turn(g, defend, { kind: 'magic', target: 1, index: 1 })
  assert.equal(b.combat.enemies[1].outcome, 'pacified')
  assert.deepEqual(voices[1], [duetText.dayRelief.ja])
  turn(g, spare, act(0))
  assert.equal(b.combat.enemies[0].mercy, 65)
  turn(g, spare, act(1))
  assert.deepEqual(
    b.combat.results.map((r) => r.plan.actor),
    [1, 0],
  )
  close(g, true, 'ja')
})
