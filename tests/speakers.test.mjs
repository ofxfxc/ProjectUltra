/** @file 用真实遭遇验证声线分配，包含未上场的援军。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { speakerVoice as voice } from '../src/example/voices.ts'
import { VoiceBank, voices } from '../src/player/sound/voice.ts'
import { roles } from '../tools/resources/names.ts'

test('每位角色占一条内置声线，图鉴显示的名字与播放编号对应', () => {
  const bank = new VoiceBank()
  assert.equal(new Set(roles).size, voices.length)
  roles.forEach((name, i) => {
    assert.equal(voice[name], i)
    assert.ok(bank.has(i))
  })
})

test('短篇中的角色在地图和战斗沿用同一声线，援军退件戳不会回退成领队', () => {
  const seen = new Set()
  function check(row) {
    if (row.portrait && Object.hasOwn(voice, row.portrait)) {
      assert.equal(row.voice, voice[row.portrait], row.text)
      seen.add(row.portrait)
    }
    row.choices?.forEach(check)
    row.lines?.forEach(check)
  }
  for (const r of project.rooms) for (const actor of r.npcs ?? []) actor.lines?.forEach(check)
  for (const k of ['paper', 'tock', 'courier', 'cloche', 'reel', 'record']) assert.ok(seen.has(k), k)
  for (const [id, names] of [
    ['post', ['tock', 'stamp']],
    ['relay', ['cloche', 'reel']],
    ['angler', ['angler']],
  ]) {
    const game = new Game(project)
    const b = game.encounter(id)
    const step = () => b.step(0.12, new Set(), new Set(['ok']))
    if (id === 'post') {
      b.lineup.request({ enemy: { enter: ['return'] } })
      b.step(0, new Set(), new Set())
    }
    for (const _ of project.heroes) assert.ok(b.submit({ kind: 'defend', target: 0 }))
    for (let i = 0; i < 20 && b.stage === 'log'; i++) step()
    names.forEach((name, source) => {
      const intent = b.intents.find((entry) => entry.source === source)
      assert.equal(intent?.lines?.[0]?.voice, voice[name], name)
    })
    game.dispose()
  }
})
