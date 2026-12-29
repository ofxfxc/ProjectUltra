import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const none = new Set()
const press = (game) => game.step(1 / 60, none, new Set(['ok']))
const move = (game, direction, seconds) => game.step(seconds, new Set([direction]), none)
const save = (game) => JSON.parse(JSON.stringify(game.save()))

function load(checkpoint) {
  const game = new Game(project)
  assert.ok(game.restore(checkpoint))
  return game
}

function choose(battle, ...names) {
  for (const label of names) {
    const id = battle.options.findIndex((option) => option.text === label)
    assert.notEqual(id, -1, '当前菜单缺少 ' + label)
    battle.choose(id)
  }
}

function enterVault() {
  const game = new Game(project)
  move(game, 'right', 4)
  assert.equal(game.world.room.id, 'cape')
  move(game, 'right', 136 / 128)
  assert.equal(game.world.nearby.id, 'shop')
  press(game)
  press(game)
  assert.equal(game.world.shop, 'port')
  assert.ok(game.buy(3))
  assert.ok(game.closeShop())
  assert.ok(game.equip(0, 1))
  assert.equal(game.party[0].defense, 4)

  move(game, 'right', 376 / 128)
  assert.equal(game.world.nearby.id, 'chest')
  press(game)
  press(game)
  assert.ok(game.world.has('open'))
  assert.equal(game.gold, project.gold - 28 + 12)
  assert.ok(game.equip(0, 0))
  const loaded = load(save(game))
  assert.ok(!loaded.world.npcs.some((n) => n.id === 'chest'))
  assert.equal(loaded.party[0].attack, project.heroes[0].attack + 14)
  move(loaded, 'right', 1)
  assert.equal(loaded.world.room.id, 'vault')
  return loaded
}

function wardenCheckpoint() {
  const game = enterVault()
  move(game, 'right', 4)
  assert.equal(game.world.dialogue.speaker, '米露')
  press(game)
  press(game)
  assert.ok(game.world.has('heard'))

  // 从第一根柱子下方通过，再从第二根柱子上方绕过。
  move(game, 'down', 0.25)
  move(game, 'right', 3)
  move(game, 'up', 0.25)
  assert.equal(game.world.nearby.id, 'bell')
  press(game)
  press(game)
  assert.ok(game.world.has('rest'))
  press(game)
  press(game)
  move(game, 'right', 4)
  assert.equal(game.world.dialogue.portrait, 'warden')
  press(game)
  press(game)
  press(game)
  assert.equal(game.world.encounter, 'warden')
  assert.equal(game.battle.stage, 'command')
  return save(game)
}

function resolveRound(game, spare, turn) {
  const battle = game.battle
  assert.equal(battle.stage, 'command')
  if (spare) {
    const act = (label) => choose(battle, '行动', '守夜人', label)
    if (turn === 0) {
      act('倾听')
      act('回应')
      act('回应')
      assert.equal(battle.combat.enemies[0].mercy, 90)
    } else {
      act('回应')
      choose(battle, '饶恕', '守夜人', '防御')
    }
  } else {
    for (const _ of game.party) choose(battle, '攻击', '守夜人')
    for (const _ of game.party) {
      assert.equal(battle.stage, 'timing')
      game.step(battle.timing.next.at - battle.timing.time, none, new Set(['ok']))
    }
  }
  assert.equal(battle.stage, 'log')
  press(game)
  if (battle.stage === 'won') return
  assert.equal(battle.stage, 'wave')
  const frames = Math.ceil(battle.arena.duration * 60) + 1
  for (let i = 0; i < frames && battle.stage === 'wave'; i++) game.step(1 / 60, none, none)
  assert.equal(battle.stage, 'command')
}

test('从码头到钟塔的检查点能分别达成晨潮和长夜，读档不会重复领取奖励', () => {
  const checkpoint = wardenCheckpoint()
  for (const spare of [true, false]) {
    const game = load(checkpoint)
    const initialGold = game.gold
    const rounds = spare ? 2 : 3
    for (let turn = 0; turn < rounds; turn++) resolveRound(game, spare, turn)
    assert.equal(game.battle.stage, 'won')
    assert.equal(press(game), 'won')
    assert.equal(game.world.has('sunrise'), spare)
    assert.equal(game.world.has('midnight'), !spare)
    assert.ok(game.world.has('finale'))
    assert.equal(game.gold, initialGold + 100)

    // 此时守夜人已从地图消失，仍要能从他的尾声台词中间恢复。
    const scene = load(save(game))
    assert.ok(scene.world.dialogue)
    assert.ok(!scene.world.npcs.some((n) => n.id === 'guardian'))
    for (let i = 0; i < 5 && scene.world.dialogue; i++) press(scene)
    assert.equal(scene.world.dialogue, undefined)
    move(scene, 'right', 1)
    assert.equal(scene.world.nearby.id, 'end')
    press(scene)
    assert.equal(scene.world.dialogue.speaker, spare ? '结局 · 晨潮' : '结局 · 长夜')
    press(scene)
    assert.ok(scene.world.has('credits'))
    assert.equal(scene.world.value('bells'), 1)
    assert.equal(scene.gold, initialGold + 100)
    move(scene, 'right', 2)
    assert.equal(scene.world.room.id, 'station')
    move(scene, 'right', 1)
    assert.equal(scene.world.dialogue.scene, 'arrive')
    press(scene)
    assert.equal(scene.world.dialogue.text, scene.i18n.t(spare ? 'station.sun' : 'station.dark'))
  }
})
